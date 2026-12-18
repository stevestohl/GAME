import { getCouchCastRoom } from "../sockets/couchcast_handler.js";
import { getMixupRoom } from "../sockets/mixup_handler.js";
import { getTriviaCastRoom } from "../sockets/triviacast_handler.js";
import { getListCastRoom } from "../sockets/lists_handler.js";
import { getTownRoom } from "../sockets/town_handler.js";
import { getSpadesRoom } from "../sockets/spades_handler.js";
import { getWordWeaveRoom } from "../sockets/wordweave_handler.js";
import { getDiceCastRoom } from "../sockets/dicecast_handler.js";
import { getHotMicRoom } from "../sockets/hotmic_handler.js";
import { getFakeOutRoom } from "../sockets/fakeout_handler.js";
import { getNewsQuizRoom } from "../sockets/newsquiz_handler.js";
import { aiVoiceAllowed, aiVoiceHoldouts, playerWordsIn } from "../sockets/safety.js";
import { readMp3, cutMp3, joinMp3 } from "./mp3.js";
import { storedLine, keepLine, noteHeard } from "./voiceStore.js";

// ==========================================
// 🎙️ Voice-overs (ElevenLabs text-to-speech)
// ==========================================
// The TV (or, on just phones, the leader's phone) asks this endpoint to turn a line of text into speech.
// Every refusal says why in `reason` (off, limit, unset, gone, error), so the screen can tell the room (VoiceNotice.jsx).
// The API key never leaves the server: set ELEVENLABS_API_KEY in .env.local
// (local) or in the Render dashboard (production). Without a key the game
// simply plays without a voice.

const VOICE_ID = process.env.ELEVENLABS_VOICE_ID || 'keLVje3aBMuRpxuu0bqO'; // "Crofty - Energetic Radio Host"
// 🎃 Couch Cast with the Halloween deck gets a villain for a narrator instead (from ElevenLabs' voice library)
const HALLOWEEN_VOICE_ID = 'Vs5CmVCVJwW4odQS2pVf'; // "Branok - Evil & Villainous"
// 📰 The news quiz has its own host, a deadpan news anchor (one of ElevenLabs' ready-made voices, picked by the owner).
// A new voice starts from nothing: decks that are already up need "Record the rest" on the admin tab.
export const NEWS_VOICE_ID = process.env.ELEVENLABS_NEWS_VOICE_ID || 'pqHfZKP75CvOlQylNhV4'; // "Bill"
export const MODEL_ID = process.env.ELEVENLABS_MODEL_ID || 'eleven_flash_v2_5';   // fast + cheapest per character

// Always English. Left to guess, the model sometimes hears a short or odd line
// (a prompt full of blanks, a made-up name) as another language and reads it with a German accent.
// Only the v2.5 models (flash/turbo) accept a language code.
const LANGUAGE = MODEL_ID.includes('v2_5') ? { language_code: 'en' } : {};

// --- Spending guards (ElevenLabs bills per character) ---
const MAX_CHARS_PER_LINE = 400;
const MAX_CHARS_PER_ROOM = 6000;
const MAX_CHARS_PER_DAY = Number(process.env.TTS_DAILY_CHAR_LIMIT) || 5000;

// The day's count lives in memory, so it starts over at midnight (server time) and whenever the server restarts (a deploy)
let charsToday = 0;
let today = new Date().toDateString();
const startedAt = new Date();
const startNewDay = () => {
    if (new Date().toDateString() === today) return;
    today = new Date().toDateString();
    charsToday = 0;
};

// 📊 For the admin Library tab's gauges (VoiceAllowance.jsx): how much of today's allowance is used, in letters
export const voiceAllowanceToday = () => {
    startNewDay();
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return {
        used: charsToday,
        limit: MAX_CHARS_PER_DAY,
        roomLimit: MAX_CHARS_PER_ROOM,
        countingSince: new Date(Math.max(midnight, startedAt)).toISOString(),
        restartedToday: startedAt > midnight,
        resetsAt: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).toISOString(),
    };
};

