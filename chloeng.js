// Chloe's English & Reading: same shape as her math games (topics -> small games -> tip card -> 5-minute round -> levels).
// Built for a 4-5 year old who can't read yet: every question is spoken, answers are pictures, letters or big word cards.
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
const pick = a => a[Math.floor(Math.random() * a.length)];
const pickN = (a, n) => shuffle(a).slice(0, n);

/* ---------- picture words: [word, emoji, first letter] ---------- */
const PICS = [['apple', '🍎'], ['ant', '🐜'], ['ball', '🏀'], ['bee', '🐝'], ['bear', '🐻'], ['banana', '🍌'], ['cat', '🐱'], ['car', '🚗'], ['cake', '🎂'], ['cow', '🐮'], ['dog', '🐶'], ['duck', '🦆'], ['egg', '🥚'], ['elephant', '🐘'],
  ['fish', '🐟'], ['frog', '🐸'], ['fox', '🦊'], ['goat', '🐐'], ['grapes', '🍇'], ['hat', '🎩'], ['horse', '🐴'], ['house', '🏠'], ['juice', '🧃'], ['kite', '🪁'], ['key', '🔑'], ['lion', '🦁'], ['leaf', '🍃'], ['moon', '🌙'], ['monkey', '🐵'],
  ['nose', '👃'], ['octopus', '🐙'], ['orange', '🍊'], ['pig', '🐷'], ['pizza', '🍕'], ['queen', '👸'], ['rabbit', '🐰'], ['rainbow', '🌈'], ['sun', '☀️'], ['sock', '🧦'], ['star', '⭐'], ['snake', '🐍'],
  ['tiger', '🐯'], ['tree', '🌳'], ['umbrella', '☂️'], ['van', '🚐'], ['violin', '🎻'], ['watermelon', '🍉'], ['whale', '🐳'], ['yo-yo', '🪀'], ['zebra', '🦓']].map(([w, e]) => [w, e, w[0]]);
const PIC = Object.fromEntries(PICS.map(p => [p[0], p[1]]));
const SAME_SOUND = { c: 'k', k: 'c' };   // c and k make the same sound: never offer both
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

/* ---------- answer buttons and pictures ---------- */
const L = (l, low) => ({ v: l, html: `<span class="ce-let">${low ? l.toLowerCase() : l}</span>`, say: l });
const P = w => ({ v: w, html: `<span class="ce-pic">${PIC[w] || w}</span>`, say: w });
const E = (v, emoji, say) => ({ v, html: `<span class="ce-pic">${emoji}</span>`, say: say || v });
const W = w => ({ v: w, html: `<span class="ce-word">${w}</span>`, say: w });
const N = n => ({ v: String(n), html: String(n), say: String(n) });
const bigPic = e => `<div class="ce-big">${e}</div>`;
const bigLet = s => `<div class="ce-bigl">${s}</div>`;
const pair = (a, b) => `<div class="ce-pair"><span>${a}</span><b>&amp;</b><span>${b}</span></div>`;
const letOpts = (ans, n = 3, low = false) => {
  const pool = LETTERS.filter(l => l !== ans && SAME_SOUND[ans.toLowerCase()] !== l.toLowerCase());
  return shuffle([ans, ...pickN(pool, n - 1)]).map(l => L(l, low));
};

/* ---------- topics ---------- */
export const TOPICS = [
  { id: 'abc', name: 'Letters', icon: '🔤', color: '#ff8fab' },
  { id: 'sound', name: 'Letter sounds', icon: '👂', color: '#ffd166' },
  { id: 'rhyme', name: 'Rhyming', icon: '🎵', color: '#9fd8ff' },
  { id: 'word', name: 'Word play', icon: '👏', color: '#a7e8a1' },
  { id: 'sight', name: 'First words', icon: '👀', color: '#cdb4ff' },
  { id: 'story', name: 'Listen & talk', icon: '📖', color: '#ffc8a2' },
];
const G = [];
const add = (seq, id, cat, grade, name, icon, target, trick, make) => G.push({ seq, id, cat, grade, name, icon, target, trick, make });
const T = (title, say, pic) => ({ title, say, pic });

/* ===== Letters ===== */
add(1, 'C.EN.AB.01', 'abc', 'Pre-K', 'Find the big letter', '🅰️', 30,
  T('Letters have names', 'Every letter has a name, like you have a name! Listen to the letter I say, then find it.', bigLet('A B C')),
  () => { const l = pick(LETTERS.slice(0, 13)); return { say: `Tap the letter ${l}.`, show: '', opts: letOpts(l), answer: l, yes: `Yes! That's ${l}!` }; });
