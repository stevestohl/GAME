// 🎙️ Voice-overs: the narrator on the TV screen (and, in Fake Out on just phones, on the leader's phone).
// Each line is turned into speech by the backend (ElevenLabs) and played in order.
// A line the backend can't supply is read by the device's own built-in voice instead, so nothing that matters (like the
// prompt) is skipped. That's the last resort: a hiccup is tried again (three goes in all), and a line fetched ahead of
// time that didn't come is asked for again when it's needed. The backend says why it refused (see onVoiceStatus):
//   off   - not every player in the room has the AI voice switched on (sockets/safety.js)
//   limit - today's (or this room's) allowance is used up
//   unset - no ElevenLabs key (a local copy of the server)
//   gone  - the room has closed
//   error - the voice service or the network let us down, three times

import { wakeAudio, preferPlaybackAudio, getAudioContext, isAudioAsleep } from './chime.js';
import { isOnCastTV } from './inApp.js';

// Locally, the server that sent the page (5005 normally; another port when a second copy is running for testing)
const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
const backendBase = isLocal ? window.location.origin : 'https://game-temple-backend.onrender.com';

// One audio player for every line. Phones only let a page make sound after a tap,
// and that permission sticks to the player that was started by the tap (see unlockVoice).
// (Not on a Chromecast or Google TV: there the lines play through the page's Web Audio, see playsThroughWebAudio.)
const player = new Audio();
const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';

// 🎚️ Lets the timer music dip while the narrator talks (see timerMusic.js)
const voiceListeners = new Set();
let isSpeaking = false;
const setSpeaking = (speaking) => {
    if (speaking === isSpeaking) return;
    isSpeaking = speaking;
    voiceListeners.forEach((listener) => listener(speaking));
    // The device's own voice can switch the page's music off on an iPhone: ask for it back when a line ends
    if (!speaking) wakeAudio();
};
player.addEventListener('playing', () => setSpeaking(player.src !== SILENCE));
['pause', 'ended', 'error', 'emptied'].forEach((eventName) => player.addEventListener(eventName, () => setSpeaking(false)));

/** Calls `listener(true)` when the narrator starts talking and `listener(false)` when it stops. Returns an unsubscribe. */
export function onVoiceChange(listener) {
    voiceListeners.add(listener);
    return () => voiceListeners.delete(listener);
}

// 🪧 Which voice read the last line: 'ai', or why it was the device's voice (off, limit, unset, gone, error). VoiceNotice.jsx
// tells the room when the AI voice is off, so nobody has to guess why the narrator changed.
const statusListeners = new Set();
let lastStatus = null;
const setStatus = (status) => {
    lastStatus = status;
    statusListeners.forEach((listener) => listener(status));
};

/** Calls `listener(status)` each time a line starts: 'ai', or why the device's own voice is reading it. Returns an unsubscribe. */
export function onVoiceStatus(listener) {
    statusListeners.add(listener);
    return () => statusListeners.delete(listener);
}
/** The last line's voice ('ai' or the reason it wasn't), or null before the first line */
export const getVoiceStatus = () => lastStatus;

let queue = [];          // lines waiting to be spoken: { text, volume, audioPromise, done }
let currentDone = null;  // tells speak() how the current line ended
let isPlaying = false;
let session = 0;         // bumped by stopVoice() so stale lines never start

// Lines fetched ahead of time (room + text -> Promise of { url, reason }), so they start instantly.
// Kept per room: games can have different narrators (the Halloween deck's is a villain), so a line
// from the last game must not be replayed in the next one. A line that's used moves to the back, so the
// lines every round needs ("The prompt is...") stay while one-off lines make room.
const preloaded = new Map();
const MAX_PRELOADED = 100;
const preloadKey = (roomCode, text) => `${roomCode}|${text}`;
// A line pushed out may still be waiting in the queue, or playing: its audio is let go a little later
const RELEASE_AFTER = 3 * 60 * 1000;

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

// --- Asking the backend for a line ---
const TRIES = 3;                    // a hiccup gets two more goes...
const RETRY_AFTER = [500, 1500];    // ...this long after the one before
const ASK_TIMEOUT = 20000;          // a line still not here after this is asked for again (it may be queued behind the rules)

// Why the backend said no, for a server too old to say
const reasonFor = (status) => ({ 403: 'off', 429: 'limit', 503: 'unset', 404: 'gone', 400: 'bad' }[status] || 'error');

