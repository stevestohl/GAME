// 📰 The comedy news quiz: what the server, the game's screens and the admin tab all need to agree on.
// Plain data and small functions, no imports, so both sides can load it.

// ✏️ THE NAME. This is the only place it's written: change it here (then rebuild the bundle) and the home page, the
// game, the admin tab and the host all follow. (Inside the code the game is always "newsquiz", whatever it's called.)
export const GAME_NAME = 'News in Rearview';

// How many questions a week's deck has: 20, unless the owner picks another number for it on the admin tab
export const DEFAULT_QUESTIONS = 20;
export const MAX_QUESTIONS = 50;
export const isDeckSize = (n) => Number.isInteger(n) && n >= 1 && n <= MAX_QUESTIONS;

// The question types, and the points for each. A right true/false is worth half: it's a coin flip. In a fake out, the
// real answer is worth the same as any other right answer, and each player who falls for your fake gets you a bit more.
export const QUESTION_TYPES = [
    { id: 'choice', label: 'Multiple choice' },
    { id: 'truefalse', label: 'True / false' },
    { id: 'fakeout', label: 'Fake out' },
];
export const isQuestionType = (type) => QUESTION_TYPES.some((t) => t.id === type);
export const POINTS = { choice: 100, truefalse: 50, fakeout: 100, fooled: 50 };

const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty'];
/** 1 to 59 as the host says it, at the start of a sentence: "Twenty-five" */
export const numberWord = (n) => {
    const word = n < 20 ? ONES[n] : [TENS[Math.floor(n / 10)], ONES[n % 10]].filter(Boolean).join('-');
    return word.charAt(0).toUpperCase() + word.slice(1);
};
const questionCount = (n) => `${numberWord(n)} ${n === 1 ? 'question' : 'questions'}`;

/**
 * The parts of a show with `total` questions, in order: [{ name, line, first, count }], `first` being the part's first
 * question (from 1). Four parts, or fewer in a short show so each has at least three questions; a show always ends on
 * the Back Page, unless there's only the one part.
 */
const MIN_PER_PART = 3;
export const showParts = (total) => {
    const front = { name: 'Front Page', line: 'We begin on the Front Page.' };
    const two = { name: 'Page Two', line: 'Page Two. The editor stopped reading here, but we go on.' };
    const fine = { name: 'The Fine Print', line: 'The Fine Print. Please hold your phone a little closer.' };
    const back = { name: 'Back Page' };
    const only = { ...front, line: 'We begin on the Front Page. We also end there.' };
    const howMany = Math.max(1, Math.min(4, Math.floor(total / MIN_PER_PART)));
    const parts = [[only], [front, back], [front, two, back], [front, two, fine, back]][howMany - 1];
    const startOf = (i) => Math.floor((i * total) / howMany) + 1;
    return parts.map((part, i) => {
        const count = startOf(i + 1) - startOf(i);
        const line = part.line || `And finally, the Back Page. ${questionCount(count)} left, and then we can all go to bed.`;
        return { name: part.name, line, first: startOf(i), count };
    });
};
/** Which part question `number` (from 1) of `total` is in, from 0 */
export const partOf = (number, total) => showParts(total).filter((part) => part.first <= number).length - 1;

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
export const rulesLines = (total) => [
    `Good evening. This is ${GAME_NAME}. Headlines may be dumber than they appear.`,
    `${questionCount(total)} about the week's headlines. Multiple choice is worth ${POINTS.choice} points.`,
    `True or false is worth ${POINTS.truefalse}, because a coin could do it.`,
    `And in a fake out, you write a fake answer. Find the real one for ${POINTS.fakeout} points, and get ${POINTS.fooled} more for everyone who falls for yours.`,
    "Most points at the end wins. Phones ready. Here's the news.",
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

/** The lines a show with `total` questions uses, whatever they are */
export const showLines = (total) => [...rulesLines(total), ...showParts(total).map((part) => part.line), WRITE_LINE, VOTE_LINE, SCORES_LINE, LAST_SCORES_LINE];
