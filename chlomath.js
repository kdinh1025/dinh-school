// Chloe's math: same idea as Aden's (topics -> small steps -> tip card -> 5-minute round -> levels),
// built for a 4-5 year old: every question is spoken aloud and answered by tapping.
// Mental-math path: number line -> fingers -> counting on -> make 5 / make 10 -> doubles -> within 20.
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
const pick = a => a[Math.floor(Math.random() * a.length)];

const THINGS = [
  ['🍎', 'apple', 'apples'], ['⭐', 'star', 'stars'], ['🐟', 'fish', 'fish'], ['🌸', 'flower', 'flowers'],
  ['🚗', 'car', 'cars'], ['🐥', 'chick', 'chicks'], ['🎈', 'balloon', 'balloons'], ['🍓', 'strawberry', 'strawberries'],
  ['🦋', 'butterfly', 'butterflies'], ['🐞', 'ladybug', 'ladybugs'], ['🧁', 'cupcake', 'cupcakes'], ['🐢', 'turtle', 'turtles'],
];
const thing = () => pick(THINGS);
const nm = (t, n) => (n === 1 ? t[1] : t[2]);

/* ---------- pictures ---------- */
const row = (e, n, cls = '') => `<div class="cm-row ${cls}">${Array.from({ length: n }, () => `<span>${e}</span>`).join('')}</div>`;
const DICE = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
export const dice = n => `<div class="cm-dice">${Array.from({ length: 9 }, (_, i) => `<i class="${DICE[n].includes(i) ? 'on' : ''}"></i>`).join('')}</div>`;
const frame = (filled, size = 10, cross = 0) => `<div class="cm-frame s${size}">${Array.from({ length: size }, (_, i) => `<i class="${i < filled ? (i >= filled - cross ? 'on x' : 'on') : ''}"></i>`).join('')}</div>`;
const frames = n => frame(Math.min(n, 10)) + (n > 10 ? frame(n - 10) : '');
const seqLine = (nums, gap) => `<div class="cm-line">${nums.map((x, i) => i === gap ? '<b class="gap">?</b>' : `<b>${x}</b>`).join('')}</div>`;
const tens = (t, o) => `<div class="cm-blocks">${Array.from({ length: t }, () => '<div class="rod">' + '<i></i>'.repeat(10) + '</div>').join('')}<div class="ones">${'<i></i>'.repeat(o)}</div></div>`;
const big = s => `<div class="cm-big">${s}</div>`;

// A hand with n fingers up (0-5), thumb last to go up. flip mirrors it (left hand).
export function hand(n, flip = false) {
  const f = [[24, 60, -34], [37, 18, -8], [51, 12, 0], [65, 18, 8], [78, 32, 16]];
  const up = [[], [1], [1, 2], [1, 2, 3], [1, 2, 3, 4], [0, 1, 2, 3, 4]][n] || [];
  const fingers = f.map(([x, y, r], i) => {
    const isUp = up.includes(i), h = isUp ? (i === 0 ? 34 : 52) : 14, yy = isUp ? y : 62;
    return `<rect x="${x - 7}" y="${yy}" width="14" height="${h}" rx="7" transform="rotate(${r} ${x} 76)" fill="#ffd6b0" stroke="#c98b5e" stroke-width="2.5"/>`;
  }).join('');
  return `<svg class="cm-hand" viewBox="0 0 100 130"${flip ? ' style="transform:scaleX(-1)"' : ''} aria-hidden="true">${fingers}<rect x="24" y="62" width="58" height="58" rx="22" fill="#ffd6b0" stroke="#c98b5e" stroke-width="2.5"/></svg>`;
}
const hands = n => `<div class="cm-hands">${n > 5 ? hand(5, true) + hand(n - 5) : hand(n)}</div>`;