add(4, 'C.EN.AB.02', 'abc', 'Pre-K', 'More big letters', '🔠', 30,
  T('All the letters', 'There are 26 letters from A to Z. Look at the shape of each letter. Find the one I say!', bigLet('X Y Z')),
  () => { const l = pick(LETTERS.slice(13)); return { say: `Tap the letter ${l}.`, show: '', opts: letOpts(l, 4), answer: l, yes: `Yes! ${l}!` }; });
add(8, 'C.EN.AB.03', 'abc', 'Pre-K', 'Little letters', '🔡', 25,
  T('Big and little letters', 'Every letter has a big shape and a little shape. Big A and little a are the same letter!', bigLet('A a · B b')),
  () => { const l = pick(LETTERS); return { say: `Tap the little letter ${l}.`, show: '', opts: letOpts(l, 3, true), answer: l, yes: `Yes! Little ${l}!` }; });
add(12, 'C.EN.AB.04', 'abc', 'K', 'Match big and little', '🤝', 25,
  T('Letter partners', 'Big letters and little letters are partners. Look at the big letter, then find its little partner.', bigLet('D → d')),
  () => { const l = pick(LETTERS); return { say: `This is big ${l}. Find little ${l}!`, show: bigLet(l), opts: letOpts(l, 3, true), answer: l, yes: `Yes! Big ${l} and little ${l} are partners!` }; });
add(16, 'C.EN.AB.05', 'abc', 'K', 'What letter comes next?', '➡️', 25,
  T('Sing the ABC song', 'The letters always go in the same order. Sing the ABC song in your head to find what comes next!', bigLet('A B C ?')),
  () => { const i = R(0, 22), seq = LETTERS.slice(i, i + 3), ans = LETTERS[i + 3]; return { say: `${seq.join(', ')}. What letter comes next?`, show: bigLet(seq.join(' ') + ' ?'), opts: letOpts(ans), answer: ans, yes: `Yes! ${ans} comes next!` }; });

/* ===== Letter sounds ===== */
add(2, 'C.EN.SN.01', 'sound', 'Pre-K', 'First sound: pictures', '🐝', 25,
  T('Listen to the first sound', 'Say the word slowly. Listen to the very first sound. Bee starts with buh. Ball starts with buh too!', bigPic('🐝 🏀')),
  () => { const lets = [...new Set(PICS.map(p => p[2]))].filter(f => PICS.filter(p => p[2] === f).length >= 2), f = pick(lets);
    const [a, b] = pickN(PICS.filter(p => p[2] === f), 2), others = pickN(PICS.filter(p => p[2] !== f && SAME_SOUND[f] !== p[2]), 2);
    return { say: `Which one starts like ${a[0]}? Listen: ${a[0]}.`, show: bigPic(a[1]), opts: shuffle([b, ...others]).map(p => P(p[0])), answer: b[0], yes: `Yes! ${a[0]} and ${b[0]} start the same!` }; });
add(5, 'C.EN.SN.02', 'sound', 'Pre-K', 'Which letter does it start with?', '🔤', 25,
  T('Pictures and letters', 'Say the name of the picture. Listen to the first sound. Which letter makes that sound? Sun starts with S: sss!', bigPic('☀️ → S')),
  () => { const [w, e, f] = pick(PICS.filter(p => p[0] !== 'yo-yo')), ans = f.toUpperCase();
    return { say: `What letter does ${w} start with?`, show: bigPic(e), opts: letOpts(ans), answer: ans, yes: `Yes! ${w} starts with ${ans}!` }; });
add(9, 'C.EN.SN.03', 'sound', 'K', 'Find the picture for the letter', '🖼️', 25,
  T('Letter to picture', 'Look at the letter. Think of its sound. Which picture starts with that sound?', bigLet('M → 🌙')),
  () => { const ans = pick(PICS.filter(p => p[0] !== 'yo-yo')), f = ans[2], others = pickN(PICS.filter(p => p[2] !== f && SAME_SOUND[f] !== p[2]), 2);
    return { say: `Which picture starts with the letter ${f.toUpperCase()}?`, show: bigLet(f.toUpperCase()), opts: shuffle([ans, ...others]).map(p => P(p[0])), answer: ans[0], yes: `Yes! ${ans[0]} starts with ${f.toUpperCase()}!` }; });
