// Math for Aden: courses (categories), small-step skills, question generators, checking, hints,
// and a trick card per skill (Singapore Math, Vedic Math, Mental Abacus, mental math).

const R = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
const pickOne = a => a[Math.floor(Math.random() * a.length)];
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const frac = (n, d) => { const g = gcd(n, d); return `${n / g}/${d / g}`; };
const parseAns = s => {
  s = String(s).trim().replace(/\s+/g, '').replace(/[−–]/g, '-').replace(/¢|cents?$/i, '').replace(/^\$/, '');
  if (/^-?\d+\/\d+$/.test(s)) { const [n, d] = s.split('/').map(Number); return d ? n / d : NaN; }
  if (/^-?\d*\.?\d+$/.test(s)) return Number(s);
  return NaN;
};
const parseTime = s => { const m = String(s).trim().match(/^(\d{1,2}):(\d{2})$/); return m ? Number(m[1]) * 60 + Number(m[2]) : NaN; };
const clock = mins => { let h = Math.floor(mins / 60) % 12; if (h === 0) h = 12; return `${h}:${String(mins % 60).padStart(2, '0')}`; };

// Soroban (abacus) picture for a whole number: one rod per digit, 1 heaven bead (5) and 4 earth beads (1 each).
export function abacusSVG(n) {
  const digits = String(n).split('').map(Number), w = 46, H = 196, bar = 54, bh = 16, gap = 18;
  const rods = digits.map((d, i) => {
    const x = 23 + i * w, up = d % 5, five = d >= 5;
    const heaven = `<rect x="${x - 17}" y="${five ? bar - 4 - bh - 2 : 8}" width="34" height="${bh + 2}" rx="9" fill="#ff7b54" stroke="#1d2b4f" stroke-width="2"/>`;
    const earth = [0, 1, 2, 3].map(k => { const y = k < up ? bar + 6 + k * gap : H - 8 - (4 - k) * gap; return `<rect x="${x - 17}" y="${y}" width="34" height="${bh}" rx="8" fill="#4ea8ff" stroke="#1d2b4f" stroke-width="2"/>`; }).join('');
    return `<line x1="${x}" y1="4" x2="${x}" y2="${H - 4}" stroke="#8d5524" stroke-width="4"/>${heaven}${earth}`;
  }).join('');
  const W = digits.length * w;
  return `<svg viewBox="0 0 ${W} ${H}" width="${Math.min(W * 1.5, 340)}" role="img" aria-label="Abacus picture"><rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="8" fill="#fff6dc" stroke="#8d5524" stroke-width="3"/>${rods}<rect x="2" y="${bar - 4}" width="${W - 4}" height="7" fill="#8d5524"/></svg>`;
}

export const CATEGORIES = [
  { id: 'add', name: 'Addition', symbol: '+', color: '#ff7b54' },
  { id: 'sub', name: 'Subtraction', symbol: '−', color: '#4ea8ff' },
  { id: 'mul', name: 'Multiplication', symbol: '×', color: '#2ec4b6' },
  { id: 'div', name: 'Division', symbol: '÷', color: '#7b61ff' },
  { id: 'trick', name: 'Speed tricks', symbol: '⚡', color: '#ffb703' },
  { id: 'abacus', name: 'Mental abacus', symbol: '🧮', color: '#8d5524' },
  { id: 'place', name: 'Place value & rounding', symbol: '123', color: '#f15bb5' },
  { id: 'frac', name: 'Fractions', symbol: '½', color: '#ff9f1c' },
  { id: 'dec', name: 'Decimals', symbol: '0.5', color: '#43aa8b' },
  { id: 'alg', name: 'Equations & order', symbol: 'x', color: '#e63946' },
  { id: 'neg', name: 'Negative numbers', symbol: '−3', color: '#3a86ff' },
  { id: 'geo', name: 'Area & perimeter', symbol: '▭', color: '#80b918' },
  { id: 'money', name: 'Money & time', symbol: '¢', color: '#fb8500' },
  { id: 'word', name: 'Word problems', symbol: '?', color: '#9b5de5' }
];

// Helpers that build skills for one times table or one division table.
const shuffleAB = (a, b) => (Math.random() < 0.5 ? [a, b] : [b, a]);
function table(ns, lo = 0, hi = 10) {
  return () => { const n = pickOne(ns), k = R(lo, hi), [a, b] = shuffleAB(n, k); return { text: `${a} × ${b}`, answer: a * b,
    hints: [`${a} × ${b} means ${b} groups of ${a}.`, `Trick: ${trickHint(n, k)}`, k > 1 && n > 1 ? `${n} × ${k - 1} = ${n * (k - 1)}. Add one more ${n}.` : `Remember: × 0 is 0 and × 1 stays the same.`] }; };
}
function trickHint(n, k) {
  switch (n) {
    case 0: return 'anything times 0 is 0.';
    case 1: return 'anything times 1 stays the same.';
    case 2: return `double ${k}: ${k} + ${k}.`;
    case 3: return `double ${k} (${2 * k}), then add one more ${k}.`;
    case 4: return `double ${k} (${2 * k}), then double again.`;
    case 5: return `${k} × 10 = ${k * 10}, then take half.`;
    case 6: return `${k} × 5 = ${k * 5}, then add one more ${k}.`;
    case 7: return `${k} × 5 = ${k * 5}, plus ${k} × 2 = ${k * 2}.`;
    case 8: return `double ${k} three times: ${2 * k}, ${4 * k}, …`;
    case 9: return `${k} × 10 = ${k * 10}, then take away one ${k}.`;
    case 10: return `put a 0 on the end of ${k}.`;
    case 11: return k < 10 ? `write ${k} twice.` : `${k} × 10 = ${k * 10}, plus one more ${k}.`;
    default: return `count by ${n}s.`;
  }
}
function divTable(ns) {
  return () => { const n = pickOne(ns), q = R(1, 10), a = n * q; return { text: `${a} ÷ ${n}`, answer: q,
    hints: [`Think multiplication: ${n} × ? = ${a}.`, `Count by ${n}s until you reach ${a}.`, `${n} × ${q - 1} = ${n * (q - 1)}. One more ${n}?`] }; };
}

const T = (method, title, steps, example) => ({ method, title, steps, example });

