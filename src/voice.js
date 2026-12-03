// 🎙️ Voice-overs for the Couch Cast TV screen.
// Each line is turned into speech by the backend (ElevenLabs) and played in order.
// A line the backend can't supply (not set up, the daily limit is used up, a hiccup) is read
// by the device's own built-in voice instead, so nothing that matters (like the prompt) is skipped.

const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
const backendBase = isLocal ? 'http://localhost:5005' : 'https://game-temple-backend.onrender.com';

// One audio player for every line. Phones only let a page make sound after a tap,
// and that permission sticks to the player that was started by the tap (see unlockVoice).
const player = new Audio();
const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';

// 🎚️ Lets the timer music dip while the narrator talks (see timerMusic.js)
const voiceListeners = new Set();
let isSpeaking = false;
const setSpeaking = (speaking) => {
    if (speaking === isSpeaking) return;
    isSpeaking = speaking;
    voiceListeners.forEach((listener) => listener(speaking));
};
player.addEventListener('playing', () => setSpeaking(player.src !== SILENCE));
['pause', 'ended', 'error', 'emptied'].forEach((eventName) => player.addEventListener(eventName, () => setSpeaking(false)));

/** Calls `listener(true)` when the narrator starts talking and `listener(false)` when it stops. Returns an unsubscribe. */
export function onVoiceChange(listener) {
    voiceListeners.add(listener);
    return () => voiceListeners.delete(listener);
}

let queue = [];          // lines waiting to be spoken: { text, audioPromise, keep, done }
let currentDone = null;  // tells speak() how the current line ended
let isPlaying = false;
let session = 0;         // bumped by stopVoice() so stale lines never start

// Lines fetched ahead of time (room + text -> Promise of an audio URL), so they start instantly.
// Kept per room: games can have different narrators (the Halloween deck's is a villain), so a line
// from the last game must not be replayed in the next one.
const preloaded = new Map();
const MAX_PRELOADED = 60;
const preloadKey = (roomCode, text) => `${roomCode}|${text}`;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// 🗣️ The device's built-in voice, for lines the backend couldn't turn into speech
const deviceVoice = window.speechSynthesis || null;
let currentUtterance = null;

const englishVoice = () => {
    const voices = deviceVoice?.getVoices() || [];
    return voices.find((v) => v.lang === 'en-US' && v.localService) || voices.find((v) => v.lang?.startsWith('en')) || null;
};

// One sentence. Chrome's built-in voices can stop partway through a long sentence and never say they've
// finished, which left the narrator silent for the rest of the game (it waits for each line to end). So a
// sentence that's still going well after it should have finished is given up on, and the next line plays.
const speakSentence = (text, volume) => new Promise((resolve) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.volume = volume;
    const voice = englishVoice();
    if (voice) utterance.voice = voice;
    let settled = false;
    const settle = (spoken) => {
        if (settled) return;
        settled = true;
        clearTimeout(watchdog);
        setSpeaking(false);
        resolve(spoken);
    };
    const watchdog = setTimeout(() => {
        console.warn(`Voice-over: the device voice stalled on "${text.slice(0, 40)}"`);
        settle(false);
        deviceVoice.cancel();
    }, 4000 + text.length * 110);
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => settle(true);
    utterance.onerror = () => settle(false);
    currentUtterance = utterance;
    deviceVoice.speak(utterance);
});

// Resolves true once the line has been read all the way through, a sentence at a time
const speakWithDevice = async (text, volume = 1) => {
    if (!deviceVoice || !window.SpeechSynthesisUtterance) return false;
    const sentences = text.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
    for (const sentence of sentences) {
        const spoken = await speakSentence(sentence, volume);
        // stopVoice() was called (it forgets the current utterance), or this sentence didn't make it
        if (!spoken || !currentUtterance) return false;
    }
    return true;
};

const fetchAudio = async (text, roomCode, attempt = 1) => {
    try {
        const response = await fetch(`${backendBase}/api/tts`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text, roomCode }),
        });

        if (!response.ok) {
            const detail = await response.json().catch(() => ({}));
            console.warn(`Voice-over failed (${response.status}): ${detail.message || 'no details'} — "${text.slice(0, 40)}"`);
            // The voice service hiccuped: one more go. Anything else (no key, limit reached) won't change.
            if (response.status >= 500 && response.status !== 503 && attempt === 1) {
                await wait(400);
                return fetchAudio(text, roomCode, 2);
            }
            return null;
        }

        return URL.createObjectURL(await response.blob());
    } catch (err) {
        console.warn(`Voice-over unavailable: ${err.message}`);
        if (attempt === 1) {
            await wait(400);
            return fetchAudio(text, roomCode, 2);
        }
        return null;
    }
};