// Number line 0..max with optional frog start and hops (+ forward, - back).
export function numberLine(max, { from = null, hops = 0, hide = [], mark = null } = {}) {
  const W = 40 + max * 52, x = i => 20 + i * 52;
  let s = `<svg class="cm-nl" viewBox="0 0 ${W} 130" aria-hidden="true"><line x1="6" y1="90" x2="${W - 6}" y2="90" stroke="#2b1d00" stroke-width="4" stroke-linecap="round"/>`;
  for (let i = 0; i <= max; i++) {
    s += `<line x1="${x(i)}" y1="80" x2="${x(i)}" y2="100" stroke="#2b1d00" stroke-width="4"/>`;
    s += `<text x="${x(i)}" y="124" text-anchor="middle" font-size="22" font-weight="700" fill="${hide.includes(i) ? '#c77d00' : '#2b1d00'}">${hide.includes(i) ? '?' : i}</text>`;
  }
  if (from !== null && hops) {
    const dir = Math.sign(hops), col = dir > 0 ? '#ff5d8f' : '#3a86ff';
    for (let k = 0; k < Math.abs(hops); k++) {
      const a = x(from + dir * k), b = x(from + dir * (k + 1)), m = (a + b) / 2;
      s += `<path d="M${a} 78 Q${m} 28 ${b} 78" fill="none" stroke="${col}" stroke-width="4" stroke-dasharray="6 5"/><text x="${m}" y="42" text-anchor="middle" font-size="16" font-weight="700" fill="${col}">${k + 1}</text>`;
    }
  }
  if (from !== null) s += `<text x="${x(from)}" y="78" text-anchor="middle" font-size="34">🐸</text>`;
  if (mark !== null) s += `<circle cx="${x(mark)}" cy="90" r="11" fill="#ffcf3f" stroke="#2b1d00" stroke-width="3"/>`;
  return s + '</svg>';
}

/* ---------- answer buttons ---------- */
const N = v => ({ v: String(v), html: String(v), say: String(v) });
const numOpts = (ans, lo, hi, k = 3) => {
  const set = new Set([ans]);
  for (const x of shuffle([ans - 1, ans + 1, ans - 2, ans + 2].filter(x => x >= lo && x <= hi))) if (set.size < k) set.add(x);
  while (set.size < k) set.add(R(lo, hi));
  return [...set].sort((a, b) => a - b).map(N);
};
const groupOpt = (e, n) => ({ v: String(n), html: `<div class="cm-grp">${row(e, n)}</div>`, say: String(n), wide: true });

/* ---------- topics ---------- */
export const TOPICS = [
  { id: 'line', name: 'Number line', icon: '📏', color: '#ffd166' },
  { id: 'fingers', name: 'Fingers', icon: '🖐️', color: '#ffadd2' },
  { id: 'count', name: 'Counting', icon: '🍎', color: '#a7e8a1' },
  { id: 'add', name: 'Adding', icon: '➕', color: '#9fd8ff' },
  { id: 'sub', name: 'Taking away', icon: '➖', color: '#cdb4ff' },
  { id: 'sense', name: 'Number sense', icon: '⚖️', color: '#ffc8a2' },
];

const G = [];
// target = Genius score for one 5-minute round (Master 70%, Challenger 40%). The parent can change it.
const add = (seq, id, cat, grade, name, icon, target, trick, make) => G.push({ seq, id, cat, grade, name, icon, target, trick, make });
const T = (title, say, pic) => ({ title, say, pic });

/* Number line */
add(1, 'C.NU.NL.01', 'line', 'Pre-K', 'Find it on the line', '📍', 30,
  T('Numbers live on a line', 'Numbers live on a line, like houses on a street. Small numbers are at the start. Big numbers are at the end. Tap the number I say!', numberLine(10, { mark: 4 })),
  () => { const n = R(0, 10); return { say: `Tap ${n} on the number line.`, show: '', line: true, opts: Array.from({ length: 11 }, (_, i) => N(i)), answer: String(n), yes: `Yes! That's ${n}!` }; });
