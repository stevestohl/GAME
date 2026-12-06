import { useEffect, useRef } from 'react';
import { serverNow } from '../../serverClock.js';
import { speak, preloadVoice } from '../../voice.js';
import { REVEAL_TIMING, playersOf, standings } from './fakeOutShared.js';
import { playFakeOutSound, playSpySound } from './fakeOutSounds.js';

// 🔔 The reveal's big moments, kept in one place so the TV and (on just phones) the leader's phone do the same thing
// at the same time: the verdict on each answer (a bell for the truth, a "waa waaa" for a fake), the narrator's line
// when nobody, or everybody, found the truth, and the brass sting for the round's top agent.

/** When the verdict lands in an answer's beat (FakeOutTV.jsx's RevealBeat stamps it then) */
export const VERDICT_MS = { truth: 1200, fake: 2200 };
/** The round's top agent gets this long at the start of the scores, before the board */
export const WINNER_MS = 3500;
/** The narrator's line comes this long after the truth's bell */
const LINE_AFTER_MS = 750;

// Nobody found the truth...
export const NOBODY_LINES = [
    'Looks like no one got it that time.',
    'Like my keys, the truth was hard to find!',
    'Nobody? Not even a lucky guess?',
    'Zero for everyone. The fakers win this one.',
    'The truth is out there. Just not in this room.',
    'Nobody found it. Are you all spies?',
    'Well, that went great. For the liars.',
    'Hidden in plain sight, and nobody saw it.',
];
// ...or everybody did
export const EVERYONE_LINES = [
    'Everybody got it! Your fakes need work.',
    "A clean sweep! The truth didn't stand a chance.",
    'All of you? Geniuses, or terrible fakes?',
    'Unanimous! Somebody tell the fakers.',
    'Everyone found it. Even the trench coat got that one.',
    'Too easy! Fakers, step up your game.',
    'Look at you, a room full of truth detectives.',
];

const hash = (text = '') => [...String(text)].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);

/**
 * Which line a round gets. Every screen works out the same one: the server deals each game a `lineSeed`, and the
 * rounds step through the list from there, so a game never hears the same line twice.
 */
const lineFor = (lines, room, round) => lines[((room?.lineSeed ?? hash(room?.roomCode)) + (round || 1)) % lines.length];

/** 'nobody', 'everyone' or 'some': who found the truth this round */
export const truthOutcome = (room, result) => {
    const found = result?.voterKeys?.length || 0;
    if (!found) return 'nobody';
    return found >= playersOf(room).length ? 'everyone' : 'some';
};

/** The narrator's line for the truth, or null when some found it and some didn't */
export const truthLine = (room, outcome, round = room?.round) => {
    if (outcome === 'nobody') return lineFor(NOBODY_LINES, room, round);
    if (outcome === 'everyone') return lineFor(EVERYONE_LINES, room, round);
    return null;
};

/** Fetch both of this round's possible lines while everyone's still picking */
export const preloadTruthLines = (room) => {
    if (!room?.roomCode) return;
    preloadVoice([truthLine(room, 'nobody'), truthLine(room, 'everyone')], room.roomCode);
};

/** The round's top scorers (a tie shares it); nobody when nobody scored */
export const roundWinnersOf = (room) => {
    const list = standings(room);
    const top = Math.max(0, ...list.map((p) => p.roundPoints || 0));
    return top > 0 ? list.filter((p) => (p.roundPoints || 0) === top) : [];
};

/** What the spies along the bottom need to know about an answer: what it is, and (for the truth) who found it */
export const revealSceneParams = (room, result, index) => {
    const outcome = result.kind === 'truth' ? truthOutcome(room, result) : null;
    return {
        kind: result.kind,
        verdictMs: VERDICT_MS[result.kind === 'truth' ? 'truth' : 'fake'],
        outcome,
        line: outcome ? truthLine(room, outcome, room.reveal?.round) : null,
        variant: (room.reveal?.round || 0) + index + (room.lineSeed || 0),
        voters: result.voterKeys.length,
    };
};

/** Every moment in a reveal, in milliseconds from its start: { key, at, run } */
const momentsOf = (room, reveal) => {
    const beats = (reveal.results || []).filter((r) => !r.quiet);
    const moments = [];
    let t = REVEAL_TIMING.start;
    beats.forEach((beat) => {
        const isTruth = beat.kind === 'truth';
        const verdict = t + (isTruth ? VERDICT_MS.truth : VERDICT_MS.fake);
        moments.push({ key: `${beat.id}:verdict`, at: verdict, run: () => playFakeOutSound(isTruth ? 'truth' : 'fake') });
        if (isTruth) {
            const line = truthLine(room, truthOutcome(room, beat), reveal.round);
            if (line) moments.push({ key: `${beat.id}:line`, at: verdict + LINE_AFTER_MS, run: () => speak(line, room.roomCode) });
        }
        t += isTruth ? REVEAL_TIMING.truth : REVEAL_TIMING.fake;
    });
    // 🎷 The round's top agent
    moments.push({
        key: 'scores',
        at: t,
        run: () => {
            if (!roundWinnersOf(room).length) return;
            playFakeOutSound('sting');
            playSpySound('cheer', { delay: 0.5 });
        },
    });
    return moments;
};

/**
 * Plays the reveal's sounds and lines on the screen that makes the noise (`enabled`): each once, on time. One that
 * was missed by more than a second (the page was reloaded half way) is skipped. A pause holds them all.
 */
export function useRevealMoments(room, enabled) {
    const reveal = room?.gameState === 'reveal' ? room.reveal : null;
    const startedAt = reveal?.startedAt;
    const isPaused = !!room?.isPaused;
    const done = useRef(new Set());
    const roomRef = useRef(room);
    roomRef.current = room;

    useEffect(() => {
        if (!enabled || !startedAt || isPaused) return undefined;
        const current = roomRef.current;
        const now = serverNow() - startedAt;
        const timers = momentsOf(current, current.reveal).map(({ key, at, run }) => {
            const id = `${current.reveal.round}:${hash(current.reveal.question)}:${key}`;   // (a pause moves startedAt)
            if (done.current.has(id)) return null;
            if (at < now - 1000) { done.current.add(id); return null; }
            return setTimeout(() => {
                done.current.add(id);
                run();
            }, Math.max(0, at - now));
        });
        return () => timers.forEach((timer) => timer && clearTimeout(timer));
    }, [enabled, startedAt, isPaused]);
}
