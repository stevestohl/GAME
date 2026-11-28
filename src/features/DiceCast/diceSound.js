import { getAudioContext, isAudioAsleep } from '../../chime.js';

// 🎲 The rattle of dice landing on a table, made in the browser (no audio file): a scatter of short, bright
// clicks that bunch up and then settle, a few more for every die rolled.

const VOLUME = 0.32;

const click = (ctx, at, { bright = 3200, length = 0.018, volume = 1 }) => {
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = bright;
    filter.Q.value = 3.5;
    const gain = ctx.createGain();
    gain.gain.value = VOLUME * volume;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(at);
};

// A low knock under the first clicks: the dice hitting the felt
const thud = (ctx, at) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(170, at);
    osc.frequency.exponentialRampToValueAtTime(60, at + 0.12);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(VOLUME * 0.7, at + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(at);
    osc.stop(at + 0.16);
};

/** `dice`: how many dice are rolling (1 to 5) */
export function playDiceRattle(dice = 5) {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (isAudioAsleep(ctx)) ctx.resume().catch(() => {});
    try {
        const start = ctx.currentTime + 0.02;
        thud(ctx, start + 0.05);
        const clicks = 6 + dice * 3;
        for (let i = 0; i < clicks; i++) {
            // Bunched at the start, spreading out as the dice slow down
            const t = start + 0.75 * (i / clicks) ** 1.6 + Math.random() * 0.03;
            const fading = 1 - i / clicks;
            click(ctx, t, { bright: 2200 + Math.random() * 2600, length: 0.012 + Math.random() * 0.012, volume: 0.35 + fading * 0.65 });
        }
    } catch (err) {
        console.warn('Dice sound failed:', err.message);
    }
}

/** A bright little fanfare for a Full Cast (five alike) */
export function playFullCastFanfare() {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (isAudioAsleep(ctx)) ctx.resume().catch(() => {});
    try {
        const start = ctx.currentTime + 0.05;
        [523, 659, 784, 1047, 1319].forEach((freq, i) => {
            const at = start + i * 0.09;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.value = freq;
            gain.gain.setValueAtTime(0.0001, at);
            gain.gain.exponentialRampToValueAtTime(0.22, at + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, at + (i === 4 ? 0.9 : 0.25));
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(at);
            osc.stop(at + 1);
        });
    } catch (err) {
        console.warn('Fanfare failed:', err.message);
    }
}