add(2, 'C.NU.NL.02', 'line', 'Pre-K', 'What comes next?', '➡️', 30,
  T('One more, one step', 'On the number line, the next number is one step to the right. It is always one more!', numberLine(6, { from: 2, hops: 1 })),
  () => { const s = R(0, 7); return { say: `${s}, ${s + 1}, ${s + 2}... what comes next?`, show: seqLine([s, s + 1, s + 2, s + 3], 3), opts: numOpts(s + 3, 0, 10), answer: String(s + 3), yes: `Yes! ${s + 3} comes next!` }; });
add(9, 'C.NU.NL.03', 'line', 'K', 'Frog hops forward', '🐸', 20,
  T('Hop to add', 'Put the frog on the first number. Hop forward one step for each one you add. Where does the frog land? That is the answer!', numberLine(6, { from: 2, hops: 3 })),
  () => { const a = R(0, 7), b = R(1, Math.min(3, 10 - a)); return { say: `The frog is on ${a}. It hops ${b} ${b === 1 ? 'time' : 'times'}. Where does it land?`, show: numberLine(10, { from: a, hops: b, hide: [a + b] }), opts: numOpts(a + b, 0, 10), answer: String(a + b), yes: `Yes! ${a} plus ${b} is ${a + b}!` }; });
add(11, 'C.NU.NL.04', 'line', 'K', 'Count back', '🚀', 25,
  T('Count back like a rocket', 'Counting back goes the other way on the number line. Each step is one less. 5, 4, 3, 2, 1, blast off!', numberLine(6, { from: 5, hops: -1 })),
  () => { const s = R(3, 10); return { say: `${s}, ${s - 1}, ${s - 2}... what comes next?`, show: seqLine([s, s - 1, s - 2, s - 3], 3), opts: numOpts(s - 3, 0, 10), answer: String(s - 3), yes: `Yes! ${s - 3}! Blast off!` }; });
add(14, 'C.NU.NL.05', 'line', 'K', 'Frog hops back', '🔙', 20,
  T('Hop back to take away', 'Put the frog on the big number. Hop back one step for each one you take away. Where does it land?', numberLine(6, { from: 5, hops: -2 })),
  () => { const a = R(3, 10), b = R(1, Math.min(3, a)); return { say: `The frog is on ${a}. It hops back ${b}. Where does it land?`, show: numberLine(10, { from: a, hops: -b, hide: [a - b] }), opts: numOpts(a - b, 0, 10), answer: String(a - b), yes: `Yes! ${a} take away ${b} is ${a - b}!` }; });
add(23, 'C.NU.NL.06', 'line', 'G1', 'Count by 10s', '💯', 25,
  T('Big jumps of ten', 'Instead of little steps, take big jumps of ten. 10, 20, 30, 40. Just like 1, 2, 3, 4 with a zero!', seqLine([10, 20, 30, 40], 3)),
  () => { const s = R(1, 6) * 10; return { say: `Count by tens! ${s}, ${s + 10}, ${s + 20}... what comes next?`, show: seqLine([s, s + 10, s + 20, s + 30], 3), opts: [s + 21, s + 30, s + 40].map(N), answer: String(s + 30), yes: `Yes! ${s + 30}!` }; });

/* Fingers */
add(3, 'C.NU.FG.01', 'fingers', 'Pre-K', 'Fingers to 5', '✋', 30,
  T('Your hand is a counter', 'Hold up your hand! Each finger is one. A whole hand is five. Look at the fingers and tell me how many, fast!', hands(3)),
  () => { const n = R(1, 5); return { say: 'How many fingers are up?', show: hands(n), opts: numOpts(n, 1, 5), answer: String(n), yes: `Yes! ${n} ${n === 1 ? 'finger' : 'fingers'}!` }; });
add(5, 'C.NU.FG.02', 'fingers', 'Pre-K', 'Fingers to 10', '🙌', 25,
  T('Five and some more', 'One whole hand is five. Do not count it! Say five, then count on the other hand: six, seven, eight.', hands(8)),
  () => { const n = R(5, 10); return { say: 'How many fingers? A whole hand is five!', show: hands(n), opts: numOpts(n, 4, 10), answer: String(n), yes: `Yes! 5 and ${n - 5} is ${n}!` }; });
