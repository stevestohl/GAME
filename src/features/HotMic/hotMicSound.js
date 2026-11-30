import { getAudioContext, isAudioAsleep } from '../../chime.js';
import { TICK_MS } from './hotMicShared.js';

// 🎤 Hot Mic's sounds, made in the browser (no audio files): the tick that speeds up while the mic is on, the blare
// when it goes live, and a quick swish each time it's passed. On a TV game the TV makes them; on just phones the
// ticking comes from whoever's holding the mic, so the sound travels round the room with it.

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
