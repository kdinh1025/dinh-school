// Aden's English & Reading: 8 topics (the parent's curriculum), each with small activities.
// Activities with make() are playable; the rest are listed so the whole path is visible ("coming soon").
// Question kinds the practice page understands:
//   choose: {kind:'choose', text, sentence?, options:[...], answer}
//   tap:    {kind:'tap', text, words:[...], answer:index}
//   sort:   {kind:'sort', text, item, bins:[...], answer}
//   order:  {kind:'order', text, pieces:[...], answer:'words joined by spaces'}
//   type:   {kind:'type', text, answer}
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
const cap = w => w[0].toUpperCase() + w.slice(1);
const mid = w => /^(The|My|They|We)\b/.test(w) ? w[0].toLowerCase() + w.slice(1) : w;  // lowercase after a comma
const ed = b => (b.endsWith('e') ? b + 'd' : b + 'ed');
const opts = (answer, wrong, n = 3) => shuffle([answer, ...shuffle([...new Set(wrong.filter(w => w && w !== answer))]).slice(0, n - 1)]);

export const EN_TOPICS = [
  { id: 'vocab', name: 'Vocabulary', sub: 'Word Power', icon: '📚', color: '#4ea8ff' },
  { id: 'gram', name: 'Grammar', sub: 'How Words Work', icon: '📝', color: '#7b61ff' },
  { id: 'spell', name: 'Spelling & Phonics', sub: 'Word Builder', icon: '🔤', color: '#ff7b54' },
  { id: 'sent', name: 'Sentence Skills', sub: 'Sentence Builder', icon: '🧩', color: '#2ec4b6' },
  { id: 'read', name: 'Reading Comprehension', sub: 'Reading Detective', icon: '🔎', color: '#f15bb5' },
  { id: 'flu', name: 'Reading Fluency', sub: 'Reading Champion', icon: '🎤', color: '#ffb703' },
  { id: 'write', name: 'Writing', sub: 'Young Author', icon: '✍️', color: '#43aa8b' },
  { id: 'speak', name: 'Speaking & Listening', sub: 'Communication Skills', icon: '🗣️', color: '#e63946' },
];

/* ---------- word banks ---------- */
const SUBJ = ['dog', 'kitten', 'pilot', 'teacher', 'farmer', 'robot', 'bird', 'monkey', 'girl', 'boy', 'rabbit', 'frog', 'puppy', 'baker', 'tiger'];
const NOUNS = ['school', 'airplane', 'apple', 'river', 'pencil', 'city', 'garden', 'rocket', 'friend', 'book', 'mountain', 'ocean', 'bike', 'castle', 'park', 'cookie', 'tree', 'window', 'beach', 'teacher', 'pilot', 'kitten'];
const ADJ = ['happy', 'fast', 'tiny', 'enormous', 'brave', 'sleepy', 'noisy', 'clever', 'silly', 'gentle', 'shiny', 'hungry', 'blue', 'fluffy', 'quiet'];
const VERB_PAST = ['ran', 'jumped', 'swam', 'sang', 'laughed', 'danced', 'climbed', 'played', 'waved', 'raced', 'skipped', 'giggled'];
const VERB_BASE = ['run', 'jump', 'fly', 'swim', 'read', 'eat', 'sing', 'write', 'climb', 'throw', 'build', 'paint', 'dance', 'kick'];
const ADV = ['quickly', 'slowly', 'loudly', 'quietly', 'happily', 'carefully', 'gently', 'proudly', 'bravely', 'softly'];
const PREP = ['under', 'above', 'beside', 'behind', 'near', 'inside', 'over', 'next to'];
const PLACE = ['tree', 'bridge', 'table', 'house', 'fence', 'bed', 'rock', 'box'];
const VERB_REST = ['sat', 'slept', 'hid', 'played', 'waited', 'rested'];

/* ---------- activity registry ---------- */
const A = [];
const T = (title, steps, example, method = 'Grammar') => ({ method, title, steps, example });
const add = (topic, n, grade, name, trick, make, target = 30) =>
  A.push({ id: `A.EN.${topic.toUpperCase()}.${String(n).padStart(2, '0')}`, cat: topic, grade, name, trick, make, target, built: !!make });
const soon = (topic, list, from = 1) => list.forEach(([name, grade], i) => add(topic, from + i, grade, name, null, null));  // IDs stay the same when an activity gets built later

