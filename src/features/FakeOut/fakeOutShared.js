import { useEffect, useState } from 'react';
import { serverNow } from '../../serverClock.js';

// 🎭 Fake Out: the settings and helpers the screens share. The server keeps the questions, checks every fake against
// the real answer and adds up the points (sockets/fakeout_handler.js, sockets/fakeoutRules.js); the screens never
// know the real answer until the reveal.

export const ROUND_OPTIONS = [3, 5, 7];
export const DEFAULT_ROUNDS = 5;
export const WRITE_TIME_OPTIONS = [
    { value: 45, label: '45 sec' },
    { value: 60, label: '60 sec' },
    { value: 90, label: '90 sec' },
];
export const DEFAULT_WRITE_TIME = 60;
export const MAX_FAKE_LENGTH = 40;
export const FOOL_POINTS = 100;
export const TRUTH_POINTS = 50;

// The TV's reveal, beat by beat (the same numbers as REVEAL_TIMING in sockets/fakeoutRules.js, which sets how long
// the server waits). The scores start with the round's top agent (WINNER_MS in fakeOutMoments.js).
export const REVEAL_TIMING = { start: 1500, fake: 4500, truth: 5500, scores: 10500 };

/**
 * Where the reveal is up to, from when it started: which result is showing (`index`, into the ones that get a beat),
 * how far into its beat (`beatMs`), or `scores` once every answer has had its turn (and `beatMs` how far into those).
 */
export function revealStep(reveal, elapsedMs) {
    const beats = (reveal?.results || []).filter((r) => !r.quiet);
    let t = elapsedMs - REVEAL_TIMING.start;
    if (t < 0) return { index: -1, beatMs: 0, scores: false, beats };
    for (let i = 0; i < beats.length; i++) {
        const length = beats[i].kind === 'truth' ? REVEAL_TIMING.truth : REVEAL_TIMING.fake;
        if (t < length) return { index: i, beatMs: t, scores: false, beats };
        t -= length;
    }
    return { index: beats.length, beatMs: t, scores: true, beats };
}

/** Milliseconds since the reveal started, on the server's clock, ticking along every `tick` ms (frozen while paused) */
export function useRevealClock(reveal, isPaused, tick = 200) {
    const [elapsed, setElapsed] = useState(0);
    const startedAt = reveal?.startedAt;
    useEffect(() => {
        if (!startedAt || isPaused) return undefined;
        const update = () => setElapsed(Math.max(0, serverNow() - startedAt));
        update();
        const timer = setInterval(update, tick);
        return () => clearInterval(timer);
    }, [startedAt, isPaused, tick]);
    return elapsed;
}

/** Seconds left until the server's `endTime` (null when there's no clock), on the server's clock */
export function useCountdown(endTime) {
    const [timeLeft, setTimeLeft] = useState(null);
    useEffect(() => {
        if (!endTime) { setTimeLeft(null); return undefined; }
        const update = () => setTimeLeft(Math.max(0, Math.ceil((endTime - serverNow()) / 1000)));
        update();
        const timer = setInterval(update, 250);
        return () => clearInterval(timer);
    }, [endTime]);
    return timeLeft;
}

// 🕵️ The music while everyone writes a fake: "Stakeout", our own spy-jazz recording (src/timerMusic.js)
export const WRITE_MUSIC = 'stakeout';

export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const namesList = (names) => (names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);

/** The players (not the TV), in the order they joined; `all` keeps the ones who dropped out but have points */
export const playersOf = (room, all = false) => Object.values(room?.players || {})
    .filter((p) => !p.isCaster && (p.isConnected || (all && (p.score || p.fooled || p.found))))
    .sort((a, b) => a.joinOrder - b.joinOrder);
export const byKey = (room, key) => Object.values(room?.players || {}).find((p) => p.key === key) || null;
export const standings = (room) => [...playersOf(room, true)].sort((a, b) => (b.score || 0) - (a.score || 0) || a.joinOrder - b.joinOrder);

/** The top score's holders (ties share it); nobody while it's still 0 */
export const leadersOf = (room) => {
    const list = playersOf(room, true);
    const top = Math.max(0, ...list.map((p) => p.score || 0));
    return top > 0 ? list.filter((p) => (p.score || 0) === top) : [];
};

/** The best faker and the best truth-finder, for the end */
export const gameStats = (room) => {
    const list = playersOf(room, true);
    const most = (field) => {
        const top = Math.max(0, ...list.map((p) => p[field] || 0));
        return top > 0 ? { count: top, names: list.filter((p) => (p[field] || 0) === top).map((p) => p.name) } : null;
    };
    return { fooled: most('fooled'), found: most('found') };
};

/** The question with its blank split out, so it can be drawn as a gap: ['The dot over an "i" is called a ', '.'] */
export const splitQuestion = (text = '') => {
    const at = text.indexOf('_____');
    return at < 0 ? [text, ''] : [text.slice(0, at), text.slice(at + 5)];
};

/** Option letters: A, B, C... */
export const letterFor = (i) => String.fromCharCode(65 + i);

/** The narrator's welcome on the TV (the same words for each number of rounds, so they're saved and reused) */
export const rulesNarration = (rounds) => [
    'Welcome to Fake Out!',
    'Every round, you get a strange, but true, question. Make up a fake answer that sounds real, and send it from your phone.',
    'Then the real answer is hidden among all your fakes. Pick the one you think is true.',
    `Every friend who falls for your fake gets you ${FOOL_POINTS} points. Find the truth for ${TRUTH_POINTS} more.`,
    `After ${rounds} rounds, the most points wins. Good luck!`,
];
export const VOTE_LINE = 'Now, find the truth!';
export const WRITE_LINE = (round) => `Round ${round}. Write your fakes!`;

export const RULE_STEPS = [
    { icon: 'pencil', title: 'Write a fake', text: 'A strange but true question. Make up an answer that sounds real.' },
    { icon: 'search', title: 'Find the truth', text: 'The real answer hides among the fakes. Pick the one you think is true.' },
    { icon: 'mask', title: 'Fool your friends', text: `+${FOOL_POINTS} for everyone who falls for your fake.` },
    { icon: 'check', title: 'Spot it', text: `+${TRUTH_POINTS} for picking the real answer.` },
];