// 📊 The ElevenLabs account's credits this billing month, as ElevenLabs reports them (reading this costs nothing)
export const elevenLabsCredits = async () => {
    const apiKey = process.env.ELEVENLABS_API_KEY;
    if (!apiKey) return { error: 'No ELEVENLABS_API_KEY is set on this server.' };
    try {
        const response = await fetch('https://api.elevenlabs.io/v1/user/subscription', {
            headers: { 'xi-api-key': apiKey },
            signal: AbortSignal.timeout(8000),
        });
        if (!response.ok) {
            console.error(`ElevenLabs subscription error ${response.status}:`, (await response.text()).slice(0, 200));
            return { error: response.status === 401
                ? "ElevenLabs didn't accept the key for reading the account (it may be wrong, or lack the User read permission)."
                : `ElevenLabs answered with an error (${response.status}).` };
        }
        const plan = await response.json();
        return {
            used: plan.character_count,
            limit: plan.character_limit,
            tier: plan.tier,
            status: plan.status,
            resetsAt: plan.next_character_count_reset_unix ? new Date(plan.next_character_count_reset_unix * 1000).toISOString() : null,
        };
    } catch (err) {
        console.error('ElevenLabs subscription unreadable:', err.message);
        return { error: "Couldn't reach ElevenLabs right now." };
    }
};

// Lines we've already paid for (rules, "the prompt is...", repeated cards) are replayed for free: the recent ones from
// memory, and any line (or sentence of a line, see piecesToSay) with nothing from a player in it from the database too
// (voiceStore.js), since memory is wiped whenever the server restarts
const audioCache = new Map();
const MAX_CACHED_LINES = 300;
const rememberAudio = (cacheKey, audio) => {
    // Oldest line out when the cache is full
    if (audioCache.size >= MAX_CACHED_LINES) audioCache.delete(audioCache.keys().next().value);
    audioCache.set(cacheKey, audio);
};

// Lines being generated right now, so two requests for the same line only pay once
const inFlight = new Map();