/* ===== 02 Grammar: one lesson per concept ===== */
const SORT3 = () => { const kind = pick(['Noun', 'Verb', 'Adjective']); const item = kind === 'Noun' ? pick(NOUNS) : kind === 'Verb' ? pick(VERB_BASE) : pick(ADJ);
  return { kind: 'sort', text: 'Drag the word into the right box.', item, bins: ['Noun', 'Verb', 'Adjective'], answer: kind,
    hints: ['A noun is a person, place, thing or idea.', 'A verb is an action, something you can do.', 'An adjective describes a noun (what kind? how many?).'] }; };
const sentence = () => { const a = pick(ADJ), s = pick(SUBJ), v = pick(VERB_PAST), d = pick(ADV); return { words: ['The', a, s, v, d + '.'], a, s, v, d }; };

add('gram', 1, 2, 'Nouns', T('Nouns name things', ['A noun is a person, place, thing or idea.', 'Ask: can I see it, touch it, or go there?', 'Try putting "the" in front: the dog, the school.'], 'pilot, school, airplane'),
  () => Math.random() < 0.5 ? SORT3() : (x => ({ kind: 'tap', text: 'Tap the NOUN.', words: x.words, answer: 2, hints: ['A noun names a person, animal, place or thing.', 'Which word could you put "the" in front of?', `Look for the animal or person in the sentence.`] }))(sentence()));
add('gram', 2, 2, 'Proper nouns', T('Proper nouns get capitals', ['A proper noun is the NAME of a special person, place, day or month.', 'Proper nouns always start with a capital letter.', 'dog is common; Rex is proper.'], 'Monday, Georgia, Aden'),
  () => {
    const sets = [['Monday', 'We go swimming on monday.', ['day', 'week', 'morning']], ['Friday', 'The party is on friday.', ['party', 'night', 'cake']], ['Georgia', 'My aunt lives in georgia.', ['state', 'city', 'house']], ['Texas', 'We drove to texas.', ['car', 'road', 'trip']],
      ['Aden', 'aden has a red bike.', ['boy', 'bike', 'friend']], ['Chloe', 'chloe likes to paint.', ['girl', 'artist', 'sister']], ['January', 'It snows in january.', ['winter', 'month', 'snow']], ['Paris', 'The tower is in paris.', ['tower', 'city', 'country']], ['Mars', 'The rover landed on mars.', ['planet', 'rover', 'rocket']]];
    const [prop, sent, common] = pick(sets);
    if (Math.random() < 0.5) return { kind: 'choose', text: 'Which word is a PROPER noun?', options: shuffle([prop, ...common.slice(0, 2)]), answer: prop, hints: ['A proper noun is a special name.', 'Which one is the name of one special person, place or day?', 'Proper nouns start with a capital letter.'] };
    const words = sent.split(' '), idx = words.findIndex(w => w.replace(/[.,]/g, '').toLowerCase() === prop.toLowerCase());
    return { kind: 'tap', text: 'Tap the word that needs a CAPITAL letter.', words, answer: idx, hints: ['Look for a special name.', 'Days, months, places and people\'s names get capitals.', `Which word names one special ${prop.length && /day$/.test(prop) ? 'day' : 'thing'}?`] };
  });
add('gram', 3, 2, 'Pronouns', T('Pronouns replace nouns', ['A pronoun takes the place of a noun so we don\'t repeat it.', 'One boy = he, one girl = she, a thing = it.', 'More than one = they. Me and others = we.'], 'Aden is tall → He is tall'),
  () => {
    const [who, pro, plural] = pick([['Aden', 'He', 0], ['Chloe', 'She', 0], ['Aden and Chloe', 'They', 1], ['The dog', 'It', 0], ['My friends', 'They', 1], ['Mom', 'She', 0], ['Dad', 'He', 0], ['The ball', 'It', 0], ['You and I', 'We', 1], ['The kittens', 'They', 1], ['Grandpa', 'He', 0], ['The rocket', 'It', 0]]);
    const rest = plural ? pick(['are playing outside.', 'are very happy.', 'are reading books.']) : pick(['is running fast.', 'is very happy.', 'is reading a book.']);
    return { kind: 'choose', text: `Which pronoun can replace "${who}"?`, sentence: `${who} ${rest}`, options: opts(pro, ['He', 'She', 'It', 'They', 'We'], 4), answer: pro, hints: ['Is it one person, one thing, or more than one?', 'Boy = he, girl = she, thing = it, many = they.', `"${who}" is ${plural ? 'more than one' : 'just one'}.`] };
  });
