// 🥁🎺 The end-of-game celebration: a drum roll, then horns, a cymbal crash and a cheering crowd.
// Made in the browser with the Web Audio API, like the chime and the timer music (no audio files).
// They're part of the soundtrack, so the caster's 🔇 music button silences them too.

import { getAudioContext } from './chime.js';
import { isMusicMuted, onMusicMuteChange } from './musicMute.js';
import { onVoiceChange } from './voice.js';

const midi = (note) => 440 * Math.pow(2, (note - 69) / 12);

let noiseBuffer = null;
const getNoise = (ctx) => {
    if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer;
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return noiseBuffer;
};

// A burst of filtered noise (a drum hit, a cymbal, a crowd)
const noise = (ctx, out, t, { vol, attack = 0.002, hold = 0, decay, type = 'bandpass', freq = 2000, q = 0.8 }) => {
    const src = ctx.createBufferSource();
    src.buffer = getNoise(ctx);
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, t);
    filter.Q.setValueAtTime(q, t);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + attack);
    gain.gain.setValueAtTime(vol, t + attack + hold);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + decay);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(t, Math.random());
    src.stop(t + attack + hold + decay + 0.05);
    return { filter, gain };
};

// One brassy horn note: a few slightly detuned saws through a filter that opens as it's blown
const horn = (ctx, out, t, note, length, vol = 0.07) => {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.04);
    gain.gain.setValueAtTime(vol, t + Math.max(0.05, length - 0.08));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length + 0.12);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(600, t);
    filter.frequency.exponentialRampToValueAtTime(2600, t + 0.08);
    filter.connect(gain);
    gain.connect(out);
    [-7, 0, 7].forEach((detune) => {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(midi(note), t);
        osc.detune.setValueAtTime(detune, t);
        osc.connect(filter);
        osc.start(t);
        osc.stop(t + length + 0.2);
    });
};

const kick = (ctx, out, t, vol = 0.6) => {
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(120, t);
    osc.frequency.exponentialRampToValueAtTime(40, t + 0.25);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    osc.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + 0.55);
};

// Everything plays through one output, so it can all be faded out at once
const startOutput = () => {
    if (isMusicMuted()) return null;
    const ctx = getAudioContext();
    if (!ctx) return null;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const out = ctx.createGain();
    out.gain.setValueAtTime(1, ctx.currentTime);
    out.connect(ctx.destination);
    return { ctx, out };
};

let current = null;

/** Stop the celebration sounds (e.g. "Play Again" was tapped) */
export function stopCelebration() {
    if (!current) return;
    const { ctx, out } = current;
    current = null;
    out.gain.cancelScheduledValues(ctx.currentTime);
    out.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.1);
    setTimeout(() => out.disconnect(), 1000);
}

/**
 * 🥁 A snare roll that builds for `seconds`, ending on a big hit.
 * Then 🎺 a fanfare with a cymbal crash, and 📣 the crowd going wild.
 * @param {number} seconds  how long the drum roll lasts (the reveal lands right after)
 */