const ENDS = [['cat', 't'], ['hat', 't'], ['dog', 'g'], ['pig', 'g'], ['bus', 's'], ['sun', 'n'], ['fox', 'x'], ['bed', 'd'], ['web', 'b'], ['cup', 'p'], ['map', 'p'], ['jam', 'm'], ['bell', 'l'], ['leaf', 'f'], ['duck', 'k'], ['moon', 'n'], ['star', 'r'], ['frog', 'g']];
const ENDPIC = { bus: '🚌', bed: '🛏️', web: '🕸️', cup: '☕', map: '🗺️', jam: '🍯', bell: '🔔' };
add(17, 'C.EN.SN.04', 'sound', 'K', 'Last sound', '🔚', 20,
  T('Listen to the end', 'Say the word slowly and stretch it out. What sound do you hear at the very end? Cat ends with t!', bigPic('🐱 c-a-T')),
  () => { const [w, f] = pick(ENDS), ans = f.toUpperCase(); return { say: `Listen to the end of the word: ${w}. What letter does ${w} end with?`, show: bigPic(ENDPIC[w] || PIC[w]), opts: letOpts(ans), answer: ans, yes: `Yes! ${w} ends with ${ans}!` }; });
const MIDV = [['cat', 'a'], ['hat', 'a'], ['bag', 'a'], ['jam', 'a'], ['bed', 'e'], ['web', 'e'], ['pen', 'e'], ['pig', 'i'], ['fish', 'i'], ['six', 'i'], ['dog', 'o'], ['fox', 'o'], ['sock', 'o'], ['sun', 'u'], ['bus', 'u'], ['cup', 'u'], ['duck', 'u']];
const MIDPIC = { bag: '👜', pen: '🖊️', six: '6️⃣', ...ENDPIC };
add(25, 'C.EN.SN.05', 'sound', 'G1', 'Middle sound', '🎯', 20,
  T('The sound in the middle', 'Short words have a sound in the middle: a, e, i, o, u. Stretch the word: c-aaa-t. The middle sound is a!', bigLet('c _ t')),
  () => { const [w, v] = pick(MIDV), shown = w.replace(v, '_'); return { say: `${w}. What sound is in the middle of ${w}?`, show: bigPic(MIDPIC[w] || PIC[w]) + bigLet(shown), opts: shuffle([v, ...pickN(['a', 'e', 'i', 'o', 'u'].filter(x => x !== v), 2)]).map(x => L(x.toUpperCase(), true)), answer: v.toUpperCase(), yes: `Yes! ${w} has ${v} in the middle!` }; });

/* ===== Rhyming ===== */
const RHY = [['cat', '🐱', 'hat', '🎩', 'bat', '🦇'], ['dog', '🐶', 'frog', '🐸', 'log', '🪵'], ['bee', '🐝', 'tree', '🌳', 'key', '🔑'], ['star', '⭐', 'car', '🚗'], ['moon', '🌙', 'spoon', '🥄'], ['cake', '🎂', 'snake', '🐍'], ['fish', '🐟', 'dish', '🍽️'], ['bear', '🐻', 'chair', '🪑', 'pear', '🍐'],
  ['mouse', '🐭', 'house', '🏠'], ['goat', '🐐', 'boat', '⛵', 'coat', '🧥'], ['sock', '🧦', 'clock', '🕰️', 'rock', '🪨'], ['king', '🤴', 'ring', '💍'], ['fox', '🦊', 'box', '📦'], ['bug', '🐛', 'mug', '☕'], ['bed', '🛏️', 'bread', '🍞']];
const rfam = () => { const f = pick(RHY), items = []; for (let i = 0; i < f.length; i += 2) items.push([f[i], f[i + 1]]); return items; };
const notRhyme = (fam, n) => pickN(RHY.filter(f => f[0] !== fam[0][0]).map(f => [f[0], f[1]]), n);
add(6, 'C.EN.RH.01', 'rhyme', 'Pre-K', 'Do they rhyme?', '🎶', 25,
  T('Rhymes sound the same at the end', 'Words that rhyme sound the same at the end. Cat, hat, bat! They all end in at. Do they sound alike? Then they rhyme!', pair('🐱', '🎩')),
  () => { const fam = rfam(); const yes = Math.random() < 0.5, a = fam[0], b = yes ? fam[1] : notRhyme(fam, 1)[0];
    return { say: `Do ${a[0]} and ${b[0]} rhyme?`, show: pair(a[1], b[1]), opts: [E('yes', '👍', 'yes'), E('no', '👎', 'no')], answer: yes ? 'yes' : 'no', yes: yes ? `Yes! ${a[0]}, ${b[0]}. They rhyme!` : `Right! ${a[0]} and ${b[0]} don't rhyme.` }; });