add('gram', 4, 2, 'Verbs', T('Verbs are actions', ['A verb is an action word, or a "being" word like is and are.', 'Ask: what is someone DOING?', 'If you can do it, it\'s a verb: run, fly, eat.'], 'run, fly, is'),
  () => Math.random() < 0.5 ? SORT3() : (x => ({ kind: 'tap', text: 'Tap the VERB.', words: x.words, answer: 3, hints: ['A verb is the action.', 'What did the ' + x.s + ' DO?', 'The verb comes right after who is doing it.'] }))(sentence()));
add('gram', 5, 2, 'Adjectives', T('Adjectives describe', ['An adjective describes a noun.', 'It answers: what kind? which one? how many?', 'It usually sits right before the noun.'], 'fast, enormous, blue'),
  () => Math.random() < 0.5 ? SORT3() : (x => ({ kind: 'tap', text: 'Tap the ADJECTIVE.', words: x.words, answer: 1, hints: ['An adjective describes a noun.', `What KIND of ${x.s} is it?`, 'Look right before the noun.'] }))(sentence()));
add('gram', 6, 3, 'Adverbs', T('Adverbs tell how', ['An adverb describes a verb: how, when or where.', 'Many adverbs end in -ly: quickly, slowly.', 'Ask: HOW did they do it?'], 'quickly, very, slowly'),
  () => { const x = sentence(); if (Math.random() < 0.5) return { kind: 'tap', text: 'Tap the ADVERB.', words: x.words, answer: 4, hints: ['An adverb tells HOW the action happened.', 'Many adverbs end in -ly.', `How did the ${x.s} ${x.v === 'ran' ? 'run' : 'do it'}?`] };
    return { kind: 'choose', text: 'Which word is an ADVERB?', options: shuffle([x.d, x.a, x.s]), answer: x.d, hints: ['An adverb tells how something is done.', 'Look for the -ly word.', 'Adjectives describe nouns; adverbs describe verbs.'] }; }, 30);
add('gram', 7, 3, 'Prepositions', T('Prepositions show where', ['A preposition shows how things are related, often WHERE.', 'Think of a mouse and a box: in, on, under, behind, beside.', 'Prepositions come before a noun: under the bed.'], 'under, above, beside'),
  () => { const s = pick(SUBJ), v = pick(VERB_REST), p = pick(PREP), pl = pick(PLACE), words = ['The', s, v, ...p.split(' '), 'the', pl + '.'];
    if (Math.random() < 0.5 && !p.includes(' ')) return { kind: 'tap', text: 'Tap the PREPOSITION.', words, answer: 3, hints: ['A preposition tells WHERE.', `Where did the ${s} ${v === 'sat' ? 'sit' : 'stay'}?`, 'It comes right before "the ' + pl + '".'] };
    return { kind: 'choose', text: 'Which word is a PREPOSITION?', options: shuffle([p, pl, s]), answer: p, hints: ['A preposition shows where something is.', 'Think: the mouse is ___ the box.', 'Which word fits "___ the box"?'] }; });
add('gram', 8, 3, 'Conjunctions', T('Conjunctions connect', ['A conjunction joins words or ideas.', 'and = add more · but = surprise or opposite · or = choice', 'because = the reason · so = what happened next'], 'and, but, because'),
  () => { const [t, a] = pick([['I like apples ___ bananas.', 'and'], ['I wanted to play, ___ it was raining.', 'but'], ['We stayed inside ___ it was cold.', 'because'], ['Do you want milk ___ juice?', 'or'], ['I was hungry, ___ I ate a snack.', 'so'], ['She is tall ___ fast.', 'and'], ['He studied hard, ___ he passed the test.', 'so'], ['The puppy is small ___ strong.', 'but'], ['I wore a coat ___ it was snowing.', 'because'], ['Would you like a cookie ___ an apple?', 'or'], ['Aden likes math ___ reading.', 'and'], ['Chloe was tired, ___ she still finished her game.', 'but'], ['The plants grew ___ we watered them.', 'because'], ['It was late, ___ we went home.', 'so']]);
    return { kind: 'choose', text: 'Pick the best word to join the sentence.', sentence: t, options: opts(a, ['and', 'but', 'or', 'because', 'so']), answer: a, hints: ['Read the sentence with each word.', 'and = more · but = opposite · because = reason · so = result · or = choice', 'Which one makes the sentence make sense?'] }; });