export function playCelebration(seconds = 3) {
    stopCelebration();
    const output = startOutput();
    if (!output) return;
    current = output;
    const { ctx, out } = output;
    const start = ctx.currentTime + 0.05;

    // --- The drum roll: fast snare strokes that get louder and quicker ---
    let t = start;
    while (t < start + seconds) {
        const progress = (t - start) / seconds;
        noise(ctx, out, t, { vol: 0.05 + progress * 0.22, decay: 0.07, freq: 1800 + progress * 1200, q: 0.6 });
        t += 0.055 - progress * 0.02;
    }
    // A soft rumble under the roll
    noise(ctx, out, start, { vol: 0.08, attack: seconds * 0.9, decay: 0.2, type: 'lowpass', freq: 180, q: 0.5 });

    // --- The reveal: boom, crash and a fanfare (C major: da-da-da-DAAA, then up to the top) ---
    const hit = start + seconds;
    kick(ctx, out, hit, 0.8);
    noise(ctx, out, hit, { vol: 0.35, decay: 2.4, type: 'highpass', freq: 5000, q: 0.4 });   // cymbal crash
    const fanfare = [
        // [beats from the hit, length in beats, notes]
        [0, 0.33, [60, 64, 67]],
        [0.33, 0.33, [60, 64, 67]],
        [0.66, 0.33, [60, 64, 67]],
        [1, 1.5, [65, 69, 72]],
        [2.5, 0.5, [67, 71, 74]],
        [3, 2.5, [72, 76, 79]],
    ];
    const beat = 0.32;
    fanfare.forEach(([at, length, notes]) => notes.forEach((n) => horn(ctx, out, hit + at * beat, n, length * beat)));
    kick(ctx, out, hit + 3 * beat, 0.6);
    noise(ctx, out, hit + 3 * beat, { vol: 0.25, decay: 2, type: 'highpass', freq: 6000, q: 0.4 });

    // --- The crowd: a roar that swells and slowly dies down, with whistles on top ---
    const crowd = noise(ctx, out, hit + 0.1, { vol: 0.16, attack: 0.5, hold: 2.5, decay: 3, type: 'bandpass', freq: 1100, q: 0.4 });
    // Wobble it a little so it sounds like lots of people rather than static
    const wobble = ctx.createOscillator();
    const wobbleDepth = ctx.createGain();
    wobble.frequency.setValueAtTime(5, hit);
    wobbleDepth.gain.setValueAtTime(250, hit);
    wobble.connect(wobbleDepth);
    wobbleDepth.connect(crowd.filter.frequency);
    wobble.start(hit);
    wobble.stop(hit + 6.5);
    // Whistles: quick rising and falling sine sweeps
    [0.6, 1.4, 2.1, 3.0].forEach((at) => {
        const w = hit + at;
        const osc = ctx.createOscillator();
        osc.frequency.setValueAtTime(1800, w);
        osc.frequency.exponentialRampToValueAtTime(2600, w + 0.15);
        osc.frequency.exponentialRampToValueAtTime(1500, w + 0.45);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, w);
        gain.gain.exponentialRampToValueAtTime(0.025, w + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, w + 0.5);
        osc.connect(gain);
        gain.connect(out);
        osc.start(w);
        osc.stop(w + 0.55);
    });
}

// 🏆 Couch Cast's round winner: a burst of quick sounds that follow the TV's screen (CouchCastWinnerRevealTV.jsx,
// timed by winnerTiming.js): a short drum roll with a riser, BOOM, a quick fanfare and a sparkle, a pop and a party
// horn when the name comes up, a tick for every few points, then ka-ching, with a crowd and firework pops on top.
const ROUND_WIN_VOLUME = 0.85;
const ROUND_WIN_DUCKED = 0.35;   // how much is left while the narrator's talking

const ring = (ctx, out, t, freq, { type = 'triangle', vol = 0.12, decay = 0.3, to = null } = {}) => {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t + decay);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    osc.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + decay + 0.03);
    return osc;
};

// 🥳 One toot on a party blower: a buzzy reed that unrolls (its pitch climbs) and rolls back up
const toot = (ctx, out, t, length) => {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(300, t);
    osc.frequency.linearRampToValueAtTime(372, t + length * 0.6);
    osc.frequency.linearRampToValueAtTime(330, t + length);
    const reed = ctx.createBiquadFilter();
    reed.type = 'bandpass';
    reed.frequency.setValueAtTime(1300, t);
    reed.Q.setValueAtTime(1.6, t);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.2, t + 0.03);
    gain.gain.setValueAtTime(0.2, t + length - 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(reed);
    reed.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + length + 0.03);
};

