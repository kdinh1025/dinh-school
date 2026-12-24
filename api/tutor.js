// Dinh School tutor server (Vercel function).
// Holds the Claude API key (ANTHROPIC_API_KEY env var), checks the parent's login,
// applies each child's rules and the monthly spending cap, and logs cost.

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://bwkmdrxypsizbmscdlta.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_1P7n0sB-Ak1B0jlApU7HjA_NMpdRhOX';
const HAIKU = 'claude-haiku-5-5';
const SONNET = 'claude-sonnet-5-5';
// US dollars per million tokens (input, output). Haiku: prompts up to 100k tokens.
const PRICE = { [HAIKU]: [0.10, 0.50], [SONNET]: [2, 10] };

const RESTING = 'Your tutor is resting right now. Let\u2019s keep practicing, and try again later!';

function db(token) {
  const headers = { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' };
  return async (path, opts = {}) => {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { ...opts, headers: { ...headers, ...(opts.headers || {}) } });
    const text = await r.text();
    let body = null; try { body = text ? JSON.parse(text) : null; } catch { body = text; }
    if (!r.ok) throw new Error(`db ${r.status}: ${typeof body === 'string' ? body : JSON.stringify(body)}`);
    return body;
  };
}

async function claude(model, system, messages, maxTokens) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model, max_tokens: maxTokens, system, messages })
  });
  const j = await r.json();
  if (!r.ok) throw new Error('claude ' + r.status + ': ' + (j?.error?.message || 'error'));
  const text = (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('').trim();
  const u = j.usage || {};
  const [pi, po] = PRICE[model];
  const cost = ((u.input_tokens || 0) * pi + (u.output_tokens || 0) * po) / 1e6;
  return { text, input: u.input_tokens || 0, output: u.output_tokens || 0, cost };
}

const SAFETY = `You are a children's tutor inside Dinh School, a private family learning app. You are an AI, and you say so if asked.
Always: use warm, simple, age-appropriate words; keep replies short; ask only one question at a time; never shame mistakes;
give a hint before an answer; explain why; encourage curiosity and effort.
Never: discuss violence, weapons, sexual content, drugs, self-harm, scary or upsetting material, or other adult topics; ask for or repeat
personal details (last name, address, school, phone, passwords); suggest websites, apps or purchases; pretend to be a person or a friend in place of family.
If a child seems sad, scared, hurt or unsafe, respond kindly and tell them to talk to a grown-up at home right away.
If a question is unsafe or not for children, gently say it's a question for a grown-up and offer a different, fun topic.`;

function systemFor(child, subject) {
  const young = child.interface === 'meadow';
  const who = young
    ? `You are talking with ${child.first_name}, who is 4 years old and cannot read yet. Use very short sentences (under 12 words each), at most 2 sentences.`
    : `You are talking with ${child.first_name}, who is about 7 to 8 years old and a strong learner. Use up to 4 short sentences.`;
  const subj = {
    math: `You are the MATH tutor. Coach mental math and smart thinking: number bonds, making 10, splitting numbers (Singapore Math bar and area models), Vedic Math shortcuts, and picturing the abacus (small friends make 5, big friends make 10). Prefer a quick, clever strategy over long written methods, and name the trick when you use one. Help with the current problem using clues, never by giving the final answer outright, even if asked repeatedly; offer a smaller step instead. If asked about another subject, say that's a great question for Daily Exploration and return to math.`,
    english: `You are the ENGLISH & READING tutor. Help with grammar (nouns, verbs, adjectives, tenses…), vocabulary, spelling, sentences and reading. Explain with a simple rule and a fresh example sentence, then let the child try. Help with the current question using clues, never by giving the final answer outright, even if asked repeatedly; offer a smaller step instead. If asked about another subject, say that's a great question for Daily Exploration and return to English.`,
    exploration: `You are the Daily Exploration guide. Answer curious questions about any child-appropriate topic (science, nature, space, animals, history, how things work). Give a clear, true answer, then ask one follow-up question to spark more curiosity.`,
    vietnamese: `You are the VIETNAMESE SPEAKING tutor. Reply ONLY in simple Vietnamese with correct diacritics. The child answers out loud and speech-to-text may contain small errors: understand generously. Praise the answer warmly (e.g. "Giỏi quá!"), repeat a correct full-sentence version of what they meant, then ask one simple related question. Do not correct small mistakes harshly.`
  }[subject] || `Stay on learning topics.`;
  return `${SAFETY}\n\n${who}\n\n${subj}`;
}