add('gram', 9, 2, 'Articles (a, an, the)', T('A or an?', ['Use "an" before a vowel SOUND: a, e, i, o, u.', 'Use "a" before a consonant sound.', 'Use "the" for one special thing everyone knows about.'], 'an apple, a dog'),
  () => { const v = ['apple', 'egg', 'owl', 'ant', 'umbrella', 'elephant', 'igloo', 'orange', 'octopus', 'astronaut', 'island', 'eagle'], c = ['dog', 'cat', 'book', 'banana', 'kite', 'robot', 'tiger', 'house', 'zebra', 'pencil', 'rocket', 'lemon'];
    const vow = Math.random() < 0.5, w = vow ? pick(v) : pick(c);
    return { kind: 'choose', text: 'Pick the right article.', sentence: `I saw ___ ${w}.`, options: ['a', 'an'], answer: vow ? 'an' : 'a', hints: ['Look at the first sound of the next word.', 'Vowels are a, e, i, o, u.', `"${w}" starts with "${w[0]}".`] }; }, 40);
add('gram', 10, 3, 'Interjections', T('Interjections show feelings', ['An interjection is a word that shows a strong feeling.', 'It often has an exclamation mark: Wow! Ouch!', 'Match the feeling: surprise, pain, joy, oops.'], 'Wow! Ouch!'),
  () => { const [t, a] = pick([['___! That hurt!', 'Ouch'], ['___! We won the game!', 'Hooray'], ['___! I dropped my cup.', 'Oops'], ['___! Look at that rainbow!', 'Wow'], ['___! A spider!', 'Yikes'], ['___! That cake is delicious!', 'Yum'], ['___! Is anyone there?', 'Hello']]);
    return { kind: 'choose', text: 'Pick the interjection that fits the feeling.', sentence: t, options: opts(a, ['Ouch', 'Hooray', 'Oops', 'Wow', 'Yikes', 'Yum']), answer: a, hints: ['How does the person feel?', 'Hurt = Ouch · happy = Hooray · mistake = Oops · amazed = Wow', 'Which word matches that feeling?'] }; });
add('gram', 11, 2, 'Plural nouns', T('More than one', ['Most words add -s: cat → cats.', 'Words ending in s, x, ch, sh add -es: box → boxes.', 'Some words change: mouse → mice, child → children.'], 'dogs, children'),
  () => { const P = [['cat', 'cats'], ['box', 'boxes'], ['bus', 'buses'], ['dish', 'dishes'], ['baby', 'babies'], ['city', 'cities'], ['toy', 'toys'], ['leaf', 'leaves'], ['knife', 'knives'], ['child', 'children'], ['mouse', 'mice'], ['foot', 'feet'], ['tooth', 'teeth'], ['man', 'men'], ['woman', 'women'], ['sheep', 'sheep'], ['fox', 'foxes'], ['puppy', 'puppies'], ['wolf', 'wolves'], ['goose', 'geese'], ['watch', 'watches'], ['berry', 'berries'], ['day', 'days'], ['brush', 'brushes']];
    const [s, p] = pick(P), wrong = [s + 's', s + 'es', s.replace(/y$/, 'ies'), s.replace(/f$|fe$/, 'ves'), s].filter(x => x !== s || s !== p);
    return { kind: 'choose', text: `One ${s}, two ___`, options: opts(p, wrong), answer: p, hints: ['Most words just add -s.', 'Words ending in s, x, ch or sh add -es. Words ending in a consonant + y change to -ies.', 'Some words are special and change completely, like mouse → mice.'] }; });