/** Queues the whole thing up, starting at `start` (its own function so it can be recorded and measured) */
export function scheduleRoundWin(ctx, out, start, { roll, name, points, count }) {
    // 🥁 The roll, getting quicker and louder, with something rising underneath it
    let t = start;
    while (t < start + roll - 0.04) {
        const progress = (t - start) / roll;
        noise(ctx, out, t, { vol: 0.22 + progress * 0.5, decay: 0.07, freq: 1700 + progress * 1400, q: 0.5 });
        t += 0.06 - progress * 0.027;
    }
    const riser = ctx.createOscillator();
    riser.type = 'sawtooth';
    riser.frequency.setValueAtTime(110, start);
    riser.frequency.exponentialRampToValueAtTime(880, start + roll);
    const dark = ctx.createBiquadFilter();
    dark.type = 'lowpass';
    dark.frequency.setValueAtTime(300, start);
    dark.frequency.exponentialRampToValueAtTime(3000, start + roll);
    const riserGain = ctx.createGain();
    riserGain.gain.setValueAtTime(0.0001, start);
    riserGain.gain.exponentialRampToValueAtTime(0.02, start + roll * 0.4);
    riserGain.gain.exponentialRampToValueAtTime(0.13, start + roll - 0.03);
    riserGain.gain.exponentialRampToValueAtTime(0.0001, start + roll);
    riser.connect(dark);
    dark.connect(riserGain);
    riserGain.connect(out);
    riser.start(start);
    riser.stop(start + roll + 0.02);

    // 💥 BOOM, crash, and da-da-DAAA
    const hit = start + roll;
    kick(ctx, out, hit, 0.5);
    ring(ctx, out, hit, 90, { type: 'sine', vol: 0.3, decay: 0.9, to: 32 });
    noise(ctx, out, hit, { vol: 0.26, decay: 1.6, type: 'highpass', freq: 5000, q: 0.4 });
    noise(ctx, out, hit, { vol: 0.34, decay: 0.16, freq: 900, q: 0.5 });
    [[0, 0.09, [60, 64, 67, 72]], [0.14, 0.09, [60, 64, 67, 72]], [0.28, 0.55, [65, 69, 72, 77]], [0.9, 0.6, [67, 72, 76, 84]]]
        .forEach(([at, length, notes]) => notes.forEach((n) => horn(ctx, out, hit + at, n, length, 0.055)));
    kick(ctx, out, hit + 0.28, 0.4);
    // ✨ A sparkle running up over the top
    [84, 88, 91, 96, 100, 103].forEach((n, i) => ring(ctx, out, hit + 0.3 + i * 0.055, midi(n), { vol: 0.09, decay: 0.28 }));

    // 🎈 The name: a whoosh and a pop, then toot-TOOOT
    const pop = hit + name;
    const whoosh = noise(ctx, out, pop - 0.2, { vol: 0.14, attack: 0.18, decay: 0.08, freq: 600, q: 1.2 });
    whoosh.filter.frequency.exponentialRampToValueAtTime(3600, pop);
    ring(ctx, out, pop, 260, { type: 'sine', vol: 0.45, decay: 0.09, to: 1050 });
    toot(ctx, out, pop + 0.12, 0.13);
    toot(ctx, out, pop + 0.3, 0.36);

    // 🔢 The points: a quick tick for every ten, climbing, then ka-ching
    const ticks = 10;
    for (let i = 0; i < ticks; i++) {
        ring(ctx, out, hit + points + (i / ticks) * count, 620 * 2 ** (i / 8), { type: 'square', vol: 0.08, decay: 0.06 });
    }
    const ching = hit + points + count;
    noise(ctx, out, ching - 0.07, { vol: 0.22, decay: 0.04, type: 'highpass', freq: 3000, q: 0.7 });
    noise(ctx, out, ching, { vol: 0.16, decay: 0.1, freq: 5200, q: 2 });
    [2217, 2794, 4186].forEach((freq) => ring(ctx, out, ching, freq, { type: 'sine', vol: 0.11, decay: 0.9 }));
    kick(ctx, out, ching, 0.4);

    // 📣 The crowd: a quick roar, clapping, and a couple of whistles
    const crowd = noise(ctx, out, hit + 0.08, { vol: 0.3, attack: 0.4, hold: 2.2, decay: 2.8, freq: 1100, q: 0.4 });
    const wobble = ctx.createOscillator();
    const depth = ctx.createGain();
    wobble.frequency.setValueAtTime(5, hit);
    depth.gain.setValueAtTime(250, hit);
    wobble.connect(depth);
    depth.connect(crowd.filter.frequency);
    wobble.start(hit);
    wobble.stop(hit + 5.6);
    for (let i = 0; i < 150; i++) {
        const at = Math.random() ** 1.3 * 5;
        noise(ctx, out, hit + 0.2 + at, { vol: (0.15 + Math.random() * 0.3) * (1 - at / 6), decay: 0.03 + Math.random() * 0.03, freq: 1100 + Math.random() * 2400, q: 1.1 });
    }
    [0.45, 2.3].forEach((at) => {
        ring(ctx, out, hit + at, 1800, { type: 'sine', vol: 0.05, decay: 0.16, to: 2600 });
        ring(ctx, out, hit + at + 0.15, 2600, { type: 'sine', vol: 0.05, decay: 0.3, to: 1500 });
    });
}

