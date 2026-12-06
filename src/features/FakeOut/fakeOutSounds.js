// 🔔 Fake Out's sound effects.
//   Recorded (public/audio/FakeOutSounds.m4a, made in audio-originals/fakeout-reveal-sfx): three bells for the truth,
//   three "waa waaa"s for a fake (sad trombone, tuba, muted trumpet) and two spy brass stings for a round's top agent.
//   Each has its own 3-second slot in the file. The variations take turns, shuffled, never the same one twice running.
//   Made in the browser (Web Audio, like celebrationSounds.js): the helicopter, whooshes, thuds, a boing, a camera
//   flash, the squeaky wheels of the finale's backdrop, and firework bangs and crackle.
// They're part of the soundtrack, so the caster's 🔇 music button silences them too. Everything waits quietly if the
// file hasn't downloaded yet.

import { getAudioContext, isAudioAsleep } from '../../chime.js';
import { isMusicMuted } from '../../musicMute.js';

const SRC = '/audio/FakeOutSounds.m4a';
const SLOT = 3;
const SLOTS = { truth: [0, 1, 2], fake: [3, 4, 5], sting: [6, 7] };
const LENGTH = { truth: 2.8, fake: 2.95, sting: 2.95 };
const VOLUME = { truth: 0.85, fake: 0.8, sting: 0.75 };

let sounds = null;
let loading = null;

const ready = () => {
    if (isMusicMuted()) return null;
    const ctx = getAudioContext();
    if (!ctx) return null;
    if (isAudioAsleep(ctx)) ctx.resume().catch(() => {});
    return ctx;
};

/** Start downloading the recorded sounds (once the game has a room, so they're ready by the first reveal) */
export function preloadFakeOutSounds() {
    const ctx = getAudioContext();
    if (!ctx || loading) return loading;
    loading = fetch(SRC)
        .then((res) => res.arrayBuffer())
        .then((data) => new Promise((resolve, reject) => ctx.decodeAudioData(data, resolve, reject)))
        .then((buffer) => { sounds = buffer; return buffer; })
        .catch(() => { loading = null; return null; });
    return loading;
}

// Each kind deals its variations out like cards: shuffled, all of them, then shuffled again (not the last one first)
const decks = {};
const nextSlot = (kind) => {
    const deck = decks[kind] || (decks[kind] = { cards: [], last: null });
    if (!deck.cards.length) {
        deck.cards = [...SLOTS[kind]].sort(() => Math.random() - 0.5);
        if (deck.cards.length > 1 && deck.cards[0] === deck.last) deck.cards.push(deck.cards.shift());
    }
    deck.last = deck.cards.shift();
    return deck.last;
};

/** 🔔 The truth's bell, 🎺 a fake's "waa waaa", or 🎷 the top agent's sting: the next variation of `kind` */
export function playFakeOutSound(kind) {
    const ctx = ready();
    if (!ctx || !sounds || !SLOTS[kind]) return;
    const slot = nextSlot(kind);
    const source = ctx.createBufferSource();
    source.buffer = sounds;
    const gain = ctx.createGain();
    gain.gain.value = VOLUME[kind];
    source.connect(gain);
    gain.connect(ctx.destination);
    source.start(ctx.currentTime + 0.01, slot * SLOT, LENGTH[kind]);
    source.onended = () => gain.disconnect();
}

// ---------- Made in the browser ----------

let noiseBuffer = null;
const getNoise = (ctx) => {
    if (noiseBuffer) return noiseBuffer;
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return noiseBuffer;
};

/** Filtered noise with its own envelope. Returns its filter and gain, to move them. */
const noise = (ctx, out, t, { vol, attack = 0.005, hold = 0, decay, type = 'bandpass', freq = 1500, q = 0.8, loop = false }) => {
    const src = ctx.createBufferSource();
    src.buffer = getNoise(ctx);
    src.loop = loop;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, t);
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + attack);
    if (hold) gain.gain.setValueAtTime(vol, t + attack + hold);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + decay);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(t, Math.random() * 1.5);
    src.stop(t + attack + hold + decay + 0.05);
    return { filter, gain, src };
};

const tone = (ctx, out, t, { freq, to = null, type = 'sine', vol = 0.1, attack = 0.005, decay = 0.3 }) => {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t + attack + decay);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    osc.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + attack + decay + 0.05);
    return osc;
};

const panned = (ctx, pan = 0) => {
    const side = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
    if (side.pan) side.pan.value = Math.max(-1, Math.min(1, pan));
    side.connect(ctx.destination);
    return side;
};

