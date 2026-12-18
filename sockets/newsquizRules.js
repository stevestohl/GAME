// 📰 The news quiz's rules: the order of the show, the clocks, and the points.
// The name, the point values and the host's lines are in shared/newsQuiz.js; checking a fake and mixing the answers are
// Fake Out's own rules (fakeoutRules.js). No sockets or database here: node --test sockets/newsquizRules.test.js
import { POINTS, partOf } from "../shared/newsQuiz.js";
import { buildOptions, scoreRound, voteSeconds } from "./fakeoutRules.js";

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 10;

const SECOND = 1000;
const wordCount = (text = '') => String(text).trim().split(/\s+/).filter(Boolean).length;
const readMs = (text) => wordCount(text) * 400;   // about how long the host takes to say it

// ---------- ⏱️ The clocks ----------
// Seconds to answer: a fixed amount, plus the time it takes the host to read the question out
export const answerSeconds = (q) => {
    const reading = Math.ceil(readMs(q.question) / SECOND);
    if (q.type === 'fakeout') return 50 + reading;
    return (q.type === 'truefalse' ? 13 : 20) + reading;
};
export { voteSeconds };

// The parts where the host talks and nobody has to do anything. The TV says when he's finished; `min` keeps a short line
// (or a TV with the voice off) on screen long enough to read, and `max` moves the game on if the TV never answers.
export const talkTime = (text, { min = 2500, extra = 8000 } = {}) => ({ min, max: min + readMs(text) * 1.6 + extra });

// The reveal: a moment of suspense, then (in a fake out) each fake somebody fell for, then the real answer
export const REVEAL = { suspense: 1600, fake: 3600, after: 4500 };
export const truthAt = (results) => REVEAL.suspense + results.filter((r) => !r.isRight && !r.quiet).length * REVEAL.fake;

// ---------- The show ----------
/**
 * What comes after `state`, for the question at `index` (0-based) of `questions`: { state, index }.
 *   segment -> leadin -> question, or write then vote -> reveal -> leadout -> scores (at the end of a part) -> ... -> final
 * A bumper is skipped when the question doesn't have one, and a short show has fewer parts (shared/newsQuiz.js showParts).
 */
export const nextStep = (state, index, questions) => {
    const q = questions[index];
    const ask = (i) => ({ state: questions[i].type === 'fakeout' ? 'write' : 'question', index: i });
    const open = (i) => (questions[i].leadIn ? { state: 'leadin', index: i } : ask(i));
    const isNewPart = (i) => i === 0 || partOf(i + 1, questions.length) !== partOf(i, questions.length);
    const start = (i) => (isNewPart(i) ? { state: 'segment', index: i } : open(i));
    const finish = () => {
        if (index + 1 >= questions.length) return { state: 'final', index };
        return isNewPart(index + 1) ? { state: 'scores', index } : start(index + 1);
    };
    switch (state) {
        case 'rules': return start(0);
        case 'segment': return open(index);
        case 'leadin': return ask(index);
        case 'write': return { state: 'vote', index };
        case 'question':
        case 'vote': return { state: 'reveal', index };
        case 'reveal': return q.leadOut ? { state: 'leadout', index } : finish();
        case 'leadout': return finish();
        case 'scores': return start(index + 1);
        default: return { state: 'final', index };
    }
};

// ---------- The answers ----------
const shuffle = (list, rng) => {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
};

// Typed fakes and ours look alike: the first letter is always a capital, so it can't give the real one away
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);

/** A question as fakeoutRules.js knows it */
export const asFakeOut = (q) => ({ q: q.question, a: q.answer, accept: q.accept, fakes: q.fakes });

/**
 * What players pick from: [{ id, text, kind, authorKey }], with kind 'truth', 'fake' (a player's), 'house' (ours) or
 * 'wrong' (multiple choice and true/false). `fakes`: [{ key, text }], for a fake out.
 */
export const optionsFor = (q, fakes = [], rng = Math.random) => {
    if (q.type === 'fakeout') return buildOptions(asFakeOut(q), fakes, rng).map((o) => ({ ...o, text: capital(o.text) }));
    const list = q.type === 'truefalse' ? ['True', 'False'] : shuffle([q.answer, ...q.wrong], rng);
    return list.map((text, i) => ({ id: `o${i + 1}`, text, kind: text === q.answer ? 'truth' : 'wrong', authorKey: null }));
};

/**
 * The points for a question. `picks`: { [player key]: option id }
 * Returns { points, right: [keys], fooled: { [key]: how many fell for their fake }, results } with `results` in the order
 * they're shown: in a fake out, the fakes somebody fell for and then the real answer (the rest are `quiet`); otherwise
 * the order they were on screen.
 */
export const scoreQuestion = (q, options, picks) => {
    const { found, fooled, results } = scoreRound(options, picks);
    const points = {};
    found.forEach((key) => { points[key] = POINTS[q.type]; });
    Object.entries(fooled).forEach(([key, n]) => { points[key] = (points[key] || 0) + n * POINTS.fooled; });
    const shown = q.type === 'fakeout' ? results : options.map((o) => results.find((r) => r.id === o.id));
    return {
        points,
        right: found,
        fooled,
        results: shown.map(({ id, text, kind, authorKey, voterKeys, quiet }) => ({
            id, text, kind, authorKey, voterKeys, isRight: kind === 'truth', quiet: q.type !== 'fakeout' || !!quiet,
        })),
    };
};