const LIST = [
  /* ---------------- Addition course ---------------- */
  { id: 'A.MA.1.10', cat: 'add', grade: '1', name: 'Count on: +1, +2, +3',
    trick: T('Mental math', 'Start big, count on', ['Start with the bigger number in your head.', 'Count on the small number: 1, 2, 3.', 'Never start counting from 1!'], '8 + 3 → start at 8: 9, 10, 11'),
    make() { const a = R(3, 17), b = R(1, 3), [x, y] = shuffleAB(a, b); return { text: `${x} + ${y}`, answer: a + b, hints: [`Start at ${a}.`, `Count on ${b}.`, `${a} + ${b - 1} = ${a + b - 1}. One more?`] }; } },
  { id: 'A.MA.1.11', cat: 'add', grade: '1', name: 'Doubles',
    trick: T('Mental math', 'Doubles are your anchors', ['Learn doubles by heart: 6 + 6, 7 + 7, 8 + 8…', 'They help with lots of other sums.'], '7 + 7 = 14'),
    make() { const a = R(1, 15); return { text: `${a} + ${a}`, answer: 2 * a, hints: [`Double ${a}.`, `${a} + ${a}: count by ${a} twice.`, `Split it: ${Math.floor(a / 10) * 10 ? `${Math.floor(a / 10) * 10} + ${Math.floor(a / 10) * 10} and ${a % 10} + ${a % 10}` : `${a} and ${a} more`}.`] }; } },
  { id: 'A.MA.1.12', cat: 'add', grade: '1', name: 'Near doubles',
    trick: T('Mental math', 'Double, then one more', ['If the numbers are next-door neighbours, double the smaller one.', 'Then add 1.'], '6 + 7 = 6 + 6 + 1 = 13'),
    make() { const a = R(2, 12), [x, y] = shuffleAB(a, a + 1); return { text: `${x} + ${y}`, answer: 2 * a + 1, hints: [`These are neighbours: ${a} and ${a + 1}.`, `Double ${a} = ${2 * a}.`, `${2 * a} + 1 = ?`] }; } },
  { id: 'A.MA.1.13', cat: 'add', grade: '1', name: 'Make 10 (number bonds)',
    trick: T('Singapore Math', 'Number bonds to 10', ['Pairs that make 10: 1+9, 2+8, 3+7, 4+6, 5+5.', 'On the abacus these are the "big friends".', 'Know them instantly — they unlock fast adding.'], '7 + ? = 10 → 3'),
    make() { const a = R(1, 9); return R(0, 1) ? { text: `${a} + ? = 10`, answer: 10 - a, hints: ['Which number is the partner of ' + a + ' to make 10?', 'Count up from ' + a + ' to 10.', `Bonds: 1+9, 2+8, 3+7, 4+6, 5+5.`] } : { text: `? + ${a} = 10`, answer: 10 - a, hints: ['Find the partner to make 10.', 'Count up from ' + a + ' to 10.', 'Bonds: 1+9, 2+8, 3+7, 4+6, 5+5.'] }; } },
  { id: 'A.MA.1.14', cat: 'add', grade: '1', name: 'Bridge through 10',
    trick: T('Singapore Math', 'Make a 10 first', ['Split the smaller number to fill the bigger one up to 10.', 'Then add what is left.'], '8 + 5 → 8 + 2 = 10, then 10 + 3 = 13'),
    make() { const a = R(6, 9), b = R(10 - a + 1, 9), [x, y] = shuffleAB(a, b); return { text: `${x} + ${y}`, answer: a + b, hints: [`${a} needs ${10 - a} to make 10.`, `Split ${b} into ${10 - a} and ${b - (10 - a)}.`, `10 + ${b - (10 - a)} = ?`] }; } },
  { id: 'A.MA.1.01', cat: 'add', grade: '1', name: 'Supergame: all addition facts to 20', placement: true,
    trick: T('Mental math', 'Pick the best trick', ['Doubles? Near doubles? Make 10?', 'Choose the fastest trick for each sum.'], '9 + 6 → 10 + 5 = 15'),
    make() { const a = R(2, 10), b = R(2, 10); return { text: `${a} + ${b}`, answer: a + b, hints: [`Start at ${Math.max(a, b)}.`, `Make a 10: ${Math.max(a, b)} + ${10 - Math.max(a, b)} = 10.`, 'Then add what is left over.'] }; } },
  { id: 'A.MA.2.10', cat: 'add', grade: '2', name: 'Add 9 the smart way (+10 − 1)',
    trick: T('Mental math', 'Add 10, take away 1', ['9 is just 1 less than 10.', 'Add 10 (easy!), then take 1 away.'], '47 + 9 → 57 − 1 = 56'),
    make() { const a = R(12, 89), [x, y] = shuffleAB(a, 9); return { text: `${x} + ${y}`, answer: a + 9, hints: ['Add 10 instead of 9.', `${a} + 10 = ${a + 10}.`, `Now take away 1.`] }; } },
  { id: 'A.MA.2.11', cat: 'add', grade: '2', name: 'Add tens in your head',
    trick: T('Mental math', 'Only the tens digit changes', ['Adding 10, 20, 30… only changes the tens.', 'The ones digit stays the same.'], '34 + 20 → 3 tens + 2 tens = 5 tens → 54'),
    make() { const a = R(11, 69), t = R(1, 9 - Math.floor(a / 10)) * 10; return { text: `${a} + ${t}`, answer: a + t, hints: [`The ones digit stays ${a % 10}.`, `Tens: ${Math.floor(a / 10)} + ${t / 10}.`, 'Put the new tens with the same ones.'] }; } },
  { id: 'A.MA.2.01', cat: 'add', grade: '2', name: 'Add 2-digit numbers (left to right)', placement: true,
    trick: T('Mental math', 'Tens first, then ones', ['Mental math works left to right.', 'Add the tens, then add the ones.', 'Put them together.'], '36 + 47 → 70 + 13 = 83'),
    make() { const a = R(15, 79), b = R(12, 99 - a); return { text: `${a} + ${b}`, answer: a + b,
      hints: [`Tens: ${Math.floor(a / 10)}0 + ${Math.floor(b / 10)}0 = ${(Math.floor(a / 10) + Math.floor(b / 10)) * 10}.`, `Ones: ${a % 10} + ${b % 10} = ${a % 10 + b % 10}.`, `${(Math.floor(a / 10) + Math.floor(b / 10)) * 10} + ${a % 10 + b % 10} = ?`] }; } },
  { id: 'A.MA.2.12', cat: 'add', grade: '2', name: 'Make 100 (bonds to 100)',
    trick: T('Singapore Math', 'Tens make 90, ones make 10', ['To make 100, the ones add to 10…', '…and the tens add to 90.'], '64 + ? = 100 → ones 4+6, tens 60+30 → 36'),
    make() { const a = R(11, 89); return { text: `${a} + ? = 100`, answer: 100 - a, hints: [a % 10 ? `Ones: ${a % 10} + ${10 - (a % 10)} = 10.` : 'Ones: 0, so just make the tens 100.', a % 10 ? `Tens: ${Math.floor(a / 10)}0 + ${90 - Math.floor(a / 10) * 10} = 90.` : `${a} + ${100 - a} = 100.`, 'Put tens and ones together.'] }; } },
  { id: 'A.MA.3.12', cat: 'add', grade: '3', name: 'Add 3-digit numbers',
    trick: T('Mental math', 'Hundreds, tens, ones', ['Add the hundreds, then the tens, then the ones.', 'Keep a running total in your head.'], '345 + 230 → 500 + 70 + 5 = 575'),
    make() { const a = R(120, 699), b = R(105, 999 - a); return { text: `${a} + ${b}`, answer: a + b,
      hints: [`Hundreds: ${Math.floor(a / 100)}00 + ${Math.floor(b / 100)}00.`, `Tens: ${Math.floor(a / 10) % 10}0 + ${Math.floor(b / 10) % 10}0.`, `Ones: ${a % 10} + ${b % 10}. Add all three.`] }; } },

  /* ---------------- Subtraction course ---------------- */
  { id: 'A.MA.1.20', cat: 'sub', grade: '1', name: 'Count back: −1, −2, −3',
    trick: T('Mental math', 'Count back from the big number', ['Start at the big number.', 'Count back 1, 2 or 3 steps.'], '12 − 3 → 11, 10, 9'),
    make() { const a = R(5, 20), b = R(1, 3); return { text: `${a} − ${b}`, answer: a - b, hints: [`Start at ${a}.`, `Count back ${b}.`, `${a} − 1 = ${a - 1}…`] }; } },
  { id: 'A.MA.1.21', cat: 'sub', grade: '1', name: 'Take away from 10',
    trick: T('Singapore Math', 'Use your bonds to 10', ['10 − 7 is the partner of 7: 3.', 'Your make-10 pairs do subtraction too!'], '10 − 6 = 4 (because 6 + 4 = 10)'),
    make() { const b = R(1, 9); return { text: `10 − ${b}`, answer: 10 - b, hints: [`What goes with ${b} to make 10?`, 'Bonds: 1+9, 2+8, 3+7, 4+6, 5+5.', `${b} + ? = 10`] }; } },
  { id: 'A.MA.1.02', cat: 'sub', grade: '1', name: 'Supergame: subtraction facts (think addition)',
    trick: T('Singapore Math', 'Fact families', ['Every take-away has an adding partner.', '13 − 5 = ? → think 5 + ? = 13.'], '13 − 5 → 5 + 8 = 13, so 8'),
    make() { const b = R(2, 10), c = R(2, 10), a = b + c; return { text: `${a} − ${b}`, answer: c, hints: [`Think: ${b} + ? = ${a}.`, `Count up from ${b} to ${a}.`, `${b} + ${c - 1} = ${a - 1}. One more?`] }; } },
  { id: 'A.MA.2.20', cat: 'sub', grade: '2', name: 'Subtract 9 the smart way (−10 + 1)',
    trick: T('Mental math', 'Take 10, give 1 back', ['Taking 10 is easy.', 'You took 1 too many, so add 1 back.'], '53 − 9 → 43 + 1 = 44'),
    make() { const a = R(19, 99); return { text: `${a} − 9`, answer: a - 9, hints: ['Take away 10 instead.', `${a} − 10 = ${a - 10}.`, 'Give 1 back.'] }; } },
  { id: 'A.MA.2.21', cat: 'sub', grade: '2', name: 'Subtract tens in your head',
    trick: T('Mental math', 'Only the tens change', ['Taking away 10, 20, 30… only changes the tens digit.'], '86 − 30 → 8 tens − 3 tens → 56'),
    make() { const a = R(31, 99), t = R(1, Math.floor(a / 10) - 1) * 10; return { text: `${a} − ${t}`, answer: a - t, hints: [`The ones stay ${a % 10}.`, `Tens: ${Math.floor(a / 10)} − ${t / 10}.`, 'Put the new tens with the same ones.'] }; } },
  { id: 'A.MA.2.02', cat: 'sub', grade: '2', name: 'Subtract 2-digit (no borrowing)', placement: true,
    trick: T('Mental math', 'Tens, then ones', ['Take away the tens first.', 'Then take away the ones.'], '68 − 25 → 68 − 20 = 48 → 48 − 5 = 43'),
    make() { let a, b; do { a = R(35, 99); b = R(11, a - 5); } while (a % 10 < b % 10); return { text: `${a} − ${b}`, answer: a - b,
      hints: [`Take away the tens: ${a} − ${Math.floor(b / 10)}0 = ${a - Math.floor(b / 10) * 10}.`, `Now take away ${b % 10}.`, `${a - Math.floor(b / 10) * 10} − ${b % 10} = ?`] }; } },
  { id: 'A.MA.3.02', cat: 'sub', grade: '3', name: 'Subtract with regrouping (count up)', placement: true,
    trick: T('Singapore Math', 'Count up to subtract', ['Start at the small number and hop up to the big one.', 'Hop to the next ten, then to the answer.', 'Add up your hops.'], '62 − 37 → 37→40 is 3, 40→62 is 22 → 25'),
    make() { let a, b; do { a = R(31, 98); b = R(12, a - 6); } while (a % 10 >= b % 10); const nt = Math.ceil(b / 10) * 10;
      return { text: `${a} − ${b}`, answer: a - b, blocks: { tens: Math.floor(a / 10) - 1, ones: a % 10 + 10 },
        hints: [`Hop from ${b} up to ${nt}: that's ${nt - b}.`, `Hop from ${nt} up to ${a}: that's ${a - nt}.`, `Add the hops: ${nt - b} + ${a - nt}.`] }; } },
  { id: 'A.MA.3.20', cat: 'sub', grade: '3', name: 'Subtract from 100 and 1000 (Vedic)',
    trick: T('Vedic Math', 'All from 9 and the last from 10', ['Take each digit away from 9…', '…except the last digit: take it from 10.', 'Works for 100, 1000, 10000!'], '1000 − 357 → 9−3, 9−5, 10−7 → 643'),
    make() { const big = pickOne([100, 1000]); let b; do { b = big === 100 ? R(11, 99) : R(101, 999); } while (b % 10 === 0); return { text: `${big} − ${b}`, answer: big - b,
      hints: ['Take every digit from 9, except the last one.', 'Take the last digit from 10.', `${String(b).split('').map((d, i, arr) => i < arr.length - 1 ? `9−${d}` : `10−${d}`).join(', ')}.`] }; } },
  { id: 'A.MA.3.04', cat: 'sub', grade: '3', name: 'Subtract 3-digit numbers',
    trick: T('Mental math', 'Make it friendly', ['Round the number you take away to a friendly one.', 'Then fix the answer.'], '532 − 198 → 532 − 200 = 332 → +2 = 334'),
    make() { const a = R(300, 999), b = R(101, a - 50); return { text: `${a} − ${b}`, answer: a - b,
      hints: ['Take away the hundreds first.', 'Then the tens, then the ones.', `Check: your answer + ${b} should equal ${a}.`] }; } },

  /* ---------------- Multiplication course (one table at a time) ---------------- */
  { id: 'A.MA.2.30', cat: 'mul', grade: '2', name: 'Tables of 0 and 1',
    trick: T('Mental math', 'The two easiest tables', ['Anything × 0 = 0 (zero groups is nothing).', 'Anything × 1 = itself.'], '7 × 0 = 0, 7 × 1 = 7'), make: table([0, 1]) },
  { id: 'A.MA.2.31', cat: 'mul', grade: '2', name: 'Times table of 2',
    trick: T('Mental math', '× 2 means double', ['Times 2 is just doubling.', 'Use your doubles facts.'], '8 × 2 = 8 + 8 = 16'), make: table([2]) },
  { id: 'A.MA.3.30', cat: 'mul', grade: '3', name: 'Tables of 10 and 11',
    trick: T('Mental math', 'Zeros and twins', ['× 10: put a 0 on the end.', '× 11 (up to 9): write the digit twice.'], '6 × 10 = 60, 6 × 11 = 66'), make: table([10, 11], 0, 9) },
  { id: 'A.MA.3.31', cat: 'mul', grade: '3', name: 'Mix: tables of 0, 1, 2, 10, 11',
    trick: T('Mental math', 'Spot the table, use its trick', ['0 → zero. 1 → same. 2 → double.', '10 → add a 0. 11 → twins.'], '9 × 11 = 99'), make: table([0, 1, 2, 10, 11], 0, 9) },
  { id: 'A.MA.3.32', cat: 'mul', grade: '3', name: 'Times table of 5',
    trick: T('Mental math', 'Half of × 10', ['Multiply by 10, then take half.', 'Answers always end in 0 or 5.'], '7 × 5 → 70 ÷ 2 = 35'), make: table([5]) },
  { id: 'A.MA.3.33', cat: 'mul', grade: '3', name: 'Times table of 3',
    trick: T('Singapore Math', 'Double and one more', ['3 groups = 2 groups + 1 group.', 'Double it, then add one more.'], '7 × 3 → 14 + 7 = 21'), make: table([3]) },
  { id: 'A.MA.3.34', cat: 'mul', grade: '3', name: 'Times table of 9',
    trick: T('Mental math', '× 10, minus one', ['9 × 7 = 10 × 7 − 7 = 63.', 'Check: the digits of the answer add to 9 (6 + 3).', 'Finger trick: put down finger number 7 → 6 fingers | 3 fingers.'], '9 × 6 → 60 − 6 = 54'), make: table([9]) },
  { id: 'A.MA.3.35', cat: 'mul', grade: '3', name: 'Times table of 4',
    trick: T('Mental math', 'Double double', ['× 4 = double, then double again.'], '7 × 4 → 14 → 28'), make: table([4]) },
  { id: 'A.MA.3.36', cat: 'mul', grade: '3', name: 'Squares up to 10 × 10',
    trick: T('Mental math', 'Numbers times themselves', ['Learn them by heart: 1, 4, 9, 16, 25, 36, 49, 64, 81, 100.', 'They are great anchors for other facts.'], '7 × 7 = 49'),
    make() { const a = R(1, 10); return { text: `${a} × ${a}`, answer: a * a, hints: [`${a} groups of ${a}.`, a > 1 ? `${a - 1} × ${a - 1} = ${(a - 1) ** 2}…` : 'One group of one.', `${a} × ${a - 1} = ${a * (a - 1)}. Add one more ${a}.`] }; } },
  { id: 'A.MA.3.37', cat: 'mul', grade: '3', name: 'Times table of 6',
    trick: T('Singapore Math', '× 5, plus one more', ['6 groups = 5 groups + 1 group.'], '6 × 7 → 35 + 7 = 42'), make: table([6]) },
  { id: 'A.MA.3.38', cat: 'mul', grade: '3', name: 'Times table of 7',
    trick: T('Singapore Math', '× 5 plus × 2', ['7 groups = 5 groups + 2 groups.'], '7 × 8 → 40 + 16 = 56'), make: table([7]) },
  { id: 'A.MA.3.39', cat: 'mul', grade: '3', name: 'Times table of 8',
    trick: T('Mental math', 'Double, double, double', ['× 8 = double three times.'], '8 × 6 → 12 → 24 → 48'), make: table([8]) },
  { id: 'A.MA.3.01', cat: 'mul', grade: '3', name: 'Supergame: all times tables', placement: true,
    trick: T('Mental math', 'Superfast tables', ['Mix of every table 2 to 10.', 'Use the best trick for each one. Go for speed!'], '6 × 8 = 48'), make: table([2, 3, 4, 5, 6, 7, 8, 9, 10], 2, 10) },
  { id: 'A.MA.4.01', cat: 'mul', grade: '4', name: 'Multiply 2-digit by 1-digit (split it)', placement: true,
    trick: T('Singapore Math', 'Split the big number', ['Break the 2-digit number into tens and ones.', 'Multiply each part, then add.'], '23 × 4 → 20×4 + 3×4 = 80 + 12 = 92'),
    make() { const a = R(12, 98), b = R(3, 9), t = Math.floor(a / 10) * 10, o = a % 10; return { text: `${a} × ${b}`, answer: a * b,
      hints: [`Split ${a} into ${t} and ${o}.`, `${t} × ${b} = ${t * b} and ${o} × ${b} = ${o * b}.`, `Add them: ${t * b} + ${o * b}.`] }; } },
  { id: 'A.MA.4.30', cat: 'mul', grade: '4', name: '× 11 for 2-digit numbers (Vedic)',
    trick: T('Vedic Math', 'Split and put the sum in the middle', ['Split the two digits apart.', 'Add them and put the sum in the middle.', 'If the sum is 10 or more, carry 1 to the left.'], '43 × 11 → 4 (4+3) 3 → 473'),
    make() { const a = R(12, 99); const t = Math.floor(a / 10), o = a % 10; return { text: `${a} × 11`, answer: a * 11, hints: [`Split ${a}: ${t} _ ${o}.`, `Middle = ${t} + ${o} = ${t + o}.`, t + o >= 10 ? `Sum is ${t + o}: keep ${t + o - 10} in the middle and carry 1 → ${t + 1}.` : `So ${t}${t + o}${o}.`] }; } },
  { id: 'A.MA.4.04', cat: 'mul', grade: '4', name: 'Multiply 2-digit by 2-digit (area model)',
    trick: T('Singapore Math', 'The area model', ['Split the second number into tens and ones.', 'Multiply the first number by each part.', 'Add the two answers.'], '24 × 13 → 24×10 + 24×3 = 240 + 72 = 312'),
    make() { const a = R(12, 49), b = R(11, 39), bt = Math.floor(b / 10) * 10, bo = b % 10; return { text: `${a} × ${b}`, answer: a * b,
      hints: [`Split ${b} into ${bt} and ${bo}.`, `${a} × ${bt} = ${a * bt} and ${a} × ${bo} = ${a * bo}.`, `Add them: ${a * bt} + ${a * bo}.`] }; } },

  /* ---------------- Division course ---------------- */
  { id: 'A.MA.3.40', cat: 'div', grade: '3', name: 'Divide by 2 (halving)',
    trick: T('Mental math', '÷ 2 means half', ['Halve the tens, halve the ones.'], '18 ÷ 2 = 9'), make: divTable([2]) },
  { id: 'A.MA.3.41', cat: 'div', grade: '3', name: 'Divide by 5 and 10',
    trick: T('Mental math', 'Undo the easy tables', ['÷ 10: take the 0 off the end.', '÷ 5: double it, then ÷ 10.'], '35 ÷ 5 → 70 ÷ 10 = 7'), make: divTable([5, 10]) },
  { id: 'A.MA.3.42', cat: 'div', grade: '3', name: 'Divide by 3 and 4',
    trick: T('Singapore Math', 'Think multiplication', ['Division is multiplication backwards.', '24 ÷ 4 → 4 × ? = 24.'], '27 ÷ 3 = 9 because 3 × 9 = 27'), make: divTable([3, 4]) },
  { id: 'A.MA.3.43', cat: 'div', grade: '3', name: 'Divide by 6 and 7',
    trick: T('Singapore Math', 'Think multiplication', ['Use your 6 and 7 times tables backwards.'], '42 ÷ 7 = 6 because 7 × 6 = 42'), make: divTable([6, 7]) },
  { id: 'A.MA.3.44', cat: 'div', grade: '3', name: 'Divide by 8 and 9',
    trick: T('Singapore Math', 'Think multiplication', ['Use your 8 and 9 times tables backwards.', '÷ 8 = halve three times!'], '72 ÷ 8 → 36 → 18 → 9'), make: divTable([8, 9]) },
  { id: 'A.MA.3.03', cat: 'div', grade: '3', name: 'Supergame: all division facts', placement: true,
    trick: T('Mental math', 'Superfast division', ['Mix of every table.', 'Ask yourself: which times fact is this?'], '56 ÷ 8 = 7'), make: divTable([2, 3, 4, 5, 6, 7, 8, 9, 10]) },
  { id: 'A.MA.4.02', cat: 'div', grade: '4', name: 'Long division (3 digits ÷ 1 digit)', placement: true,
    trick: T('Singapore Math', 'Split into friendly chunks', ['Split the number into parts that divide easily.', 'Divide each part, then add.'], '156 ÷ 6 → 120 ÷ 6 + 36 ÷ 6 = 20 + 6 = 26'),
    make() { const b = R(3, 9), q = R(21, 99), a = b * q, t = Math.floor(q / 10); return { text: `${a} ÷ ${b}`, answer: q,
      hints: [`Find a friendly chunk: ${b} × ${t}0 = ${b * t * 10}.`, `What's left? ${a} − ${b * t * 10} = ${a - b * t * 10}.`, `${a - b * t * 10} ÷ ${b} = ? Add it to ${t}0.`] }; } },
  { id: 'A.MA.4.05', cat: 'div', grade: '4', name: 'Division remainders',
    trick: T('Mental math', 'What is left over?', ['Find the biggest times fact that fits.', 'The leftover is the remainder.'], '23 ÷ 4 → 4 × 5 = 20, remainder 3'),
    make() { const b = R(3, 9), q = R(3, 12), r = R(1, b - 1), a = b * q + r; return { text: `${a} ÷ ${b}: remainder = ?`, answer: r,
      hints: [`What's the biggest multiple of ${b} that fits in ${a}?`, `${b} × ${q} = ${b * q}.`, `${a} − ${b * q} = the remainder.`] }; } },

  /* ---------------- Speed tricks (Vedic + mental) ---------------- */
  { id: 'A.MA.4.50', cat: 'trick', grade: '4', name: '× 5 for big numbers (half of × 10)',
    trick: T('Mental math', 'Halve it, add a zero', ['× 5 is the same as × 10 ÷ 2.', 'Halve the number, then multiply by 10.'], '48 × 5 → 24 × 10 = 240'),
    make() { const a = R(12, 98); return { text: `${a} × 5`, answer: a * 5, hints: [`${a} × 10 = ${a * 10}.`, 'Now take half.', `${a * 10} ÷ 2 = ?`] }; } },
  { id: 'A.MA.4.51', cat: 'trick', grade: '4', name: 'Double and halve',
    trick: T('Mental math', 'Double one, halve the other', ['The answer stays the same.', 'Keep going until it is easy.'], '16 × 25 → 8 × 50 → 4 × 100 = 400'),
    make() { const pairs = [[25, 4 * R(2, 9)], [50, 2 * R(3, 19)], [15, 2 * R(3, 12)], [35, 2 * R(2, 9)], [45, 2 * R(2, 9)]]; const [a, b] = pickOne(pairs); const [x, y] = shuffleAB(a, b); return { text: `${x} × ${y}`, answer: a * b, hints: [`Halve ${b} and double ${a}.`, `${b / 2} × ${a * 2}.`, 'Keep going if it is still not easy.'] }; } },
  { id: 'A.MA.4.52', cat: 'trick', grade: '4', name: '× 9, 99 the smart way',
    trick: T('Mental math', '× 10 (or 100), then take one away', ['× 9 = × 10 − 1 group.', '× 99 = × 100 − 1 group.'], '23 × 9 → 230 − 23 = 207'),
    make() { const m = pickOne([9, 99]), a = R(12, 89); return { text: `${a} × ${m}`, answer: a * m, hints: [`${a} × ${m + 1} = ${a * (m + 1)}.`, `Now take away one ${a}.`, `${a * (m + 1)} − ${a} = ?`] }; } },
  { id: 'A.MA.5.50', cat: 'trick', grade: '5', name: 'Squares ending in 5 (Vedic)',
    trick: T('Vedic Math', 'By one more than the one before', ['Take the first digit and multiply it by the next number up.', 'Then write 25 on the end.'], '65 × 65 → 6 × 7 = 42 → 4225'),
    make() { const t = R(1, 9), a = t * 10 + 5; return { text: `${a} × ${a}`, answer: a * a, hints: [`First digit: ${t}. Next number up: ${t + 1}.`, `${t} × ${t + 1} = ${t * (t + 1)}.`, `Write 25 after ${t * (t + 1)}.`] }; } },
  { id: 'A.MA.5.51', cat: 'trick', grade: '5', name: 'Multiply numbers near 100 (Vedic)',
    trick: T('Vedic Math', 'Nikhilam: how far from 100?', ['Write how far each number is below 100.', 'Cross-subtract to get the first part.', 'Multiply the two gaps for the last two digits.'], '97 × 96 → gaps 3 and 4 → 97 − 4 = 93, 3 × 4 = 12 → 9312'),
    make() { const ga = R(1, 9), gb = R(1, 9), a = 100 - ga, b = 100 - gb; return { text: `${a} × ${b}`, answer: a * b, hints: [`Gaps from 100: ${ga} and ${gb}.`, `First part: ${a} − ${gb} = ${a - gb}.`, `Last two digits: ${ga} × ${gb} = ${String(ga * gb).padStart(2, '0')}.`] }; } },
  { id: 'A.MA.5.52', cat: 'trick', grade: '5', name: 'Same tens, ones add to 10 (Vedic)',
    trick: T('Vedic Math', 'Like 43 × 47', ['Works when the tens match and the ones add to 10.', 'Tens digit × the next number up.', 'Then multiply the ones (always 2 digits).'], '43 × 47 → 4 × 5 = 20, 3 × 7 = 21 → 2021'),
    make() { const t = R(1, 9), o = R(1, 9), a = t * 10 + o, b = t * 10 + (10 - o); return { text: `${a} × ${b}`, answer: a * b, hints: [`Tens: ${t} × ${t + 1} = ${t * (t + 1)}.`, `Ones: ${o} × ${10 - o} = ${String(o * (10 - o)).padStart(2, '0')}.`, `Put them together: ${t * (t + 1)} then ${String(o * (10 - o)).padStart(2, '0')}.`] }; } },

  /* ---------------- Mental abacus ---------------- */
  { id: 'A.MA.1.60', cat: 'abacus', grade: '1', name: 'Read the abacus (0–9)',
    trick: T('Mental Abacus', 'Meet the soroban', ['The top bead is worth 5. Each bottom bead is worth 1.', 'Beads pushed to the middle bar count.', 'Later you will see the beads in your head!'], 'Top bead + 2 bottom beads = 7'),
    make() { const n = R(0, 9); return { text: 'What number is on the abacus?', svg: abacusSVG(n), answer: n, hints: ['Top bead at the bar = 5.', 'Count the bottom beads at the bar.', 'Add them together.'] }; } },
  { id: 'A.MA.2.60', cat: 'abacus', grade: '2', name: 'Read the abacus (big numbers)',
    trick: T('Mental Abacus', 'One rod per digit', ['Each rod is one digit: hundreds, tens, ones.', 'Read each rod, left to right.'], '3 rods showing 2, 0, 7 → 207'),
    make() { const n = R(10, 999); return { text: 'What number is on the abacus?', svg: abacusSVG(n), answer: n, hints: ['Read one rod at a time, left to right.', 'Top bead = 5, bottom beads = 1 each.', 'Put the digits together.'] }; } },
  { id: 'A.MA.1.61', cat: 'abacus', grade: '1', name: 'Small friends (make 5)',
    trick: T('Mental Abacus', 'Small friends', ['On the abacus, pairs that make 5 are "small friends": 1+4, 2+3.', 'To add 4 when you lack beads: add 5, take away 1.'], '3 + 4 → +5 −1 = 7'),
    make() { const a = R(1, 4); return { text: `${a} + ? = 5`, answer: 5 - a, hints: ['Small friends make 5.', '1+4 and 2+3.', `${a} + ${5 - a} = 5`] }; } },
  { id: 'A.MA.2.61', cat: 'abacus', grade: '2', name: 'Abacus adding (see the beads)',
    trick: T('Mental Abacus', 'Picture the beads moving', ['Close your eyes and picture the abacus.', 'Use small friends (5) and big friends (10) to move beads.', 'Read the answer off your mental abacus.'], '6 + 7 → +10 −3 (big friend) = 13'),
    make() { const a = R(11, 59), b = R(3, 9); return { text: `${a} + ${b}`, svg: abacusSVG(a), answer: a + b, hints: [`Picture ${a} on the abacus.`, `Adding ${b}: is it easier to add 10 and take away ${10 - b}?`, `${a} + 10 − ${10 - b} = ?`] }; } },

  /* ---------------- Place value ---------------- */
  { id: 'A.MA.2.04', cat: 'place', grade: '2', name: 'Place value (hundreds, tens, ones)',
    trick: T('Singapore Math', 'Place value chart', ['Each digit has a job: hundreds, tens, ones.', 'Read from the right: ones, tens, hundreds.'], '472 → 4 hundreds, 7 tens, 2 ones'),
    make() { const n = R(102, 999), place = pickOne(['hundreds', 'tens', 'ones']); const d = String(n); const ans = Number(place === 'hundreds' ? d[0] : place === 'tens' ? d[1] : d[2]);
      return { text: `Which digit is in the ${place} place of ${n}?`, answer: ans, hints: ['From the right: ones, tens, hundreds.', `${n} = ${d[0]} hundreds, ${d[1]} tens, ${d[2]} ones.`, `Look at the ${place} digit.`] }; } },
  { id: 'A.MA.3.05', cat: 'place', grade: '3', name: 'Round to the nearest 10 or 100',
    trick: T('Mental math', 'Which is closer?', ['Find the two tens (or hundreds) on each side.', 'Look at the next digit: 5 or more rounds up.'], '467 → nearest 10 is 470'),
    make() { const to = pickOne([10, 100]); const n = to === 10 ? R(11, 989) : R(110, 9890); const ans = Math.round(n / to) * to;
      return { text: `Round ${n} to the nearest ${to}`, answer: ans, hints: [`Which two ${to}s is ${n} between?`, `Look at the ${to === 10 ? 'ones' : 'tens'} digit: 5 or more rounds up.`, `${Math.floor(n / to) * to} or ${Math.floor(n / to) * to + to}?`] }; } },

  /* ---------------- Fractions ---------------- */
  { id: 'A.MA.3.06', cat: 'frac', grade: '3', name: 'Compare fractions (same top)',
    trick: T('Singapore Math', 'Draw the bar model', ['Same top number? Look at the bottom.', 'More parts means smaller pieces.'], '1/3 is bigger than 1/5'),
    make() { const n = R(1, 3), d1 = R(n + 1, 9); let d2; do { d2 = R(n + 1, 9); } while (d2 === d1); const big = Math.min(d1, d2);
      return { text: `Which is bigger: ${n}/${d1} or ${n}/${d2}?`, answer: n / big, answerText: `${n}/${big}`, fraction: true,
        hints: ['Both have the same number of pieces on top.', 'Cutting into more parts makes smaller pieces.', 'Fewer parts = bigger pieces. Type the bigger fraction.'] }; } },
  { id: 'A.MA.4.03', cat: 'frac', grade: '4', name: 'Equivalent fractions', placement: true,
    trick: T('Singapore Math', 'Same × on top and bottom', ['Multiply top and bottom by the same number.', 'The fraction stays the same size.'], '2/3 = 8/12 (× 4)'),
    make() { const d = R(2, 6), n = R(1, d - 1), k = R(2, 5); return { text: `${n}/${d} = ?/${d * k}`, answer: n * k,
      hints: [`What did ${d} get multiplied by to make ${d * k}?`, `${d} × ${k} = ${d * k}.`, `Do the same to the top: ${n} × ${k}.`] }; } },
  { id: 'A.MA.4.06', cat: 'frac', grade: '4', name: 'Add fractions (same bottom)',
    trick: T('Singapore Math', 'Add the pieces', ['Same-size pieces: just count them.', 'The bottom stays the same.'], '2/7 + 3/7 = 5/7'),
    make() { const d = R(4, 12), a = R(1, d - 2), b = R(1, d - a - 1); return { text: `${a}/${d} + ${b}/${d}`, answer: (a + b) / d, answerText: `${a + b}/${d}`, fraction: true,
      hints: ['The bottom number stays the same.', `Add the tops: ${a} + ${b}.`, `${a + b} over ${d}. Type it like 5/8.`] }; } },
  { id: 'A.MA.5.01', cat: 'frac', grade: '5', name: 'Add fractions (different bottoms)', placement: true,
    trick: T('Singapore Math', 'Make the pieces the same size', ['Find a bottom number both go into.', 'Change both fractions, then add the tops.'], '1/2 + 1/3 = 3/6 + 2/6 = 5/6'),
    make() { const d1 = R(2, 6), d2 = R(2, 6), n1 = R(1, d1 - 1), n2 = R(1, d2 - 1), L = d1 * d2 / gcd(d1, d2), num = n1 * (L / d1) + n2 * (L / d2);
      return { text: `${n1}/${d1} + ${n2}/${d2}`, answer: num / L, answerText: frac(num, L), fraction: true,
        hints: [`Find a bottom number both ${d1} and ${d2} go into. Try ${L}.`, `${n1}/${d1} = ${n1 * (L / d1)}/${L} and ${n2}/${d2} = ${n2 * (L / d2)}/${L}.`, `Add the tops: ${num}/${L}. Type it like 7/6.`] }; } },
  { id: 'A.MA.5.03', cat: 'frac', grade: '5', name: 'Multiply a fraction by a whole number',
    trick: T('Singapore Math', 'Groups of pieces', ['3 × 2/5 means 3 groups of 2 fifths.', 'Multiply the top only.'], '3 × 2/5 = 6/5'),
    make() { const w = R(2, 6), d = R(3, 9), n = R(1, d - 1); return { text: `${w} × ${n}/${d}`, answer: w * n / d, answerText: frac(w * n, d), fraction: true,
      hints: [`${w} × ${n}/${d} means ${w} groups of ${n}/${d}.`, `Multiply the top: ${w} × ${n} = ${w * n}.`, `The bottom stays ${d}: ${w * n}/${d}.`] }; } },

  /* ---------------- Decimals ---------------- */
  { id: 'A.MA.4.07', cat: 'dec', grade: '4', name: 'Add decimals (tenths)',
    trick: T('Mental math', 'Think in tenths', ['2.3 is 23 tenths.', 'Add the tenths like whole numbers, then put the point back.'], '2.3 + 1.9 → 23 + 19 = 42 tenths = 4.2'),
    make() { const a = R(11, 89), b = R(11, 89); return { text: `${(a / 10).toFixed(1)} + ${(b / 10).toFixed(1)}`, answer: (a + b) / 10,
      hints: [`Think in tenths: ${a} + ${b}.`, `${a} + ${b} = ${a + b} tenths.`, 'Put the decimal point back before the last digit.'] }; } },
  { id: 'A.MA.5.04', cat: 'dec', grade: '5', name: 'Multiply decimals by 10 and 100',
    trick: T('Mental math', 'Slide the digits', ['× 10: digits slide one place left (the point moves right).', '× 100: two places.'], '3.45 × 100 = 345'),
    make() { const n = R(12, 999) / 100, m = pickOne([10, 100]); return { text: `${n} × ${m}`, answer: Math.round(n * m * 100) / 100,
      hints: [`× ${m} makes every digit ${m === 10 ? 'ten' : 'a hundred'} times bigger.`, `So the decimal point moves ${m === 10 ? '1 place' : '2 places'} to the right.`, `${n} → move the point ${m === 10 ? 'once' : 'twice'}.`] }; } },

  /* ---------------- Equations & order ---------------- */
  { id: 'A.MA.3.07', cat: 'alg', grade: '3', name: 'Find the missing number',
    trick: T('Singapore Math', 'Part-whole model', ['The whole is made of two parts.', 'Missing part = whole − known part.'], '? + 12 = 30 → 30 − 12 = 18'),
    make() { const a = R(5, 40), b = R(5, 40); return R(0, 1)
      ? { text: `? + ${b} = ${a + b}`, answer: a, hints: [`What plus ${b} makes ${a + b}?`, `Take ${b} away from ${a + b}.`, `${a + b} − ${b} = ?`] }
      : { text: `${a + b} − ? = ${a}`, answer: b, hints: [`What do you take from ${a + b} to get ${a}?`, `Count up from ${a} to ${a + b}.`, `${a + b} − ${a} = ?`] }; } },
  { id: 'A.MA.5.02', cat: 'alg', grade: '5', name: 'Order of operations', placement: true,
    trick: T('Mental math', 'Brackets, then × ÷, then + −', ['Do anything in brackets first.', 'Then multiply and divide.', 'Then add and subtract.'], '3 + 4 × 2 = 3 + 8 = 11'),
    make() { const a = R(2, 9), b = R(2, 9), c = R(2, 9); return R(0, 1)
      ? { text: `${a} + ${b} × ${c}`, answer: a + b * c, hints: ['Multiply before you add.', `${b} × ${c} = ${b * c}.`, `Now ${a} + ${b * c}.`] }
      : { text: `(${a} + ${b}) × ${c}`, answer: (a + b) * c, hints: ['Brackets come first.', `${a} + ${b} = ${a + b}.`, `Now ${a + b} × ${c}.`] }; } },
  { id: 'A.MA.6.01', cat: 'alg', grade: '6', name: 'Solve one-step equations', placement: true,
    trick: T('Mental math', 'Undo it', ['Ask: what was done to x?', 'Do the opposite to both sides.'], 'x + 7 = 15 → x = 15 − 7 = 8'),
    make() { const x = R(2, 15), a = R(2, 12), form = R(0, 2);
      if (form === 0) return { text: `x + ${a} = ${x + a}`, answer: x, hints: [`What number plus ${a} makes ${x + a}?`, `Undo adding ${a}: subtract ${a} from both sides.`, `${x + a} − ${a} = ?`] };
      if (form === 1) return { text: `x − ${a} = ${x - a}`, answer: x, hints: [`Undo subtracting ${a}: add ${a} to both sides.`, `x = ${x - a} + ${a}.`, `${x - a} + ${a} = ?`] };
      return { text: `${a}x = ${a * x}`, answer: x, hints: [`${a}x means ${a} times x.`, `Undo multiplying: divide both sides by ${a}.`, `${a * x} ÷ ${a} = ?`] }; } },
  { id: 'A.MA.7.01', cat: 'alg', grade: '7', name: 'Solve two-step equations', placement: true, signed: true,
    trick: T('Mental math', 'Undo in reverse order', ['Undo the + or − first.', 'Then undo the ×.'], '3x + 4 = 19 → 3x = 15 → x = 5'),
    make() { const x = R(-6, 12), a = R(2, 9), b = R(1, 20); return { text: `${a}x + ${b} = ${a * x + b}`, answer: x,
      hints: [`First undo the + ${b}: subtract ${b} from both sides.`, `${a}x = ${a * x}.`, `Now divide both sides by ${a}.`] }; } },

  /* ---------------- Negative numbers ---------------- */
  { id: 'A.MA.6.02', cat: 'neg', grade: '6', name: 'Add and subtract negative numbers', placement: true, signed: true,
    trick: T('Mental math', 'Walk the number line', ['Adding a positive: walk right. Subtracting: walk left.', 'Adding a negative is the same as subtracting.'], '−3 − 4 = −7'),
    make() { const a = R(-9, 9), b = R(1, 12); return R(0, 1)
      ? { text: `${a} − ${b}`, answer: a - b, hints: ['Picture a number line.', `Start at ${a}. Subtracting ${b} means moving ${b} steps left.`, `Count ${b} steps left from ${a}.`] }
      : { text: `${a} + (−${b})`, answer: a - b, hints: ['Adding a negative is like subtracting.', `${a} + (−${b}) = ${a} − ${b}.`, `Move ${b} steps left from ${a}.`] }; } },
  { id: 'A.MA.7.02', cat: 'neg', grade: '7', name: 'Multiply and divide negative numbers', signed: true,
    trick: T('Mental math', 'Sign rules', ['Same signs → positive.', 'Different signs → negative.', 'Do the numbers first, then choose the sign.'], '−6 × 4 = −24, −6 × −4 = 24'),
    make() { const a = R(2, 9) * pickOne([1, -1]), b = R(2, 9) * pickOne([1, -1]); const bs = b < 0 ? `(${b})` : `${b}`; return R(0, 1)
      ? { text: `${a} × ${bs}`, answer: a * b, hints: ['Same signs give a positive answer.', 'Different signs give a negative answer.', `${Math.abs(a)} × ${Math.abs(b)} = ${Math.abs(a * b)}. Now choose the sign.`] }
      : { text: `${a * b} ÷ ${bs}`, answer: a, hints: ['Same signs give a positive answer.', 'Different signs give a negative answer.', `${Math.abs(a * b)} ÷ ${Math.abs(b)} = ${Math.abs(a)}. Now choose the sign.`] }; } },

  /* ---------------- Area & perimeter ---------------- */
  { id: 'A.MA.3.08', cat: 'geo', grade: '3', name: 'Perimeter of a rectangle',
    trick: T('Mental math', 'Add, then double', ['Add the length and width once.', 'Then double it.'], '7 by 4 → 11 → 22'),
    make() { const w = R(2, 15), h = R(2, 12); return { text: `Rectangle ${w} cm by ${h} cm. Perimeter = ? cm`, answer: 2 * (w + h),
      hints: ['Perimeter is the distance all the way around.', `${w} + ${h} = ${w + h}.`, `Double it: ${w + h} + ${w + h}.`] }; } },
  { id: 'A.MA.3.09', cat: 'geo', grade: '3', name: 'Area of a rectangle',
    trick: T('Singapore Math', 'Rows of squares', ['Area = how many squares fit inside.', 'Rows × columns = length × width.'], '6 by 4 → 24 squares'),
    make() { const w = R(2, 12), h = R(2, 10); return { text: `Rectangle ${w} cm by ${h} cm. Area = ? square cm`, answer: w * h,
      hints: ['Area is how many squares fit inside.', `${h} rows of ${w} squares.`, `${w} × ${h} = ?`] }; } },

  /* ---------------- Money & time ---------------- */
  { id: 'A.MA.2.05', cat: 'money', grade: '2', name: 'Count coins (cents)',
    trick: T('Mental math', 'Biggest coins first', ['Quarter 25¢, dime 10¢, nickel 5¢, penny 1¢.', 'Count the big coins first, then count on.'], '2 quarters + 1 dime → 50, 60'),
    make() { const list0 = [[R(0, 3), 'quarter', 25], [R(0, 4), 'dime', 10], [R(0, 3), 'nickel', 5], [R(0, 4), 'penny', 1]].filter(x => x[0]);
      const list = list0.length ? list0 : [[1, 'dime', 10]];
      const text = list.map(([c, name]) => `${c} ${c === 1 ? name : name === 'penny' ? 'pennies' : name + 's'}`).join(', ');
      return { text: `${text} = ? cents`, answer: list.reduce((t, [c, , v]) => t + c * v, 0),
        hints: ['Quarter = 25¢, dime = 10¢, nickel = 5¢, penny = 1¢.', 'Start with the biggest coins.', `Add them: ${list.map(([c, , v]) => `${c} × ${v}`).join(' + ')}.`] }; } },
  { id: 'A.MA.3.10', cat: 'money', grade: '3', name: 'Elapsed time (when does it end?)',
    trick: T('Mental math', 'Jump to the hour', ['Jump to the next o\'clock first.', 'Then add the rest of the minutes.'], '2:45 + 30 min → 3:00 (15) + 15 → 3:15'),
    make() { const start = R(1, 11) * 60 + R(0, 11) * 5, add = R(2, 11) * 5, over = start % 60 + add >= 60;
      return { text: `Starts at ${clock(start)}, lasts ${add} minutes. Ends at? (like 3:45)`, answer: start + add, time: true, answerText: clock(start + add),
        hints: [`Add ${add} minutes to the minutes: ${start % 60} + ${add}.`, '60 minutes make 1 hour.', over ? `Over 60! Add 1 to the hour and keep ${start % 60 + add - 60} minutes.` : `The hour stays ${clock(start).split(':')[0]}.`] }; } },

  /* ---------------- Word problems ---------------- */
  { id: 'A.MA.3.11', cat: 'word', grade: '3', name: 'Two-step word problems',
    trick: T('Singapore Math', 'Draw a bar model', ['Read the story. What do you know? What do you need?', 'Draw bars for the numbers.', 'Solve one step at a time.'], '3 packs of 6 plus 4 more → 18 + 4 = 22'),
    make() { const t = R(0, 2);
      if (t === 0) { const s = R(10, 40), p = R(2, 6), e = R(3, 9); return { text: `Aden has ${s} stickers. He gets ${p} packs of ${e} stickers. How many now?`, answer: s + p * e, hints: ['First find how many stickers are in the packs.', `${p} × ${e} = ${p * e}.`, `${s} + ${p * e} = ?`] }; }
      if (t === 1) { const c = R(4, 9), k = R(3, 6), g = R(2, 8); return { text: `There are ${c} boxes with ${k} apples each. Chloe eats ${g}. How many apples are left?`, answer: c * k - g, hints: ['First find all the apples.', `${c} × ${k} = ${c * k}.`, `${c * k} − ${g} = ?`] }; }
      const a = R(5, 15), b = R(3, 12), m = R(a + b + 2, 50); return { text: `You have $${m}. You buy a book for $${a} and a toy for $${b}. How much money is left?`, answer: m - a - b, hints: ['Add up what you spent first.', `${a} + ${b} = ${a + b}.`, `${m} − ${a + b} = ?`] }; } }
];

