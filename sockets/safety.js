import SafetyReport from "../models/SafetyReport.js";
import BlockedDevice from "../models/BlockedDevice.js";
import { cleanText, cleanList, isBadName } from "./wordFilter.js";

// 🛟 Keeping games friendly, the same way in every game (startRoomJanitor calls this for each one):
//
//   - Names with offensive words are refused, and offensive words in what players type are starred out.
//   - Any player can report another player, or something in the game, to the owner (the admin site's Reports tab).
//   - The first player to join (the leader) can remove someone. Their phone can't come back into that room.
//   - The owner can block a phone from every game.
//   - Each player says whether the AI voice may read their nickname and answers (see aiVoiceAllowed).
//
// A phone is known by a random ID it sends when it connects (src/deviceId.js). It's never sent to other players.

const MAX_REPORTS = 5;                       // per phone...
const REPORT_WINDOW = 10 * 60 * 1000;        // ...every ten minutes
const REASONS = ['language', 'sexual', 'bullying', 'cheating', 'other'];
const KEPT_TEXTS = 12;                       // how many typed things are remembered for each player (in memory only)
const BLOCKED_REFRESH = 5 * 60 * 1000;

const TAKEN_OUT = 'The leader removed you from that room.';
const BLOCKED = "This phone can't play on Game Temple any more.";
const BAD_NAME = "That name isn't allowed. Please pick another one.";

// What players type, and the cleaning it gets. (Couch Cast's own cards are left alone: its handler filters write-ins.)
const CLEANERS = {
    submit_fake: (data) => { data.text = cleanText(data.text); },
    submit_caption: (data) => { data.caption = cleanText(data.caption); },
    submit_guess: (data) => { data.guess = cleanText(data.guess); },
    update_answers: (data) => { data.items = cleanList(data.items); },
    submit_answers: (data) => { data.items = cleanList(data.items); },
    update_list: (data) => { data.items = cleanList(data.items); },
    submit_list: (data) => { data.items = cleanList(data.items); },
    submit_word: (data) => { data.word = cleanText(data.word); },
    submit_answer: (data) => {
        if (data.usedWriteIn) data.answer = cleanText(data.answer);
        else if (data.answer?.isWriteIn) data.answer = { ...data.answer, text: cleanText(data.answer.text) };
    },
};
// What was typed, to show the owner if it's reported (update_* events are still being typed, so they're left out)
const typedText = (event, data) => {
    if (event === 'submit_answer' && !data.usedWriteIn && !data.answer?.isWriteIn) return null;
    if (event.startsWith('update_') || !CLEANERS[event]) return null;
    const value = data.text ?? data.caption ?? data.guess ?? data.word ?? data.items ?? data.answer?.text ?? data.answer;
    const text = Array.isArray(value) ? value.filter((v) => typeof v === 'string').join(', ') : value;
    return typeof text === 'string' && text.trim() ? text.trim().slice(0, 200) : null;
};

// ---------- 🚫 Blocked phones ----------
let blocked = new Set();
let blockedAt = 0;
let loadingBlocked = null;
const loadBlocked = () => {
    if (Date.now() - blockedAt < BLOCKED_REFRESH || loadingBlocked) return;
    loadingBlocked = BlockedDevice.find({}, { device: 1 }).lean()
        .then((list) => { blocked = new Set(list.map((b) => b.device)); blockedAt = Date.now(); })
        .catch((err) => { blockedAt = Date.now() - BLOCKED_REFRESH + 30 * 1000; console.error('[Safety] blocked phones:', err.message); })
        .finally(() => { loadingBlocked = null; });
};

const reportTimes = new Map();   // when each phone sent its last few reports
const games = [];   // every game's namespace and rooms, so a phone blocked mid-game leaves at once

const deviceOf = (socket, data) => {
    const id = socket.handshake?.auth?.device || data?.playerId || data?.sessionToken;
    return typeof id === 'string' && id.length >= 8 && id.length <= 80 ? id : null;
};
const isNewClient = (socket) => typeof socket.handshake?.auth?.device === 'string';
const codeFrom = (value) => (typeof value === 'string' ? value.trim().toUpperCase() : '');
const nameKey = (name) => String(name || '').trim().toLowerCase();

