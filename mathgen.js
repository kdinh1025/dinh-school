// Math for Aden: categories, skills, question generators, answer checking and hints.
// Every skill makes fresh questions. Answers can be numbers, fractions (3/4) or times (2:45).

const R = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
const pickOne = a => a[Math.floor(Math.random() * a.length)];
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const frac = (n, d) => { const g = gcd(n, d); return `${n / g}/${d / g}`; };
const parseAns = s => {
  s = String(s).trim().replace(/\s+/g, '').replace(/[−–]/g, '-').replace(/¢|cents?$/i, '');
  if (/^-?\d+\/\d+$/.test(s)) { const [n, d] = s.split('/').map(Number); return d ? n / d : NaN; }
  if (/^-?\d*\.?\d+$/.test(s)) return Number(s);
  return NaN;
};
const parseTime = s => { const m = String(s).trim().match(/^(\d{1,2}):(\d{2})$/); return m ? Number(m[1]) * 60 + Number(m[2]) : NaN; };
const clock = mins => { let h = Math.floor(mins / 60) % 12; if (h === 0) h = 12; return `${h}:${String(mins % 60).padStart(2, '0')}`; };

export const CATEGORIES = [
  { id: 'add', name: 'Addition', symbol: '+', color: '#ff7b54' },
  { id: 'sub', name: 'Subtraction', symbol: '−', color: '#4ea8ff' },
  { id: 'mul', name: 'Multiplication', symbol: '×', color: '#2ec4b6' },
  { id: 'div', name: 'Division', symbol: '÷', color: '#7b61ff' },
  { id: 'place', name: 'Place value & rounding', symbol: '123', color: '#f15bb5' },
  { id: 'frac', name: 'Fractions', symbol: '½', color: '#ff9f1c' },
  { id: 'dec', name: 'Decimals', symbol: '0.5', color: '#43aa8b' },
  { id: 'alg', name: 'Equations & order', symbol: 'x', color: '#e63946' },
  { id: 'neg', name: 'Negative numbers', symbol: '−3', color: '#3a86ff' },
  { id: 'geo', name: 'Area & perimeter', symbol: '▭', color: '#80b918' },
  { id: 'money', name: 'Money & time', symbol: '¢', color: '#fb8500' },
  { id: 'word', name: 'Word problems', symbol: '?', color: '#9b5de5' }
];