/**
 * 🏆 Starts the round winner's sounds. Times are in seconds: how long the drum `roll` lasts, then (counted from the end
 * of it) when the `name` and the `points` come up, and how long the points `count`.
 * Returns { pop, stop }: `pop(pan)` is one firework going off (-1 left to 1 right), `stop()` fades everything out.
 */
export function playRoundWin(timing) {
    const output = startOutput();
    if (!output) return { pop: () => {}, stop: () => {} };
    const { ctx, out } = output;
    // Everything lands at once here, so a limiter keeps it from distorting on a TV's speakers
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -8;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.15;
    limiter.connect(out);

    let talking = false;
    let stopped = false;
    const level = () => (isMusicMuted() ? 0.0001 : ROUND_WIN_VOLUME * (talking ? ROUND_WIN_DUCKED : 1));
    const follow = () => { if (!stopped) out.gain.setTargetAtTime(level(), ctx.currentTime, 0.06); };
    out.gain.setValueAtTime(level(), ctx.currentTime);
    const stopWatchingMute = onMusicMuteChange(follow);
    const stopListening = onVoiceChange((speaking) => { talking = speaking; follow(); });

    scheduleRoundWin(ctx, limiter, ctx.currentTime + 0.03, timing);

    return {
        pop: (pan = 0) => {
            if (stopped) return;
            const t = ctx.currentTime + 0.01;
            const side = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
            if (side.pan) side.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), t);
            side.connect(limiter);
            kick(ctx, side, t, 0.18);
            noise(ctx, side, t, { vol: 0.4, decay: 0.16, freq: 700 + Math.random() * 500, q: 0.6 });
            for (let i = 0; i < 7; i++) {
                noise(ctx, side, t + 0.08 + Math.random() * 0.45, { vol: 0.08 + Math.random() * 0.12, decay: 0.03, type: 'highpass', freq: 3500, q: 0.8 });
            }
        },
        stop: () => {
            if (stopped) return;
            stopped = true;
            stopWatchingMute();
            stopListening();
            out.gain.cancelScheduledValues(ctx.currentTime);
            out.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.12);
            setTimeout(() => out.disconnect(), 1200);
        },
    };
}

// 🔊 Trivia Cast's reveal: sounds for how the wrong answers leave (TriviaCastScreensTV.jsx, whose timings
// these follow, and the .tc-fx-* animations in cards.css), then a bright "ta-da" for the right one.
// `sides`: one per wrong answer, in the order they go: -1 heads left, 1 heads right.
const STAGGER = 0.35;        // seconds between one wrong answer and the next
const RIGHT_ANSWER_AT = 2.15;

