import { getAudioContext, isAudioAsleep } from '../../chime.js';
import { TICK_MS } from './hotMicShared.js';

// 🎤 Hot Mic's sounds, made in the browser (no audio files): the tick that speeds up while the mic is on, the blare
// when it goes live, a cash register's ka-ching for each right answer, and a quick swish when the mic moves on for
// any other reason. On a TV game the TV makes them; on just phones the ticking comes from whoever's holding the mic,
// so the sound travels round the room with it, and the ka-ching comes from the phone that passed it.

const ctxNow = () => {
    const ctx = getAudioContext();
    if (ctx && isAudioAsleep(ctx)) ctx.resume().catch(() => {});
    return ctx;
};

const blip = (ctx, at, { freq, length, type = 'square', volume = 0.12, endFreq = freq }) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(endFreq, at + length);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(at);
    osc.stop(at + length + 0.02);
};

/**
 * Start the ticking. Returns { setTempo(n), stop() }. Tempo 1 to 3 (the server says when it speeds up). A tick and a
 * slightly lower tock, so it sounds like it's counting down.
 */
export function startTicking(tempo = 1) {
    let current = tempo;
    let stopped = false;
    let count = 0;
    let timer = null;
    const tick = () => {
        if (stopped) return;
        const ctx = ctxNow();
        if (ctx) {
            try {
                blip(ctx, ctx.currentTime + 0.01, { freq: count % 2 ? 1180 : 1560, length: 0.045, volume: current === 3 ? 0.16 : 0.12 });
            } catch { /* no sound here */ }
        }
        count += 1;
        timer = setTimeout(tick, TICK_MS[current] || TICK_MS[1]);
    };
    tick();
    return {
        setTempo(next) { current = next; },
        stop() {
            stopped = true;
            clearTimeout(timer);
        },
    };
}

/** The mic goes live: a harsh two-tone blare */
export function playBuzzer() {
    const ctx = ctxNow();
    if (!ctx) return;
    try {
        const at = ctx.currentTime + 0.02;
        [196, 207].forEach((freq) => blip(ctx, at, { freq, length: 1.1, type: 'sawtooth', volume: 0.16 }));
        blip(ctx, at, { freq: 98, length: 1.1, type: 'square', volume: 0.08 });
    } catch (err) {
        console.warn('Buzzer failed:', err.message);
    }
}

/** The mic changes hands: a quick upward swish */
export function playPass() {
    const ctx = ctxNow();
    if (!ctx) return;
    try {
        blip(ctx, ctx.currentTime + 0.01, { freq: 420, endFreq: 1300, length: 0.16, type: 'triangle', volume: 0.14 });
    } catch { /* no sound here */ }
}

// A second of white noise, made once, for the register's clunks
let noise = null;
const noiseBuffer = (ctx) => {
    if (noise?.sampleRate === ctx.sampleRate) return noise;
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return noise;
};

/** A short burst of filtered noise: a key going down, the drawer hitting its stop */
const clunk = (ctx, out, at, { length, freq, type = 'bandpass', q = 1, volume }) => {
    const src = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    src.buffer = noiseBuffer(ctx);
    filter.type = type;
    filter.frequency.setValueAtTime(freq, at);
    filter.Q.setValueAtTime(q, at);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(at, Math.random() * 0.5);
    src.stop(at + length + 0.02);
};

/** One ringing partial of a bell: struck hard, then fading away */
const ring = (ctx, out, at, freq, volume, length) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, at);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(gain);
    gain.connect(out);
    osc.start(at);
    osc.stop(at + length + 0.02);
};

// The register's bell: two tones a major third apart (C7 and E7), each with the uneven overtones that make a struck
// bell sound metal rather than electronic. [frequency, volume, seconds it rings]
const BELL = [
    [2093, 0.16, 1.4], [2093 * 2.76, 0.05, 0.5], [2093 * 5.4, 0.025, 0.25],
    [2637, 0.13, 1.2], [2637 * 2.76, 0.04, 0.45],
];

/**
 * 💰 A right answer: a cash register's "ka-ching". The key clacks and the drawer thunks open ("ka"), the bell rings
 * ("ching"), and a few coins rattle in the drawer.
 */
export function playRegister() {
    const ctx = ctxNow();
    if (!ctx) return;
    try {
        const t = ctx.currentTime + 0.02;
        const out = ctx.createGain();
        out.gain.setValueAtTime(0.9, t);
        out.connect(ctx.destination);
        clunk(ctx, out, t, { length: 0.04, freq: 2600, q: 1.5, volume: 0.3 });
        clunk(ctx, out, t + 0.06, { length: 0.11, freq: 520, type: 'lowpass', q: 0.7, volume: 0.5 });
        const bellAt = t + 0.1;
        BELL.forEach(([freq, volume, length]) => ring(ctx, out, bellAt, freq, volume, length));
        // The coins: tiny high pings, scattered
        [0.17, 0.22, 0.26, 0.33, 0.38, 0.46].forEach((d, i) => ring(ctx, out, t + d, 3900 + ((i * 731) % 1700), 0.03, 0.07));
    } catch (err) {
        console.warn('Register failed:', err.message);
    }
}
