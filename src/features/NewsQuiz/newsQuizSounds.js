import { getAudioContext, isAudioAsleep } from '../../chime.js';

// 🎺 The news quiz's own noises, made in the browser: a tired little news sting, a desk bell for the right answer and a
// rubber stamp for a fake. Our own tune (a slow climb that gives up on the last note).
const ready = () => {
    const ctx = getAudioContext();
    if (!ctx) return null;
    if (isAudioAsleep(ctx)) ctx.resume().catch(() => {});
    return ctx;
};

const note = (ctx, { at, freq, length, type = 'sawtooth', volume = 0.12, to = null, cutoff = 1500 }) => {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    if (to) osc.frequency.linearRampToValueAtTime(to, at + length);
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0008, at + length);
    osc.connect(filter).connect(gain).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + length + 0.05);
};

const tap = (ctx, at, { volume = 0.1, freq = 2600, length = 0.03 } = {}) => {
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    source.buffer = buffer;
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(at);
};

/** A new part of the show: typewriter keys under a slow brass climb, whose last note droops */
export function playSting() {
    const ctx = ready();
    if (!ctx) return;
    const t = ctx.currentTime + 0.05;
    for (let i = 0; i < 12; i += 1) tap(ctx, t + i * 0.105 + Math.random() * 0.02, { volume: 0.16 });
    [[0, 196], [0.22, 233.08], [0.44, 293.66], [0.72, 349.23]].forEach(([at, freq]) => {
        note(ctx, { at: t + at, freq, length: 0.42 });
        note(ctx, { at: t + at, freq: freq / 2, length: 0.42, type: 'triangle', volume: 0.16 });
    });
    note(ctx, { at: t + 1.0, freq: 392, to: 349, length: 0.9 });
    note(ctx, { at: t + 1.0, freq: 196, to: 174.6, length: 0.9, type: 'triangle', volume: 0.16 });
}

/** The right answer: somebody taps the desk bell */
export function playBell() {
    const ctx = ready();
    if (!ctx) return;
    const t = ctx.currentTime + 0.02;
    [[2093, 0.16], [4186, 0.05], [5274, 0.03]].forEach(([freq, volume]) => note(ctx, { at: t, freq, length: 1.3, type: 'sine', volume, cutoff: 9000 }));
}

/** A fake: the rubber stamp */
export function playStamp() {
    const ctx = ready();
    if (!ctx) return;
    const t = ctx.currentTime + 0.02;
    tap(ctx, t, { volume: 0.7, freq: 320, length: 0.12 });
    note(ctx, { at: t, freq: 120, to: 60, length: 0.22, type: 'sine', volume: 0.3 });
}
