// 🔔 A short two-note chime, made in the browser (no audio file needed).
// Used to tell a player "it's your turn" on their phone.

import { isInApp, isInAndroidApp } from './inApp.js';
import { tvRoomCode } from './cast/tvPages.js';

let audioContext = null;

// Shared with the timer music (one audio context for the whole page)
export const getAudioContext = () => {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!audioContext) {
        audioContext = new AudioContextClass();
        audioContext.addEventListener?.('statechange', handleStateChange);
    }
    return audioContext;
};

// 🔁 Once the sound has been on, keep it on. On an iPhone the device's own voice (the narrator's last resort, when the
// AI voice is used up) takes over the phone's audio and "interrupts" the page's: the music went silent for the rest
// of Word Weave's second round and all of a Fake Out game. So when the sound stops by itself while the page is
// showing, ask for it back now and again a few times (an interruption ends when the voice finishes).
let hasPlayed = false;
let wakeTimers = [];
const WAKE_AFTER_MS = [0, 400, 1200, 3000, 6000];
function handleStateChange() {
    const ctx = audioContext;
    if (!ctx) return;
    if (ctx.state === 'running') {
        hasPlayed = true;
        wakeTimers.forEach(clearTimeout);
        wakeTimers = [];
        return;
    }
    if (ctx.state !== 'closed') wakeAudio();
}

/** The sound went off by itself (not before the first tap): try to switch it back on, a few times */
export function wakeAudio() {
    const ctx = audioContext;
    if (!ctx || !hasPlayed || ctx.state === 'running' || ctx.state === 'closed') return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    wakeTimers.forEach(clearTimeout);
    wakeTimers = WAKE_AFTER_MS.map((ms) => setTimeout(() => {
        if (ctx.state !== 'running' && ctx.state !== 'closed') ctx.resume().catch(() => {});
    }, ms));
}

// 🔈 iPhones treat sound made in the page (Web Audio) as background sound, which the silent switch mutes, until
// an audio or video element has played. In Safari the keep-awake video counts, but the iOS app skips that video,
// so with the phone on silent the TV's lobby song stayed muted until the narrator first spoke (then the timer
// music could be heard). Game music should play like music: ask for the "playback" kind of audio session,
// which the silent switch leaves alone (Safari 17 and later, and the iOS app; other browsers don't have it).
export const preferPlaybackAudio = () => {
    try {
        if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback';
    } catch {
        // Not allowed here: carry on as before
    }
};

// 📱📺 In the iPhone app, the phone's page and the TV's page play through the same phone, and iOS gives the sound to
// one of them at a time, like two Safari tabs: when one starts a sound, the other's stops. During a TV game the
// phone's page (the join page, then the player's controls) took the sound straight back every time the TV made one
// (its Web Audio asks for the sound back when it's interrupted: wakeAudio), so each narrator line on the TV was
// stopped a few milliseconds in, and over AirPlay the narrator was never heard. So in the app, a page that isn't a
// game's TV screen plays "ambient" sound, which mixes with the TV's instead of taking it. A page that plays music or
// the narrator itself (a phones-only game, or the phone showing a game's TV screen before a TV is connected) asks for
// "playback" again (preferPlaybackAudio).
const shareSoundWithTheTV = () => {
    if (!isInApp || isInAndroidApp || typeof window === 'undefined') return;
    if (tvRoomCode(window.location.pathname, window.location.search)) return;   // this page is the TV screen
    try {
        if (navigator.audioSession) navigator.audioSession.type = 'ambient';
    } catch {
        // Not allowed here: carry on as before
    }
};
shareSoundWithTheTV();

// Is the page's sound switched off right now? Phones keep it "suspended" until the first tap, and iOS can also
// "interrupt" it: in the iOS app, the phone's page stopping its own sound (as the game moves over to the TV and
// the first player joins) cut the TV's lobby music, and only a tap brings it back.
export const isAudioAsleep = (ctx) => !!ctx && ctx.state !== 'running' && ctx.state !== 'closed';

// Phones only allow sound after the user has touched the page,
// so wake the audio up on any tap/keypress and keep it ready for later. (The iOS app sends the TV's page a
// pretend tap every few seconds, since nobody can tap a TV: that's what brings the TV's sound back.)
const unlockAudio = () => {
    const ctx = getAudioContext();
    if (isAudioAsleep(ctx)) ctx.resume().catch(() => {});
};
['pointerdown', 'touchend', 'keydown'].forEach((eventName) => {
    document.addEventListener(eventName, unlockAudio, { passive: true });
});

export function playChime() {
    // A little buzz as well, where the phone supports it (Android)
    if (navigator.vibrate) navigator.vibrate(120);

    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});

    // Two bell-like notes: A5 then E6
    const notes = [
        { frequency: 880, delay: 0 },
        { frequency: 1318.5, delay: 0.16 },
    ];

    notes.forEach(({ frequency, delay }) => {
        const start = ctx.currentTime + delay;
        const oscillator = ctx.createOscillator();
        const gain = ctx.createGain();

        oscillator.type = 'sine';
        oscillator.frequency.value = frequency;

        // Quick attack, long soft fade
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.3, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.7);

        oscillator.connect(gain);
        gain.connect(ctx.destination);
        oscillator.start(start);
        oscillator.stop(start + 0.75);
    });
}