// One go: { url, blob } for the audio, or { url: null, reason, detail }
const askBackend = async (text, roomCode) => {
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), ASK_TIMEOUT) : null;
    try {
        const response = await fetch(`${backendBase}/api/tts`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text, roomCode }),
            signal: controller?.signal,
        });
        if (response.ok) {
            const blob = await response.blob();
            return { url: URL.createObjectURL(blob), blob, reason: 'ai' };
        }
        const detail = await response.json().catch(() => ({}));
        return { url: null, reason: detail.reason || reasonFor(response.status), detail: `${response.status} ${detail.message || ''}`.trim() };
    } catch (err) {
        // The network dropped (a phone switching Wi-Fi, a TV waking up), or it took too long
        return { url: null, reason: 'error', detail: err.name === 'AbortError' ? 'timed out' : err.message };
    } finally {
        if (timer) clearTimeout(timer);
    }
};

// A line's audio: { url, reason: 'ai' }, or { url: null, reason } once it's clear none is coming.
// Only a hiccup is worth another go: a room with the AI voice off, or a used-up allowance, won't change in a second.
const fetchAudio = async (text, roomCode) => {
    let result = null;
    for (let attempt = 1; attempt <= TRIES; attempt += 1) {
        result = await askBackend(text, roomCode);
        if (result.url || result.reason !== 'error') break;
        if (attempt < TRIES) await wait(RETRY_AFTER[attempt - 1]);
    }
    if (!result.url) console.warn(`Voice-over refused (${result.reason}${result.detail ? `: ${result.detail}` : ''}) — "${text.slice(0, 40)}"`);
    return result;
};

// A line fetched ahead of time that didn't come: ask again when it's needed? Yes after a hiccup, and in a room where
// the AI voice was off (a player may have switched it on since). A no costs nothing: nothing is sent to ElevenLabs.
const worthAskingAgain = (reason) => reason === 'error' || reason === 'off';

// 🩹 A line that stops partway without ending or failing (something else paused it, or it stalled) would leave every
// line after it waiting, and the narrator quiet until the screen changes. On a Chromecast, the narrator went quiet a few
// seconds into Couch Cast's rules. So there, while a line plays, it's checked every second: one that's been paused by
// something else is played again (twice at most), and one that won't go on, or hasn't moved for a while, is given up on,
// so the next line plays.
// Only on a Chromecast or Google TV (isOnCastTV). The day it went in everywhere, the narrator went silent on the iPhone
// app's own TV screen over AirPlay, which can't be tried in the simulator. If sound over AirPlay is slow to get going,
// the watch would give up on every line before it was heard, so everywhere else the narrator works as it did before.
// (With the lines on Web Audio there, below, this watch is only for a line that couldn't be decoded.)
const STUCK_AFTER_SECONDS = 6;
const RESUME_TRIES = 2;
let lineWatch = null;
const stopWatchingLine = () => {
    clearInterval(lineWatch);
    lineWatch = null;
};
const watchLine = (giveUp) => {
    stopWatchingLine();
    let lastTime = -1;
    let stillFor = 0;
    let resumes = 0;
    lineWatch = setInterval(() => {
        if (player.ended) return;   // its "ended" is on the way
        if (player.paused) {
            if (resumes >= RESUME_TRIES) return giveUp();
            resumes += 1;
            player.play().catch(() => {});   // refused: tried again in a second, then given up on
            return;
        }
        if (player.currentTime !== lastTime) {
            lastTime = player.currentTime;
            stillFor = 0;
        } else if (++stillFor >= STUCK_AFTER_SECONDS) {
            giveUp();
        }
    }, 1000);
};

// 📺 On a Chromecast or Google TV the narrator plays through the page's Web Audio, the way the music and sound effects
// already do, not through the <audio> player. On a Cast TV (2026-12-14, from the iPhone and Android apps) Trivia Cast's
// narrator skipped "Welcome to Trivia Cast!" right after "All in!", sometimes went quiet partway through a question, and
// didn't read the answers, while the lobby music, on Web Audio, never faltered. The lines that went missing were the ones
// the <audio> player was handed straight after something else: the first line after the silent "may we play sound?"
// clip, and the reveal's lines right after it cut the question off. A Cast device's media player is made for one long
// video, not many short clips, so those most likely stalled until the watch above gave up on them. (Not seen happen: the
// TV can't be inspected without registering it in the Cast console again.) So there each line's recording is decoded
// as soon as it's queued (while the line before it plays, so there's no gap) and played as a Web Audio sound, which
// nothing else can pause. A line that can't be decoded falls back to the <audio> player.
const playsThroughWebAudio = () => isOnCastTV && !!getAudioContext();