// 🎙️ Rooms where the AI voice is off (not every player said yes): logged once each time that changes, so Render's log
// shows why a game night heard the device's voice (counts only, never names)
const loggedOff = new WeakMap();   // room -> what was logged last
const noteVoiceOff = (room, roomCode) => {
    const { players, withoutYes, saidNo } = aiVoiceHoldouts(room);
    const summary = `${withoutYes} of ${players} player${players === 1 ? '' : 's'} without a yes${saidNo ? `, ${saidNo} phone${saidNo === 1 ? '' : 's'} said no` : ''}`;
    if (loggedOff.get(room) === summary) return;
    loggedOff.set(room, summary);
    console.warn(`[Voice] Room ${roomCode}: AI voice off (${summary}). The device's own voice reads the lines.`);
};
const noteVoiceOn = (room, roomCode) => {
    if (!loggedOff.has(room)) return;
    loggedOff.delete(room);
    console.log(`[Voice] Room ${roomCode}: AI voice on again (every player said yes).`);
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// 🎚️ Every take is checked before it's played or kept. About one take in a hundred, the voice runs on
// past the end of its line and mumbles: a 16-letter "The prompt is..." once came back 14.6 seconds long,
// and a cut-off name ("Gladys Overw.") trailed off for three seconds after the words. The cache below
// then replayed that take in every game until the server restarted. ElevenLabs sends the time each
// letter is spoken along with the audio, which shows where the words really end.
const MAX_AFTER_WORDS = 1.0;    // seconds of sound allowed after the last letter (good takes: 0.2 to 0.4)
// A take that runs on is cut at its quietest moment this long after the words, once the last sound has faded
const CUT_AFTER_WORDS = [0.35, MAX_AFTER_WORDS];
// Longer than this for the words alone and it's dragging or rambling (real lines run 10 to 20 characters a second)
const longestSpeech = (text) => 0.6 + text.length / 7;
const MAX_TAKES = 2;            // a take that fails the check gets one more go (if the limits allow it)

// The spoken words end at the last letter or digit (the "..." or "!" after it is where the sound fades)
const wordsEndAt = (alignment) => {
    const chars = alignment?.characters;
    const ends = alignment?.character_end_times_seconds;
    if (!Array.isArray(chars) || !Array.isArray(ends) || chars.length !== ends.length) return null;
    for (let i = chars.length - 1; i >= 0; i -= 1) {
        if (/[\p{L}\p{N}]/u.test(chars[i]) && Number.isFinite(ends[i])) return ends[i];
    }
    return null;
};

// { audio } for a good take; otherwise { problem }, plus { cut } (the take stopped after the words) if it
// only runs on at the end. A take that can't be measured is played as it is, the way it always was.
const checkTake = (text, { audio, alignment }) => {
    const mp3 = readMp3(audio);
    const wordsEnd = wordsEndAt(alignment);
    if (!mp3 || wordsEnd === null) return { audio };

    if (wordsEnd > longestSpeech(text)) {
        return { problem: `drags on (${wordsEnd.toFixed(1)}s of words)` };
    }
    if (mp3.seconds - wordsEnd > MAX_AFTER_WORDS) {
        return {
            problem: `runs on for ${(mp3.seconds - wordsEnd).toFixed(1)}s after the words`,
            cut: cutMp3(audio, mp3, wordsEnd + CUT_AFTER_WORDS[0], wordsEnd + CUT_AFTER_WORDS[1]),
        };
    }
    return { audio };
};

// ElevenLabs refuses too many requests at once (429), and the TV asks for a game's whole rules in one go:
// so at most this many lines are generated at a time, and the rest wait their turn
const MAX_AT_ONCE = 2;
let running = 0;
const waiting = [];
const takeTurn = () => new Promise((resolve) => {
    if (running < MAX_AT_ONCE) { running += 1; resolve(); } else waiting.push(resolve);
});
const endTurn = () => {
    const next = waiting.shift();
    if (next) next(); else running -= 1;
};

// Asks ElevenLabs for one line: { audio, alignment } (the time each letter is spoken), or null if nothing came back.
// A busy or flaky answer gets one more try.
const generateSpeech = async (text, apiKey, voiceId, attempt = 1) => {
    let response;
    try {
        response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/with-timestamps?output_format=mp3_44100_128`, {
            method: 'POST',
            headers: {
                'xi-api-key': apiKey,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ text, model_id: MODEL_ID, ...LANGUAGE }),
            signal: AbortSignal.timeout(15000),
        });
    } catch (err) {
        console.error(`ElevenLabs request failed (try ${attempt}): ${err.message}`);
        if (attempt === 1) { await wait(300); return generateSpeech(text, apiKey, voiceId, 2); }
        return null;
    }

    if (!response.ok) {
        const detail = await response.text();
        console.error(`ElevenLabs error ${response.status} (try ${attempt}):`, detail.slice(0, 300));
        const worthRetrying = response.status === 429 || response.status >= 500;
        if (worthRetrying && attempt === 1) { await wait(600); return generateSpeech(text, apiKey, voiceId, 2); }
        return null;
    }

    try {
        const { audio_base64: audio, alignment } = await response.json();
        if (!audio) return null;
        return { audio: Buffer.from(audio, 'base64'), alignment };
    } catch (err) {
        console.error(`ElevenLabs answer unreadable (try ${attempt}): ${err.message}`);
        return null;
    }
};

// Is there allowance left for `chars` more characters? (ElevenLabs bills each take, retries too)
// (Lines recorded ahead of a game have an allowance of their own, `ownLimit`, and don't use up the day's: see recordAhead)
const withinLimits = (room, chars) => (room.ownLimit
    ? room.ttsChars + chars <= room.ownLimit
    : room.ttsChars + chars <= MAX_CHARS_PER_ROOM && charsToday + chars <= MAX_CHARS_PER_DAY);
const countChars = (room, chars) => {
    room.ttsChars += chars;
    if (!room.ownLimit) charsToday += chars;
};

// Makes a clean recording of a line. The first take's characters are already counted (see speakLine).
// Returns { audio, isClean } (isClean is false for a take that was cut short), or null if there's no usable take.
const recordLine = async (text, apiKey, voiceId, room) => {
    let cutTake = null;
    for (let take = 1; take <= MAX_TAKES; take += 1) {
        if (take > 1) {
            if (!withinLimits(room, text.length)) break;
            countChars(room, text.length);
        }

        await takeTurn();
        let result = null;
        try {
            // Someone may have said no to the AI voice while this line waited its turn
            if (aiVoiceAllowed(room)) result = await generateSpeech(text, apiKey, voiceId);
        } finally { endTurn(); }
        if (!result) {
            // Nothing was produced (so nothing billed): give that allowance back
            countChars(room, -text.length);
            break;
        }

        const verdict = checkTake(text, result);
        if (verdict.audio) return { audio: verdict.audio, isClean: true };
        console.warn(`Voice-over take ${take} of "${text.slice(0, 50)}" ${verdict.problem}${take < MAX_TAKES ? ': trying again' : ''}`);
        cutTake = cutTake || verdict.cut || null;
    }
    // No clean take: one that only ran on at the end is fine cut short
    return cutTake ? { audio: cutTake, isClean: false } : null;
};

// ✂️ A line's sentences. One ends at . ! ? or … (or a run of them, "...", "?!") and any closing quote, before a space,
// but not after a single letter or a title ("Al B. Back", "U.S. Open", "Mr. Big"). A piece with no words ("...") stays
// with its neighbour.
const NOT_AN_END = /(?:^|\s)(?:(?:\p{L}\.)+|(?:mr|mrs|ms|dr|st|jr|sr|vs|mt)\.)$/iu;
const hasWords = (text) => /[\p{L}\p{N}]/u.test(text);
const sentencesOf = (text) => {
    const sentences = [];
    text.split(/(?<=[.!?…]+["'”’)]*)\s+/u).forEach((part) => {
        const last = sentences.length - 1;
        if (last >= 0 && (NOT_AN_END.test(sentences[last]) || !hasWords(sentences[last]) || !hasWords(part))) sentences[last] += ` ${part}`;
        else sentences.push(part);
    });
    return sentences;
};

// What to ask for, in order: [{ text, canKeep }]. A line with nothing from a player in it is one piece, saved for good.
// One with a nickname or typed words in it can't be saved, but its other sentences can: "Anna takes the lead! Everyone
// else, time to step it up." is asked for as two pieces, the second saved and free in every later game, and the two
// are joined into one recording. (Most of what's still paid for, once the store holds the stock lines.)
const piecesToSay = (room, text) => {
    const sentences = sentencesOf(text);
    const marked = playerWordsIn(room, sentences);
    if (!marked.some(Boolean)) return [{ text, canKeep: true }];
    if (marked.every(Boolean)) return [{ text, canKeep: false }];
    const pieces = [];
    sentences.forEach((sentence, i) => {
        const last = pieces[pieces.length - 1];
        // Sentences side by side with player words in them go together: one request, never saved
        if (marked[i] && last && !last.canKeep) last.text += ` ${sentence}`;
        else pieces.push({ text: sentence, canKeep: !marked[i] });
    });
    return pieces;
};

const cacheKeyOf = (voiceId, text) => `${voiceId}:${MODEL_ID}:${text}`;

// A recording made already, for free: from memory, or from the database (made in an earlier game, perhaps before the
// server restarted). Null if it has to be made (or someone else is making it right now).
const madeAlready = async (voiceId, text) => {
    const cacheKey = cacheKeyOf(voiceId, text);
    const audio = audioCache.get(cacheKey);
    if (audio) {
        noteHeard(voiceId, MODEL_ID, text);
        return audio;
    }
    if (inFlight.has(cacheKey)) return null;
    const stored = await storedLine(voiceId, MODEL_ID, text);
    if (stored) {
        rememberAudio(cacheKey, stored);
        return stored;
    }
    return audioCache.get(cacheKey) || null;   // (made by another request while we looked)
};

// Records a piece at ElevenLabs (its letters already counted), or waits for the request already making it.
// Kept for good, so no later game pays for it again: only a clean take, and only a piece with no player's nickname or
// typed words in it (the privacy policy's "What we keep" has nothing from the voice in it). Null if nothing came back.
const makePiece = async ({ text, canKeep }, { apiKey, voiceId, room }) => {
    const cacheKey = cacheKeyOf(voiceId, text);
    if (inFlight.has(cacheKey)) return inFlight.get(cacheKey);
    const pending = recordLine(text, apiKey, voiceId, room);
    inFlight.set(cacheKey, pending.then((take) => take?.audio || null));
    let take = null;
    try {
        take = await pending;
    } finally {
        inFlight.delete(cacheKey);
    }
    if (!take?.audio) return null;
    rememberAudio(cacheKey, take.audio);
    if (take.isClean && canKeep) keepLine(voiceId, MODEL_ID, text, take.audio);
    return take.audio;
};

/**
 * Records lines before any game asks for them, so a game plays them for free (the news quiz's decks: newsVoice.js).
 * `lines`: the words exactly as the TV will ask for them, with nothing from a player in them. Ones already made are
 * skipped. Stops at `limit` letters. Returns { made, failed }.
 */
export const recordAhead = async (voiceId, lines, limit) => {
    const apiKey = process.env.ELEVENLABS_API_KEY;
    if (!apiKey) return { made: 0, failed: lines.length };
    const budget = { players: {}, ttsChars: 0, ownLimit: limit };
    let made = 0;
    let failed = 0;
    for (const text of new Set(lines)) {   // one at a time: a game being played right now goes first
        if (await madeAlready(voiceId, text)) continue;
        if (!withinLimits(budget, text.length)) { failed += 1; continue; }
        countChars(budget, text.length);
        if (await makePiece({ text, canKeep: true }, { apiKey, voiceId, room: budget })) made += 1;
        else failed += 1;
    }
    return { made, failed };
};

export const speakLine = async (req, res) => {
    try {
        const apiKey = process.env.ELEVENLABS_API_KEY;
        if (!apiKey) {
            return res.status(503).json({ success: false, reason: 'unset', message: "Voice-overs are not set up (no ELEVENLABS_API_KEY)." });
        }

        const text = typeof req.body.text === 'string' ? req.body.text.trim() : '';
        const roomCode = typeof req.body.roomCode === 'string' ? req.body.roomCode.trim().toUpperCase() : '';

        if (!text || text.length > MAX_CHARS_PER_LINE) {
            return res.status(400).json({ success: false, message: "Text is missing or too long." });
        }

        // Only a live game with a narrator can ask for speech: a TV game (Couch Cast, Trivia Cast, List Cast, Mix Up, Temple Town,
        // Spades, Word Weave, Dice Cast, Hot Mic, Fake Out or the news quiz), or Fake Out on just phones (the leader's phone narrates)
        const couchCastRoom = getCouchCastRoom(roomCode);
        const room = couchCastRoom || getTriviaCastRoom(roomCode) || getListCastRoom(roomCode) || getMixupRoom(roomCode) || getTownRoom(roomCode) || getSpadesRoom(roomCode) || getWordWeaveRoom(roomCode) || getDiceCastRoom(roomCode) || getHotMicRoom(roomCode) || getFakeOutRoom(roomCode) || getNewsQuizRoom(roomCode);
        if (!room) {
            return res.status(404).json({ success: false, reason: 'gone', message: "Room not found." });
        }

        // Every player has to have said yes to the AI voice. Otherwise the TV reads the line with its own voice.
        if (!aiVoiceAllowed(room)) {
            noteVoiceOff(room, roomCode);
            return res.status(403).json({ success: false, reason: 'off', message: "The AI voice is off in this room." });
        }
        noteVoiceOn(room, roomCode);

        const isNews = !!getNewsQuizRoom(roomCode);
        const voiceId = isNews ? NEWS_VOICE_ID : couchCastRoom?.expansion === 'halloween' ? HALLOWEEN_VOICE_ID : VOICE_ID;
        // 📰 A deck's lines were recorded whole, so look for the whole line before splitting it around a player's words
        const pieces = isNews && await madeAlready(voiceId, text) ? [{ text, canKeep: true }] : piecesToSay(room, text);
        const audios = await Promise.all(pieces.map((piece) => madeAlready(voiceId, piece.text)));

        const toMake = pieces.filter((piece, i) => !audios[i]);
        if (toMake.length) {
            // New day, new allowance
            startNewDay();

            // The whole line or none of it: every piece still to be made has to fit. Counted up front so a burst of
            // requests can't slip past the limits (a piece someone else is making right now costs nothing more).
            const chars = [...new Set(toMake.map((piece) => piece.text))]
                .filter((pieceText) => !inFlight.has(cacheKeyOf(voiceId, pieceText)))
                .reduce((sum, pieceText) => sum + pieceText.length, 0);
            room.ttsChars = room.ttsChars || 0;
            if (!withinLimits(room, chars)) {
                console.warn(`Voice-over limit reached (room ${roomCode}: ${room.ttsChars} chars, today: ${charsToday} chars).`);
                return res.status(429).json({ success: false, reason: 'limit', message: "Voice-over limit reached." });
            }
            countChars(room, chars);

            const made = await Promise.all(toMake.map((piece) => makePiece(piece, { apiKey, voiceId, room })));
            if (made.some((audio) => !audio)) {
                return res.status(502).json({ success: false, reason: 'error', message: "The voice service returned an error." });
            }
            toMake.forEach((piece, i) => { audios[pieces.indexOf(piece)] = made[i]; });
        }

        // The pieces end to end, as one recording (a file the reader doesn't follow is joined as it is)
        const audio = audios.length === 1 ? audios[0] : (joinMp3(audios) || Buffer.concat(audios));

        res.set('Content-Type', 'audio/mpeg');
        res.set('Cache-Control', 'no-store');
        res.send(audio);
    } catch (error) {
        console.error("Error in speakLine:", error.message);
        res.status(500).json({ success: false, reason: 'error', message: "Failed to create voice-over." });
    }
};