// 💥 A sharp crack, a big smash, and a long shower of tinkling pieces
const glassBreak = (ctx, out, t) => {
    noise(ctx, out, t, { vol: 0.3, decay: 0.05, type: 'highpass', freq: 3500, q: 0.7 });   // the crack
    const smash = t + 0.45;
    noise(ctx, out, smash, { vol: 0.9, decay: 0.32, type: 'highpass', freq: 2400, q: 0.6 });
    noise(ctx, out, smash, { vol: 0.5, decay: 0.14, type: 'bandpass', freq: 850, q: 0.8 });
    for (let i = 0; i < 34; i++) {
        const at = smash + 0.01 + Math.random() ** 1.5 * 1.05;
        const fade = 1 - (at - smash) / 1.2;
        // Each shard rings at two unrelated pitches, which is what makes it sound like glass and not a bell
        const pitch = 2600 + Math.random() * 6400;
        [pitch, pitch * 1.47].forEach((freq, partial) => {
            const osc = ctx.createOscillator();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, at);
            const gain = ctx.createGain();
            gain.gain.setValueAtTime((partial ? 0.07 : 0.16) * fade, at);
            gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.06 + Math.random() * 0.16);
            osc.connect(gain);
            gain.connect(out);
            osc.start(at);
            osc.stop(at + 0.26);
        });
    }
};

// 🦵 Little shoes on a hard floor, fading away as the card strolls off
const footsteps = (ctx, out, t) => {
    const start = t + 0.5;
    const stepEvery = 0.28;      // the legs' swing (.tc-leg)
    const steps = 8;
    for (let i = 0; i < steps; i++) {
        const at = start + i * stepEvery;
        const fade = 1 - i / steps;
        const isHeel = i % 2 === 0;
        noise(ctx, out, at, { vol: 0.42 * fade, decay: 0.05, type: 'bandpass', freq: isHeel ? 1500 : 1150, q: 1.4 });
        const thud = ctx.createOscillator();
        thud.frequency.setValueAtTime(isHeel ? 170 : 140, at);
        thud.frequency.exponentialRampToValueAtTime(70, at + 0.07);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.32 * fade, at);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.09);
        thud.connect(gain);
        gain.connect(out);
        thud.start(at);
        thud.stop(at + 0.1);
    }
};

// 🟢 Chompy, eating with his mouth open: a wet crunch and an off-key honk on every snap of his jaws, a bit
// flatter each time, then a very rude burp
const chomps = (ctx, out, t) => {
    const start = t + 0.2;
    const biteEvery = 0.36;      // his jaws (.tc-jaw)
    const bites = 5;
    const honks = [233, 277, 208, 262, 196];   // deliberately no tune at all
    for (let i = 0; i < bites; i++) {
        const at = start + i * biteEvery;
        noise(ctx, out, at, { vol: 0.5, decay: 0.09, type: 'bandpass', freq: 1700 + Math.random() * 900, q: 0.9 });
        const jaw = ctx.createOscillator();
        jaw.type = 'sawtooth';
        jaw.frequency.setValueAtTime(honks[i], at);
        jaw.frequency.exponentialRampToValueAtTime(honks[i] * 0.45, at + 0.2);
        const wobble = ctx.createOscillator();
        const depth = ctx.createGain();
        wobble.frequency.setValueAtTime(34, at);
        depth.gain.setValueAtTime(honks[i] * 0.12, at);
        wobble.connect(depth);
        depth.connect(jaw.frequency);
        const nasal = ctx.createBiquadFilter();
        nasal.type = 'bandpass';
        nasal.frequency.setValueAtTime(1150, at);
        nasal.Q.setValueAtTime(2.4, at);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(0.6, at + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.22);
        jaw.connect(nasal);
        nasal.connect(gain);
        gain.connect(out);
        jaw.start(at);
        wobble.start(at);
        jaw.stop(at + 0.24);
        wobble.stop(at + 0.24);
    }
};

