import { useEffect, useRef } from 'react';
import { serverNow } from '../../serverClock.js';
import { speak, preloadVoice } from '../../voice.js';
import { REVEAL_TIMING, playersOf, standings, byKey, namesList, fillBlank, revealBeats, beatLength } from './fakeOutShared.js';
import { playFakeOutSound, playSpySound } from './fakeOutSounds.js';

// 🔔 The reveal's big moments, kept in one place so the TV and (on just phones) the leader's phone do the same thing
// at the same time: the verdict on each answer (a bell for the truth, a "waa waaa" for a fake), the narrator reading
// out the truth (and a line when nobody, or everybody, found it), the rimshot and the narrator for the funniest fakes,
// and the brass sting for the round's top agent.

/** When the verdict lands in an answer's beat (FakeOutTV.jsx's RevealBeat stamps it then) */
export const VERDICT_MS = { truth: 1200, fake: 2200 };
/** The round's top agent gets this long at the start of the scores, before the board */
export const WINNER_MS = 3500;
/** The narrator reads out the truth this long after its bell (TRUTH_SPEECH.at in sockets/fakeoutRules.js counts on it) */
const LINE_AFTER_MS = 750;
/** The funniest fakes: the rimshot, then the narrator */
const FUNNY_SOUND_MS = 700;
const FUNNY_LINE_MS = 1500;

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

/** 'nobody', 'everyone' or 'some': who found the truth this round (the server says, with the reveal) */
export const truthOutcome = (room, result) => {
    if (room?.reveal?.outcome) return room.reveal.outcome;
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

// 😂 The narrator on the funniest fakes (by whose they were: the fakes themselves are on the screen)
const FUNNY_LINES = [
    (who, many) => `The funniest ${many ? 'fakes go' : 'fake goes'} to ${who}!`,
    (who) => `${who} got the biggest laughs!`,
    (who) => `Comedy gold, from ${who}!`,
    (who) => `${who} cracked you up!`,
];
/** What the narrator says for a round's funniest fakes, or null when there are none */
export const funnyLine = (room, reveal = room?.reveal) => {
    const authors = [...new Set((reveal?.funny || []).map((f) => f.authorKey))].map((key) => byKey(room, key)?.name).filter(Boolean);
    if (!authors.length) return null;
    return lineFor(FUNNY_LINES, room, reveal.round)(namesList(authors), authors.length > 1);
};

/** What the narrator says once the truth's bell has rung: the question with the answer in it, then (maybe) a line */
export const truthSpeech = (room, reveal = room?.reveal) => {
    if (!reveal) return [];
    const truth = (reveal.results || []).find((r) => r.kind === 'truth');
    const line = truthLine(room, truthOutcome(room, truth), reveal.round);
    return [fillBlank(reveal.question, reveal.truth), line].filter(Boolean);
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
    const moments = [];
    let t = REVEAL_TIMING.start;
    revealBeats(reveal).forEach((beat) => {
        if (beat.kind === 'funny') {
            // 🥁 Ba-dum-tss, and whose they were
            const line = funnyLine(room, reveal);
            moments.push({ key: 'funny:sound', at: t + FUNNY_SOUND_MS, run: () => playSpySound('rimshot') });
            if (line) moments.push({ key: 'funny:line', at: t + FUNNY_LINE_MS, run: () => speak(line, room.roomCode) });
        } else {
            const isTruth = beat.kind === 'truth';
            const verdict = t + (isTruth ? VERDICT_MS.truth : VERDICT_MS.fake);
            moments.push({ key: `${beat.id}:verdict`, at: verdict, run: () => playFakeOutSound(isTruth ? 'truth' : 'fake') });
            // 🎙️ The truth, read out in its sentence, then the line when nobody (or everybody) found it
            if (isTruth) moments.push({ key: `${beat.id}:line`, at: verdict + LINE_AFTER_MS, run: () => speak(truthSpeech(room, reveal), room.roomCode) });
        }
        t += beatLength(reveal, beat);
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

    // 🎙️ What the narrator will say in this reveal (nobody knew the truth before it started), fetched straight away
    const revealKey = reveal ? `${reveal.round}:${reveal.question}` : null;
    useEffect(() => {
        const current = roomRef.current;
        if (!enabled || !revealKey || !current?.reveal) return;
        preloadVoice([...truthSpeech(current), funnyLine(current)].filter(Boolean), current.roomCode);
    }, [enabled, revealKey]);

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
