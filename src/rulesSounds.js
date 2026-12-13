// 📺🧽 Little sounds for the rules screens, made in the browser (no audio files): the click and hiss of the TV set
// changing channel (Couch Cast), and the creak and thunk of the chalkboard flipping over (Trivia Cast).
// Kept quiet, under the narrator. The caster's 🔇 music button silences them like the soundtrack.
import { getAudioContext, isAudioAsleep } from './chime.js';
import { isMusicMuted } from './musicMute.js';

const ready = () => {
    const ctx = getAudioContext();
    if (!ctx || isAudioAsleep(ctx) || isMusicMuted()) return null;
    return ctx;
};

// A burst of white noise, `seconds` long
const noiseBuffer = (ctx, seconds) => {
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    return buffer;
};

/** 📺 The channel dial clicks round, and the screen hisses with static for a moment */
export function playChannelChange() {
    const ctx = ready();
    if (!ctx) return;
    const start = ctx.currentTime + 0.01;

    // The dial's click: a short, dull knock
    const click = ctx.createOscillator();
    const clickGain = ctx.createGain();
    click.type = 'square';
    click.frequency.setValueAtTime(190, start);
    click.frequency.exponentialRampToValueAtTime(70, start + 0.05);
    clickGain.gain.setValueAtTime(0.0001, start);
    clickGain.gain.exponentialRampToValueAtTime(0.09, start + 0.004);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.06);
    click.connect(clickGain).connect(ctx.destination);
    click.start(start);
    click.stop(start + 0.08);

    // The static: hiss through a band-pass, up quick and gone
    const hiss = ctx.createBufferSource();
    hiss.buffer = noiseBuffer(ctx, 0.4);
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 3200;
    band.Q.value = 0.7;
    const hissGain = ctx.createGain();
    hissGain.gain.setValueAtTime(0.0001, start + 0.02);
    hissGain.gain.exponentialRampToValueAtTime(0.07, start + 0.05);
    hissGain.gain.setValueAtTime(0.07, start + 0.24);
    hissGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.36);
    hiss.connect(band).connect(hissGain).connect(ctx.destination);
    hiss.start(start + 0.02);
    hiss.stop(start + 0.4);
}

/** 🧽 The board swings over on its pivots (a soft whoosh) and knocks against its frame */
export function playBoardFlip() {
    const ctx = ready();
    if (!ctx) return;
    const start = ctx.currentTime + 0.01;

    // The swing: air rushing past, rising then falling
    const air = ctx.createBufferSource();
    air.buffer = noiseBuffer(ctx, 0.6);
    const sweep = ctx.createBiquadFilter();
    sweep.type = 'bandpass';
    sweep.Q.value = 1.2;
    sweep.frequency.setValueAtTime(400, start);
    sweep.frequency.exponentialRampToValueAtTime(1400, start + 0.25);
    sweep.frequency.exponentialRampToValueAtTime(500, start + 0.5);
    const airGain = ctx.createGain();
    airGain.gain.setValueAtTime(0.0001, start);
    airGain.gain.exponentialRampToValueAtTime(0.05, start + 0.2);
    airGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.55);
    air.connect(sweep).connect(airGain).connect(ctx.destination);
    air.start(start);
    air.stop(start + 0.6);

    // The knock as it lands: a low wooden thunk
    const land = start + 0.55;
    const thunk = ctx.createOscillator();
    const thunkGain = ctx.createGain();
    thunk.type = 'triangle';
    thunk.frequency.setValueAtTime(150, land);
    thunk.frequency.exponentialRampToValueAtTime(60, land + 0.12);
    thunkGain.gain.setValueAtTime(0.0001, land);
    thunkGain.gain.exponentialRampToValueAtTime(0.16, land + 0.006);
    thunkGain.gain.exponentialRampToValueAtTime(0.0001, land + 0.18);
    thunk.connect(thunkGain).connect(ctx.destination);
    thunk.start(land);
    thunk.stop(land + 0.2);
}