add(7, 'C.NU.FG.03', 'fingers', 'Pre-K', 'Add with fingers', '🤲', 20,
  T('Put them together', 'Show some fingers on one hand. Show some on the other hand. Now count all the fingers together. That is adding!', `<div class="cm-sum">${hand(2, true)}<b>+</b>${hand(1)}</div>`),
  () => { const a = R(1, 4), b = R(1, 5 - a); return { say: `${a} ${a === 1 ? 'finger' : 'fingers'} and ${b} more. How many in all?`, show: `<div class="cm-sum">${hand(a, true)}<b>+</b>${hand(b)}</div>`, opts: numOpts(a + b, 1, 6), answer: String(a + b), yes: `Yes! ${a} and ${b} make ${a + b}!` }; });
add(12, 'C.NU.FG.04', 'fingers', 'K', 'Make 5', '⭐', 25,
  T('Friends of five', 'A whole hand is five. Look at the fingers that are down. Those are the ones you need to make five!', hands(3)),
  () => { const n = R(1, 4); return { say: `${n} ${n === 1 ? 'finger is' : 'fingers are'} up. How many more to make 5?`, show: hands(n) + frame(n, 5), opts: numOpts(5 - n, 1, 5), answer: String(5 - n), yes: `Yes! ${n} and ${5 - n} make 5!` }; });
add(13, 'C.NU.FG.05', 'fingers', 'K', 'Take away fingers', '👇', 20,
  T('Fold them down', 'Show the big number on your fingers. Fold down the ones you take away. Count the fingers still up!', `<div class="cm-sum">${hand(5)}<b>→</b>${hand(3)}</div>`),
  () => { const a = R(2, 5), b = R(1, a - 1); return { say: `${a} fingers up. Fold down ${b}. How many are still up?`, show: `<div class="cm-sum">${hand(a)}<b>−${b}</b><div class="cm-q-hand">?</div></div>`, opts: numOpts(a - b, 0, 5), answer: String(a - b), yes: `Yes! ${a} take away ${b} is ${a - b}!` }; });
add(17, 'C.NU.FG.06', 'fingers', 'K', 'Make 10', '🔟', 20,
  T('Friends of ten', 'Two hands make ten. Look at the fingers that are down. Those are the ones you need to make ten! 7 needs 3. 6 needs 4.', hands(7)),
  () => { const n = R(1, 9); return { say: `${n} ${n === 1 ? 'finger is' : 'fingers are'} up. How many more to make 10?`, show: hands(n) + frame(n), opts: numOpts(10 - n, 1, 9), answer: String(10 - n), yes: `Yes! ${n} and ${10 - n} make 10!` }; });
add(19, 'C.NU.FG.07', 'fingers', 'G1', 'Doubles', '👯', 20,
  T('Mirror hands', 'Doubles are the same number twice, like your two hands in a mirror. 2 and 2 is 4. 3 and 3 is 6. 5 and 5 is 10!', `<div class="cm-sum">${hand(3, true)}<b>+</b>${hand(3)}</div>`),
  () => { const a = R(1, 5); return { say: `Double ${a}! ${a} and ${a} is how many?`, show: `<div class="cm-sum">${hand(a, true)}<b>+</b>${hand(a)}</div>`, opts: numOpts(a * 2, 2, 10), answer: String(a * 2), yes: `Yes! Double ${a} is ${a * 2}!` }; });

/* Counting */
add(4, 'C.NU.CT.01', 'count', 'Pre-K', 'Count to 5', '🍓', 25,
  T('Touch and count', 'Touch each one and say one number. Do not skip any, and do not count one twice. The last number you say is how many!', row('🍎', 4)),
  () => { const n = R(1, 5), t = thing(); return { say: `How many ${t[2]}? Count them!`, show: row(t[0], n, 'count'), opts: numOpts(n, 1, 5), answer: String(n), yes: `Yes! ${n} ${nm(t, n)}!`, countHint: true }; });