add(10, 'C.EN.RH.02', 'rhyme', 'Pre-K', 'Find the rhyme', '🔍', 25,
  T('Listen for the matching end', 'Say the word. Then say each picture. Which one sounds the same at the end? Moon, spoon!', pair('🌙', '🥄')),
  () => { const fam = rfam(), [a, b] = shuffle(fam).slice(0, 2), wrong = notRhyme(fam, 2);
    return { say: `Which one rhymes with ${a[0]}?`, show: bigPic(a[1]), opts: shuffle([b, ...wrong]).map(x => E(x[0], x[1])), answer: b[0], yes: `Yes! ${a[0]} and ${b[0]} rhyme!` }; });
add(15, 'C.EN.RH.03', 'rhyme', 'K', 'Which one does not rhyme?', '🙅', 20,
  T('Find the odd one', 'Say all three words. Two of them rhyme. One sounds different at the end. Find the different one!', bigPic('🐱 🎩 🐶')),
  () => { const fam = RHY.filter(f => f.length >= 6); const f = pick(fam), items = [[f[0], f[1]], [f[2], f[3]]], odd = notRhyme([items[0]], 1)[0];
    return { say: `${shuffle([...items.map(i => i[0]), odd[0]]).join(', ')}. Which one does not rhyme?`, show: '', opts: shuffle([...items, odd]).map(x => E(x[0], x[1])), answer: odd[0], yes: `Yes! ${odd[0]} doesn't rhyme!` }; });
const RWORDS = [['cat', ['hat', 'bat', 'mat', 'sat'], ['dog', 'sun', 'cup']], ['pig', ['wig', 'big', 'dig'], ['cat', 'sun', 'red']], ['sun', ['fun', 'run', 'bun'], ['dog', 'hat', 'bed']], ['bed', ['red', 'fed', 'led'], ['cat', 'pig', 'sun']], ['hop', ['top', 'mop', 'pop'], ['cat', 'bed', 'run']], ['bug', ['hug', 'rug', 'mug'], ['pig', 'hat', 'bed']], ['day', ['play', 'say', 'way'], ['dog', 'cup', 'sun']]];
add(20, 'C.EN.RH.04', 'rhyme', 'K', 'Rhyme time: say it', '🗣️', 20,
  T('Make a rhyme', 'Keep the end the same and change the first sound. Cat, hat, bat, mat! You can make silly rhymes too!', bigLet('_at')),
  () => { const [w, rh, no] = pick(RWORDS), a = pick(rh), ch = shuffle([a, ...pickN(no, 2)]); return { say: `Which word rhymes with ${w}? ${ch.join('? ')}?`, show: bigLet(w), opts: ch.map(W), answer: a, yes: `Yes! ${w}, ${a}!` }; });
add(27, 'C.EN.RH.05', 'rhyme', 'G1', 'Word families', '👪', 20,
  T('Same ending, same family', 'Words in a family end the same way. C-at, h-at, b-at are the at family. Look at the end of the word!', bigLet('c<b>at</b> · h<b>at</b>')),
  () => { const fams = { at: ['cat', 'hat', 'bat', 'mat', 'rat'], ig: ['pig', 'big', 'dig', 'wig'], un: ['sun', 'run', 'fun', 'bun'], op: ['hop', 'top', 'mop', 'pop'], ed: ['bed', 'red', 'fed'] };
    const keys = pickN(Object.keys(fams), 3), k = keys[0], w = pick(fams[k]);
    return { say: `Find the word in the ${k} family. ${k}.`, show: bigLet('_' + k), opts: shuffle([w, ...keys.slice(1).map(x => pick(fams[x]))]).map(W), answer: w, yes: `Yes! ${w} is in the ${k} family!` }; });