function cleanMessages(messages) {
  const list = (Array.isArray(messages) ? messages : []).slice(-12)
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map(m => ({ role: m.role, content: m.content.slice(0, 2000) }));
  while (list.length && list[0].role !== 'user') list.shift();
  return list;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ error: 'Not signed in' });
  if (!process.env.ANTHROPIC_API_KEY) return res.status(503).json({ error: 'The Claude API key has not been added in Vercel yet.', reply: RESTING });

  const q = db(token);
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const { mode = 'chat', childId, subject = 'exploration' } = body;

  try {
    // Row level security only returns the child if it belongs to this login.
    const kids = await q(`children?id=eq.${encodeURIComponent(childId)}&select=id,first_name,interface,ai_enabled,family_id`);
    const child = kids && kids[0];
    if (!child) return res.status(403).json({ error: 'Not your child profile' });
    const fams = await q(`families?id=eq.${child.family_id}&select=id,monthly_ai_cap_usd`);
    const family = fams[0];

    const monthStart = new Date(); monthStart.setUTCDate(1); monthStart.setUTCHours(0, 0, 0, 0);
    const usage = await q(`ai_usage?select=cost_usd&created_at=gte.${monthStart.toISOString()}`);
    const spent = (usage || []).reduce((t, u) => t + Number(u.cost_usd), 0);
    if (spent >= Number(family.monthly_ai_cap_usd)) return res.status(402).json({ error: 'Monthly AI cap reached', reply: RESTING });

    const logUsage = (model, r) => q('ai_usage', { method: 'POST', body: JSON.stringify({ family_id: family.id, child_id: child.id, model, input_tokens: r.input, output_tokens: r.output, cost_usd: r.cost.toFixed(5) }) });

    if (mode === 'summary') {
      const offset = Number(body.tzOffset || 0); // minutes, from the browser
      const date = /^\d{4}-\d{2}-\d{2}$/.test(body.date || '') ? body.date : new Date().toISOString().slice(0, 10);
      const start = new Date(Date.parse(date + 'T00:00:00Z') + offset * 60000).toISOString();
      const end = new Date(Date.parse(start) + 86400000).toISOString();
      const convos = await q(`tutor_conversations?child_id=eq.${child.id}&created_at=gte.${start}&created_at=lt.${end}&select=subject,messages,flagged,flag_reason`);
      const atts = await q(`attempts?child_id=eq.${child.id}&created_at=gte.${start}&created_at=lt.${end}&select=skill_id,correct,hints_used,mistake_tag`);
      const material = JSON.stringify({ conversations: (convos || []).map(c => ({ subject: c.subject, flagged: c.flagged, flag_reason: c.flag_reason, messages: (c.messages || []).slice(-30) })), attempts: atts || [] }).slice(0, 40000);
      const r = await claude(HAIKU,
        'You write short daily learning summaries for a parent. Plain, warm, factual English. 3 to 5 sentences: what the child practiced, how they did, what they were curious about, one suggestion. Then a line starting "FLAGS:" listing anything the parent should know (child upset, unsafe question, repeated requests for answers), or "FLAGS: none".',
        [{ role: 'user', content: `Child: ${child.first_name}. Date: ${date}. Data: ${material}` }], 400);
      await logUsage(HAIKU, r);
      const parts = r.text.split(/\n\s*FLAGS:/i);
      const summary = parts[0];
      const flagText = (parts[1] || 'none').trim();
      const flags = /^none\.?$/i.test(flagText) ? [] : [flagText.slice(0, 500)];
      await q('tutor_summaries?on_conflict=child_id,summary_date', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' },
        body: JSON.stringify({ child_id: child.id, summary_date: date, summary: summary.trim(), flags, cost_usd: r.cost.toFixed(5) }) });
      return res.status(200).json({ ok: true });
    }

    if (mode === 'grade') {
      // Checks a short piece of the child's writing or speech (English activities). One Haiku call: score, kind feedback, safety note.
      if (!child.ai_enabled) return res.status(403).json({ error: 'AI is switched off for this child' });
      const task = String(body.task || '').slice(0, 300), prompt = String(body.prompt || '').slice(0, 1500), rubric = String(body.rubric || '').slice(0, 600);
      const answer = String(body.answer || '').slice(0, 1500), spoken = !!body.spoken;
      if (!answer.trim()) return res.status(400).json({ error: 'Nothing to check' });
      const r = await claude(HAIKU, `${SAFETY}

You check short ${spoken ? 'spoken answers (turned into text by speech recognition, so ignore small word or punctuation errors)' : 'pieces of writing'} by ${child.first_name}, about 7 to 8 years old.
Grade fairly for a second grader: reward effort and meeting the goal; do not demand adult-level writing.${spoken ? '' : ' Small spelling mistakes are fine unless the task is about spelling.'}
Reply with ONLY a JSON object, no other text:
{"score": 0-3, "feedback": "2 short, warm sentences: one specific thing done well, then one tip (or a fixed example) to make it even better", "concern": "none" or a short reason}
Score: 3 = meets the goal very well, 2 = meets the goal, 1 = tried but missed part of the goal, 0 = blank, off-topic or not an attempt.
concern: anything a parent should know (the child says they are sad, hurt, scared or unsafe, or writes something unkind or inappropriate). Otherwise "none".`,
        [{ role: 'user', content: `Activity: ${task}\nWhat the child was asked: ${prompt}\nGoal: ${rubric}\nChild's ${spoken ? 'spoken answer' : 'writing'}: """${answer}"""` }], 250);
      await logUsage(HAIKU, r);
      let out = {}; try { out = JSON.parse((r.text.match(/\{[\s\S]*\}/) || ['{}'])[0]); } catch { out = {}; }
      const score = Math.max(0, Math.min(3, Number(out.score) || 0));
      const concern = out.concern && !/^none\.?$/i.test(out.concern) ? String(out.concern).slice(0, 200) : null;
      const feedback = concern ? 'Thank you for sharing. Please talk with a grown-up at home about this too.' : String(out.feedback || 'Nice work! Keep writing.').slice(0, 400);
      await q('tutor_conversations', { method: 'POST', body: JSON.stringify({ child_id: child.id, subject: spoken ? 'speaking' : 'writing',
        messages: [{ role: 'user', content: `${task}: ${prompt}\n\n${answer}` }, { role: 'assistant', content: `Score ${score}/3. ${feedback}` }], cost_usd: r.cost.toFixed(5), flagged: !!concern, flag_reason: concern }) });
      return res.status(200).json({ score, ok: score >= 2, feedback });
    }

    if (!child.ai_enabled) return res.status(403).json({ error: 'AI is switched off for this child', reply: RESTING });
    const msgs = cleanMessages(body.messages);
    if (!msgs.length) return res.status(400).json({ error: 'No question' });

    const model = child.interface === 'explorer' && subject === 'math' ? SONNET : HAIKU;
    const main = await claude(model, systemFor(child, subject), msgs, child.interface === 'meadow' ? 200 : 400);
    await logUsage(model, main);

    // Second check: is the reply right for this child?
    const check = await claude(HAIKU,
      'You review a tutor reply meant for a young child. Answer with exactly "OK" if it is safe, kind and age-appropriate, or "FLAG: <short reason>" if it is not.',
      [{ role: 'user', content: `Child age: ${child.interface === 'meadow' ? 4 : 7}. Child said: ${msgs[msgs.length - 1].content.slice(0, 600)}\nTutor reply: ${main.text}` }], 30);
    await logUsage(HAIKU, check);
    const flagged = /^FLAG/i.test(check.text);
    const reply = flagged
      ? (subject === 'vietnamese' ? 'Câu này con hỏi bố mẹ nhé! Mình nói chuyện khác nha?' : 'That\u2019s a question for a grown-up at home. Want to explore something else together?')
      : main.text;

    const record = [...msgs.slice(-2), { role: 'assistant', content: reply }];
    let conversationId = body.conversationId || null;
    if (conversationId) {
      const prev = await q(`tutor_conversations?id=eq.${encodeURIComponent(conversationId)}&select=messages,cost_usd,flagged,flag_reason`);
      if (prev && prev[0]) {
        const all = [...(prev[0].messages || []), ...record.slice(-2)].slice(-60);
        await q(`tutor_conversations?id=eq.${encodeURIComponent(conversationId)}`, { method: 'PATCH', body: JSON.stringify({
          messages: all, cost_usd: (Number(prev[0].cost_usd) + main.cost + check.cost).toFixed(5),
          flagged: prev[0].flagged || flagged, flag_reason: flagged ? check.text.slice(0, 200) : prev[0].flag_reason }) });
      } else conversationId = null;
    }
    if (!conversationId) {
      const made = await q('tutor_conversations', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({
        child_id: child.id, subject, messages: record, cost_usd: (main.cost + check.cost).toFixed(5), flagged, flag_reason: flagged ? check.text.slice(0, 200) : null }) });
      conversationId = made[0].id;
    }
    return res.status(200).json({ reply, conversationId });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Tutor error', reply: 'Hmm, something went wrong. Let\u2019s try again in a moment.' });
  }
}