// Everyone playing in a room, whatever shape the game keeps its players in (never the TV, never a bot)
const playersIn = (room) => {
    if (!room) return [];
    if (Array.isArray(room.players)) return room.players.filter((p) => p && !p.isBot).map((p) => ({ id: p.id, name: p.name }));
    if (room.players && typeof room.players === 'object') {
        return Object.entries(room.players)
            .filter(([, p]) => p && !p.isCaster && !p.isBot)
            .map(([id, p]) => ({ id, name: p.name, avatar: p.avatar || null }));
    }
    return [[room.hostId, room.hostName], [room.guestIsBot ? null : room.guestId, room.guestName]]
        .filter(([id]) => id)
        .map(([id, name]) => ({ id, name }));
};

// ---------- 🎙️ The AI voice ----------
// What players said about the AI voice when they joined (joinRoom's voiceOk, see src/playerAgreement.js) or with the
// switch in the flag menu (gt_voice), kept beside the rooms: for each room, the answer from each connection, and the
// phones whose last answer was no. Only that same phone can take its no back, so if it leaves, its no stays.
const voiceAnswers = new WeakMap();   // room -> { answers: Map(socket id -> true or false), saidNo: Set(phones) }
const voiceFor = (room) => {
    if (!voiceAnswers.has(room)) voiceAnswers.set(room, { answers: new Map(), saidNo: new Set() });
    return voiceAnswers.get(room);
};
// The ID the phone connected with. (Not the player ID in a message: another phone could send that.)
const phoneOf = (socket) => {
    const id = socket.handshake?.auth?.device;
    return typeof id === 'string' && id.length >= 8 && id.length <= 80 ? id : socket.id;
};
const keepVoiceAnswer = (room, socket) => {
    const { answers, saidNo } = voiceFor(room);
    if (answers.get(socket.id) === true) saidNo.delete(phoneOf(socket));
    else if (answers.get(socket.id) === false) saidNo.add(phoneOf(socket));
};

/** May this room's lines go to the AI voice service? Only if every player said yes (a no from someone who left counts). */
export function aiVoiceAllowed(room) {
    const { answers, saidNo } = voiceFor(room);
    return saidNo.size === 0 && playersIn(room).every((p) => answers.get(p.id) === true);
}

// ---------- 🗣️ Player words ----------
// Every nickname that joined a room, and everything its players sent in writing (as typed and as cleaned), kept beside
// the room while it lasts, in memory only. The narrator's lines are saved for good (controllers/voiceStore.js) only when
// none of this is in them, so nothing a player is called or wrote is ever stored.
const playerWords = new WeakMap();   // room -> { names: Set, typed: Set, isFull } (each in wordsOf form)
const MAX_TYPED_WORDS = 3000;        // past this, nothing more from the room is kept for good
const wordsFor = (room) => {
    if (!playerWords.has(room)) playerWords.set(room, { names: new Set(), typed: new Set(), isFull: false });
    return playerWords.get(room);
};

// Text as plain lower-case words, the way the narrator gets it (src/voice.js toSpokenText reads blanks as "blank" and
// starred-out words as "bleep"), so "Gladys's turn!" still has "gladys" in it and "f***" is found as "bleep"
const wordsOf = (text) => String(text ?? '')
    .replace(/_{2,}/g, 'blank')
    .replace(/[\p{L}\p{N}@$]?\*{2,}/gu, 'bleep')
    .normalize('NFKD').replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

// Everyone's name in a room, bots included (never the TV's)
const namesIn = (room) => {
    if (!room) return [];
    if (Array.isArray(room.players)) return room.players.filter((p) => p && !p.isCaster).map((p) => p.name);
    if (room.players && typeof room.players === 'object') return Object.values(room.players).filter((p) => p && !p.isCaster).map((p) => p.name);
    return [room.hostName, room.guestName];
};
const noteName = (room, name) => {
    const words = wordsOf(name);
    if (words) wordsFor(room).names.add(words);
};