add(6, 'C.NU.PK.01', 'count', 'Pre-K', 'Count to 10', '🐞', 20,
  T('Touch and count', 'Tap each one as you count, so you do not count it twice. The last number you say is how many!', row('🐞', 7)),
  () => { const n = R(5, 10), t = thing(); return { say: `How many ${t[2]}? Count them!`, show: row(t[0], n, 'count'), opts: numOpts(n, 3, 10), answer: String(n), yes: `Yes! ${n} ${nm(t, n)}!`, countHint: true }; });
add(10, 'C.NU.CT.02', 'count', 'Pre-K', 'Dice dots', '🎲', 30,
  T('See it, say it', 'Dice dots make shapes. Four is a square. Five is a square with one in the middle. Say the number without counting!', dice(5)),
  () => { const n = R(1, 6); return { say: 'How many dots? Look fast, no counting!', show: dice(n), opts: numOpts(n, 1, 6), answer: String(n), yes: `Yes! ${n} dots!` }; });
add(22, 'C.NU.CT.03', 'count', 'K', 'Count to 20', '🧮', 20,
  T('Ten and some more', 'A full frame is ten. Do not count it! Say ten, then count on: eleven, twelve, thirteen.', frames(13)),
  () => { const n = R(10, 20); return { say: 'How many dots? A full frame is 10.', show: frames(n), opts: numOpts(n, 8, 20), answer: String(n), yes: `Yes! ${n}! Ten and ${n - 10} more.` }; });
add(24, 'C.NU.CT.04', 'count', 'G1', 'Tens and ones', '🧱', 15,
  T('Count the sticks by ten', 'Each tall stick is ten. Count the sticks by tens: 10, 20. Then count the little blocks: 21, 22, 23!', tens(2, 3)),
  () => { const t = R(1, 4), o = R(0, 9), n = t * 10 + o; return { say: 'Each tall stick is 10. How many blocks in all?', show: tens(t, o), opts: numOpts(n, 10, 49), answer: String(n), yes: `Yes! ${t} ${t === 1 ? 'ten' : 'tens'} and ${o} ${o === 1 ? 'one' : 'ones'} is ${n}!` }; });

/* Adding (mental) */
add(15, 'C.NU.AD.01', 'add', 'K', 'Count on', '🧠', 20,
  T('Keep the big number in your head', 'Put the big number in your head. Then count on with your fingers. 5 plus 2: say 5... then 6, 7. The answer is 7!', `<div class="cm-eq">5 + 2</div>${numberLine(8, { from: 5, hops: 2 })}`),
  () => { const a = R(3, 8), b = R(1, Math.min(3, 10 - a)); return { say: `What is ${a} plus ${b}? Say ${a}, then count on ${b}.`, show: `<div class="cm-eq">${a} + ${b} = <b class="gap">?</b></div>${hand(b)}`, opts: numOpts(a + b, 1, 10), answer: String(a + b), yes: `Yes! ${a}... ${Array.from({ length: b }, (_, i) => a + i + 1).join(', ')}! ${a} plus ${b} is ${a + b}!` }; });
add(18, 'C.NU.AD.02', 'add', 'K', 'Add with pictures', '🐥', 20,
  T('Join the groups', 'Two groups come together. Start with the bigger group and count on the little group.', `<div class="cm-sum">${row('🐥', 3)}<b>+</b>${row('🐥', 2)}</div>`),
  () => { const t = thing(), a = R(1, 6), b = R(1, Math.min(4, 10 - a)); return { say: `${a} ${nm(t, a)} and ${b} more. How many ${t[2]} now?`, show: `<div class="cm-sum">${row(t[0], a)}<b>+</b>${row(t[0], b)}</div>`, opts: numOpts(a + b, 1, 10), answer: String(a + b), yes: `Yes! ${a} and ${b} make ${a + b}!` }; });
