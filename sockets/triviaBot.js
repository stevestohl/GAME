// 🤖 Trivia for bots: Trivia Cast (TV and just phones) and 3 Ring Circus's Quiz It.
// Plain functions, no sockets: node --test sockets/triviaBot.test.js
//
// A bot gets it right about as often as an average player would: more on easy questions, less on hard ones.
// These chances are for the right answer overall (lucky guesses included), so otherwise it picks a wrong one.

export const KNOWS = { easy: 0.75, medium: 0.6, hard: 0.45 };
export const KNOWS_DEFAULT = 0.6;

/** How likely a bot is to pick the right answer to a question of this difficulty */
export const chanceRight = (difficulty) => KNOWS[String(difficulty || '').toLowerCase()] ?? KNOWS_DEFAULT;

/** The answer a bot taps: one of `options` (the right one, `correct`, with chanceRight's odds) */
export const botAnswer = (options, correct, difficulty, rng = Math.random) => {
    const list = (options || []).filter((o) => o !== undefined && o !== null && o !== '');
    if (!list.length) return null;
    const wrong = list.filter((o) => o !== correct);
    if (list.includes(correct) && (rng() < chanceRight(difficulty) || !wrong.length)) return correct;
    return wrong[Math.floor(rng() * wrong.length)];
};

/**
 * When the bot taps, in ms after the question goes up: somewhere in the first part of the clock, never in the last few
 * seconds (so it never holds anyone up). `timeMs` is the question's clock.
 */
export const answerDelay = (timeMs, rng = Math.random) => {
    const earliest = Math.min(2500, timeMs * 0.2);
    const latest = Math.max(earliest + 500, Math.min(timeMs * 0.6, timeMs - 5000));
    return Math.round(earliest + (latest - earliest) * rng());
};