// The decoded sound (an AudioBuffer), or null if this device can't decode it
const decodeLine = async (blob) => {
    const ctx = getAudioContext();
    if (!ctx || !blob) return null;
    try {
        const data = await blob.arrayBuffer();
        return await new Promise((resolve, reject) => ctx.decodeAudioData(data, resolve, reject));
    } catch (err) {
        console.warn(`Voice-over: a line couldn't be decoded for Web Audio (${err?.message || err}), so the audio player plays it`);
        return null;
    }
};

let currentSound = null;   // the Web Audio line playing now: { source, level }
const stopSound = () => {
    if (!currentSound) return;
    const { source, level } = currentSound;
    currentSound = null;
    source.onended = null;
    try { source.stop(); } catch { /* it had already ended */ }
    source.disconnect();
    level.disconnect();
    setSpeaking(false);
};

// A Web Audio line can't be paused by anything else, but the page's whole sound can be switched off for a moment
// (the TV's receiver taps the page every few seconds to switch it back on). While a line plays it's checked every
// second: if its sound isn't moving it's asked to go on, and a line still stuck after a while is given up on, like the
// watch above. One whose "ended" never came is finished once its time is up.
const watchSound = (ctx, endsAt, finished, giveUp) => {
    stopWatchingLine();
    let lastTime = -1;
    let stillFor = 0;
    lineWatch = setInterval(() => {
        if (ctx.currentTime >= endsAt + 1) return finished();
        if (ctx.currentTime !== lastTime) {
            lastTime = ctx.currentTime;
            stillFor = 0;
            return;
        }
        if (isAudioAsleep(ctx)) ctx.resume().catch(() => {});
        if (++stillFor >= STUCK_AFTER_SECONDS) giveUp();
    }, 1000);
};

// Plays a decoded line through Web Audio; `finish(wasSpoken)` is called once when it's over
const playSound = (buffer, volume, text, finish) => {
    const ctx = getAudioContext();
    if (isAudioAsleep(ctx)) ctx.resume().catch(() => {});
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const level = ctx.createGain();
    level.gain.value = volume;
    source.connect(level);
    level.connect(ctx.destination);
    const sound = { source, level };
    currentSound = sound;
    const end = (wasSpoken) => {
        if (currentSound === sound) stopSound();
        finish(wasSpoken);
    };
    source.onended = () => end(true);
    source.start();
    setSpeaking(true);
    watchSound(ctx, ctx.currentTime + buffer.duration, () => end(true), () => {
        console.warn(`Voice-over: the TV's sound stayed off, so on to the next line — "${text.slice(0, 40)}"`);
        end(false);
    });
};

const playNext = async () => {
    if (isPlaying) return;
    const next = queue.shift();
    if (!next) return;

    isPlaying = true;
    const mySession = session;
    const { url, reason, keep, buffer } = await next.audioPromise;
    // A line fetched ahead of time stays for next time; one fetched just now is let go once it's played
    const release = () => { if (url && !keep) URL.revokeObjectURL(url); };

    // stopVoice() was called while this line was loading
    if (mySession !== session) {
        release();
        next.done(false);
        return;
    }

    // wasSpoken: true only if the line played all the way through.
    // Once per line: a line that fails can say so twice (its "error", then its play() being turned down), and the
    // second call used to start yet another line on top of the next one, cutting that one off too, and so on down
    // the queue, so one bad line silenced every line after it.
    let isFinished = false;
    const finish = (wasSpoken) => {
        if (isFinished) return;
        isFinished = true;
        stopWatchingLine();
        player.onended = null;
        player.onerror = null;
        release();
        next.done(wasSpoken);
        if (mySession !== session) return;
        currentDone = null;
        isPlaying = false;
        playNext();
    };

    setStatus(url ? 'ai' : reason);
    if (!url) {
        // No recording for this line: the device reads it instead (the last resort)
        console.warn(`Voice-over: using the device voice (${reason}) for "${next.text.slice(0, 40)}"`);
        const spoken = await speakWithDevice(next.text, next.volume);
        if (currentUtterance && mySession === session) currentUtterance = null;
        return finish(spoken);
    }

    currentDone = next.done;
    // 📺 A Chromecast or Google TV: through Web Audio (see playsThroughWebAudio)
    if (buffer) return playSound(buffer, next.volume, next.text, finish);

    player.onended = () => finish(true);
    player.onerror = () => finish(false);
    player.volume = next.volume;   // (iPhones ignore this and always play at full volume)
    // The narrator is the main sound, even on a page that plays "ambient" sound in the iPhone app (chime.js)
    preferPlaybackAudio();
    player.src = url;
    player.play().catch((err) => {
        console.warn(`Voice-over blocked by the browser: ${err.message}`);
        finish(false);
    });
    if (isOnCastTV) {
        watchLine(() => {
            console.warn(`Voice-over: the line stopped partway, so on to the next — "${next.text.slice(0, 40)}"`);
            player.pause();
            finish(false);
        });
    }
};