// Words that say nothing about who anyone is. Without this, a player called "The Boss" (or one who typed "the") kept
// every line with "the" in it from being saved, and the room paid for the rules again. "Boss" still counts, and so
// does a whole name or phrase with any other word in it. (In wordsOf form: "it's" is "it s", "don't" is "don t".)
const COMMON_WORDS = new Set(`
    a an the and or but nor so yet if as than then
    of to in on at by for from with into onto off out up down over under about after before
    i me my mine we us our ours you your yours he him his she her hers it its they them their theirs
    this that these those there here where when what which who whom whose why how
    is am are was were be been being do does did done have has had will would can could shall should may might must
    not no yes ok okay all any some each every one just very too also s t d m re ll ve
`.split(/\s+/).filter(Boolean));
const saysSomething = (words) => words.split(' ').some((word) => !COMMON_WORDS.has(word));
// Whatever a message carries in writing: a fake, a caption, a guess, a word, a write-in, or each item of a list
const writingIn = (data) => [data.text, data.caption, data.guess, data.word, data.answer, data.answer?.text, ...(Array.isArray(data.items) ? data.items : [])]
    .filter((value) => typeof value === 'string');
const noteTyped = (room, values) => {
    const record = wordsFor(room);
    values.forEach((value) => {
        const words = wordsOf(value);
        // One letter on its own ("a", or the start of a list item still being typed) says nothing about anyone,
        // and neither does "yes" or "of the"
        if (words.length >= 2 && saysSomething(words)) record.typed.add(words);
    });
    if (record.typed.size > MAX_TYPED_WORDS) record.isFull = true;
};

/**
 * Which pieces of one line (its sentences, in order) have a player's nickname, or anything a player wrote, in them?
 * Those are never saved for good. A name or phrase that runs on from one piece into the next marks both, so splitting
 * a line can't hide anything: "That one came from Al B." + "Back!" are both marked for a player called Al B. Back.
 * A name counts whole or by any word of three letters or more, so a first name alone, or a name cut short, is still found.
 * Common words don't count ("The Boss" is found by "the boss" or "boss", never by "the"), and a name made of nothing else
 * ("You") doesn't either.
 */
export function playerWordsIn(room, pieces) {
    const record = wordsFor(room);
    if (record.isFull) return pieces.map(() => true);

    // Every word of the line, and which piece it's in
    const words = [];
    const pieceOf = [];
    pieces.forEach((piece, i) => {
        wordsOf(piece).split(' ').filter(Boolean).forEach((word) => {
            words.push(word);
            pieceOf.push(i);
        });
    });
    const marked = pieces.map(() => false);
    // Marks the pieces each whole-word match of `phrase` touches
    const mark = (phrase) => {
        const target = phrase.split(' ');
        for (let start = 0; start + target.length <= words.length; start += 1) {
            if (target.every((word, k) => words[start + k] === word)) {
                for (let k = 0; k < target.length; k += 1) marked[pieceOf[start + k]] = true;
            }
        }
    };

    const names = new Set(record.names);
    namesIn(room).forEach((name) => names.add(wordsOf(name)));
    names.forEach((name) => {
        if (!name || !saysSomething(name)) return;
        mark(name);
        name.split(' ').forEach((word) => {
            if (word.length >= 3 && !COMMON_WORDS.has(word)) mark(word);
        });
    });
    record.typed.forEach(mark);
    return marked;
}

/** Why the AI voice is off in a room, for the server's log (counts only, never names): players here without a yes, and phones that said no */
export function aiVoiceHoldouts(room) {
    const { answers, saidNo } = voiceFor(room);
    const players = playersIn(room);
    return { players: players.length, withoutYes: players.filter((p) => answers.get(p.id) !== true).length, saidNo: saidNo.size };
}