const SOUNDS = {
    // 💨 Something swooping past
    whoosh(ctx, out, t) {
        const w = noise(ctx, out, t, { vol: 0.22, attack: 0.18, decay: 0.25, freq: 500, q: 1.4 });
        w.filter.frequency.exponentialRampToValueAtTime(3200, t + 0.2);
        w.filter.frequency.exponentialRampToValueAtTime(900, t + 0.42);
    },
    // 💥 Landing in a heap
    thud(ctx, out, t) {
        tone(ctx, out, t, { freq: 140, to: 45, vol: 0.5, decay: 0.28 });
        noise(ctx, out, t, { vol: 0.3, decay: 0.12, type: 'lowpass', freq: 900, q: 0.7 });
    },
    // 🥸 The mustache springs off
    boing(ctx, out, t) {
        const osc = tone(ctx, out, t, { freq: 220, type: 'triangle', vol: 0.18, decay: 0.55 });
        const lfo = ctx.createOscillator();
        const depth = ctx.createGain();
        lfo.frequency.setValueAtTime(16, t);
        lfo.frequency.exponentialRampToValueAtTime(5, t + 0.55);
        depth.gain.setValueAtTime(120, t);
        depth.gain.exponentialRampToValueAtTime(10, t + 0.55);
        lfo.connect(depth);
        depth.connect(osc.frequency);
        lfo.start(t);
        lfo.stop(t + 0.6);
    },
    // 🎵 A slide whistle, falling
    slide(ctx, out, t) {
        const osc = tone(ctx, out, t, { freq: 1500, to: 380, vol: 0.09, attack: 0.02, decay: 0.7 });
        const lfo = ctx.createOscillator();
        const depth = ctx.createGain();
        lfo.frequency.value = 7;
        depth.gain.value = 16;
        lfo.connect(depth);
        depth.connect(osc.frequency);
        lfo.start(t);
        lfo.stop(t + 0.75);
    },
    // 🎵 ...and rising
    slideUp(ctx, out, t) {
        tone(ctx, out, t, { freq: 420, to: 1700, vol: 0.08, attack: 0.02, decay: 0.5 });
    },
    // ✨ A little sparkle
    sparkle(ctx, out, t) {
        [2093, 2637, 3136, 4186, 3520].forEach((f, i) => tone(ctx, out, t + i * 0.06, { freq: f, type: 'triangle', vol: 0.05, decay: 0.35 }));
    },
    // 🎈 A pop
    pop(ctx, out, t) {
        tone(ctx, out, t, { freq: 300, to: 1100, vol: 0.3, decay: 0.08 });
        noise(ctx, out, t, { vol: 0.15, decay: 0.05, type: 'highpass', freq: 2000 });
    },
    // 📸 A camera flash: the shutter, and the flash charging back up
    flash(ctx, out, t) {
        noise(ctx, out, t, { vol: 0.25, decay: 0.03, type: 'highpass', freq: 3000 });
        noise(ctx, out, t + 0.05, { vol: 0.2, decay: 0.04, type: 'highpass', freq: 2500 });
        tone(ctx, out, t + 0.12, { freq: 1800, to: 5200, vol: 0.02, attack: 0.05, decay: 0.6 });
    },
    // 😮 Everyone gasps (a breathy rush up)
    gasp(ctx, out, t) {
        const g = noise(ctx, out, t, { vol: 0.12, attack: 0.08, decay: 0.3, freq: 1200, q: 2.5 });
        g.filter.frequency.exponentialRampToValueAtTime(2600, t + 0.2);
    },
    // 🎉 A party horn
    horn(ctx, out, t) {
        [0, 0.16].forEach((at, i) => {
            const len = i ? 0.42 : 0.12;
            const osc = ctx.createOscillator();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(520, t + at);
            osc.frequency.linearRampToValueAtTime(560, t + at + len);
            const f = ctx.createBiquadFilter();
            f.type = 'bandpass';
            f.frequency.value = 1400;
            f.Q.value = 1.6;
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.0001, t + at);
            g.gain.exponentialRampToValueAtTime(0.14, t + at + 0.02);
            g.gain.setValueAtTime(0.14, t + at + len - 0.04);
            g.gain.exponentialRampToValueAtTime(0.0001, t + at + len);
            osc.connect(f);
            f.connect(g);
            g.connect(out);
            osc.start(t + at);
            osc.stop(t + at + len + 0.02);
        });
    },
    // 👏 A quick burst of clapping and cheers
    cheer(ctx, out, t) {
        const crowd = noise(ctx, out, t, { vol: 0.12, attack: 0.3, hold: 1.2, decay: 1.6, freq: 1100, q: 0.4 });
        const lfo = ctx.createOscillator();
        const depth = ctx.createGain();
        lfo.frequency.value = 5;
        depth.gain.value = 250;
        lfo.connect(depth);
        depth.connect(crowd.filter.frequency);
        lfo.start(t);
        lfo.stop(t + 3.2);
        for (let i = 0; i < 50; i++) {   // (each clap is a few audio nodes: kept in check for slow TVs)
            const at = Math.random() ** 1.3 * 2.8;
            noise(ctx, out, t + 0.1 + at, { vol: (0.13 + Math.random() * 0.3) * (1 - at / 3.4), decay: 0.03 + Math.random() * 0.03, freq: 1100 + Math.random() * 2400, q: 1.1 });
        }
        [0.4, 1.5].forEach((at) => {
            tone(ctx, out, t + at, { freq: 1800, to: 2600, vol: 0.04, attack: 0.03, decay: 0.15 });
            tone(ctx, out, t + at + 0.18, { freq: 2600, to: 1500, vol: 0.04, attack: 0.02, decay: 0.3 });
        });
    },
    // 🥁 Ba-dum-tss: two toms and a crash, for the funniest fakes
    rimshot(ctx, out, t) {
        [[0, 210], [0.17, 150]].forEach(([at, freq]) => {
            tone(ctx, out, t + at, { freq, to: freq * 0.55, vol: 0.45, attack: 0.003, decay: 0.22 });
            noise(ctx, out, t + at, { vol: 0.16, decay: 0.07, type: 'bandpass', freq: 900, q: 0.9 });
        });
        const at = t + 0.42;
        noise(ctx, out, at, { vol: 0.22, attack: 0.002, decay: 1.4, type: 'highpass', freq: 5200, q: 0.6 });
        noise(ctx, out, at, { vol: 0.12, attack: 0.002, decay: 0.5, type: 'bandpass', freq: 3200, q: 0.7 });
        [3150, 4410, 5370, 6890].forEach((f) => tone(ctx, out, at, { freq: f, type: 'square', vol: 0.006, attack: 0.002, decay: 0.9 }));
        tone(ctx, out, at, { freq: 120, to: 70, vol: 0.3, attack: 0.003, decay: 0.18 });
    },
};