// Written blanks ("_______") are read out as the word "blank"
// A word the filter starred out ("f***") is read as "bleep"
const toSpokenText = (text) => String(text || '').replace(/_{2,}/g, 'blank').replace(/[\p{L}\p{N}@$]?\*{2,}/gu, 'bleep').replace(/\s+/g, ' ').trim();

// Call this from a tap/click (e.g. the button that starts the game) so the
// browser lets the narrator speak later without another tap.
export function unlockVoice() {
    // 📺 On a Chromecast or Google TV the lines play through Web Audio: wake that, and leave the <audio> player alone
    if (playsThroughWebAudio()) {
        const ctx = getAudioContext();
        if (isAudioAsleep(ctx)) ctx.resume().catch(() => {});
        return;
    }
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
    // 📺 A Cast TV plays sound without a tap (nobody could tap it), and its receiver keeps the page's Web Audio switched
    // on. Trying the silent clip in the <audio> player there is what used to make the first line after it stall.
    if (playsThroughWebAudio()) return true;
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

        // Full: drop the line that's gone longest without being used (its audio is let go once nothing can be playing it)
        if (preloaded.size >= MAX_PRELOADED) {
            const [oldestKey, oldestPromise] = preloaded.entries().next().value;
            preloaded.delete(oldestKey);
            oldestPromise.then(({ url }) => { if (url) setTimeout(() => URL.revokeObjectURL(url), RELEASE_AFTER); });
        }

        const audioPromise = fetchAudio(text, roomCode);
        preloaded.set(key, audioPromise);
        // A failed line isn't kept, so it gets another chance when it's actually spoken
        audioPromise.then(({ url }) => { if (!url && preloaded.get(key) === audioPromise) preloaded.delete(key); });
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
            const key = preloadKey(roomCode, text);
            const ready = preloaded.get(key);
            if (ready) {
                // Used: to the back of the line, so it isn't the next one pushed out
                preloaded.delete(key);
                preloaded.set(key, ready);
            }
            // Start loading straight away so there's no gap between lines. A line fetched ahead of time that didn't
            // come (it may have failed while it was waiting to be said) gets asked for again, not handed to the device.
            const fetched = ready
                ? ready.then((result) => {
                    if (result.url) return { ...result, keep: true };
                    return worthAskingAgain(result.reason) ? fetchAudio(text, roomCode) : result;
                })
                : fetchAudio(text, roomCode);
            // 📺 On a Cast TV it's decoded for Web Audio straight away, while the lines before it play
            const audioPromise = playsThroughWebAudio()
                ? fetched.then(async (result) => (result.blob ? { ...result, buffer: await decodeLine(result.blob) } : result))
                : fetched;
            queue.push({ text, volume, audioPromise, done: resolve });
        });
    });
    playNext();
    return Promise.all(results).then((spoken) => spoken.length > 0 && spoken.every(Boolean));
}

/** Is the narrator talking, or are lines waiting? (A passing remark can be skipped rather than said late.) */
export const isVoiceBusy = () => isPlaying || queue.length > 0;

// Cut off the current line and forget anything queued (used when the screen changes)
export function stopVoice() {
    session += 1;
    queue.forEach((line) => {
        line.done(false);
        // Lines that never got to play: let go of audio fetched just for them
        line.audioPromise.then(({ url, keep }) => { if (url && !keep) URL.revokeObjectURL(url); });
    });
    queue = [];
    stopWatchingLine();
    stopSound();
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