/** Called once for each game, with its namespace and its rooms */
export function keepGamesFriendly({ label, namespace, rooms, removePlayer }) {
    games.push({ namespace, rooms });

    // Kept beside the rooms, not in them: rooms are sent to every phone
    const notes = new WeakMap();
    const notesFor = (room) => {
        if (!notes.has(room)) notes.set(room, { order: [], devices: new Map(), banned: new Set(), typed: new Map() });
        return notes.get(room);
    };

    // Still in the room? (Someone who went back to the menu can still be connected.)
    const isHere = (id, code) => !!namespace.sockets.get(id)?.rooms.has(code);

    // Who can remove players: the first one to join who's still here
    const leaderOf = (room, code) => {
        const { order } = notesFor(room);
        const here = playersIn(room).filter((p) => isHere(p.id, code));
        const rank = (p) => { const i = order.indexOf(nameKey(p.name)); return i < 0 ? order.length : i; };
        return here.sort((a, b) => rank(a) - rank(b))[0] || null;
    };

    // After a phone joins: remember who it is, and tell it which room it's in (that turns on its Report button)
    const remember = (socket, data) => {
        const code = codeFrom(data?.roomCode);
        const room = rooms[code];
        const me = room && playersIn(room).find((p) => p.id === socket.id);
        if (!me) return;
        keepVoiceAnswer(room, socket);
        noteName(room, me.name);
        const { order, devices } = notesFor(room);
        const key = nameKey(me.name);
        if (!order.includes(key)) order.push(key);
        const device = deviceOf(socket, data);
        if (device) devices.set(key, device);
        socket.emit('gt_in_room', { roomCode: code });
    };

    // "You can't come in": newer phones go back to the join page with the message; older ones show it their own way
    const refuse = (socket, message, roomCode, canRetry) => {
        if (isNewClient(socket)) return socket.emit('gt_refused', { message, roomCode, canRetry });
        socket.emit('joinError', message);
        return socket.emit('errorMsg', message);
    };

    const takeOut = (room, code, targetId, message) => {
        const target = namespace.sockets.get(targetId);
        if (!target) return;
        target.emit('gt_removed', { roomCode: code, message });
        if (removePlayer) removePlayer(code, targetId);
        else target.listeners('leaveRoom').forEach((leave) => leave({ roomCode: code, playerName: playersIn(room).find((p) => p.id === targetId)?.name }));
        target.leave(code);
    };

    namespace.on('connection', (socket) => {
        loadBlocked();

        // Every message from a phone comes through here before the game sees it
        socket.use((packet, next) => {
            const [event, data] = packet;
            const isObject = data && typeof data === 'object';

            if (event === 'joinRoom' || event === 'createRoom') {
                loadBlocked();
                const device = deviceOf(socket, data);
                const code = isObject ? codeFrom(data.roomCode) : '';
                if (device && blocked.has(device)) return refuse(socket, BLOCKED, code, false);
                if (!isObject) return next();

                const room = code ? rooms[code] : null;
                const isTV = room && Object.values(room.players || {}).some((p) => p?.isCaster && p.playerId && p.playerId === data.playerId);
                if (room && device && !isTV && notesFor(room).banned.has(device)) return refuse(socket, TAKEN_OUT, code, false);
                if ([data.playerName, data.hostName].some(isBadName)) return refuse(socket, BAD_NAME, code, true);

                // Kept before the game sees the join, so the TV can't have the new player's name read out first
                if (room && event === 'joinRoom') voiceFor(room).answers.set(socket.id, data.voiceOk === true);

                next();
                // The game handles the message next; by then the player is in the room
                setTimeout(() => {
                    remember(socket, data);
                    // Whoever made the room, if they play in it (on just phones): their name is a player's name too
                    if (event === 'createRoom') {
                        socket.rooms.forEach((code) => {
                            const me = rooms[code] && playersIn(rooms[code]).find((p) => p.id === socket.id);
                            if (me) noteName(rooms[code], me.name);
                        });
                    }
                }, 50);
                return undefined;
            }

            if (CLEANERS[event] && isObject) {
                const room = rooms[codeFrom(data.roomCode)];
                const typed = typedText(event, data);
                if (typed) {
                    const me = room && playersIn(room).find((p) => p.id === socket.id);
                    if (me) {
                        const { typed: all } = notesFor(room);
                        all.set(nameKey(me.name), [...(all.get(nameKey(me.name)) || []), typed].slice(-KEPT_TEXTS));
                    }
                }
                // (A submit_answer that isn't a write-in is a card or a choice the game offered, not something typed)
                const isWriting = event !== 'submit_answer' || data.usedWriteIn || data.answer?.isWriteIn;
                const asTyped = isWriting ? writingIn(data) : [];
                CLEANERS[event](data);
                if (room && isWriting) noteTyped(room, [...asTyped, ...writingIn(data)]);
            }
            return next();
        });

        // Who's in this room (for the Report list), and may this phone remove people?
        socket.on('gt_players', ({ roomCode } = {}, reply) => {
            if (typeof reply !== 'function') return;
            const code = codeFrom(roomCode);
            const room = rooms[code];
            if (!room || !socket.rooms.has(code)) return reply({ players: [], canRemove: false });
            const leader = leaderOf(room, code);
            reply({
                players: playersIn(room).map((p) => ({ id: p.id, name: p.name, isYou: p.id === socket.id, isHere: isHere(p.id, code) })),
                canRemove: leader?.id === socket.id,
            });
        });

        // 🎙️ A player changed their mind about the AI voice during the game (the switch in the flag menu)
        socket.on('gt_voice', ({ roomCode, ok } = {}, reply) => {
            const answer = typeof reply === 'function' ? reply : () => {};
            const code = codeFrom(roomCode);
            const room = rooms[code];
            const isPlaying = room && socket.rooms.has(code) && playersIn(room).some((p) => p.id === socket.id);
            if (!isPlaying) return answer({ ok: false });
            voiceFor(room).answers.set(socket.id, ok === true);
            keepVoiceAnswer(room, socket);
            return answer({ ok: true });
        });

        socket.on('gt_report', async ({ roomCode, playerId, reason, note } = {}, reply) => {
            const answer = typeof reply === 'function' ? reply : () => {};
            const code = codeFrom(roomCode);
            const room = rooms[code];
            if (!room || !socket.rooms.has(code)) return answer({ ok: false, message: 'That room has closed.' });

            const now = Date.now();
            const sender = deviceOf(socket) || socket.id;
            const sent = (reportTimes.get(sender) || []).filter((at) => now - at < REPORT_WINDOW);
            if (sent.length >= MAX_REPORTS) return answer({ ok: false, message: "You've sent a few reports already. Please wait a bit." });

            const everyone = playersIn(room);
            const me = everyone.find((p) => p.id === socket.id);
            const them = playerId ? everyone.find((p) => p.id === playerId) : null;
            if (playerId && !them) return answer({ ok: false, message: 'That player has left.' });

            const { devices, typed } = notesFor(room);
            try {
                await SafetyReport.create({
                    game: label,
                    roomCode: code,
                    reason: REASONS.includes(reason) ? reason : 'other',
                    note: typeof note === 'string' ? note.trim().slice(0, 300) : '',
                    reportedName: String(them?.name || '').slice(0, 40),
                    reportedDevice: (them && devices.get(nameKey(them.name))) || '',
                    recentTexts: (them && typed.get(nameKey(them.name))) || [],
                    reporterName: String(me?.name || '').slice(0, 40),
                    reporterDevice: deviceOf(socket) || '',
                });
                reportTimes.set(sender, [...sent, now]);
                if (reportTimes.size > 500) reportTimes.delete(reportTimes.keys().next().value);
                console.log(`[Safety] ${label} ${code}: a report was sent.`);
                return answer({ ok: true });
            } catch (err) {
                console.error('[Safety] report:', err.message);
                return answer({ ok: false, message: "That didn't send. Please try again." });
            }
        });

        socket.on('gt_remove', ({ roomCode, playerId } = {}, reply) => {
            const answer = typeof reply === 'function' ? reply : () => {};
            const code = codeFrom(roomCode);
            const room = rooms[code];
            if (!room || !socket.rooms.has(code)) return answer({ ok: false, message: 'That room has closed.' });
            if (leaderOf(room, code)?.id !== socket.id) return answer({ ok: false, message: 'Only the first player to join can remove someone.' });
            const them = playersIn(room).find((p) => p.id === playerId);
            if (!them || them.id === socket.id) return answer({ ok: false, message: 'That player has left.' });

            const problem = removePlayer?.canRemove?.(code, them.id);
            if (problem) return answer({ ok: false, message: problem });

            const { devices, banned } = notesFor(room);
            const device = devices.get(nameKey(them.name));
            if (device) banned.add(device);
            takeOut(room, code, them.id, TAKEN_OUT);
            console.log(`[Safety] ${label} ${code}: the leader removed a player.`);
            return answer({ ok: true });
        });
    });
}

// ---------- For the admin site ----------

/** Blocks a phone from every game, and takes it out of any game it's in now */
export async function blockDevice(device, name) {
    await BlockedDevice.updateOne({ device }, { $set: { device, name: String(name || '').slice(0, 40) } }, { upsert: true });
    blocked.add(device);
    games.forEach(({ namespace }) => {
        namespace.sockets.forEach((socket) => {
            if (socket.handshake?.auth?.device !== device) return;
            socket.emit('gt_removed', { roomCode: null, message: BLOCKED });
            // Gone in a moment, so the message gets there first (the game sees a normal disconnect)
            setTimeout(() => socket.disconnect(true), 500);
        });
    });
}

export async function unblockDevice(device) {
    await BlockedDevice.deleteOne({ device });
    blocked.delete(device);
}