// 🤢 Only once, after the last wrong answer goes down
const burp = (ctx, out, t) => {
    const growl = ctx.createOscillator();
    growl.type = 'sawtooth';
    growl.frequency.setValueAtTime(92, t);
    growl.frequency.linearRampToValueAtTime(128, t + 0.12);
    growl.frequency.exponentialRampToValueAtTime(58, t + 0.5);
    const wobble = ctx.createOscillator();
    const depth = ctx.createGain();
    wobble.frequency.setValueAtTime(23, t);
    depth.gain.setValueAtTime(30, t);
    wobble.connect(depth);
    depth.connect(growl.frequency);
    const throat = ctx.createBiquadFilter();
    throat.type = 'lowpass';
    throat.frequency.setValueAtTime(820, t);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.8, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.52);
    growl.connect(throat);
    throat.connect(gain);
    gain.connect(out);
    growl.start(t);
    wobble.start(t);
    growl.stop(t + 0.55);
    wobble.stop(t + 0.55);
};

const REVEAL_SOUNDS = { shatter: glassBreak, walk: footsteps, chomp: chomps };

export function playRevealSounds(effect, sides = []) {
    const output = startOutput();
    if (!output) return;
    const { ctx, out } = output;
    const start = ctx.currentTime + 0.03;
    const sound = REVEAL_SOUNDS[effect];

    sides.forEach((side, i) => {
        // Each one comes from its own side of the room, where the speakers allow it
        const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
        if (pan) {
            pan.pan.setValueAtTime(side * 0.55, start);
            pan.connect(out);
        }
        if (sound) sound(ctx, pan || out, start + i * STAGGER);
    });
    if (effect === 'chomp' && sides.length) burp(ctx, out, start + (sides.length - 1) * STAGGER + 2.05);

    // ✨ And the right answer zooms in
    [[76, 0], [79, 0.09], [84, 0.18]].forEach(([note, at]) => {
        const t = start + RIGHT_ANSWER_AT + at;
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(midi(note), t);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.22, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.75);
    });

    setTimeout(() => out.disconnect(), 6000);
}

// 👏 A theatre full of people clapping, a few at a time, a little ahead of the clock. Returns the function that
// fades it out. The caster's 🔇 mutes it like the rest.
const APPLAUSE_VOLUME = 0.5;
const CLAPS_PER_SECOND = 34;

export function startApplause() {
    const ctx = getAudioContext();
    if (!ctx) return () => {};
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});

    const out = ctx.createGain();
    const level = () => (isMusicMuted() ? 0.0001 : APPLAUSE_VOLUME);
    out.gain.setValueAtTime(0.0001, ctx.currentTime);
    out.gain.setTargetAtTime(level(), ctx.currentTime, 0.5);
    out.connect(ctx.destination);
    const stopWatchingMute = onMusicMuteChange(() => out.gain.setTargetAtTime(level(), ctx.currentTime, 0.05));

    let from = ctx.currentTime + 0.05;
    const batch = 0.25;
    const clapMore = () => {
        for (let i = 0; i < CLAPS_PER_SECOND * batch; i++) {
            noise(ctx, out, from + Math.random() * batch, { vol: 0.05 + Math.random() * 0.12, decay: 0.025 + Math.random() * 0.03, freq: 1100 + Math.random() * 2400, q: 1.1 });
        }
        from += batch;
    };
    clapMore();
    const timer = setInterval(clapMore, batch * 1000);

    return () => {
        clearInterval(timer);
        stopWatchingMute();
        out.gain.cancelScheduledValues(ctx.currentTime);
        out.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.5);
        setTimeout(() => out.disconnect(), 3000);
    };
}