/** A one-off sound made in the browser: 'whoosh', 'thud', 'boing', 'slide', 'slideUp', 'sparkle', 'pop', 'flash', 'gasp', 'horn', 'cheer', 'rimshot' */
export function playSpySound(name, { delay = 0, pan = 0 } = {}) {
    const ctx = ready();
    if (!ctx || !SOUNDS[name]) return;
    SOUNDS[name](ctx, panned(ctx, pan), ctx.currentTime + 0.01 + delay);
}

/**
 * 🚁 The helicopter: the rotor's chop, coming in from one side, hovering and going out the other.
 * Returns { move(pan, near), stop() }: `pan` -1 (left) to 1 (right), `near` 0 (far off) to 1 (overhead).
 */
export function startHelicopter() {
    const ctx = ready();
    if (!ctx) return { move: () => {}, stop: () => {} };
    const t = ctx.currentTime + 0.02;
    const side = panned(ctx, 0);
    const level = ctx.createGain();
    level.gain.setValueAtTime(0.0001, t);
    level.connect(side);
    // The blades: noise chopped by a pulse ~11 times a second, with a low thump in time
    const body = noise(ctx, level, t, { vol: 1, attack: 0.01, hold: 600, decay: 0.1, type: 'lowpass', freq: 700, q: 0.9, loop: true });
    const chop = ctx.createGain();
    chop.gain.value = 0;
    body.gain.disconnect();
    body.gain.connect(chop);
    chop.connect(level);
    const rate = ctx.createOscillator();
    rate.type = 'square';
    rate.frequency.value = 11;
    const depth = ctx.createGain();
    depth.gain.value = 0.5;
    const offset = ctx.createConstantSource ? ctx.createConstantSource() : null;
    rate.connect(depth);
    depth.connect(chop.gain);
    if (offset) {
        offset.offset.value = 0.5;
        offset.connect(chop.gain);
        offset.start(t);
    } else {
        chop.gain.value = 0.5;
    }
    rate.start(t);
    const thump = ctx.createOscillator();
    thump.frequency.value = 55;
    const thumpGain = ctx.createGain();
    thumpGain.gain.value = 0;
    const thumpDepth = ctx.createGain();
    thumpDepth.gain.value = 0.25;
    rate.connect(thumpDepth);
    thumpDepth.connect(thumpGain.gain);
    thump.connect(thumpGain);
    thumpGain.connect(level);
    thump.start(t);
    // The engine's whine on top
    const whine = ctx.createOscillator();
    whine.type = 'sawtooth';
    whine.frequency.value = 410;
    const whineFilter = ctx.createBiquadFilter();
    whineFilter.type = 'bandpass';
    whineFilter.frequency.value = 900;
    whineFilter.Q.value = 6;
    const whineGain = ctx.createGain();
    whineGain.gain.value = 0.012;
    whine.connect(whineFilter);
    whineFilter.connect(whineGain);
    whineGain.connect(level);
    whine.start(t);

    let stopped = false;
    return {
        move(pan, near) {
            if (stopped) return;
            const now = ctx.currentTime;
            if (side.pan) side.pan.setTargetAtTime(Math.max(-1, Math.min(1, pan)), now, 0.08);
            level.gain.setTargetAtTime(Math.max(0.0001, 0.03 + near * 0.11), now, 0.1);
            body.filter.frequency.setTargetAtTime(380 + near * 700, now, 0.1);
        },
        stop() {
            if (stopped) return;
            stopped = true;
            const now = ctx.currentTime;
            level.gain.cancelScheduledValues(now);
            level.gain.setTargetAtTime(0.0001, now, 0.25);
            [rate, thump, whine, offset].forEach((node) => { try { node?.stop(now + 1.6); } catch { /* already stopped */ } });
            try { body.src.stop(now + 1.6); } catch { /* already stopped */ }
            setTimeout(() => side.disconnect(), 1800);
        },
    };
}

