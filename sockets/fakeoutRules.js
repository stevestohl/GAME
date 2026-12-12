// 🎭 Fake Out's rules: the settings, checking a fake against the real answer, checking a question, the answer list,
// and the points. The questions themselves are in MongoDB (models/FakeOutQuestion.js, dealt by db/drawFakeOut.js).
// No sockets or database here, so it can be checked on its own: node --test sockets/fakeoutRules.test.js

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 10;
export const MAX_FAKE_LENGTH = 40;
export const MIN_OPTIONS = 4;          // with only a few fakes in, ours fill the list up to this
export const FOOL_POINTS = 100;        // for each player who picks your fake
export const TRUTH_POINTS = 50;        // for picking the real answer
export const FUNNY_POINTS = 50;        // 😂 for your fake, when enough players pick it as the funniest...
export const FUNNY_MIN_VOTES = 2;      // ...this many (so there's only a funny pick with 3 or more players)

export const ROUND_OPTIONS = [3, 5, 7];
export const DEFAULT_ROUNDS = 5;
export const WRITE_TIME_OPTIONS = [45, 60, 90];   // seconds to write a fake
export const DEFAULT_WRITE_TIME = 60;
export const isRounds = (n) => ROUND_OPTIONS.includes(Number(n));
export const isWriteTime = (n) => WRITE_TIME_OPTIONS.includes(Number(n));

// Seconds to pick the real answer: a little longer when there's more to read
export const voteSeconds = (optionCount) => Math.min(45, 20 + optionCount * 2);
// 😂 Then, once you've picked, the funniest fake: this many seconds more on the clock, and once everyone has picked the
// truth, no more than this many from then. Only with enough players for a fake to get FUNNY_MIN_VOTES picks.
export const FUNNY_SECONDS = 15;
export const hasFunnyPick = (playerCount) => playerCount > FUNNY_MIN_VOTES;
export const pickSeconds = (optionCount, funny) => voteSeconds(optionCount) + (funny ? FUNNY_SECONDS : 0);

// ---------- Is it the same answer? ----------

const FILLER = new Set(['a', 'an', 'the', 'it', 'its', 'was', 'is', 'are', 'were', 'some', 'called', 'named', 'just', 'only',
    'actually', 'really', 'very', 'of', 'your', 'my', 'their', 'his', 'her', 'our', 'they', 'them', 'mr', 'mister', 'dr', 'doctor',
    'percent']);
const UNITS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen',
    'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

// "sixty eight" -> "68", "one hundred sixteen" -> "116", "a hundred" -> "100"
const wordsToNumbers = (words) => {
    const out = [];
    let value = null;
    const flush = () => { if (value !== null) out.push(String(value)); value = null; };
    words.forEach((word, i) => {
        const unit = UNITS.indexOf(word);
        const ten = TENS.indexOf(word);
        if (unit >= 0) value = (value || 0) + unit;
        else if (ten >= 2) value = (value || 0) + ten * 10;
        else if (word === 'hundred' && (value !== null || words[i - 1] === 'a')) {
            if (value === null && out[out.length - 1] === 'a') out.pop();
            value = (value || 1) * 100;
        } else if (word === 'and' && value !== null && (UNITS.includes(words[i + 1]) || TENS.includes(words[i + 1]))) {
            // "one hundred and sixteen"
        } else { flush(); out.push(word); }
    });
    flush();
    return out;
};