// 🎺 The end credits' march: eight bars in C major, round and round until the credits finish.
// Each bar: the horns' chord, then the tune as [beat in the bar, length in beats, note]
const MARCH_BEAT = 0.5;          // seconds
const MARCH_VOLUME = 0.8;
const MARCH_DUCKED = 0.2;        // how much is left while the giant cat has the floor
const C = [48, 55, 60, 64];
const F = [48, 57, 60, 65];
const G = [47, 55, 62, 67];
const MARCH = [
    [C, [[0, 0.33, 67], [0.33, 0.33, 67], [0.66, 0.34, 67], [1, 3, 72]]],
    [C, [[0, 1, 76], [1, 0.5, 74], [1.5, 0.5, 72], [2, 2, 76]]],
    [F, [[0, 1, 77], [1, 1, 76], [2, 2, 72]]],
    [G, [[0, 0.5, 74], [0.5, 0.5, 76], [1, 1, 77], [2, 2, 79]]],
    [F, [[0, 1, 81], [1, 0.5, 79], [1.5, 0.5, 77], [2, 2, 77]]],
    [C, [[0, 1, 79], [1, 1, 76], [2, 2, 72]]],
    [G, [[0, 1, 74], [1, 0.5, 76], [1.5, 0.5, 77], [2, 2, 79]]],
    [C, [[0, 0.33, 79], [0.33, 0.33, 79], [0.66, 0.34, 79], [1, 3, 84]]],
];

let march = null;

/** Starts the march, and returns the function that fades it out. The caster's 🔇 mutes it like the rest. */
export function startCreditsMarch() {
    const ctx = getAudioContext();
    if (!ctx) return () => {};
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});

    const out = ctx.createGain();
    const level = () => (isMusicMuted() ? 0.0001 : MARCH_VOLUME);
    out.gain.setValueAtTime(level(), ctx.currentTime);
    out.connect(ctx.destination);
    const stopWatchingMute = onMusicMuteChange(() => out.gain.setTargetAtTime(level(), ctx.currentTime, 0.05));
    const me = { ctx, out, level };
    march = me;

    let bar = 0;
    let barStart = ctx.currentTime + 0.05;
    let timer = null;
    // One bar at a time, a little ahead of the clock, so stopping leaves nothing queued up
    const playBar = () => {
        const [chord, tune] = MARCH[bar % MARCH.length];
        const at = (beat) => barStart + beat * MARCH_BEAT;
        [0, 2].forEach((beat) => {
            chord.forEach((note) => horn(ctx, out, at(beat), note, 1.5 * MARCH_BEAT, 0.03));
            kick(ctx, out, at(beat), 0.3);
        });
        [1, 3].forEach((beat) => noise(ctx, out, at(beat), { vol: 0.07, decay: 0.12, freq: 2200, q: 0.6 }));
        if (bar % MARCH.length === 0) noise(ctx, out, at(0), { vol: 0.1, decay: 1.2, type: 'highpass', freq: 6000, q: 0.4 });
        tune.forEach(([beat, length, note]) => horn(ctx, out, at(beat), note, length * MARCH_BEAT, 0.07));
        bar += 1;
        barStart += 4 * MARCH_BEAT;
        timer = setTimeout(playBar, Math.max(0, (barStart - ctx.currentTime - 0.4) * 1000));
    };
    playBar();

    return () => {
        clearTimeout(timer);
        stopWatchingMute();
        if (march === me) march = null;
        out.gain.cancelScheduledValues(ctx.currentTime);
        out.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.25);
        setTimeout(() => out.disconnect(), 2500);
    };
}

/** Drop the march for a moment, so a sound effect (the giant cat's meow) comes through */
export function duckCreditsMarch(seconds) {
    if (!march) return;
    const { ctx, out, level } = march;
    const now = ctx.currentTime;
    out.gain.cancelScheduledValues(now);
    out.gain.setTargetAtTime(level() * MARCH_DUCKED, now, 0.04);
    out.gain.setTargetAtTime(level(), now + seconds, 0.2);
}