/** 🛞 The backdrop's squeaky wheels, while it's pushed along. Returns stop(). */
export function startSqueakyWheels() {
    const ctx = ready();
    if (!ctx) return () => {};
    const out = panned(ctx, 0);
    let stopped = false;
    let next = ctx.currentTime + 0.05;
    const timer = setInterval(() => {
        while (!stopped && next < ctx.currentTime + 0.4) {
            // A rumble on the floor, and a squeak each time round
            noise(ctx, out, next, { vol: 0.07, attack: 0.05, decay: 0.3, type: 'lowpass', freq: 260, q: 0.6 });
            const f = 1900 + Math.random() * 500;
            tone(ctx, out, next + 0.05, { freq: f, to: f * 1.18, type: 'triangle', vol: 0.03, attack: 0.03, decay: 0.12 });
            next += 0.36;
        }
    }, 120);
    return () => {
        stopped = true;
        clearInterval(timer);
        setTimeout(() => out.disconnect(), 800);
    };
}

/** 🎆 One firework bursting: a bang (big ones are deeper), then a fizz of crackle. `pan` -1 to 1. */
export function playFireworkBurst({ pan = 0, size = 1, crackle = false } = {}) {
    const ctx = ready();
    if (!ctx) return;
    const t = ctx.currentTime + 0.01;
    const out = panned(ctx, pan);
    const volume = 0.12 + 0.12 * size;
    tone(ctx, out, t, { freq: 120 - size * 40, to: 32, vol: volume * 1.6, decay: 0.5 + size * 0.3 });
    noise(ctx, out, t, { vol: volume, decay: 0.35 + size * 0.25, type: 'lowpass', freq: 1400, q: 0.5 });
    noise(ctx, out, t, { vol: volume * 0.5, decay: 0.08, type: 'highpass', freq: 3000, q: 0.6 });
    const pops = crackle ? 26 : 8;
    for (let i = 0; i < pops; i++) {
        const at = 0.25 + Math.random() * (crackle ? 1.4 : 0.6);
        noise(ctx, out, t + at, { vol: 0.03 + Math.random() * 0.07, decay: 0.015 + Math.random() * 0.02, type: 'highpass', freq: 2500 + Math.random() * 3000, q: 0.8 });
    }
}

/** 🚀 A rocket going up: a rising whistle */
export function playRocket({ pan = 0 } = {}) {
    const ctx = ready();
    if (!ctx) return;
    const t = ctx.currentTime + 0.01;
    const out = panned(ctx, pan);
    tone(ctx, out, t, { freq: 700 + Math.random() * 300, to: 2400 + Math.random() * 600, type: 'sine', vol: 0.025, attack: 0.1, decay: 0.7 });
    noise(ctx, out, t, { vol: 0.03, attack: 0.1, decay: 0.6, type: 'highpass', freq: 4000, q: 0.5 });
}