/* ===== Word play (syllables, blending, counting words, first reading) ===== */
const SYL = [['cat', 1], ['dog', 1], ['sun', 1], ['fish', 1], ['tree', 1], ['apple', 2], ['monkey', 2], ['tiger', 2], ['pizza', 2], ['rabbit', 2], ['rainbow', 2], ['zebra', 2], ['banana', 3], ['elephant', 3], ['octopus', 3], ['umbrella', 3], ['watermelon', 4]];
const claps = n => ({ v: String(n), html: `<span class="ce-claps">${'👏'.repeat(n)}</span>`, say: `${n} ${n === 1 ? 'clap' : 'claps'}`, wide: true });
add(3, 'C.EN.WD.01', 'word', 'Pre-K', 'Clap the word', '👏', 25,
  T('Clap the beats', 'Words have beats. Clap as you say the word. Ba-na-na: clap, clap, clap! That is 3 beats.', bigPic('🍌 👏👏👏')),
  () => { const [w, n] = pick(SYL); return { say: `Clap it with me! ${w}. How many claps?`, show: bigPic(PIC[w]), opts: [1, 2, 3, 4].filter(x => Math.abs(x - n) <= 2).slice(0, 3).map(claps), answer: String(n), yes: `Yes! ${w} has ${n} ${n === 1 ? 'clap' : 'claps'}!` }; });
const BLEND = [['pop', 'corn', 'popcorn', '🍿'], ['rain', 'bow', 'rainbow', '🌈'], ['sun', 'flower', 'sunflower', '🌻'], ['cup', 'cake', 'cupcake', '🧁'], ['butter', 'fly', 'butterfly', '🦋'], ['snow', 'man', 'snowman', '⛄'], ['star', 'fish', 'starfish', '⭐'], ['foot', 'ball', 'football', '🏈'], ['air', 'plane', 'airplane', '✈️'], ['tooth', 'brush', 'toothbrush', '🪥'], ['pan', 'cake', 'pancake', '🥞'], ['lady', 'bug', 'ladybug', '🐞']];
add(7, 'C.EN.WD.02', 'word', 'Pre-K', 'Put the parts together', '🧩', 25,
  T('Two parts make a word', 'Listen to two little parts. Say them fast together. Pop... corn. Popcorn!', bigPic('🍿')),
  () => { const b = pick(BLEND), wrong = pickN(BLEND.filter(x => x !== b), 2); return { say: `${b[0]}... ${b[1]}. What word is it?`, show: '', opts: shuffle([b, ...wrong]).map(x => E(x[2], x[3])), answer: b[2], yes: `Yes! ${b[0]}, ${b[1]}, ${b[2]}!` }; });
const SOUNDS3 = [['c', 'a', 't', 'cat'], ['d', 'o', 'g', 'dog'], ['s', 'u', 'n', 'sun'], ['p', 'i', 'g', 'pig'], ['h', 'a', 't', 'hat'], ['f', 'o', 'x', 'fox'], ['b', 'e', 'd', 'bed'], ['c', 'u', 'p', 'cup'], ['b', 'u', 's', 'bus']];
const CVCPIC = { ...PIC, ...ENDPIC, ...MIDPIC };
add(13, 'C.EN.WD.03', 'word', 'K', 'Sound it out', '🔊', 20,
  T('Stretch and squish', 'Say each sound, then squish them together. sss... uuu... nnn... sun! That is how readers read new words.', bigLet('s · u · n')),
  () => { const s = pick(SOUNDS3), wrong = pickN(SOUNDS3.filter(x => x !== s), 2); return { say: `Listen: ${s[3].split('').join(' ... ')}. Put the sounds together. What word?`, show: bigLet(s.slice(0, 3).join(' · ')), opts: shuffle([s, ...wrong]).map(x => E(x[3], CVCPIC[x[3]])), answer: s[3], yes: `Yes! ${s[3]}!` }; });
const SENTS = ['I see a cat.', 'The dog can run.', 'I like red apples.', 'We go to the park.', 'Mom reads a book.', 'Look at the big moon.', 'I can jump.', 'The sun is hot.', 'My frog is green.', 'Birds fly.'];
add(18, 'C.EN.WD.04', 'word', 'K', 'Count the words', '🔢', 20,
  T('Sentences are made of words', 'A sentence is made of words. Hold up a finger for each word you hear. I... like... dogs. That is 3 words!', bigLet('I · like · dogs')),
  () => { const s = pick(SENTS), n = s.split(' ').length; return { say: `Listen and count the words. ${s} How many words?`, show: `<div class="ce-dots">${'<i></i>'.repeat(n)}</div>`, opts: [n - 1, n, n + 1].filter(x => x > 0).map(N), answer: String(n), yes: `Yes! ${n} words!` }; });