const playNext = async () => {
    if (isPlaying) return;
    const next = queue.shift();
    if (!next) return;

    isPlaying = true;
    const mySession = session;
    const url = await next.audioPromise;
    const release = () => { if (url && !next.keep) URL.revokeObjectURL(url); };

    // stopVoice() was called while this line was loading
    if (mySession !== session) {
        release();
        next.done(false);
        return;
    }

    // wasSpoken: true only if the line played all the way through
    const finish = (wasSpoken) => {
        player.onended = null;
        player.onerror = null;
        release();
        next.done(wasSpoken);
        if (mySession !== session) return;
        currentDone = null;
        isPlaying = false;
        playNext();
    };

    if (!url) {
        // No recording for this line: the device reads it instead
        console.warn(`Voice-over: using the device voice for "${next.text.slice(0, 40)}"`);
        const spoken = await speakWithDevice(next.text, next.volume);
        if (currentUtterance && mySession === session) currentUtterance = null;
        return finish(spoken);
    }

    currentDone = next.done;
    player.onended = () => finish(true);
    player.onerror = () => finish(false);
    player.volume = next.volume;   // (iPhones ignore this and always play at full volume)
    player.src = url;
    player.play().catch((err) => {
        console.warn(`Voice-over blocked by the browser: ${err.message}`);
        finish(false);
    });
};

// Written blanks ("_______") are read out as the word "blank"
// A word the filter starred out ("f***") is read as "bleep"
const toSpokenText = (text) => String(text || '').replace(/_{2,}/g, 'blank').replace(/[\p{L}\p{N}@$]?\*{2,}/gu, 'bleep').replace(/\s+/g, ' ').trim();

// Call this from a tap/click (e.g. the button that starts the game) so the
// browser lets the narrator speak later without another tap.
export function unlockVoice() {
    // iPhones only let the built-in voice talk later if it said something (even nothing) in a tap
    if (deviceVoice && window.SpeechSynthesisUtterance && !deviceVoice.speaking) {
        const hush = new SpeechSynthesisUtterance(' ');
        hush.volume = 0;
        deviceVoice.speak(hush);
    }
    if (isPlaying) return;
    player.src = SILENCE;
    player.play().catch(() => {});
}

// Is the browser currently letting this page make sound?
// False after a page refresh, until someone taps the screen (see unlockVoice).
export async function canPlaySound() {
    if (isPlaying) return true;
    try {
        player.src = SILENCE;
        await player.play();
        return true;
    } catch (err) {
        // NotAllowedError = "needs a tap first". Anything else isn't about permission.
        return err.name !== 'NotAllowedError';
    }
}

// Fetch lines ahead of time so they start the moment they're needed
export function preloadVoice(lines, roomCode) {
    [].concat(lines).map(toSpokenText).filter(Boolean).forEach((text) => {
        const key = preloadKey(roomCode, text);
        if (preloaded.has(key)) return;

        // Full: drop the oldest line
        if (preloaded.size >= MAX_PRELOADED) {
            const [oldestKey, oldestPromise] = preloaded.entries().next().value;
            preloaded.delete(oldestKey);
            oldestPromise.then((url) => url && URL.revokeObjectURL(url));
        }

        const audioPromise = fetchAudio(text, roomCode);
        preloaded.set(key, audioPromise);
        // A failed line isn't kept, so it gets another chance when it's actually spoken
        audioPromise.then((url) => { if (!url && preloaded.get(key) === audioPromise) preloaded.delete(key); });
    });
}

// Say one or more lines, in order, after anything already queued.
// A line is text, or { text, volume } for a quieter one (0 to 1, e.g. an echo).
// Resolves when they're finished: true if every line was actually spoken,
// false if the voice is unavailable or it was cut off by stopVoice().
export function speak(lines, roomCode) {
    const results = [].concat(lines)
        .map((line) => (line && typeof line === 'object'
            ? { text: toSpokenText(line.text), volume: line.volume ?? 1 }
            : { text: toSpokenText(line), volume: 1 }))
        .filter((line) => line.text)
        .map(({ text, volume }) => {
        return new Promise((resolve) => {
            const ready = preloaded.get(preloadKey(roomCode, text));
            // Start loading straight away so there's no gap between lines
            queue.push({ text, volume, audioPromise: ready || fetchAudio(text, roomCode), keep: !!ready, done: resolve });
        });
    });
    playNext();
    return Promise.all(results).then((spoken) => spoken.length > 0 && spoken.every(Boolean));
}

// Cut off the current line and forget anything queued (used when the screen changes)
export function stopVoice() {
    session += 1;
    queue.forEach((line) => line.done(false));
    queue = [];
    player.onended = null;
    player.onerror = null;
    player.pause();
    if (currentUtterance) {
        currentUtterance = null;
        deviceVoice?.cancel();
    }
    if (currentDone) {
        currentDone(false);
        currentDone = null;
    }
    isPlaying = false;
}