add('gram', 12, 3, 'Possessive nouns', T('Whose is it?', ['Add \'s to show something belongs to one owner: Aden\'s book.', 'If the owner is plural and ends in s, add only \': the kids\' toys.', 'The apostrophe means "belongs to".'], "Aden's book"),
  () => { if (Math.random() < 0.7) { const o = pick(['dog', 'Aden', 'Chloe', 'teacher', 'cat', 'pilot', 'baby', 'Mom']), t = pick(['ball', 'book', 'hat', 'bike', 'toy', 'bag']);
      const own = /^[A-Z]/.test(o) ? o : 'the ' + o, base = /^[A-Z]/.test(o) ? o : o;
      return { kind: 'choose', text: `The ${t} that belongs to ${own} is…`, options: shuffle([`${own.replace(base, base + "'s")} ${t}`, `${own.replace(base, base + 's')} ${t}`, `${own.replace(base, base + "s'")} ${t}`]), answer: `${own.replace(base, base + "'s")} ${t}`, hints: ['One owner: add \'s.', 'The apostrophe shows it belongs to someone.', `Only one ${o} owns it.`] }; }
    const o = pick(['kids', 'birds', 'girls', 'boys', 'players']), t = pick(['toys', 'nests', 'books', 'bikes', 'shoes']);
    return { kind: 'choose', text: `The ${t} that belong to the ${o} are…`, options: shuffle([`the ${o}' ${t}`, `the ${o.slice(0, -1)}'s ${t}`, `the ${o} ${t}`]), answer: `the ${o}' ${t}`, hints: ['Many owners whose word already ends in s.', 'Add only an apostrophe after the s.', `${o} ends in s, so just add '.`] }; });
const VERBS = [['walk', 'walked', 'walks'], ['jump', 'jumped', 'jumps'], ['play', 'played', 'plays'], ['help', 'helped', 'helps'], ['cry', 'cried', 'cries'], ['stop', 'stopped', 'stops'], ['bake', 'baked', 'bakes'], ['go', 'went', 'goes'], ['eat', 'ate', 'eats'], ['run', 'ran', 'runs'], ['see', 'saw', 'sees'], ['swim', 'swam', 'swims'], ['fly', 'flew', 'flies'], ['sing', 'sang', 'sings'], ['write', 'wrote', 'writes'], ['take', 'took', 'takes'], ['make', 'made', 'makes'], ['watch', 'watched', 'watches'], ['read', 'read', 'reads'], ['draw', 'drew', 'draws']];
const WHO1 = ['Aden', 'Chloe', 'My friend', 'The pilot', 'Grandma', 'The robot'];
add('gram', 13, 2, 'Past tense', T('It already happened', ['Past tense = it already happened (yesterday, last week).', 'Most verbs add -ed: walk → walked.', 'Some are special: go → went, eat → ate, see → saw.'], 'walked, went'),
  () => { const [b, p, s] = pick(VERBS), w = pick(WHO1); return { kind: 'choose', text: `Yesterday, ${mid(w)} ___. (${b})`, options: opts(p, [s, b + 'ing', ed(b), 'will ' + b]), answer: p, hints: ['"Yesterday" means it already happened.', 'Most verbs add -ed.', `Is "${b}" a special verb that changes, like go → went?`] }; });
add('gram', 14, 2, 'Present tense', T('It happens now or always', ['Present tense = happening now or every day.', 'With he, she, it or one name, add -s: she walks.', 'With I, you, we, they, no -s: they walk.'], 'walks'),
  () => { const [b, p, s] = pick(VERBS), one = Math.random() < 0.6, w = one ? pick(WHO1) : pick(['They', 'We', 'The kids', 'I']);
    return { kind: 'choose', text: `Every day, ${mid(w)} ___. (${b})`, options: opts(one ? s : b, [one ? b : s, p, 'will ' + b]), answer: one ? s : b, hints: ['"Every day" means present tense.', 'One person or thing (he, she, it): add -s.', `"${w}" is ${one ? 'one' : 'more than one, or I/you'}.`] }; });
add('gram', 15, 3, 'Future tense', T('It will happen', ['Future tense = it hasn\'t happened yet (tomorrow, next week).', 'Use "will" + the verb: will walk.', 'The verb after "will" never gets -s or -ed.'], 'will walk'),
  () => { const [b, p, s] = pick(VERBS), w = pick([...WHO1, 'We', 'They']); return { kind: 'choose', text: `Tomorrow, ${mid(w)} ___. (${b})`, options: opts('will ' + b, [p, s, 'will ' + s, b + 'ing']), answer: 'will ' + b, hints: ['"Tomorrow" means it hasn\'t happened yet.', 'Future tense uses the word "will".', 'After "will", use the plain verb.'] }; });