const CVC = ['cat', 'dog', 'sun', 'pig', 'hat', 'fox', 'bed', 'cup', 'bus', 'fish', 'egg', 'frog', 'moon', 'star', 'cake', 'tree', 'duck', 'sock'];
add(24, 'C.EN.WD.05', 'word', 'G1', 'Read the word', '📗', 20,
  T('You can read!', 'Look at each letter. Say its sound. Squish the sounds together. Then find the picture that matches!', bigLet('cat → 🐱')),
  () => { const w = pick(CVC), wrong = pickN(CVC.filter(x => x !== w && x[0] !== w[0]), 2); return { say: 'Read the word. Then tap its picture.', show: bigLet(w), opts: shuffle([w, ...wrong]).map(x => E(x, CVCPIC[x])), answer: w, yes: `Yes! That says ${w}!` }; });

/* ===== First words (sight words) ===== */
const SW1 = ['I', 'a', 'the', 'see', 'go', 'me', 'my', 'can', 'is', 'we'], SW2 = ['to', 'and', 'like', 'you', 'it', 'in', 'up', 'look', 'big', 'he', 'she', 'no', 'yes', 'at', 'on'];
add(11, 'C.EN.SW.01', 'sight', 'Pre-K', 'First words', '👀', 25,
  T('Words you know by looking', 'Some words are everywhere in books! Learn their shape so you know them right away: I, a, the, see, go.', bigLet('the')),
  () => { const w = pick(SW1); return { say: `Tap the word "${w}".`, show: '', opts: shuffle([w, ...pickN(SW1.filter(x => x !== w && x.toLowerCase() !== w.toLowerCase()), 2)]).map(W), answer: w, yes: `Yes! That word is ${w}!` }; });
add(19, 'C.EN.SW.02', 'sight', 'K', 'More words', '🌟', 25,
  T('Look at the first letter', 'Look at the first letter of each word. It helps you find the word fast! Like starts with L. And starts with A.', bigLet('like · and')),
  () => { const w = pick(SW2); return { say: `Tap the word "${w}".`, show: '', opts: shuffle([w, ...pickN([...SW1, ...SW2].filter(x => x !== w), 3)]).map(W), answer: w, yes: `Yes! ${w}!` }; });
const SWSENT = [['I see a ___.', 'cat', '🐱'], ['I like the ___.', 'sun', '☀️'], ['Look at my ___.', 'hat', '🎩'], ['We can see a ___.', 'fish', '🐟'], ['I see the big ___.', 'tree', '🌳'], ['Look at the ___.', 'moon', '🌙'], ['My ___ can run.', 'dog', '🐶'], ['I can see a ___.', 'star', '⭐']];
add(23, 'C.EN.SW.03', 'sight', 'K', 'Read a little sentence', '📝', 20,
  T('Words plus a picture', 'Read the words you know. The picture helps with the last word. I see a... cat!', bigLet('I see a 🐱')),
  () => { const [s, w, e] = pick(SWSENT), wrong = pickN(SWSENT.filter(x => x[1] !== w), 2); return { say: 'Read the sentence. Which picture finishes it?', show: bigLet(s), opts: shuffle([[s, w, e], ...wrong]).map(x => E(x[1], x[2])), answer: w, yes: `Yes! ${s.replace('___', w)}` }; });
const SWHEAR = [['I can see the dog.', 'see'], ['We like to play.', 'like'], ['Look at the bird.', 'Look'], ['My cat is big.', 'big'], ['She can go up.', 'up'], ['I see you.', 'you'], ['He is in the car.', 'in'], ['Yes, I can!', 'can']];
add(28, 'C.EN.SW.04', 'sight', 'G1', 'Find the word in the sentence', '🔎', 20,
  T('Words hide in sentences', 'A sentence has many words. Listen for the word I say, then point to it in the sentence!', bigLet('I can <u>see</u> the dog.')),
  () => { const [s, w] = pick(SWHEAR), words = s.replace(/[.,!]/g, '').split(' '); return { say: `${s} Tap the word "${w}".`, show: bigLet(s), opts: words.map(x => W(x)), answer: w, yes: `Yes! You found ${w}!` }; });

const LOOKALIKE = [['cat', ['cot', 'act', 'cap']], ['dog', ['bog', 'god', 'dig']], ['see', ['sea', 'bee', 'sew']], ['the', ['she', 'then', 'he']], ['can', ['man', 'car', 'cane']], ['big', ['bag', 'dig', 'pig']], ['look', ['book', 'lock', 'took']], ['go', ['og', 'so', 'no']], ['and', ['an', 'end', 'hand']], ['my', ['me', 'by', 'may']]];
add(30, 'C.EN.SW.05', 'sight', 'Pre-K', 'Same word match', '🪞', 25,
  T('Look at every letter', 'Some words look almost the same! Check every letter, from first to last, to find the exact match.', bigLet('cat = cat')),
  () => { const [w, look] = pick(LOOKALIKE); return { say: `Find the word that is exactly the same: ${w}.`, show: bigLet(w), opts: shuffle([w, ...pickN(look, 2)]).map(W), answer: w, yes: `Yes! ${w} and ${w} match!` }; });