add(20, 'C.NU.AD.03', 'add', 'G1', 'Add to 10', '🌈', 20,
  T('Start with the bigger number', 'Always start with the bigger number. 2 plus 6 is the same as 6 plus 2. Say 6, then count on: 7, 8!', '<div class="cm-eq">2 + 6 = 6 + 2</div>'),
  () => { const a = R(1, 8), b = R(1, 10 - a); return { say: `What is ${a} plus ${b}?`, show: `<div class="cm-eq">${a} + ${b} = <b class="gap">?</b></div>`, opts: numOpts(a + b, 2, 10), answer: String(a + b), yes: `Yes! ${a} plus ${b} is ${a + b}!` }; });
add(25, 'C.NU.AD.04', 'add', 'G1', '10 and more', '🔟', 25,
  T('Ten is easy', 'Ten plus a number is easy! 10 plus 4 is 14. Ten and four, fourteen!', `<div class="cm-eq">10 + 4 = 14</div>${frames(14)}`),
  () => { const b = R(1, 9); return { say: `What is 10 plus ${b}?`, show: `<div class="cm-eq">10 + ${b} = <b class="gap">?</b></div>${frames(10 + b)}`, opts: [b, 10 + b, b < 9 ? 11 + b : 9 + b].sort((x, y) => x - y).map(N), answer: String(10 + b), yes: `Yes! 10 plus ${b} is ${10 + b}!` }; });
add(26, 'C.NU.AD.05', 'add', 'G1', 'Make 10 to add', '🧩', 15,
  T('Fill the ten first', 'Singapore math trick! 8 plus 5: 8 needs 2 to make 10. Take 2 from the 5, and 3 are left. 10 and 3 is 13!', `<div class="cm-eq">8 + 5 → 10 + 3</div>${frame(10)}${frame(3)}`),
  () => { const a = R(6, 9), b = R(11 - a, 9); return { say: `What is ${a} plus ${b}? Fill the ten first!`, show: `<div class="cm-eq">${a} + ${b} = <b class="gap">?</b></div>${frame(a)}`, opts: numOpts(a + b, 10, 18), answer: String(a + b), yes: `Yes! ${a} needs ${10 - a} to make 10, then ${b - (10 - a)} more. ${a + b}!` }; });

/* Taking away */
add(16, 'C.NU.SB.01', 'sub', 'K', 'Take away pictures', '🎈', 20,
  T('Some go away', 'Some fly away! Cover the ones that leave and count the ones that stay.', '<div class="cm-row"><span>🎈</span><span>🎈</span><span class="gone">🎈</span></div>'),
  () => { const t = thing(), n = R(3, 8), k = R(1, n - 1); return { say: `There were ${n} ${t[2]}. ${k} went away. How many are left?`, show: `<div class="cm-row">${Array.from({ length: n }, (_, i) => `<span class="${i >= n - k ? 'gone' : ''}">${t[0]}</span>`).join('')}</div>`, opts: numOpts(n - k, 0, 9), answer: String(n - k), yes: `Yes! ${n} take away ${k} is ${n - k}!` }; });
add(21, 'C.NU.SB.02', 'sub', 'G1', 'Take away to 10', '🍪', 20,
  T('Count back in your head', 'Say the big number. Count back the small number on your fingers. 8 take away 3: 8... 7, 6, 5. The answer is 5!', `<div class="cm-eq">8 − 3</div>${numberLine(8, { from: 8, hops: -3 })}`),
  () => { const a = R(3, 10), b = R(1, a - 1); return { say: `What is ${a} take away ${b}?`, show: `<div class="cm-eq">${a} − ${b} = <b class="gap">?</b></div>${frame(a, 10, b)}`, opts: numOpts(a - b, 0, 9), answer: String(a - b), yes: `Yes! ${a} take away ${b} is ${a - b}!` }; });
