// Math question generators for Aden. Each skill makes fresh questions,
// checks answers (numbers or fractions like 3/4), and gives 3 step-by-step hints.

const R = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const frac = (n, d) => { const g = gcd(n, d); return `${n / g}/${d / g}`; };
const parseAns = s => {
  s = String(s).trim().replace(/\s+/g, '').replace('−', '-');
  if (/^-?\d+\/\d+$/.test(s)) { const [n, d] = s.split('/').map(Number); return d ? n / d : NaN; }
  if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
  return NaN;
};

export const SKILLS = [
  { id: 'A.MA.2.01', grade: '2', strand: 'Numbers & operations', name: 'Add 2-digit numbers',
    make() { const a = R(15, 79), b = R(12, 99 - a); return { text: `${a} + ${b}`, answer: a + b, a, b,
      hints: [`Add the ones first: ${a % 10} + ${b % 10}.`, `Then add the tens: ${Math.floor(a / 10)}0 + ${Math.floor(b / 10)}0.`, `Put them together: ${Math.floor(a / 10) * 10 + Math.floor(b / 10) * 10} + ${a % 10 + b % 10}.`] }; } },
  { id: 'A.MA.3.01', grade: '3', strand: 'Numbers & operations', name: 'Times tables to 10 × 10',
    make() { const a = R(2, 10), b = R(2, 10); return { text: `${a} × ${b}`, answer: a * b,
      hints: [`${a} × ${b} means ${b} groups of ${a}.`, `Count by ${a}s, ${b} times: ${Array.from({ length: Math.min(b, 4) }, (_, i) => a * (i + 1)).join(', ')}…`, `${a} × ${b - 1} = ${a * (b - 1)}. Add one more ${a}.`] }; } },
  { id: 'A.MA.3.02', grade: '3', strand: 'Numbers & operations', name: 'Subtract with regrouping',
    make() { let a, b; do { a = R(31, 98); b = R(12, a - 6); } while (a % 10 >= b % 10); const at = Math.floor(a / 10), ao = a % 10, bo = b % 10;
      return { text: `${a} − ${b}`, answer: a - b, blocks: { tens: at - 1, ones: ao + 10 },
        hints: [`Look at the ones: can you take ${bo} away from ${ao}?`, `Not enough ones! Break one ten into 10 ones. Now ${a} is ${at - 1} tens and ${ao + 10} ones.`, `${ao + 10} − ${bo} = ${ao + 10 - bo} ones. Now the tens: ${at - 1} − ${Math.floor(b / 10)}.`] }; } },
  { id: 'A.MA.3.03', grade: '3', strand: 'Numbers & operations', name: 'Divide within 100',
    make() { const b = R(2, 10), q = R(2, 10), a = b * q; return { text: `${a} ÷ ${b}`, answer: q,
      hints: [`How many groups of ${b} fit in ${a}?`, `Think of multiplication: ${b} × ? = ${a}.`, `${b} × ${q - 1} = ${b * (q - 1)}. One more ${b} makes ${a}.`] }; } },
  { id: 'A.MA.4.01', grade: '4', strand: 'Numbers & operations', name: 'Multiply 2-digit by 1-digit',
    make() { const a = R(12, 98), b = R(3, 9), t = Math.floor(a / 10) * 10, o = a % 10; return { text: `${a} × ${b}`, answer: a * b,
      hints: [`Split ${a} into ${t} and ${o}.`, `${t} × ${b} = ${t * b} and ${o} × ${b} = ${o * b}.`, `Add them: ${t * b} + ${o * b}.`] }; } },
  { id: 'A.MA.4.02', grade: '4', strand: 'Numbers & operations', name: 'Long division (3 digits ÷ 1 digit)',
    make() { const b = R(3, 9), q = R(21, 99), a = b * q; return { text: `${a} ÷ ${b}`, answer: q,
      hints: [`How many ${b}s fit in ${String(a).slice(0, String(a).length - 1)}? That's the tens.`, `${b} × ${Math.floor(q / 10)}0 = ${b * Math.floor(q / 10) * 10}. What's left? ${a - b * Math.floor(q / 10) * 10}.`, `Now ${a - b * Math.floor(q / 10) * 10} ÷ ${b} = ? Add it to ${Math.floor(q / 10)}0.`] }; } },
  { id: 'A.MA.4.03', grade: '4', strand: 'Fractions & decimals', name: 'Equivalent fractions',
    make() { const d = R(2, 6), n = R(1, d - 1), k = R(2, 5); return { text: `${n}/${d} = ?/${d * k}`, answer: n * k,
      hints: [`What did ${d} get multiplied by to make ${d * k}?`, `${d} × ${k} = ${d * k}.`, `Do the same to the top: ${n} × ${k}.`] }; } },
  { id: 'A.MA.5.01', grade: '5', strand: 'Fractions & decimals', name: 'Add fractions with different denominators',
    make() { const d1 = R(2, 6), d2 = R(2, 6), n1 = R(1, d1 - 1), n2 = R(1, d2 - 1), L = d1 * d2 / gcd(d1, d2), num = n1 * (L / d1) + n2 * (L / d2);
      return { text: `${n1}/${d1} + ${n2}/${d2}`, answer: num / L, answerText: frac(num, L), fraction: true,
        hints: [`Find a denominator both ${d1} and ${d2} go into. Try ${L}.`, `${n1}/${d1} = ${n1 * (L / d1)}/${L} and ${n2}/${d2} = ${n2 * (L / d2)}/${L}.`, `Add the tops: ${n1 * (L / d1)} + ${n2 * (L / d2)} = ${num}, over ${L}. Type it like 7/6.`] }; } },
  { id: 'A.MA.5.02', grade: '5', strand: 'Algebra & patterns', name: 'Order of operations',
    make() { const a = R(2, 9), b = R(2, 9), c = R(2, 9); const form = R(0, 1);
      return form ? { text: `${a} + ${b} × ${c}`, answer: a + b * c, hints: ['Multiply before you add.', `${b} × ${c} = ${b * c}.`, `Now ${a} + ${b * c}.`] }
        : { text: `(${a} + ${b}) × ${c}`, answer: (a + b) * c, hints: ['Brackets come first.', `${a} + ${b} = ${a + b}.`, `Now ${a + b} × ${c}.`] }; } },
  { id: 'A.MA.6.01', grade: '6', strand: 'Algebra & patterns', name: 'Solve one-step equations',
    make() { const x = R(2, 15), a = R(2, 12); const form = R(0, 2);
      if (form === 0) return { text: `x + ${a} = ${x + a}`, answer: x, hints: ['What number plus ' + a + ' makes ' + (x + a) + '?', `Undo adding ${a}: subtract ${a} from both sides.`, `${x + a} − ${a} = ?`] };
      if (form === 1) return { text: `x − ${a} = ${x - a}`, answer: x, hints: [`Undo subtracting ${a}: add ${a} to both sides.`, `x = ${x - a} + ${a}.`, `${x - a} + ${a} = ?`] };
      return { text: `${a}x = ${a * x}`, answer: x, hints: [`${a}x means ${a} times x.`, `Undo multiplying: divide both sides by ${a}.`, `${a * x} ÷ ${a} = ?`] }; } },
  { id: 'A.MA.6.02', grade: '6', strand: 'Numbers & operations', name: 'Add and subtract negative numbers',
    make() { const a = R(-9, 9), b = R(1, 12); const sub = R(0, 1);
      return sub ? { text: `${a} − ${b}`, answer: a - b, hints: ['Picture a number line.', `Start at ${a}. Subtracting ${b} means moving ${b} steps left.`, `${a} − ${b} lands at… count ${b} steps left from ${a}.`] }
        : { text: `${a} + (−${b})`, answer: a - b, hints: [`Adding a negative is like subtracting.`, `${a} + (−${b}) = ${a} − ${b}.`, `Move ${b} steps left from ${a} on the number line.`] }; } },
  { id: 'A.MA.7.01', grade: '7', strand: 'Algebra & patterns', name: 'Solve two-step equations',
    make() { const x = R(-6, 12), a = R(2, 9), b = R(1, 20); return { text: `${a}x + ${b} = ${a * x + b}`, answer: x,
      hints: [`First undo the + ${b}: subtract ${b} from both sides.`, `${a}x = ${a * x}.`, `Now divide both sides by ${a}.`] }; } }
];

export const byId = Object.fromEntries(SKILLS.map(s => [s.id, s]));

export function check(q, input) {
  const v = parseAns(input);
  if (Number.isNaN(v)) return { ok: false, unreadable: true };
  return { ok: Math.abs(v - q.answer) < 1e-9 };
}
