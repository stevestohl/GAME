import { getAudioContext, isAudioAsleep } from './chime.js';

// 🃏 A riffle shuffle, made in the browser (no audio file): the two halves of the deck flick together as a run of
// short papery clicks that speed up and then slow, the cards bridge back down with a soft flutter, and the deck is
// squared with a tap on the table. Used when a bot judge shuffles the answers on the TV (Couch Cast).

const VOLUME = 0.5;

let noise = null;
const getNoise = (ctx) => {
    if (noise && noise.sampleRate === ctx.sampleRate) return noise;
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return noise;
};

// One burst of filtered noise: a card's edge (short, bright), the bridge (longer, softer) or the tap (low)
const burst = (ctx, out, at, { length, freq, q = 1.2, volume, attack = 0.001, type = 'bandpass' }) => {
    const src = ctx.createBufferSource();
    src.buffer = getNoise(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, at);
    filter.Q.setValueAtTime(q, at);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(Math.max(volume, 0.0002), at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + attack + length);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(at, Math.random() * 0.8);
    src.stop(at + attack + length + 0.02);
};

/** One riffle shuffle, about a second long. `volume` 0 to 1. */
export function playCardShuffle(volume = 1) {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (isAudioAsleep(ctx)) ctx.resume().catch(() => {});
    const out = ctx.createGain();
    out.gain.value = VOLUME * volume;
    // A little room, so it sounds like a table and not a speaker
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (pan) {
        pan.pan.value = (Math.random() - 0.5) * 0.3;
        out.connect(pan);
        pan.connect(ctx.destination);
    } else out.connect(ctx.destination);

    const start = ctx.currentTime + 0.03;
    // The riffle: about 34 cards, quick in the middle and a bit slower at each end, each a click with a papery tail
    const cards = 30 + Math.floor(Math.random() * 8);
    const riffle = 0.62;
    let t = start;
    for (let i = 0; i < cards; i++) {
        const along = i / (cards - 1);
        const gap = (riffle / cards) * (0.55 + 1.3 * (along - 0.5) ** 2 * 2);
        const loud = 0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, along * 1.15));
        burst(ctx, out, t, { length: 0.012 + Math.random() * 0.01, freq: 2600 + Math.random() * 2600, q: 1.6, volume: 0.55 * loud });
        burst(ctx, out, t + 0.002, { length: 0.03, freq: 900 + Math.random() * 500, q: 0.8, volume: 0.12 * loud });
        t += gap * (0.8 + Math.random() * 0.4);
    }
    // The bridge: the cards cascade back into one pile
    const bridge = t + 0.06;
    for (let i = 0; i < 14; i++) {
        burst(ctx, out, bridge + i * 0.016 + Math.random() * 0.006, { length: 0.025, freq: 3800 + Math.random() * 1500, q: 0.9, volume: 0.16 * (1 - i / 16) });
    }
    burst(ctx, out, bridge, { length: 0.24, freq: 5200, q: 0.5, volume: 0.08, attack: 0.03 });
    // Squared up: a soft tap of the deck on the table
    const tap = bridge + 0.3;
    burst(ctx, out, tap, { length: 0.05, freq: 320, q: 1.4, volume: 0.5, type: 'lowpass' });
    burst(ctx, out, tap + 0.002, { length: 0.02, freq: 1800, q: 1.2, volume: 0.18 });
    setTimeout(() => out.disconnect(), (tap - ctx.currentTime + 0.4) * 1000);
}