add(27, 'C.NU.SB.03', 'sub', 'G1', 'Take from 10', '✂️', 20,
  T('Use your ten friends', 'Ten take away a number? Use the friends of ten! 10 take away 7 is 3, because 7 and 3 make 10.', `<div class="cm-eq">10 − 7 = 3</div>${frame(10, 10, 7)}`),
  () => { const b = R(1, 9); return { say: `What is 10 take away ${b}?`, show: `<div class="cm-eq">10 − ${b} = <b class="gap">?</b></div>${frame(10, 10, b)}`, opts: numOpts(10 - b, 0, 9), answer: String(10 - b), yes: `Yes! ${b} and ${10 - b} make 10, so 10 take away ${b} is ${10 - b}!` }; });

/* Number sense */
add(8, 'C.NU.NS.01', 'sense', 'Pre-K', 'Which has more?', '⚖️', 30,
  T('More or fewer', 'Look at both groups. The group that looks bigger has more. If they look close, count them!', `<div class="cm-sum">${row('🍎', 5)}${row('🍎', 2)}</div>`),
  () => { const t = thing(), a = R(1, 8); let b = R(1, 8); while (b === a) b = R(1, 8); const fewer = Math.random() < 0.35, ans = fewer ? Math.min(a, b) : Math.max(a, b);
    return { say: fewer ? `Which group has fewer ${t[2]}?` : `Which group has more ${t[2]}?`, show: '', opts: [groupOpt(t[0], a), groupOpt(t[0], b)], answer: String(ans), yes: fewer ? 'Yes! That one has fewer!' : 'Yes! That one has more!' }; });
add(8.5, 'C.NU.NS.02', 'sense', 'Pre-K', 'Match the number', '🧷', 30,
  T('Number to group', 'Every number is a group. 3 means three things. Find the group that matches the number!', `<div class="cm-sum"><div class="cm-big">3</div>${row('⭐', 3)}</div>`),
  () => { const t = thing(), n = R(1, 7); let m = R(1, 7); while (m === n) m = R(1, 7); return { say: `Which group has ${n}?`, show: big(String(n)), opts: shuffle([groupOpt(t[0], n), groupOpt(t[0], m)]), answer: String(n), yes: `Yes! That's ${n}!` }; });
add(10.5, 'C.NU.NS.03', 'sense', 'Pre-K', 'Patterns', '🔁', 25,
  T('What repeats?', 'Patterns repeat, like a song. Apple, banana, apple, banana... Say it out loud to hear what comes next!', '<div class="cm-row pat"><span>🍎</span><span>🍌</span><span>🍎</span><span>🍌</span><span class="gap">?</span></div>'),
  () => { const [a, b, c] = shuffle(THINGS).slice(0, 3), unit = pick([[a, b], [a, a, b], [a, b, b], [a, b, c]]);
    const seq = Array.from({ length: unit.length * 2 + 1 }, (_, i) => unit[i % unit.length]), ans = seq[seq.length - 1];
    return { say: 'What comes next in the pattern?', show: `<div class="cm-row pat">${seq.slice(0, -1).map(t => `<span>${t[0]}</span>`).join('')}<span class="gap">?</span></div>`, opts: shuffle([a, b, c]).map(t => ({ v: t[1], html: t[0], say: t[1] })), answer: ans[1], yes: `Yes! The ${ans[1]} comes next!` }; });
add(13.5, 'C.NU.NS.04', 'sense', 'K', 'Bigger number', '🐘', 30,
  T('Further on the line is bigger', 'On the number line, the number further along is bigger. 8 is after 5, so 8 is bigger!', numberLine(10, { mark: 8 })),
  () => { const a = R(1, 20); let b = R(1, 20); while (b === a) b = R(1, 20); const small = Math.random() < 0.35, ans = small ? Math.min(a, b) : Math.max(a, b);
    return { say: small ? 'Which number is smaller?' : 'Which number is bigger?', show: big(small ? '🐭' : '🐘'), opts: [a, b].map(N), answer: String(ans), yes: `Yes! ${ans} is ${small ? 'smaller' : 'bigger'}!` }; });

G.sort((a, b) => a.seq - b.seq);
export const GAMES = G;
export const gameById = id => G.find(g => g.id === id);
export const courseOfC = cat => G.filter(g => g.cat === cat);