LIST.forEach((s, i) => { s.seq = i; });
// SKILLS: easiest grade first; within a grade, in course order. Category screens use course order (seq).
export const SKILLS = [...LIST].sort((a, b) => Number(a.grade) - Number(b.grade) || a.seq - b.seq);
export const PLACEMENT = SKILLS.filter(s => s.placement);
export const byId = Object.fromEntries(SKILLS.map(s => [s.id, s]));
export const courseOf = cat => LIST.filter(s => s.cat === cat);

export function check(q, input) {
  if (q.time) { const v = parseTime(input); if (Number.isNaN(v)) return { ok: false, unreadable: true }; return { ok: v % 720 === q.answer % 720 }; }
  const v = parseAns(input);
  if (Number.isNaN(v)) return { ok: false, unreadable: true };
  return { ok: Math.abs(v - q.answer) < 1e-9 };
}

// ---------- Levels: Starter → Challenger → Master → Genius ----------
// Each skill has a "genius" target: correct answers in a 5-minute round. Harder skills have lower targets.
const TARGET_BY_CAT = { add: 40, sub: 40, mul: 45, div: 40, trick: 20, abacus: 35, place: 35, frac: 18, dec: 25, alg: 25, neg: 30, geo: 25, money: 15, word: 12 };
const FACTS = new Set(['A.MA.1.10', 'A.MA.1.11', 'A.MA.1.12', 'A.MA.1.13', 'A.MA.1.14', 'A.MA.1.01', 'A.MA.1.20', 'A.MA.1.21', 'A.MA.1.02', 'A.MA.1.61', 'A.MA.1.60']);
const SLOWER = new Set(['A.MA.3.12', 'A.MA.3.04', 'A.MA.4.04', 'A.MA.4.02', 'A.MA.3.20', 'A.MA.2.60', 'A.MA.2.61', 'A.MA.3.10']);
export function targetFor(s) {
  if (!s) return 30;
  if (FACTS.has(s.id) || (s.cat === 'mul' && s.grade <= '3') || (s.cat === 'div' && s.grade === '3')) return 55;
  if (SLOWER.has(s.id)) return 20;
  return TARGET_BY_CAT[s.cat] || 30;
}
export const LEVELS = [
  { name: 'Starter', icon: '🌱', color: '#80b918' },
  { name: 'Challenger', icon: '🚀', color: '#3a86ff' },
  { name: 'Master', icon: '🏅', color: '#ff9f1c' },
  { name: 'Genius', icon: '🧠', color: '#9b5de5' }
];
// correct and answered come from one 5-minute round (use his best round).
export function levelFor(s, correct, answered, override) {
  const T = override || targetFor(s), acc = answered ? correct / answered : 0;
  const need = [0, Math.ceil(T * 0.4), Math.ceil(T * 0.7), T];
  const accNeed = [0, 0, 0.8, 0.9];
  let idx = 0;
  for (let i = 1; i < 4; i++) if (correct >= need[i] && acc >= accNeed[i]) idx = i;
  const next = idx < 3 ? { ...LEVELS[idx + 1], correct: need[idx + 1], accuracy: accNeed[idx + 1] } : null;
  return { ...LEVELS[idx], idx, next };
}