/** The words of an answer with the differences that don't matter taken out */
export const answerWords = (text) => {
    const plain = String(text || '')
        .normalize('NFKD').replace(/[̀-ͯ]/g, '')   // accents
        .toLowerCase()
        .replace(/&/g, ' and ')
        .replace(/%/g, ' percent ')
        .replace(/(\d),(\d)/g, '$1$2')                        // 2,000
        .replace(/['’]s\b/g, '')                          // George's -> George
        .replace(/(\d)(st|nd|rd|th)\b/g, '$1')                 // 25th -> 25
        .replace(/\ba\.m\b\.?/g, 'am').replace(/\bp\.m\b\.?/g, 'pm')
        .replace(/[^a-z0-9.]+/g, ' ')
        .replace(/(?<!\d)\.|\.(?!\d)/g, ' ');                   // keep 99.8, drop other dots
    const words = wordsToNumbers(plain.split(' ').filter(Boolean))
        .filter((w) => !FILLER.has(w))
        .map((w) => (w.length > 3 && /[a-z]s$/.test(w) && !w.endsWith('ss') ? w.slice(0, -1) : w));   // plurals
    return words;
};

const distance = (a, b) => {
    if (a === b) return 0;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
        const row = [i];
        for (let j = 1; j <= b.length; j++) {
            row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        }
        prev = row;
    }
    return prev[b.length];
};

/** Two answers that mean the same thing, give or take spelling, spacing, "the", plurals and a small typo */
export const isSameAnswer = (x, y) => {
    const a = answerWords(x);
    const b = answerWords(y);
    if (!a.length || !b.length) return false;
    const joinedA = a.join('');
    const joinedB = b.join('');
    if (joinedA === joinedB) return true;              // "hot dog" / "hotdog"
    if (/\d/.test(joinedA) || /\d/.test(joinedB)) return false;   // numbers must match exactly
    // A typo in a longer word ("parlament"); short words must match, or "moose" would count as "mouse"
    const longest = Math.max(joinedA.length, joinedB.length);
    if (longest < 7) return false;
    return distance(joinedA, joinedB) <= (longest >= 11 ? 2 : 1);
};

/** Is this the real answer to the question (or another wording of it)? */
export const isTruth = (text, question) => [question.a, ...(question.accept || [])].some((answer) => isSameAnswer(text, answer));

/** A player's fake as it will be shown: trimmed, one space at a time, no full stop at the end, not too long */
export const cleanFake = (text) => String(text || '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[.]+$/, '')
    .slice(0, MAX_FAKE_LENGTH)
    .trim();

// ---------- The questions ----------

export const BLANK = '_____';
export const MIN_HOUSE_FAKES = 3;    // enough to fill the list when nobody writes a fake in time

/**
 * What's wrong with a question, or null when it's ready to play. Used by the admin site and `npm run fakeout:add`.
 *   { question, answer, accept: [], fakes: [] }
 */
export const questionProblem = ({ question, answer, accept = [], fakes = [] }) => {
    if (!String(question || '').includes(BLANK)) return `The question needs a blank (${BLANK}) where the answer goes.`;
    if (!String(answer || '').trim()) return 'The real answer is missing.';
    if (String(answer).trim().length > MAX_FAKE_LENGTH) return `The real answer is limited to ${MAX_FAKE_LENGTH} characters, the same as a fake, so it doesn't stand out.`;
    if (fakes.length < MIN_HOUSE_FAKES) return `It needs at least ${MIN_HOUSE_FAKES} fakes of our own.`;
    const real = { a: answer, accept };
    const tooTrue = fakes.find((fake) => isTruth(fake, real));
    if (tooTrue) return `"${tooTrue}" counts as the real answer, so it can't be one of our fakes.`;
    const long = fakes.find((fake) => fake.length > MAX_FAKE_LENGTH);
    if (long) return `"${long}" is longer than a player's fake can be (${MAX_FAKE_LENGTH} characters).`;
    const twice = fakes.find((fake, i) => fakes.some((other, j) => j < i && isSameAnswer(fake, other)));
    if (twice) return `"${twice}" is in our fakes twice.`;
    return null;
};

const shuffle = (list, rng = Math.random) => {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
};

// ---------- One round's answers ----------

/**
 * Everything players pick from: the real answer, each player's fake, and enough of ours to make MIN_OPTIONS, shuffled.
 *   fakes: [{ key, text }] (already checked: none is the truth, no two the same)
 * Returns [{ id, text, kind: 'truth' | 'fake' | 'house', authorKey }]
 */
export const buildOptions = (question, fakes, rng) => {
    const options = [{ text: question.a, kind: 'truth', authorKey: null }];
    fakes.forEach(({ key, text }) => options.push({ text, kind: 'fake', authorKey: key }));
    shuffle(question.fakes || [], rng).forEach((text) => {
        if (options.length >= MIN_OPTIONS) return;
        if (options.some((o) => isSameAnswer(o.text, text))) return;
        options.push({ text, kind: 'house', authorKey: null });
    });
    return shuffle(options, rng).map((o, i) => ({ ...o, id: `o${i + 1}` }));
};

/** Which option a player can't pick: their own fake */
export const ownOption = (options, key) => options.find((o) => o.kind === 'fake' && o.authorKey === key) || null;

/**
 * The points for a round.
 *   votes:      { [playerKey]: optionId }          which answer they think is true
 *   funnyVotes: { [playerKey]: optionId | null }   which one made them laugh (null: none did)
 * Returns {
 *   points:  { [key]: points this round },
 *   fooled:  { [key]: how many picked their fake },
 *   found:   [keys who picked the truth],
 *   fellFor: { [key]: the option they picked, when it wasn't the truth },
 *   laughs:  { [key]: how many picked their fake as the funniest },
 *   funny:   [{ id, text, authorKey, laughKeys, points }] the fakes FUNNY_MIN_VOTES or more picked as the funniest
 *            (most picks first): each gets its author FUNNY_POINTS, once. The truth and our fakes can be picked
 *            (nobody knows which they are yet) but score nothing, and nor does picking your own.
 *   results: [{ ...option, voterKeys, laughKeys, points }] in the order the reveal shows them
 * }
 */
export const scoreRound = (options, votes, funnyVotes = {}) => {
    const points = {};
    const fooled = {};
    const found = [];
    const fellFor = {};
    const voters = {};
    options.forEach((o) => { voters[o.id] = []; });
    Object.entries(votes || {}).forEach(([key, optionId]) => {
        const option = options.find((o) => o.id === optionId);
        if (!option || (option.kind === 'fake' && option.authorKey === key)) return;
        voters[option.id].push(key);
        if (option.kind === 'truth') {
            found.push(key);
            points[key] = (points[key] || 0) + TRUTH_POINTS;
        } else {
            fellFor[key] = option.id;
            if (option.kind === 'fake') {
                fooled[option.authorKey] = (fooled[option.authorKey] || 0) + 1;
                points[option.authorKey] = (points[option.authorKey] || 0) + FOOL_POINTS;
            }
        }
    });
    // 😂 The funniest fakes
    const laughs = {};
    const laughers = {};
    options.forEach((o) => { laughers[o.id] = []; });
    Object.entries(funnyVotes || {}).forEach(([key, optionId]) => {
        const option = options.find((o) => o.id === optionId);
        if (!option || (option.kind === 'fake' && option.authorKey === key)) return;
        laughers[option.id].push(key);
        if (option.kind === 'fake') laughs[option.authorKey] = (laughs[option.authorKey] || 0) + 1;
    });
    const funny = options
        .filter((o) => o.kind === 'fake' && laughers[o.id].length >= FUNNY_MIN_VOTES)
        .map((o) => ({ id: o.id, text: o.text, authorKey: o.authorKey, laughKeys: laughers[o.id], points: FUNNY_POINTS }))
        .sort((a, b) => b.laughKeys.length - a.laughKeys.length);
    funny.forEach((f) => { points[f.authorKey] = (points[f.authorKey] || 0) + f.points; });

    const results = options.map((o) => ({
        ...o,
        voterKeys: voters[o.id],
        laughKeys: laughers[o.id],
        points: o.kind === 'truth' ? TRUTH_POINTS : o.kind === 'fake' ? voters[o.id].length * FOOL_POINTS : 0,
    }));
    return { points, fooled, found, fellFor, laughs, funny, results: revealOrder(results) };
};

/** 'nobody', 'everyone' or 'some': who found the truth (the narrator has a line for the first two) */
export const truthOutcome = (foundCount, playerCount) => {
    if (!foundCount) return 'nobody';
    return foundCount >= playerCount ? 'everyone' : 'some';
};

/** The question with the real answer in its blank, the way the narrator reads it out: "A group of ferrets is called a business." */
export const fillBlank = (question = '', answer = '') => String(question).replace(/_{2,}/, answer)
    .replace(/(^|[^.])\.\.(?!\.)/g, '$1.');   // "ring at 4 a.m.." -> "ring at 4 a.m."

/**
 * The order of the reveal: the fakes somebody fell for, fewest votes first (ours among them), then the real answer.
 * Fakes nobody picked go at the end with `quiet: true` (the TV lists them without stopping on each).
 */
export const revealOrder = (results) => {
    const picked = results.filter((r) => r.kind !== 'truth' && r.voterKeys.length > 0)
        .sort((a, b) => a.voterKeys.length - b.voterKeys.length);
    const truth = results.filter((r) => r.kind === 'truth');
    const unpicked = results.filter((r) => r.kind !== 'truth' && r.voterKeys.length === 0).map((r) => ({ ...r, quiet: true }));
    return [...picked, ...truth, ...unpicked];
};

// How long the TV's reveal takes (src/features/FakeOut/fakeOutShared.js uses the same numbers): a moment to start,
// one beat for each fake somebody fell for, a longer one for the truth (at least `truth`: see truthBeatMs), one for
// the funniest fakes when there are any, then the scores (the round's top agent for 3.5 s, then the board, while the
// narrator sums them up)
export const REVEAL_TIMING = { start: 1500, fake: 4500, truth: 5500, funny: 6000, scores: 12000 };

// 🎙️ After the truth's bell the narrator reads it out in its sentence ("A group of ferrets is called a business."),
// then says the line when nobody, or everybody, found it. The truth's beat stretches to fit: the voice starts `at`
// into it (VERDICT_MS.truth + LINE_AFTER_MS in src/features/FakeOut/fakeOutMoments.js), about `perWord` a word, `line`
// for the line, and a breath `after`. The reveal sends the result as `truthMs`, so the screens don't work it out.
export const TRUTH_SPEECH = { at: 1950, perWord: 380, line: 3200, after: 900 };
const wordCount = (text = '') => String(text).trim().split(/\s+/).filter(Boolean).length;
export const truthBeatMs = (sentence, hasLine = false) => Math.max(
    REVEAL_TIMING.truth,
    TRUTH_SPEECH.at + wordCount(sentence) * TRUTH_SPEECH.perWord + (hasLine ? TRUTH_SPEECH.line : 0) + TRUTH_SPEECH.after,
);

export const revealDuration = (results, { truthMs = REVEAL_TIMING.truth, funny = [] } = {}) => {
    const beats = results.filter((r) => !r.quiet && r.kind !== 'truth').length;
    return REVEAL_TIMING.start + beats * REVEAL_TIMING.fake + truthMs + (funny.length ? REVEAL_TIMING.funny : 0) + REVEAL_TIMING.scores;
};

/** Who's ahead: the top score (everyone tied on it), or nobody when it's still 0 */
export const leadersOf = (players) => {
    const top = Math.max(0, ...players.map((p) => p.score || 0));
    return top > 0 ? players.filter((p) => (p.score || 0) === top) : [];
};

// ===================== 🤖 BOTS =====================
// A computer player (sockets/bots.js) writes one of the question's own house fakes (every question has at least
// MIN_HOUSE_FAKES, written to sound true). With more bots than house fakes, a number answer gets a near miss and
// anything else gets a silly stand-by. When it picks, it finds the truth some of the time, like a person would.

export const BOT_TRUTH_CHANCE = 0.4;   // how often a bot picks the real answer
export const BOT_FUNNY_CHANCE = 0.6;   // how often it picks a funniest fake (otherwise "none of them")
// Stand-by fakes for when the house fakes run out: silly enough to fit (or not) most blanks
export const BOT_SPARE_FAKES = ['a rubber chicken', 'Belgium', 'spaghetti', 'a very confused goose', 'Tuesday', 'Grandma',
    'a haunted toaster', 'the 1970s', 'cheese', 'a lighthouse keeper', 'jazz', 'Ohio', 'penguins', 'a tiny hat', 'glitter',
    'a wizard', 'pickles', 'bubble wrap', 'the moon', 'meatloaf'];

// The truth with its number moved a little: "68 years" -> "52 years". Null when there's no number in it.
export const nearMiss = (answer, rng = Math.random) => {
    const match = String(answer || '').match(/\d[\d,]*(\.\d+)?/);
    if (!match) return null;
    const value = Number(match[0].replace(/,/g, ''));
    if (!Number.isFinite(value)) return null;
    const factor = rng() < 0.5 ? 0.55 + rng() * 0.3 : 1.2 + rng() * 0.6;
    let next = value * factor;
    next = value >= 1000 ? Math.round(next / 100) * 100 : value >= 20 ? Math.round(next) : Math.max(1, Math.round(next));
    if (next === value) next = value + 1 + Math.floor(rng() * 3);
    const shown = match[0].includes(',') ? next.toLocaleString('en-US') : String(next);
    return answer.replace(match[0], shown);
};

/**
 * A bot's fake for this question: a house fake nobody's written yet, else a near miss or a stand-by.
 * `taken`: the fakes already in this round (people's and other bots').
 */
export const botFake = (question, taken = [], rng = Math.random) => {
    const fresh = (text) => text && !isTruth(text, question) && !taken.some((t) => isSameAnswer(t, text));
    const house = shuffle((question.fakes || []).map(cleanFake), rng).find(fresh);
    if (house) return house;
    for (let tries = 0; tries < 5; tries++) {
        const near = nearMiss(question.a, rng);
        if (near && fresh(cleanFake(near))) return cleanFake(near);
    }
    return shuffle(BOT_SPARE_FAKES, rng).find(fresh) || null;
};

/** The answer a bot picks as the truth: an option id (never its own fake) */
export const botPick = (options, ownKey, rng = Math.random) => {
    const choices = (options || []).filter((o) => !(o.kind === 'fake' && o.authorKey === ownKey));
    if (!choices.length) return null;
    const truth = choices.find((o) => o.kind === 'truth');
    const others = choices.filter((o) => o.kind !== 'truth');
    if (truth && (rng() < BOT_TRUTH_CHANCE || !others.length)) return truth.id;
    return others[Math.floor(rng() * others.length)].id;
};

/** The fake a bot picks as the funniest (someone else's), or null for "none of them" */
export const botFunny = (options, ownKey, rng = Math.random) => {
    const fakes = (options || []).filter((o) => o.kind === 'fake' && o.authorKey !== ownKey);
    if (!fakes.length || rng() >= BOT_FUNNY_CHANCE) return null;
    return fakes[Math.floor(rng() * fakes.length)].id;
};
