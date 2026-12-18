// 📰 The comedy news quiz: what the server, the game's screens and the admin tab all need to agree on.
// Plain data and small functions, no imports, so both sides can load it.

// ✏️ THE NAME. This is the only place it's written: change it here (then rebuild the bundle) and the home page, the
// game, the admin tab and the host all follow. (Inside the code the game is always "newsquiz", whatever it's called.)
export const GAME_NAME = 'Slow News Night';

export const QUESTIONS_PER_DECK = 20;

// The question types, and the points for each. A right true/false is worth half: it's a coin flip. In a fake out, the
// real answer is worth the same as any other right answer, and each player who falls for your fake gets you a bit more.
export const QUESTION_TYPES = [
    { id: 'choice', label: 'Multiple choice' },
    { id: 'truefalse', label: 'True / false' },
    { id: 'fakeout', label: 'Fake out' },
];
export const isQuestionType = (type) => QUESTION_TYPES.some((t) => t.id === type);
export const POINTS = { choice: 100, truefalse: 50, fakeout: 100, fooled: 50 };

// The show's four parts, five questions each, in the order the questions are written
export const SEGMENTS = [
    { name: 'Front Page', line: 'We begin on the Front Page.' },
    { name: 'Page Two', line: 'Page Two. The editor stopped reading here, but we go on.' },
    { name: 'The Fine Print', line: 'The Fine Print. Please hold your phone a little closer.' },
    { name: 'Back Page', line: 'And finally, the Back Page. Five questions left, and then we can all go to bed.' },
];
export const QUESTIONS_PER_SEGMENT = QUESTIONS_PER_DECK / SEGMENTS.length;
/** Which part a question (1 to 20) is in, 0 to 3 */
export const segmentOf = (slot) => Math.min(SEGMENTS.length - 1, Math.floor((slot - 1) / QUESTIONS_PER_SEGMENT));

// What fits on the TV, the phones and in one line from the host
export const LIMITS = { question: 220, answer: 80, fake: 40, line: 300, wrong: 3, minFakes: 3, maxFakes: 8, maxAccept: 20, pictures: 4 };

// Where the answer goes in a question, if it has a blank (a question doesn't need one)
export const BLANK = '_____';

// ---------- 📅 The weeks ----------
// A deck covers the week ending on a Friday, every two weeks, and is named by that Friday ("2026-12-25").
export const FIRST_WEEK = '2026-12-25';
export const DAYS_BETWEEN_DECKS = 14;
const DAY = 24 * 60 * 60 * 1000;
const toDay = (date) => Date.parse(`${date}T00:00:00Z`);
export const addDays = (date, days) => new Date(toDay(date) + days * DAY).toISOString().slice(0, 10);

export const isDeckWeek = (week) => {
    if (typeof week !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(week) || Number.isNaN(toDay(week))) return false;
    const days = (toDay(week) - toDay(FIRST_WEEK)) / DAY;
    return days >= 0 && days % DAYS_BETWEEN_DECKS === 0;
};

// Decks go live on the Thursday night before that Friday, at 6 PM Pacific (9 PM in New York), summer or winter time
const LIVE_HOUR = 18;
const LIVE_ZONE = 'America/Los_Angeles';
export const goesLiveAt = (week) => {
    const thursday = addDays(week, -1);
    const hourThere = new Intl.DateTimeFormat('en-US', { timeZone: LIVE_ZONE, hour: 'numeric', hourCycle: 'h23' });
    const tries = [8, 7].map((offset) => new Date(Date.parse(`${thursday}T00:00:00Z`) + (LIVE_HOUR + offset) * 60 * 60 * 1000));
    return tries.find((date) => Number(hourThere.format(date)) === LIVE_HOUR) || tries[0];
};

/** Every week from the first one to a few beyond `now` (at least six in all) */
export const deckWeeks = (now = Date.now(), ahead = 4) => {
    const weeks = [];
    for (let week = FIRST_WEEK; weeks.length < 6 || toDay(week) < now + ahead * DAYS_BETWEEN_DECKS * DAY; week = addDays(week, DAYS_BETWEEN_DECKS)) weeks.push(week);
    return weeks;
};

/** "Friday, December 25, 2026" (or shorter, "Dec 25, 2026") */
export const weekLabel = (week, { short = false } = {}) => new Date(toDay(week)).toLocaleDateString('en-US', {
    timeZone: 'UTC', ...(short ? { month: 'short' } : { weekday: 'long', month: 'long' }), day: 'numeric', year: 'numeric',
});

// ---------- 🎙️ What the host says ----------
// In one place so the lines can be recorded ahead of a game (controllers/newsVoice.js) word for word as the TV asks for
// them. Nothing here has a player's name in it: those lines are in src/features/NewsQuiz/newsQuizShared.js.
export const RULES_LINES = [
    `Good evening. This is ${GAME_NAME}, and I'm awake, technically.`,
    `Twenty questions about the week's headlines. Some are multiple choice, for ${POINTS.choice} points each.`,
    `Some are true or false, for ${POINTS.truefalse}, because a coin could do it.`,
    `And for some, you write a fake answer. Find the real one for ${POINTS.fakeout} points, and get ${POINTS.fooled} more for everyone who falls for yours.`,
    'Most points at the end wins. Phones ready. Let\'s get this over with.',
];
export const WRITE_LINE = 'Write a fake answer. Make it sound real.';
export const VOTE_LINE = 'One of these is real. Pick it.';
export const SCORES_LINE = "Let's check the scores.";
export const LAST_SCORES_LINE = "That's the news. Now, the only headline that matters.";

const sentence = (text) => (/[.!?…]["'”’)]*$/.test(text) ? text : `${text}.`);
/** The question with its answer in the blank, or just the answer */
const answerLine = (question, answer) => (String(question).includes(BLANK)
    ? sentence(String(question).replace(/_{2,}/, answer)).replace(/(^|[^.])\.\.(?!\.)/g, '$1.')
    : `The real answer: ${sentence(answer)}`);

/** What the host says when a question goes up */
export const askLine = ({ type, question }) => (type === 'truefalse' ? `True or false? ${sentence(question)}` : question);
/** ...and when the answer does. `answer` is the answer as it's shown ("True", "False", or the right one) */
export const revealLine = ({ type, question, answer }) => {
    if (type === 'truefalse') return answer === 'True' ? "It's true. It really happened." : "It's false. We made that up.";
    return type === 'fakeout' ? answerLine(question, answer) : `The answer is ${sentence(answer)}`;
};

/** A multiple choice or true/false question's right answer, as the screens show it */
export const rightAnswer = (q) => (q.type === 'truefalse' ? (q.isTrue ? 'True' : 'False') : q.answer);

/** Every line a question needs, for recording ahead */
export const questionLines = (q) => [
    q.leadInLine,
    askLine(q),
    revealLine({ type: q.type, question: q.question, answer: rightAnswer(q) }),
    q.leadOutLine,
].filter(Boolean);

/** The lines every game uses, whatever the deck */
export const showLines = () => [...RULES_LINES, ...SEGMENTS.map((s) => s.line), WRITE_LINE, VOTE_LINE, SCORES_LINE, LAST_SCORES_LINE];
