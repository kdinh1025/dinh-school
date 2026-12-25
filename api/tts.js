// Dinh School natural voice (Vercel function).
// Turns a sentence into speech with ElevenLabs (voice "Josh - Teacher for Kids"), saves the clip privately in the
// family's own storage folder, and plays the saved copy from then on, so each sentence is only ever paid for once.
// Holds the ElevenLabs key (ELEVENLABS_API_KEY env var) on the server; checks the parent's login; enforces a monthly
// character limit (TTS_MONTHLY_CHARS, default 15000) so Dinh School never uses up the family's other ElevenLabs credits.
import crypto from 'node:crypto';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://bwkmdrxypsizbmscdlta.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_1P7n0sB-Ak1B0jlApU7HjA_NMpdRhOX';
const VOICE = 'nzFihrBIvB34imQBuxub';          // Josh - Teacher for Kids
const MODEL = 'eleven_flash_v2_5';
// very short lines ("Oops! Try again.") can end with a stray hum on the fast model; the steadier model makes those
const SHORT_MODEL = 'eleven_multilingual_v2', SHORT = 40;
const modelFor = t => t.length < SHORT ? SHORT_MODEL : MODEL;
const SETTINGS = { stability: 0.55, similarity_boost: 0.75, speed: 0.95 };   // a touch slower than normal for a young listener
const CAP = Number(process.env.TTS_MONTHLY_CHARS) || 15000;
const MAX_LEN = 400;
// the key as saved in Vercel (the parent named it "elevenlab"; the standard name works too)
const EL_KEY = () => process.env.ELEVENLABS_API_KEY || process.env.elevenlab || process.env.ELEVENLAB || '';

const sb = (token, path, opts = {}) => fetch(`${SUPABASE_URL}${path}`, { ...opts, headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + token, ...(opts.headers || {}) } });
const monthKey = () => new Date().toISOString().slice(0, 7);

export default async function handler(req, res) {
  try {
    const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    if (!token) return res.status(401).json({ error: 'Please sign in' });
    const fam = await sb(token, '/rest/v1/families?select=id&limit=1');
    const famRows = fam.ok ? await fam.json() : [];
    if (!famRows.length) return res.status(401).json({ error: 'Please sign in' });
    const familyId = famRows[0].id, month = monthKey();

    const usageRow = async () => { const r = await sb(token, `/rest/v1/tts_usage?family_id=eq.${familyId}&month=eq.${month}&select=chars,clips`); const j = r.ok ? await r.json() : []; return j[0] || { chars: 0, clips: 0 }; };

    if (req.query.usage) {   // for the Parent Center meter
      const u = await usageRow();
      return res.status(200).json({ enabled: !!EL_KEY(), chars: u.chars, clips: u.clips, cap: CAP, month });
    }

    const text = String(req.query.t || '').replace(/\s+/g, ' ').trim();
    if (!text) return res.status(400).json({ error: 'Nothing to say' });
    if (text.length > MAX_LEN) return res.status(413).json({ error: 'Too long' });

    const hash = crypto.createHash('sha256').update(JSON.stringify([VOICE, modelFor(text), SETTINGS, text])).digest('hex').slice(0, 40);
    const path = `${familyId}/${hash}.mp3`;
    const send = (buf, how) => { res.setHeader('Content-Type', 'audio/mpeg'); res.setHeader('Cache-Control', 'private, max-age=31536000, immutable'); res.setHeader('X-Voice', how); return res.status(200).send(buf); };

    // 1) already made? play the saved copy (free)
    const saved = await sb(token, `/storage/v1/object/authenticated/tts/${path}`);
    if (saved.ok) return send(Buffer.from(await saved.arrayBuffer()), 'saved');

    // 2) make it once with ElevenLabs, within the monthly limit
    if (!EL_KEY()) return res.status(503).json({ error: 'The ElevenLabs key has not been added in Vercel yet.' });
    const u = await usageRow();
    if (u.chars + text.length > CAP) return res.status(429).json({ error: 'This month\u2019s natural voice limit is used up.' });
    const el = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}?output_format=mp3_44100_64`, {
      method: 'POST',
      headers: { 'xi-api-key': EL_KEY(), 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
      body: JSON.stringify({ text, model_id: modelFor(text), voice_settings: SETTINGS })
    });
    if (!el.ok) { const msg = await el.text().catch(() => ''); return res.status(502).json({ error: 'ElevenLabs ' + el.status, detail: msg.slice(0, 200) }); }
    const audio = Buffer.from(await el.arrayBuffer());

    // save it for next time, and count it
    await sb(token, `/storage/v1/object/tts/${path}`, { method: 'POST', headers: { 'Content-Type': 'audio/mpeg', 'x-upsert': 'false' }, body: audio }).catch(() => {});
    await sb(token, '/rest/v1/tts_usage?on_conflict=family_id,month', { method: 'POST', headers: { 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify({ family_id: familyId, month, chars: u.chars + text.length, clips: u.clips + 1 }) }).catch(() => {});
    return send(audio, 'new');
  } catch (e) {
    return res.status(500).json({ error: 'Voice error' });
  }
}