/* ===== Listen & talk (vocabulary, opposites, feelings, listening) ===== */
const OPP = [['big', '🐘', 'small', '🐭'], ['hot', '🔥', 'cold', '🧊'], ['happy', '😀', 'sad', '😢'], ['day', '☀️', 'night', '🌙'], ['up', '⬆️', 'down', '⬇️'], ['fast', '🚀', 'slow', '🐢'], ['wet', '💧', 'dry', '🏜️'], ['loud', '📢', 'quiet', '🤫']];
add(14, 'C.EN.ST.01', 'story', 'Pre-K', 'Opposites', '↔️', 25,
  T('Opposites are as different as can be', 'Opposites are totally different. Big and small. Hot and cold. Day and night!', pair('🐘', '🐭')),
  () => { const o = pick(OPP), flip = Math.random() < 0.5, [w, e, ow, oe] = flip ? [o[2], o[3], o[0], o[1]] : o, wrong = pickN(OPP.filter(x => x !== o), 2).map(x => Math.random() < 0.5 ? [x[0], x[1]] : [x[2], x[3]]);
    return { say: `What is the opposite of ${w}?`, show: bigPic(e), opts: shuffle([[ow, oe], ...wrong]).map(x => E(x[0], x[1])), answer: ow, yes: `Yes! ${w} and ${ow} are opposites!` }; });
const FEEL = [['happy', '😀'], ['sad', '😢'], ['angry', '😠'], ['scared', '😨'], ['surprised', '😮'], ['sleepy', '😴'], ['silly', '🤪'], ['excited', '🤩']];
const FEELWHY = [['You get a new puppy!', 'happy'], ['Your ice cream falls on the floor.', 'sad'], ['It\'s very late at night and you yawn.', 'sleepy'], ['You hear a loud thunder boom!', 'scared'], ['Someone gives you a surprise party!', 'surprised'], ['Someone takes your toy without asking.', 'angry'], ['Tomorrow is your birthday!', 'excited']];
add(21, 'C.EN.ST.02', 'story', 'Pre-K', 'Feelings', '😀', 25,
  T('Faces show feelings', 'Look at the face. Is the mouth smiling or frowning? Are the eyes big or sleepy? Faces tell us how people feel.', bigPic('😀 😢 😠')),
  () => { if (Math.random() < 0.5) { const [w, e] = pick(FEEL); return { say: `Tap the ${w} face.`, show: '', opts: shuffle([[w, e], ...pickN(FEEL.filter(f => f[0] !== w), 2)]).map(x => E(x[0], x[1])), answer: w, yes: `Yes! That face looks ${w}!` }; }
    const [s, w] = pick(FEELWHY); return { say: `${s} How would you feel?`, show: '', opts: shuffle([[w, PICFEEL(w)], ...pickN(FEEL.filter(f => f[0] !== w && !(w === 'happy' && f[0] === 'excited') && !(w === 'excited' && f[0] === 'happy') && !(w === 'surprised' && f[0] === 'excited')), 2)]).map(x => E(x[0], x[1])), answer: w, yes: `Yes! You might feel ${w}.` }; });
const PICFEEL = w => Object.fromEntries(FEEL)[w];
const GROUPS = { fruit: ['🍎', '🍌', '🍇', '🍊', '🍓', '🍉'], animal: ['🐶', '🐱', '🦁', '🐸', '🐘', '🐰'], 'thing to wear': ['🎩', '🧦', '🧥', '👟', '🧤', '👕'], 'thing that goes': ['🚗', '🚌', '✈️', '🚲', '🚀', '⛵'] };
add(26, 'C.EN.ST.03', 'story', 'K', 'What group?', '🧺', 20,
  T('Things that go together', 'Things belong in groups. Apples and bananas are fruit. Dogs and cats are animals. What group does it belong to?', bigPic('🍎🍌 · 🐶🐱')),
  () => { const keys = pickN(Object.keys(GROUPS), 3), k = keys[0], e = pick(GROUPS[k]); const an = /^[aeiou]/.test(k) ? 'an' : 'a'; return { say: `Which one is ${an} ${k}?`, show: '', opts: shuffle([e, ...keys.slice(1).map(x => pick(GROUPS[x]))]).map(x => E(x, x, x === e ? `${an} ${k}` : 'this one')), answer: e, yes: `Yes! That is ${an} ${k}!` }; });
