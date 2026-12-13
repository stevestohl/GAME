// 🎬 The end credits' own songs, our own recordings (made in audio-originals/credits-songs), each game its own:
//   couch:  "Couch Potato Strut", Couch Cast's credits (CouchCastCredits.jsx), a disco-soul band while the crew chases the cat
//   circus: "Human Cannonball", 3 Ring Circus's credits (DodgeballCredits in Mixup/Dodgeball.jsx), a circus band while
//           the ringmaster fires a clown out of a cannon
// (Trivia Cast keeps its "Curtain Call", TriviaCast/curtainCallMusic.js, whose bars keep time with its curtains.)
// Each file is laid out the same way: a two-bar intro, the body (bars 2-25), which goes round for as long as the credits
// roll, a run-out, then the ending (bars 29-30: hits, a held chord, and a last short hit on the fourth beat). When the
// credits are over it jumps to the ending on the next bar line.
// It's part of the soundtrack, so the caster's 🔇 music button silences it like the rest.

import { getAudioContext } from './chime.js';
import { isMusicMuted, onMusicMuteChange } from './musicMute.js';
import { duckCreditsMarch } from './celebrationSounds.js';

const SONGS = {
    couch: { src: '/audio/CouchCastPotatoStrut.m4a', bar: 2.0, volume: 0.46 },
    circus: { src: '/audio/CircusHumanCannonball.m4a', bar: 4 * 60 / 180, volume: 0.42 },
};
const FIRST = 2;                 // the body: bars 2-25 go round
const LOOP_TO = 26;
const ENDING = 29;               // where the ending starts in the file
const LAST_HIT = 1.75;           // bars from the start of the ending to its last hit
const LOOP_FADE = 0.02;          // seconds blended across the loop's join
const DUCKED = 0.25;             // how much is left while the giant cat meows

const songs = {};                // id → decoded buffer
const loading = {};              // id → its download
let playing = null;              // the song that's on, for ducking

// The file's coding can leave the loop's two ends a hair apart: blend the last moment before the end into the moment
// before the start, so going round doesn't click
const smoothLoopJoin = (buffer, bar) => {
    const rate = buffer.sampleRate;
    const fade = Math.round(LOOP_FADE * rate);
    const s = Math.round(FIRST * bar * rate);
    const e = Math.round(LOOP_TO * bar * rate);
    for (let c = 0; c < buffer.numberOfChannels; c++) {
        const data = buffer.getChannelData(c);
        for (let i = 0; i < fade; i++) {
            const t = (i + 1) / fade;
            data[e - fade + i] = data[e - fade + i] * Math.cos(t * Math.PI / 2) + data[s - fade + i] * Math.sin(t * Math.PI / 2);
        }
    }
};

/** Start downloading a credits song (the TV does this once the game's under way, so it's ready for the end) */
export function preloadCreditsSong(id) {
    const ctx = getAudioContext();
    const song = SONGS[id];
    if (!ctx || !song || loading[id]) return loading[id];
    loading[id] = fetch(song.src)
        .then((res) => {
            if (!res.ok) throw new Error(`${song.src}: ${res.status}`);
            return res.arrayBuffer();
        })
        .then((data) => new Promise((resolve, reject) => ctx.decodeAudioData(data, resolve, reject)))
        .then((buffer) => {
            smoothLoopJoin(buffer, song.bar);
            songs[id] = buffer;
            return buffer;
        })
        .catch(() => { loading[id] = null; return null; });
    return loading[id];
}

/**
 * Start a credits song from its intro. Returns null if it hasn't downloaded yet (the credits fall back to the
 * browser-made march), else:
 *   finish(): the credits are over, so end it on the next bar line
 *   stop():   the credits are gone (Play Again, or they're over): fade out, but never before the last hit
 */
export function startCreditsSong(id) {
    const ctx = getAudioContext();
    const buffer = songs[id];
    if (!ctx || !buffer) return null;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const { bar, volume } = SONGS[id];

    const out = ctx.createGain();
    const level = () => (isMusicMuted() ? 0.0001 : volume);
    out.gain.setValueAtTime(level(), ctx.currentTime);
    out.connect(ctx.destination);
    let fading = false;
    let duckedUntil = 0;
    const stopWatchingMute = onMusicMuteChange(() => {
        if (!fading && ctx.currentTime >= duckedUntil) out.gain.setTargetAtTime(level(), ctx.currentTime, 0.05);
    });

    const main = ctx.createGain();
    main.connect(out);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = FIRST * bar;
    source.loopEnd = LOOP_TO * bar;
    source.connect(main);
    const t0 = ctx.currentTime + 0.05;
    source.start(t0);

    let lastHitAt = null;         // set once the ending is on its way
    let done = false;
    const cleanUp = (afterSeconds) => {
        setTimeout(() => {
            stopWatchingMute();
            out.disconnect();
        }, afterSeconds * 1000);
    };

    const me = {
        finish() {
            if (done || lastHitAt !== null) return;
            const now = ctx.currentTime;
            // The next bar line at least 60 ms away (not in the middle of the intro)
            const barsIn = Math.max(FIRST, Math.ceil((now + 0.06 - t0) / bar));
            const when = t0 + barsIn * bar;
            const ending = ctx.createBufferSource();
            ending.buffer = buffer;
            ending.connect(out);
            ending.start(when, ENDING * bar);
            main.gain.setValueAtTime(1, when);
            main.gain.linearRampToValueAtTime(0.0001, when + 0.12);
            source.stop(when + 0.15);
            lastHitAt = when + LAST_HIT * bar;
            cleanUp(when - now + buffer.duration - ENDING * bar + 0.5);
        },
        stop() {
            if (done) return;
            done = true;
            fading = true;
            if (playing === me) playing = null;
            const now = ctx.currentTime;
            // During the ending, let the last hit land and ring a moment first. Stopped before it's even got going
            // (React's development mode starts the credits twice), it goes at once, so the two don't overlap.
            const justStarted = now < t0 + 0.3;
            const from = lastHitAt !== null ? Math.max(now, lastHitAt + 1) : now;
            out.gain.cancelScheduledValues(now);
            out.gain.setValueAtTime(out.gain.value, now);
            out.gain.setTargetAtTime(0.0001, from, lastHitAt !== null ? 0.5 : justStarted ? 0.005 : 0.2);
            if (lastHitAt === null) {
                try { source.stop(now + (justStarted ? 0.05 : 1.5)); } catch (err) { /* already stopped */ }
                cleanUp(2);
            }
        },
        duck(seconds) {
            if (fading) return;
            const now = ctx.currentTime;
            duckedUntil = now + seconds;
            out.gain.cancelScheduledValues(now);
            out.gain.setValueAtTime(out.gain.value, now);
            out.gain.setTargetAtTime(level() * DUCKED, now, 0.04);
            out.gain.setTargetAtTime(level(), now + seconds, 0.2);
        },
    };
    playing = me;
    return me;
}

/** Drop the credits music (the song, or the march standing in for it) for a moment, so a sound effect comes through */
export function duckCreditsMusic(seconds) {
    playing?.duck(seconds);
    duckCreditsMarch(seconds);
}