add('gram', 16, 3, 'Subject-verb agreement', T('Make them match', ['One subject → verb with -s: the dog barks.', 'More than one → no -s: the dogs bark.', 'is/was go with one; are/were go with more than one.'], 'The dog barks. The dogs bark.'),
  () => { if (Math.random() < 0.5) { const [b, , s] = pick(VERBS.filter(v => !['read'].includes(v[0]))), one = Math.random() < 0.5, n = pick(['dog', 'bird', 'girl', 'boy', 'kitten', 'pilot']);
      return { kind: 'choose', text: 'Pick the verb that matches.', sentence: `The ${one ? n : n + 's'} ___ every day.`, options: shuffle([s, b]), answer: one ? s : b, hints: ['Is the subject one or more than one?', 'One → add -s to the verb.', 'More than one → no -s on the verb.'] }; }
    const one = Math.random() < 0.5, past = Math.random() < 0.5, n = pick(['kid', 'puppy', 'player', 'friend']), word = one ? n : n.replace(/y$/, 'ie') + 's';
    const a = past ? (one ? 'was' : 'were') : (one ? 'is' : 'are');
    return { kind: 'choose', text: 'Pick the word that matches.', sentence: `The ${word} ___ ${past ? 'happy yesterday' : 'happy today'}.`, options: past ? shuffle(['was', 'were']) : shuffle(['is', 'are']), answer: a, hints: ['One or more than one?', 'is and was go with one.', 'are and were go with more than one.'] }; });

/* ===== the rest of the curriculum (to build in waves) ===== */
soon('vocab', [['Word meanings and definitions', 2], ['Synonyms and antonyms', 2], ['Homophones (hear, here)', 3], ['Homonyms and multiple-meaning words', 3], ['Compound words', 2], ['Prefixes and suffixes', 3], ['Root words', 4], ['Context clues', 3], ['Word families', 2], ['Idioms and expressions', 4]]);
soon('spell', [['Short and long vowels', 2], ['Silent E', 2], ['Consonant blends', 2], ['Digraphs (sh, ch, th, ph)', 2], ['Vowel teams (ea, ai, oa, ee)', 2], ['R-controlled vowels', 2], ['Silent letters', 3], ['Syllables', 2], ['Sight words', 2], ['Common spelling rules', 3], ['Irregular spelling', 3], ['Multisyllable words', 4]]);
soon('sent', [['Complete and incomplete sentences', 2], ['Subject and predicate', 3], ['Statements and questions', 2], ['Commands and exclamations', 2], ['Capitalization', 2], ['Periods, commas and question marks', 2], ['Apostrophes', 3], ['Quotation marks', 3], ['Expanding sentences', 3], ['Combining sentences', 3], ['Simple and compound sentences', 4]]);
soon('read', [['Main idea', 2], ['Supporting details', 3], ['Characters', 2], ['Setting', 2], ['Plot', 3], ['Beginning, middle and end', 2], ['Sequencing events', 2], ['Cause and effect', 3], ['Making predictions', 3], ['Making inferences', 4], ['Fact versus opinion', 3], ['Compare and contrast', 4], ["Author's purpose", 4], ['Summarizing', 4], ['Finding evidence in the text', 5]]);
soon('flu', [['Accurate word pronunciation', 2], ['Reading smoothly', 2], ['Reading at an appropriate speed', 3], ['Pausing at punctuation', 2], ['Reading with expression', 3], ['Reading dialogue', 3], ['Independent reading', 3], ['Reading aloud', 2], ['Retelling a story', 3]]);
soon('write', [['Writing complete sentences', 2], ['Descriptive writing', 3], ['Paragraph structure', 3], ['Topic sentences', 3], ['Supporting sentences', 3], ['Narrative writing', 4], ['Opinion writing', 4], ['Informational writing', 4], ['Creative storytelling', 3], ['Transition words', 4], ['Editing and proofreading', 4], ['Writing summaries', 5]]);
soon('speak', [['Following verbal instructions', 2], ['Listening comprehension', 2], ['Asking meaningful questions', 3], ['Answering in complete sentences', 2], ['Explaining ideas', 3], ['Retelling experiences', 3], ['Expressing opinions', 3], ['Storytelling', 3], ['Giving short presentations', 4], ['Participating in conversations', 3]]);

export const EN = A;
export const enById = Object.fromEntries(A.map(a => [a.id, a]));
export const enCourse = topic => A.filter(a => a.cat === topic);
export function enCheck(q, v) {
  const norm = s => String(s).trim().toLowerCase().replace(/\s+/g, ' ').replace(/[.!?]$/, '');
  if (q.kind === 'tap') return { ok: Number(v) === q.answer };
  return { ok: norm(v) === norm(q.answer) };
}