const LIST = [
  // Addition
  { id: 'A.MA.1.01', cat: 'add', grade: '1', name: 'Addition facts to 20', placement: true,
    make() { const a = R(2, 10), b = R(2, 10); return { text: `${a} + ${b}`, answer: a + b, hints: [`Start at ${Math.max(a, b)} and count up ${Math.min(a, b)}.`, `Make a 10 first: ${Math.max(a, b)} + ${10 - Math.max(a, b)} = 10.`, `Then add what's left over.`] }; } },
  { id: 'A.MA.2.01', cat: 'add', grade: '2', name: 'Add 2-digit numbers', placement: true,
    make() { const a = R(15, 79), b = R(12, 99 - a); return { text: `${a} + ${b}`, answer: a + b,
      hints: [`Add the ones first: ${a % 10} + ${b % 10}.`, `Then add the tens: ${Math.floor(a / 10)}0 + ${Math.floor(b / 10)}0.`, `Put them together: ${Math.floor(a / 10) * 10 + Math.floor(b / 10) * 10} + ${a % 10 + b % 10}.`] }; } },
  { id: 'A.MA.3.12', cat: 'add', grade: '3', name: 'Add 3-digit numbers',
    make() { const a = R(120, 699), b = R(105, 999 - a); return { text: `${a} + ${b}`, answer: a + b,
      hints: ['Line up hundreds, tens and ones.', `Ones: ${a % 10} + ${b % 10}. Carry if it's 10 or more.`, `Then tens, then hundreds: ${Math.floor(a / 100)}00 + ${Math.floor(b / 100)}00 = ${(Math.floor(a / 100) + Math.floor(b / 100)) * 100}.`] }; } },
  // Subtraction
  { id: 'A.MA.1.02', cat: 'sub', grade: '1', name: 'Subtraction facts to 20',
    make() { const b = R(2, 10), c = R(2, 10), a = b + c; return { text: `${a} − ${b}`, answer: c, hints: [`Think: ${b} + ? = ${a}.`, `Count up from ${b} to ${a}.`, `${b} + ${c - 1} = ${a - 1}. One more?`] }; } },
  { id: 'A.MA.2.02', cat: 'sub', grade: '2', name: 'Subtract 2-digit (no borrowing)', placement: true,
    make() { let a, b; do { a = R(35, 99); b = R(11, a - 5); } while (a % 10 < b % 10); return { text: `${a} − ${b}`, answer: a - b,
      hints: [`Ones: ${a % 10} − ${b % 10}.`, `Tens: ${Math.floor(a / 10)} − ${Math.floor(b / 10)}.`, 'Put tens and ones together.'] }; } },
  { id: 'A.MA.3.02', cat: 'sub', grade: '3', name: 'Subtract with regrouping', placement: true,
    make() { let a, b; do { a = R(31, 98); b = R(12, a - 6); } while (a % 10 >= b % 10); const at = Math.floor(a / 10), ao = a % 10, bo = b % 10;
      return { text: `${a} − ${b}`, answer: a - b, blocks: { tens: at - 1, ones: ao + 10 },
        hints: [`Look at the ones: can you take ${bo} away from ${ao}?`, `Not enough ones! Break one ten into 10 ones. Now ${a} is ${at - 1} tens and ${ao + 10} ones.`, `${ao + 10} − ${bo} = ${ao + 10 - bo} ones. Now the tens: ${at - 1} − ${Math.floor(b / 10)}.`] }; } },
  { id: 'A.MA.3.04', cat: 'sub', grade: '3', name: 'Subtract 3-digit numbers',
    make() { const a = R(300, 999), b = R(101, a - 50); return { text: `${a} − ${b}`, answer: a - b,
      hints: ['Start with the ones, borrow from the tens if needed.', 'Then the tens, borrowing from the hundreds if needed.', `Check: your answer + ${b} should equal ${a}.`] }; } },
  // Multiplication
  { id: 'A.MA.3.01', cat: 'mul', grade: '3', name: 'Times tables to 10 × 10', placement: true,
    make() { const a = R(2, 10), b = R(2, 10); return { text: `${a} × ${b}`, answer: a * b,
      hints: [`${a} × ${b} means ${b} groups of ${a}.`, `Count by ${a}s: ${Array.from({ length: Math.min(b, 4) }, (_, i) => a * (i + 1)).join(', ')}…`, `${a} × ${b - 1} = ${a * (b - 1)}. Add one more ${a}.`] }; } },
  { id: 'A.MA.4.01', cat: 'mul', grade: '4', name: 'Multiply 2-digit by 1-digit', placement: true,
    make() { const a = R(12, 98), b = R(3, 9), t = Math.floor(a / 10) * 10, o = a % 10; return { text: `${a} × ${b}`, answer: a * b,
      hints: [`Split ${a} into ${t} and ${o}.`, `${t} × ${b} = ${t * b} and ${o} × ${b} = ${o * b}.`, `Add them: ${t * b} + ${o * b}.`] }; } },
  { id: 'A.MA.4.04', cat: 'mul', grade: '4', name: 'Multiply 2-digit by 2-digit',
    make() { const a = R(12, 49), b = R(11, 39), bt = Math.floor(b / 10) * 10, bo = b % 10; return { text: `${a} × ${b}`, answer: a * b,
      hints: [`Split ${b} into ${bt} and ${bo}.`, `${a} × ${bt} = ${a * bt} and ${a} × ${bo} = ${a * bo}.`, `Add them: ${a * bt} + ${a * bo}.`] }; } },
  // Division
  { id: 'A.MA.3.03', cat: 'div', grade: '3', name: 'Divide within 100', placement: true,
    make() { const b = R(2, 10), q = R(2, 10), a = b * q; return { text: `${a} ÷ ${b}`, answer: q,
      hints: [`How many groups of ${b} fit in ${a}?`, `Think: ${b} × ? = ${a}.`, `${b} × ${q - 1} = ${b * (q - 1)}. One more ${b} makes ${a}.`] }; } },
  { id: 'A.MA.4.02', cat: 'div', grade: '4', name: 'Long division (3 digits ÷ 1 digit)', placement: true,
    make() { const b = R(3, 9), q = R(21, 99), a = b * q, t = Math.floor(q / 10); return { text: `${a} ÷ ${b}`, answer: q,
      hints: [`How many ${b}s fit in the first part of ${a}? That gives the tens.`, `${b} × ${t}0 = ${b * t * 10}. What's left? ${a - b * t * 10}.`, `${a - b * t * 10} ÷ ${b} = ? Add it to ${t}0.`] }; } },
  { id: 'A.MA.4.05', cat: 'div', grade: '4', name: 'Division remainders',
    make() { const b = R(3, 9), q = R(3, 12), r = R(1, b - 1), a = b * q + r; return { text: `${a} ÷ ${b}: remainder = ?`, answer: r,
      hints: [`What's the biggest multiple of ${b} that fits in ${a}?`, `${b} × ${q} = ${b * q}.`, `${a} − ${b * q} = the remainder.`] }; } },
  // Place value
  { id: 'A.MA.2.04', cat: 'place', grade: '2', name: 'Place value (hundreds, tens, ones)',
    make() { const n = R(102, 999), place = pickOne(['hundreds', 'tens', 'ones']); const d = String(n); const ans = Number(place === 'hundreds' ? d[0] : place === 'tens' ? d[1] : d[2]);
      return { text: `Which digit is in the ${place} place of ${n}?`, answer: ans, hints: ['From the right: ones, tens, hundreds.', `${n} = ${d[0]} hundreds, ${d[1]} tens, ${d[2]} ones.`, `Look at the ${place} digit.`] }; } },
  { id: 'A.MA.3.05', cat: 'place', grade: '3', name: 'Round to the nearest 10 or 100',
    make() { const to = pickOne([10, 100]); const n = to === 10 ? R(11, 989) : R(110, 9890); const ans = Math.round(n / to) * to;
      return { text: `Round ${n} to the nearest ${to}`, answer: ans, hints: [`Which two ${to}s is ${n} between?`, `Look at the ${to === 10 ? 'ones' : 'tens'} digit: 5 or more rounds up.`, `${Math.floor(n / to) * to} or ${Math.floor(n / to) * to + to}?`] }; } },
  // Fractions
  { id: 'A.MA.3.06', cat: 'frac', grade: '3', name: 'Compare fractions (same top)',
    make() { const n = R(1, 3), d1 = R(n + 1, 9); let d2; do { d2 = R(n + 1, 9); } while (d2 === d1); const big = Math.min(d1, d2);
      return { text: `Which is bigger: ${n}/${d1} or ${n}/${d2}?`, answer: n / big, answerText: `${n}/${big}`, fraction: true,
        hints: ['Both have the same number of pieces on top.', 'Cutting into more parts makes smaller pieces.', 'Fewer parts = bigger pieces. Type the bigger fraction.'] }; } },
  { id: 'A.MA.4.03', cat: 'frac', grade: '4', name: 'Equivalent fractions', placement: true,
    make() { const d = R(2, 6), n = R(1, d - 1), k = R(2, 5); return { text: `${n}/${d} = ?/${d * k}`, answer: n * k,
      hints: [`What did ${d} get multiplied by to make ${d * k}?`, `${d} × ${k} = ${d * k}.`, `Do the same to the top: ${n} × ${k}.`] }; } },
  { id: 'A.MA.4.06', cat: 'frac', grade: '4', name: 'Add fractions (same bottom)',
    make() { const d = R(4, 12), a = R(1, d - 2), b = R(1, d - a - 1); return { text: `${a}/${d} + ${b}/${d}`, answer: (a + b) / d, answerText: `${a + b}/${d}`, fraction: true,
      hints: ['The bottom number stays the same.', `Add the tops: ${a} + ${b}.`, `${a + b} over ${d}. Type it like 5/8.`] }; } },
  { id: 'A.MA.5.01', cat: 'frac', grade: '5', name: 'Add fractions (different bottoms)', placement: true,
    make() { const d1 = R(2, 6), d2 = R(2, 6), n1 = R(1, d1 - 1), n2 = R(1, d2 - 1), L = d1 * d2 / gcd(d1, d2), num = n1 * (L / d1) + n2 * (L / d2);
      return { text: `${n1}/${d1} + ${n2}/${d2}`, answer: num / L, answerText: frac(num, L), fraction: true,
        hints: [`Find a bottom number both ${d1} and ${d2} go into. Try ${L}.`, `${n1}/${d1} = ${n1 * (L / d1)}/${L} and ${n2}/${d2} = ${n2 * (L / d2)}/${L}.`, `Add the tops: ${num}/${L}. Type it like 7/6.`] }; } },
  { id: 'A.MA.5.03', cat: 'frac', grade: '5', name: 'Multiply a fraction by a whole number',
    make() { const w = R(2, 6), d = R(3, 9), n = R(1, d - 1); return { text: `${w} × ${n}/${d}`, answer: w * n / d, answerText: frac(w * n, d), fraction: true,
      hints: [`${w} × ${n}/${d} means ${w} groups of ${n}/${d}.`, `Multiply the top: ${w} × ${n} = ${w * n}.`, `The bottom stays ${d}: ${w * n}/${d}.`] }; } },
  // Decimals
  { id: 'A.MA.4.07', cat: 'dec', grade: '4', name: 'Add decimals (tenths)',
    make() { const a = R(11, 89), b = R(11, 89); return { text: `${(a / 10).toFixed(1)} + ${(b / 10).toFixed(1)}`, answer: (a + b) / 10,
      hints: ['Line up the decimal points.', `Add the tenths: ${a % 10} + ${b % 10} tenths.`, "Then the whole numbers. Don't forget the point!"] }; } },
  { id: 'A.MA.5.04', cat: 'dec', grade: '5', name: 'Multiply decimals by 10 and 100',
    make() { const n = R(12, 999) / 100, m = pickOne([10, 100]); return { text: `${n} × ${m}`, answer: Math.round(n * m * 100) / 100,
      hints: [`× ${m} makes every digit ${m === 10 ? 'ten' : 'a hundred'} times bigger.`, `So the decimal point moves ${m === 10 ? '1 place' : '2 places'} to the right.`, `${n} → move the point ${m === 10 ? 'once' : 'twice'}.`] }; } },
  // Equations & order
  { id: 'A.MA.3.07', cat: 'alg', grade: '3', name: 'Find the missing number',
    make() { const a = R(5, 40), b = R(5, 40); return R(0, 1)
      ? { text: `? + ${b} = ${a + b}`, answer: a, hints: [`What plus ${b} makes ${a + b}?`, `Take ${b} away from ${a + b}.`, `${a + b} − ${b} = ?`] }
      : { text: `${a + b} − ? = ${a}`, answer: b, hints: [`What do you take from ${a + b} to get ${a}?`, `Count up from ${a} to ${a + b}.`, `${a + b} − ${a} = ?`] }; } },
  { id: 'A.MA.5.02', cat: 'alg', grade: '5', name: 'Order of operations', placement: true,
    make() { const a = R(2, 9), b = R(2, 9), c = R(2, 9); return R(0, 1)
      ? { text: `${a} + ${b} × ${c}`, answer: a + b * c, hints: ['Multiply before you add.', `${b} × ${c} = ${b * c}.`, `Now ${a} + ${b * c}.`] }
      : { text: `(${a} + ${b}) × ${c}`, answer: (a + b) * c, hints: ['Brackets come first.', `${a} + ${b} = ${a + b}.`, `Now ${a + b} × ${c}.`] }; } },
  { id: 'A.MA.6.01', cat: 'alg', grade: '6', name: 'Solve one-step equations', placement: true,
    make() { const x = R(2, 15), a = R(2, 12), form = R(0, 2);
      if (form === 0) return { text: `x + ${a} = ${x + a}`, answer: x, hints: [`What number plus ${a} makes ${x + a}?`, `Undo adding ${a}: subtract ${a} from both sides.`, `${x + a} − ${a} = ?`] };
      if (form === 1) return { text: `x − ${a} = ${x - a}`, answer: x, hints: [`Undo subtracting ${a}: add ${a} to both sides.`, `x = ${x - a} + ${a}.`, `${x - a} + ${a} = ?`] };
      return { text: `${a}x = ${a * x}`, answer: x, hints: [`${a}x means ${a} times x.`, `Undo multiplying: divide both sides by ${a}.`, `${a * x} ÷ ${a} = ?`] }; } },
  { id: 'A.MA.7.01', cat: 'alg', grade: '7', name: 'Solve two-step equations', placement: true, signed: true,
    make() { const x = R(-6, 12), a = R(2, 9), b = R(1, 20); return { text: `${a}x + ${b} = ${a * x + b}`, answer: x,
      hints: [`First undo the + ${b}: subtract ${b} from both sides.`, `${a}x = ${a * x}.`, `Now divide both sides by ${a}.`] }; } },
  // Negative numbers
  { id: 'A.MA.6.02', cat: 'neg', grade: '6', name: 'Add and subtract negative numbers', placement: true, signed: true,
    make() { const a = R(-9, 9), b = R(1, 12); return R(0, 1)
      ? { text: `${a} − ${b}`, answer: a - b, hints: ['Picture a number line.', `Start at ${a}. Subtracting ${b} means moving ${b} steps left.`, `Count ${b} steps left from ${a}.`] }
      : { text: `${a} + (−${b})`, answer: a - b, hints: ['Adding a negative is like subtracting.', `${a} + (−${b}) = ${a} − ${b}.`, `Move ${b} steps left from ${a}.`] }; } },
  { id: 'A.MA.7.02', cat: 'neg', grade: '7', name: 'Multiply and divide negative numbers', signed: true,
    make() { const a = R(2, 9) * pickOne([1, -1]), b = R(2, 9) * pickOne([1, -1]); const bs = b < 0 ? `(${b})` : `${b}`; return R(0, 1)
      ? { text: `${a} × ${bs}`, answer: a * b, hints: ['Same signs give a positive answer.', 'Different signs give a negative answer.', `${Math.abs(a)} × ${Math.abs(b)} = ${Math.abs(a * b)}. Now choose the sign.`] }
      : { text: `${a * b} ÷ ${bs}`, answer: a, hints: ['Same signs give a positive answer.', 'Different signs give a negative answer.', `${Math.abs(a * b)} ÷ ${Math.abs(b)} = ${Math.abs(a)}. Now choose the sign.`] }; } },
  // Area & perimeter
  { id: 'A.MA.3.08', cat: 'geo', grade: '3', name: 'Perimeter of a rectangle',
    make() { const w = R(2, 15), h = R(2, 12); return { text: `Rectangle ${w} cm by ${h} cm. Perimeter = ? cm`, answer: 2 * (w + h),
      hints: ['Perimeter is the distance all the way around.', `Add all 4 sides: ${w} + ${h} + ${w} + ${h}.`, `${w + h} + ${w + h} = ?`] }; } },
  { id: 'A.MA.3.09', cat: 'geo', grade: '3', name: 'Area of a rectangle',
    make() { const w = R(2, 12), h = R(2, 10); return { text: `Rectangle ${w} cm by ${h} cm. Area = ? square cm`, answer: w * h,
      hints: ['Area is how many squares fit inside.', `${h} rows of ${w} squares.`, `${w} × ${h} = ?`] }; } },
  // Money & time
  { id: 'A.MA.2.05', cat: 'money', grade: '2', name: 'Count coins (cents)',
    make() { const list0 = [[R(0, 3), 'quarter', 25], [R(0, 4), 'dime', 10], [R(0, 3), 'nickel', 5], [R(0, 4), 'penny', 1]].filter(x => x[0]);
      const list = list0.length ? list0 : [[1, 'dime', 10]];
      const text = list.map(([c, name]) => `${c} ${c === 1 ? name : name === 'penny' ? 'pennies' : name + 's'}`).join(', ');
      return { text: `${text} = ? cents`, answer: list.reduce((t, [c, , v]) => t + c * v, 0),
        hints: ['Quarter = 25¢, dime = 10¢, nickel = 5¢, penny = 1¢.', 'Start with the biggest coins.', `Add them: ${list.map(([c, , v]) => `${c} × ${v}`).join(' + ')}.`] }; } },
  { id: 'A.MA.3.10', cat: 'money', grade: '3', name: 'Elapsed time (when does it end?)',
    make() { const start = R(1, 11) * 60 + R(0, 11) * 5, add = R(2, 11) * 5, over = start % 60 + add >= 60;
      return { text: `Starts at ${clock(start)}, lasts ${add} minutes. Ends at? (like 3:45)`, answer: start + add, time: true, answerText: clock(start + add),
        hints: [`Add ${add} minutes to the minutes: ${start % 60} + ${add}.`, '60 minutes make 1 hour.', over ? `Over 60! Add 1 to the hour and keep ${start % 60 + add - 60} minutes.` : `The hour stays ${clock(start).split(':')[0]}.`] }; } },
  // Word problems
  { id: 'A.MA.3.11', cat: 'word', grade: '3', name: 'Two-step word problems',
    make() { const t = R(0, 2);
      if (t === 0) { const s = R(10, 40), p = R(2, 6), e = R(3, 9); return { text: `Aden has ${s} stickers. He gets ${p} packs of ${e} stickers. How many now?`, answer: s + p * e, hints: ['First find how many stickers are in the packs.', `${p} × ${e} = ${p * e}.`, `${s} + ${p * e} = ?`] }; }
      if (t === 1) { const c = R(4, 9), k = R(3, 6), g = R(2, 8); return { text: `There are ${c} boxes with ${k} apples each. Chloe eats ${g}. How many apples are left?`, answer: c * k - g, hints: ['First find all the apples.', `${c} × ${k} = ${c * k}.`, `${c * k} − ${g} = ?`] }; }
      const m = R(20, 50), a = R(5, 15), b = R(3, 12); return { text: `You have $${m}. You buy a book for $${a} and a toy for $${b}. How much money is left?`, answer: m - a - b, hints: ['Add up what you spent first.', `${a} + ${b} = ${a + b}.`, `${m} − ${a + b} = ?`] }; } }
];

export const SKILLS = [...LIST].sort((a, b) => Number(a.grade) - Number(b.grade) || CATEGORIES.findIndex(c => c.id === a.cat) - CATEGORIES.findIndex(c => c.id === b.cat));
export const PLACEMENT = SKILLS.filter(s => s.placement);
export const byId = Object.fromEntries(SKILLS.map(s => [s.id, s]));

export function check(q, input) {
  if (q.time) { const v = parseTime(input); if (Number.isNaN(v)) return { ok: false, unreadable: true }; return { ok: v % 720 === q.answer % 720 }; }
  const v = parseAns(input);
  if (Number.isNaN(v)) return { ok: false, unreadable: true };
  return { ok: Math.abs(v - q.answer) < 1e-9 };
}