const LSTORY = [
  { s: 'Sam has a red ball. He kicks it to his dog.', q: [['What color is the ball?', 'red', [['red', '🔴'], ['blue', '🔵'], ['green', '🟢']]], ['Who gets the ball?', 'dog', [['dog', '🐶'], ['cat', '🐱'], ['fish', '🐟']]]] },
  { s: 'Mia went to the beach. She built a sandcastle and swam in the waves.', q: [['Where did Mia go?', 'beach', [['beach', '🏖️'], ['school', '🏫'], ['farm', '🚜']]], ['What did Mia build?', 'sandcastle', [['sandcastle', '🏰'], ['car', '🚗'], ['cake', '🎂']]]] },
  { s: 'A little bird was hungry. It found a worm and ate it all up.', q: [['Who was hungry?', 'bird', [['bird', '🐦'], ['dog', '🐶'], ['fish', '🐟']]], ['What did it eat?', 'worm', [['worm', '🪱'], ['apple', '🍎'], ['pizza', '🍕']]]] },
  { s: 'It was raining, so Ben put on his boots and took his umbrella.', q: [['What was the weather?', 'rain', [['rain', '🌧️'], ['sun', '☀️'], ['snow', '❄️']]], ['What did Ben take?', 'umbrella', [['umbrella', '☂️'], ['ball', '🏀'], ['kite', '🪁']]]] },
  { s: 'Grandma baked a cake for Chloe\'s birthday. It had five candles.', q: [['What did Grandma bake?', 'cake', [['cake', '🎂'], ['cookie', '🍪'], ['bread', '🍞']]], ['How many candles?', '5', [['5', '5️⃣'], ['2', '2️⃣'], ['9', '9️⃣']]]] },
  { s: 'The cat climbed up a tree. A firefighter used a ladder to help it down.', q: [['What did the cat climb?', 'tree', [['tree', '🌳'], ['house', '🏠'], ['car', '🚗']]], ['Who helped the cat?', 'firefighter', [['firefighter', '🧑‍🚒'], ['doctor', '🧑‍⚕️'], ['chef', '🧑‍🍳']]]] },
  { s: 'Aden flew a kite at the park. The wind blew it up high in the sky.', q: [['What did Aden fly?', 'kite', [['kite', '🪁'], ['plane', '✈️'], ['bird', '🐦']]], ['Where was Aden?', 'park', [['park', '🏞️'], ['school', '🏫'], ['store', '🏪']]]] },
];
add(22, 'C.EN.ST.04', 'story', 'K', 'Listen to a story', '📖', 20,
  T('Listen like a detective', 'Listen to the whole little story. Make a picture of it in your head. Then I will ask you a question!', bigPic('👂 📖')),
  () => { const st = pick(LSTORY), [q, a, opts] = pick(st.q); return { say: `Listen. ${st.s} ${q}`, show: bigPic('📖'), opts: shuffle(opts).map(x => E(x[0], x[1])), answer: a, yes: `Yes! ${q.startsWith('How many') ? a + '!' : 'You were listening!'}` }; });
const SEQ = [[['egg', '🥚'], ['chick', '🐣'], ['chicken', '🐔']], [['seed', '🌱'], ['plant', '🪴'], ['flower', '🌻']], [['baby', '👶'], ['kid', '🧒'], ['grown-up', '🧑']], [['batter', '🥣'], ['oven', '🔥'], ['cake', '🎂']]];
add(29, 'C.EN.ST.05', 'story', 'G1', 'First, next, last', '1️⃣', 20,
  T('Things happen in order', 'First something happens, next something else, and last how it ends. First an egg, next a chick, last a chicken!', bigPic('🥚 → 🐣 → 🐔')),
  () => { const s = pick(SEQ), which = pick([0, 1, 2]), word = ['first', 'next', 'last'][which]; return { say: `Think about how it happens. What comes ${word}?`, show: '', opts: shuffle([...s]).map(x => E(x[0], x[1])), answer: s[which][0], yes: `Yes! ${s[which][0]} comes ${word}!` }; });

G.sort((a, b) => a.seq - b.seq);
export const GAMES = G;
export const gameById = id => G.find(g => g.id === id);
export const courseOfC = cat => G.filter(g => g.cat === cat);
