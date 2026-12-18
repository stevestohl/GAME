// 📰 The comedy news quiz (its name is in shared/newsQuiz.js): one week's deck of questions, on a TV with phones.
//
//   lobby -> rules -> [segment -> leadin -> question, or write then vote -> reveal -> leadout -> scores] ... -> final
//
// The questions are written on the admin site's News quiz tab and picked by week (db/newsDecks.js). A bumper (leadin,
// leadout) is a picture and a line for the host, before and after a question, when it has one. The order of the show, the
// clocks and the points are in newsquizRules.js.
//
// The host talks through some parts (the bumpers, the reveal, the scores). Those move on when the TV says he's finished
// ('beat_done'), but never sooner than people can read them, and never later than a set time if the TV goes quiet.
//
// Room codes start with "N". Nobody is sent the right answer, or who wrote which fake, until the reveal.
import { randomUUID } from "crypto";
import { guardCreateRoom } from '../db/gameVisibility.js';
import { questionsForGame, playableDecks } from '../db/newsDecks.js';
import { userFromToken } from '../controllers/admin_auth.js';
import { SCORES_LINE, GAME_NAME, POINTS, partOf, questionLines, revealLine, rulesLines, showParts } from '../shared/newsQuiz.js';
import { startRoomJanitor } from "./roomJanitor.js";
import { handleBotLobby, botLater, clearBotTimers, nobodyLeft, between } from "./bots.js";
import { botAnswer, answerDelay } from "./triviaBot.js";
import { isTruth, isSameAnswer, cleanFake, ownOption, botFake, botPick } from "./fakeoutRules.js";
import {
    MIN_PLAYERS, MAX_PLAYERS, REVEAL, answerSeconds, asFakeOut, nextStep, optionsFor, scoreQuestion, talkTime, truthAt, voteSeconds,
} from "./newsquizRules.js";

const rooms = {};

// Lets the HTTP side (voice-overs) check that a room is real and still open
export const getNewsQuizRoom = (roomCode) => rooms[roomCode] || null;

const SECOND = 1000;
const LAST_PICK_GRACE = 1200;   // the last answer lands, everyone sees it counted, then the reveal
const TALKING = new Set(['rules', 'segment', 'leadin', 'reveal', 'leadout', 'scores']);   // the host has the floor
const PLAYING = new Set([...TALKING, 'question', 'write', 'vote']);
const LABEL = '[News Quiz]';

const makeRoomCode = () => {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let code;
    do {
        code = 'N';
        for (let i = 0; i < 3; i++) code += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
    } while (rooms[code]);
    return code;
};

const people = (room) => Object.values(room.players).filter((p) => !p.isCaster);
const here = (room) => people(room).filter((p) => p.isConnected);
const bots = (room) => people(room).filter((p) => p.isBot);
const byJoinOrder = (a, b) => a.joinOrder - b.joinOrder;

// What every screen may see
const getSafeRoom = (room) => {
    const players = {};
    Object.values(room.players).forEach((p) => {
        players[p.id] = {
            id: p.id, key: p.key || null, name: p.name, avatar: p.avatar || null, isCaster: p.isCaster, isBot: !!p.isBot,
            isPlayerHost: p.isPlayerHost, isConnected: p.isConnected, joinOrder: p.joinOrder,
            score: p.score || 0, roundPoints: p.roundPoints || 0, right: p.right || 0, fooled: p.fooled || 0,
        };
    });
    const state = room.gameState;
    const q = PLAYING.has(state) && state !== 'rules' ? room.questions[room.index] : null;
    const isAsked = ['question', 'write', 'vote', 'reveal'].includes(state);
    const bumper = state === 'leadin' ? q?.leadIn : state === 'leadout' ? q?.leadOut : null;
    return {
        roomCode: room.roomCode,
        gameState: state,
        step: room.step,
        hostId: room.hostId,
        week: room.week,
        isPreview: !!room.isPreview,
        number: q ? room.index + 1 : 0,
        total: room.total,   // how many questions are being played
        segment: q ? partOf(room.index + 1, room.total) : null,   // which of showParts(total), from 0
        endTime: room.endTime,
        serverTime: Date.now(),
        isPaused: !!room.isPaused,
        canStart: here(room).length >= MIN_PLAYERS,
        minPlayers: MIN_PLAYERS,
        maxPlayers: MAX_PLAYERS,
        question: isAsked && q ? { type: q.type, text: q.question, pictures: q.pictures } : null,
        bumper: bumper || null,
        options: state === 'question' || state === 'vote' ? room.options.map(({ id, text }) => ({ id, text })) : null,
        doneKeys: state === 'write' ? Object.keys(room.fakes) : state === 'question' || state === 'vote' ? Object.keys(room.picks) : [],
        reveal: state === 'reveal' ? room.reveal : null,
        players,
    };
};

export default function registerNewsQuizNamespace(NNS) {
    const broadcast = (roomCode) => {
        const room = rooms[roomCode];
        if (room) NNS.to(roomCode).emit('room_updated', getSafeRoom(room));
    };

    // What a player has sent in, to them only (and, in a fake out, which answer is theirs so they can't pick it)
    const sendMine = (room, player) => {
        if (!player?.isConnected || player.isBot || player.isCaster || !['question', 'write', 'vote'].includes(room.gameState)) return;
        NNS.to(player.id).emit('yours', {
            number: room.index + 1,
            fake: room.fakes[player.key] || null,
            ownId: room.gameState === 'vote' ? ownOption(room.options, player.key)?.id || null : null,
            pickId: room.picks[player.key] || null,
        });
    };

    // Every picture in the deck, to the TV only, so each one is already there when it's needed
    const sendPictures = (room) => {
        const tv = Object.values(room.players).find((p) => p.isCaster && p.isConnected);
        if (!tv || !room.questions.length) return;
        NNS.to(tv.id).emit('pictures', room.questions.flatMap((q) => [q.leadIn?.picture, ...q.pictures, q.leadOut?.picture]).filter(Boolean));
    };

    // 🎙️ ...and the host's lines for this question and the next, so they're ready when he is
    const sendLines = (room) => {
        const tv = Object.values(room.players).find((p) => p.isCaster && p.isConnected);
        const next = [room.questions[Math.max(0, room.index)], room.questions[room.index + 1]].filter(Boolean);
        if (tv && next.length) NNS.to(tv.id).emit('coming_up', [...new Set(next.flatMap(questionLines))]);
    };

    // ---------- ⏱️ The room's one clock ----------
    const clearTimer = (room) => {
        if (room.timerId) clearTimeout(room.timerId);
        room.timerId = null;
        room.timerFn = null;
        room.pausedTimerLeft = null;
    };
    const runTimer = (room, ms, fn) => {
        room.timerFn = fn;
        room.timerDueAt = Date.now() + ms;
        room.timerId = setTimeout(() => {
            room.timerId = null;
            room.timerFn = null;
            fn();
        }, ms);
    };
    // Runs `next` after `ms`, if the room is still on the same step by then. ⏸️ A pause stops it and picks it up again.
    const schedule = (room, ms, next) => {
        clearTimer(room);
        const { step } = room;
        const fire = () => { if (rooms[room.roomCode] === room && room.step === step) next(); };
        if (room.isPaused) {
            room.timerFn = fire;
            room.pausedTimerLeft = ms;
        } else runTimer(room, ms, fire);
    };

    const pauseRoom = (room) => {
        if (room.isPaused) return;
        const now = Date.now();
        room.isPaused = true;
        room.pausedAt = now;
        room.pausedTimerLeft = room.timerId ? Math.max(0, room.timerDueAt - now) : null;
        if (room.timerId) clearTimeout(room.timerId);
        room.timerId = null;
        room.pausedEndTimeLeft = room.endTime ? Math.max(0, room.endTime - now) : null;
        room.endTime = null;
    };
    const resumeRoom = (room) => {
        if (!room.isPaused) return;
        const now = Date.now();
        const { pausedTimerLeft: left, pausedEndTimeLeft, timerFn } = room;
        room.isPaused = false;
        room.pausedTimerLeft = null;
        room.minAt += now - room.pausedAt;
        if (room.reveal) room.reveal.startedAt += now - room.pausedAt;
        if (typeof pausedEndTimeLeft === 'number') room.endTime = now + pausedEndTimeLeft;
        room.pausedEndTimeLeft = null;
        if (timerFn && typeof left === 'number') runTimer(room, left, timerFn);
    };

    // ---------- 🎬 The show ----------
    const advance = (room) => {
        const next = nextStep(room.gameState, room.index, room.questions);
        enter(room, next.state, next.index);
    };

    // A part the host talks through: on to the next one when the TV says he's done, or at `max`
    const talk = (room, { min, max }) => {
        room.minAt = Date.now() + min;
        schedule(room, max, () => advance(room));
    };
    const hostIsDone = (room) => {
        const wait = room.minAt - Date.now();
        if (wait <= 0) advance(room);
        else schedule(room, wait, () => advance(room));
    };
    // A part with a clock, for the players
    const countdown = (room, seconds, next) => {
        room.endTime = Date.now() + seconds * SECOND;
        schedule(room, seconds * SECOND, next);
    };

    const enter = (room, state, index) => {
        const { roomCode } = room;
        const isNewQuestion = index !== room.index;
        clearTimer(room);
        room.step += 1;
        room.gameState = state;
        room.index = index;
        room.endTime = null;
        const q = room.questions[index];
        if (isNewQuestion) {
            room.fakes = {};
            room.picks = {};
            room.options = [];
            room.reveal = null;
            people(room).forEach((p) => { p.roundPoints = 0; });
            sendLines(room);
        }

        if (state === 'rules') talk(room, talkTime(rulesLines(room.total).join(' '), { min: 4000, extra: 15000 }));
        if (state === 'segment') talk(room, talkTime(showParts(room.total)[partOf(index + 1, room.total)].line, { min: 3500 }));
        if (state === 'leadin' || state === 'leadout') {
            const bumper = state === 'leadin' ? q.leadIn : q.leadOut;
            talk(room, talkTime(bumper.line || '', { min: bumper.picture ? 4000 : 2500, extra: bumper.line ? 8000 : 2000 }));
        }
        if (state === 'question') {
            room.options = optionsFor(q);
            const seconds = answerSeconds(q);
            countdown(room, seconds, () => advance(room));
            botsPick(room, seconds * SECOND);
        }
        if (state === 'write') {
            const seconds = answerSeconds(q);
            countdown(room, seconds, () => advance(room));
            botsWrite(room, seconds * SECOND);
        }
        if (state === 'vote') {
            const fakes = people(room).filter((p) => room.fakes[p.key]).sort(byJoinOrder).map((p) => ({ key: p.key, text: room.fakes[p.key] }));
            room.options = optionsFor(q, fakes);
            const seconds = voteSeconds(room.options.length);
            countdown(room, seconds, () => advance(room));
            botsPick(room, seconds * SECOND);
        }
        if (state === 'reveal') reveal(room, q);
        if (state === 'scores') talk(room, talkTime(SCORES_LINE, { min: 7000 }));
        if (state === 'final') {
            const top = [...people(room)].sort((a, b) => b.score - a.score)[0];
            console.log(`${LABEL} Room ${roomCode}: game over. ${top ? `${top.name} has the most points (${top.score}).` : ''}`);
        }

        broadcast(roomCode);
        if (['question', 'write', 'vote'].includes(state)) people(room).forEach((p) => sendMine(room, p));
    };

    const reveal = (room, q) => {
        const { points, right, fooled, results } = scoreQuestion(q, room.options, room.picks);
        people(room).forEach((p) => {
            p.roundPoints = points[p.key] || 0;
            p.score += p.roundPoints;
            p.fooled += fooled[p.key] || 0;
            if (right.includes(p.key)) p.right += 1;
        });
        const at = truthAt(results);
        room.reveal = { answer: q.answer, results, right, points, perFool: POINTS.fooled, startedAt: Date.now(), truthAt: at };
        const line = revealLine({ type: q.type, question: q.question, answer: q.answer });
        const { max } = talkTime(line, { min: 0 });
        talk(room, { min: at + REVEAL.after, max: at + REVEAL.after + max });
        console.log(`${LABEL} Room ${room.roomCode}: question ${room.index + 1} of ${room.questions.length} (${q.type}): ${right.length} of ${here(room).length} right.`);
    };

    // Everyone still here has answered: no need to run the clock out. Returns true if the game moved on.
    const checkDone = (room) => {
        if (room.isPaused || !here(room).length) return false;
        const { gameState } = room;
        if (gameState === 'write' && here(room).every((p) => room.fakes[p.key])) { advance(room); return true; }
        if ((gameState === 'question' || gameState === 'vote') && here(room).every((p) => room.picks[p.key])) schedule(room, LAST_PICK_GRACE, () => advance(room));
        return false;
    };

    const takeFake = (room, player, text) => {
        const q = asFakeOut(room.questions[room.index]);
        const fake = cleanFake(text);
        if (!fake) return { ok: false, message: 'Write something first!' };
        if (isTruth(fake, q)) return { ok: false, message: "That's the real answer! Well done, but write a fake one." };
        const isTaken = Object.entries(room.fakes).some(([key, other]) => key !== player.key && isSameAnswer(fake, other));
        if (isTaken) return { ok: false, message: 'Someone else already wrote that one. Try something different!' };
        room.fakes[player.key] = fake;
        return { ok: true, text: fake };
    };
    const takePick = (room, player, optionId) => {
        if (room.picks[player.key] || !room.options.some((o) => o.id === optionId)) return false;
        if (ownOption(room.options, player.key)?.id === optionId) return false;
        room.picks[player.key] = optionId;
        return true;
    };

    // ---------- 🤖 Bots ----------
    const botsWrite = (room, ms) => {
        const { step } = room;
        bots(room).forEach((bot) => botLater(room, between(ms * 0.15, ms * 0.5), () => {
            if (rooms[room.roomCode] !== room || room.step !== step || room.fakes[bot.key]) return;
            const fake = botFake(asFakeOut(room.questions[room.index]), Object.values(room.fakes));
            if (fake) takeFake(room, bot, fake);
            if (!checkDone(room)) broadcast(room.roomCode);
        }));
    };
    const botsPick = (room, ms) => {
        const { step } = room;
        const q = room.questions[room.index];
        bots(room).forEach((bot) => botLater(room, answerDelay(ms), () => {
            if (rooms[room.roomCode] !== room || room.step !== step) return;
            const text = botAnswer(room.options.map((o) => o.text), q.answer);
            takePick(room, bot, q.type === 'fakeout' ? botPick(room.options, bot.key) : room.options.find((o) => o.text === text)?.id);
            if (!checkDone(room)) broadcast(room.roomCode);
        }));
    };

    // ---------- 👥 People ----------
    const clearGame = (room) => {
        clearTimer(room);
        clearBotTimers(room);
        Object.assign(room, { index: -1, questions: [], fakes: {}, picks: {}, options: [], reveal: null, endTime: null, isPaused: false, minAt: 0 });
        people(room).forEach((p) => Object.assign(p, { score: 0, roundPoints: 0, right: 0, fooled: 0 }));
    };

    const handLeaderOn = (room) => {
        const next = here(room).filter((p) => !p.isBot).sort(byJoinOrder)[0];
        room.hostId = next ? next.id : null;
        Object.values(room.players).forEach((p) => { p.isPlayerHost = !!next && p.id === next.id; });
    };

    const playerLeft = (socketId, roomCode) => {
        const room = rooms[roomCode];
        const player = room?.players[socketId];
        if (!player) return;
        player.isConnected = false;
        console.log(`${LABEL} ${player.name} left room ${roomCode}`);
        if (nobodyLeft(room.players)) {
            clearTimeout(room.destroyTimer);
            room.destroyTimer = setTimeout(() => {
                console.log(`${LABEL} Destroying abandoned room ${roomCode}`);
                clearTimer(room);
                clearBotTimers(room);
                delete rooms[roomCode];
            }, 5 * 60 * SECOND);
        }
        if (socketId === room.hostId) handLeaderOn(room);
        if (room.gameState === 'lobby' && !player.isCaster) delete room.players[socketId];   // gone for good
        if (!player.isCaster && checkDone(room)) return;
        broadcast(roomCode);
    };

    const closeRoom = (roomCode, message) => {
        const room = rooms[roomCode];
        if (!room) return;
        clearTimer(room);
        clearBotTimers(room);
        clearTimeout(room.destroyTimer);
        console.log(`${LABEL} Room ${roomCode} closed: ${message}`);
        NNS.to(roomCode).emit('room_closed', { roomCode, message });
        NNS.in(roomCode).socketsLeave(roomCode);
        delete rooms[roomCode];
    };

    const leaveOtherRooms = (socket, exceptCode) => {
        Object.keys(rooms).filter((code) => code !== exceptCode).forEach((code) => {
            const player = rooms[code].players[socket.id];
            if (!player) return;
            socket.leave(code);
            if (player.isCaster) closeRoom(code, 'The host ended that game.');
            else playerLeft(socket.id, code);
        });
    };

    // The leader's phone or the TV moves the game along; pausing, playing again and ending it belong to the TV
    const isTV = (room, socket) => !!room.players[socket.id]?.isCaster;
    const canControl = (room, socket) => socket.id === room.hostId || isTV(room, socket);
    // A player answering this question (a tap meant for the last one is ignored)
    const playerIn = (roomCode, socket, states, number) => {
        const room = rooms[roomCode];
        const player = room?.players[socket.id];
        if (!player || player.isCaster || room.isPaused || !states.includes(room.gameState) || Number(number) !== room.index + 1) return [];
        return [room, player];
    };

    startRoomJanitor({ label: 'News Quiz', namespace: NNS, rooms, isFinished: (room) => room.gameState === 'final', closeRoom });

    NNS.on('connection', (socket) => {

        // ---------- The TV makes a room, for one week's deck ----------
        socket.on('createRoom', guardCreateRoom('newsquiz', socket, async (data) => {
            let deck = null;
            let canPreview = false;
            try {
                canPreview = !!(await userFromToken(data.authToken));
                deck = await questionsForGame(data.week, canPreview);
            } catch (err) {
                console.error(`${LABEL} Couldn't load a deck:`, err.message);
                return socket.emit('joinError', "Couldn't load that week's questions just now. Try again in a moment.");
            }
            if (!deck) return socket.emit('joinError', "That week's questions aren't out yet. Pick another week.");
            leaveOtherRooms(socket);
            const roomCode = makeRoomCode();
            const room = {
                roomCode, week: data.week, played: [], gameState: 'lobby', step: 0, hostId: null, timerId: null, playerCount: 0, canPreview,
                isPreview: !deck.isLive, total: deck.questions.length,
                players: { [socket.id]: { id: socket.id, name: data.playerName || 'Caster', isCaster: true, isPlayerHost: false, isConnected: true, joinOrder: -1 } },
            };
            clearGame(room);
            rooms[roomCode] = room;
            socket.join(roomCode);
            console.log(`${LABEL} Room ${roomCode} made (week ending ${room.week}, ${room.total} questions).`);
            return socket.emit('roomCreated', { roomCode });
        }));

        // ---------- Joining (phones, and the TV after a refresh) ----------
        socket.on('joinRoom', ({ roomCode, playerName, playerId, avatar } = {}) => {
            const code = String(roomCode || '').trim().toUpperCase();
            const room = rooms[code];
            if (!room) return socket.emit('joinError', 'Room not found!');
            leaveOtherRooms(socket, code);

            const cleanAvatar = typeof avatar === 'string' && /^[a-z0-9-]{1,24}$/.test(avatar) ? avatar : null;
            const name = String(playerName || 'Anonymous').trim().slice(0, 12) || 'Anonymous';
            const isSameName = (p) => p.name.trim().toLowerCase() === name.toLowerCase();
            const oldId = Object.keys(room.players).find((id) => room.players[id].playerId === playerId && isSameName(room.players[id]));
            if (!oldId) {
                if (Object.values(room.players).some(isSameName)) return socket.emit('joinError', 'That name is already taken in this room. Pick another!');
                if (here(room).length >= MAX_PLAYERS) return socket.emit('joinError', `This room is full (${MAX_PLAYERS} players).`);
            }

            socket.join(code);
            clearTimeout(room.destroyTimer);
            room.destroyTimer = null;

            let player;
            if (oldId) {
                player = room.players[oldId];
                delete room.players[oldId];
                Object.assign(player, { id: socket.id, isConnected: true, avatar: cleanAvatar || player.avatar });
                if (room.hostId === oldId) room.hostId = socket.id;
            } else {
                player = {
                    playerId, key: randomUUID().slice(0, 8), avatar: cleanAvatar, id: socket.id, name, isCaster: false, isPlayerHost: false,
                    isConnected: true, joinOrder: room.playerCount, score: 0, roundPoints: 0, right: 0, fooled: 0,
                };
                room.playerCount += 1;
            }
            room.players[socket.id] = player;
            if (!player.isCaster) handLeaderOn(room);

            broadcast(code);
            if (player.isCaster) { sendPictures(room); sendLines(room); }
            else sendMine(room, player);
            return undefined;
        });

        handleBotLobby(socket, {
            rooms, canControl, maxPlayers: () => MAX_PLAYERS,
            fields: () => ({ score: 0, roundPoints: 0, right: 0, fooled: 0 }),
            changed: (code) => broadcast(code),
        });

        // ---------- The leader starts the game ----------
        socket.on('startGame', async ({ roomCode } = {}) => {
            const room = rooms[roomCode];
            if (!room || room.gameState !== 'lobby' || room.starting || !canControl(room, socket)) return;
            if (here(room).length < MIN_PLAYERS) return socket.emit('joinError', `${GAME_NAME} needs at least ${MIN_PLAYERS} players.`);
            room.starting = true;
            // Read again here, so a fix made on the admin tab since the room was made is in
            const deck = await questionsForGame(room.week, room.canPreview)
                .catch((err) => { console.error(`${LABEL} Room ${roomCode}: couldn't load the questions:`, err.message); return null; });
            room.starting = false;
            if (rooms[roomCode] !== room || room.gameState !== 'lobby') return;
            if (!deck) return socket.emit('joinError', "Couldn't load the questions just now. Try starting again in a moment.");
            clearGame(room);
            Object.assign(room, { questions: deck.questions, total: deck.questions.length, isPreview: !deck.isLive });
            room.played = [...new Set([...room.played, room.week])];
            sendPictures(room);
            sendLines(room);
            enter(room, 'rules', -1);
            return undefined;
        });

        // ---------- The host has finished talking (the TV says so), or the leader skips him ----------
        socket.on('beat_done', ({ roomCode, step } = {}) => {
            const room = rooms[roomCode];
            if (!room || room.isPaused || room.step !== step || !TALKING.has(room.gameState) || !isTV(room, socket)) return;
            hostIsDone(room);
        });
        socket.on('skip', ({ roomCode, step } = {}) => {
            const room = rooms[roomCode];
            if (!room || room.isPaused || room.step !== step || !TALKING.has(room.gameState) || !canControl(room, socket)) return;
            // The answer can't be skipped before anyone has seen it
            if (room.gameState === 'reveal' && Date.now() < room.reveal.startedAt + room.reveal.truthAt + 1000) return;
            advance(room);
        });

        // ---------- Answers ----------
        socket.on('submit_fake', ({ roomCode, number, text } = {}) => {
            const [room, player] = playerIn(roomCode, socket, ['write'], number);
            if (!room) return;
            const result = takeFake(room, player, text);
            socket.emit('fake_result', { number, ...result });
            if (!result.ok) return;
            sendMine(room, player);
            if (!checkDone(room)) broadcast(roomCode);
        });
        socket.on('change_fake', ({ roomCode, number } = {}) => {
            const [room, player] = playerIn(roomCode, socket, ['write'], number);
            if (!room || !room.fakes[player.key]) return;
            delete room.fakes[player.key];
            sendMine(room, player);
            broadcast(roomCode);
        });
        socket.on('submit_pick', ({ roomCode, number, optionId } = {}) => {
            const [room, player] = playerIn(roomCode, socket, ['question', 'vote'], number);
            if (!room || !takePick(room, player, optionId)) return;
            sendMine(room, player);
            checkDone(room);
            broadcast(roomCode);
        });

        // ---------- The TV runs the room ----------
        socket.on('set_paused', ({ roomCode, paused } = {}) => {
            const room = rooms[roomCode];
            if (!room || !isTV(room, socket) || !PLAYING.has(room.gameState)) return;
            if (paused) pauseRoom(room); else resumeRoom(room);
            if (!room.isPaused && checkDone(room)) return;
            broadcast(roomCode);
        });

        // Same players, back to the lobby: with the newest week they haven't played, if there is one (a deck that's being
        // tried out before it's live just plays again)
        socket.on('playAgain', async ({ roomCode } = {}) => {
            const room = rooms[roomCode];
            if (!room || room.gameState !== 'final' || room.starting || !isTV(room, socket)) return;
            room.starting = true;
            const decks = await playableDecks(false).catch(() => []);
            room.starting = false;
            if (rooms[roomCode] !== room || room.gameState !== 'final') return;
            const fresh = !room.isPreview && decks.find((deck) => !room.played.includes(deck.week));
            if (fresh) Object.assign(room, { week: fresh.week, total: fresh.questions });
            Object.keys(room.players).forEach((id) => { if (!room.players[id].isCaster && !room.players[id].isConnected) delete room.players[id]; });
            handLeaderOn(room);
            clearGame(room);
            room.step += 1;
            room.gameState = 'lobby';
            console.log(`${LABEL} Room ${roomCode}: playing again (week ending ${room.week}).`);
            broadcast(roomCode);
        });

        socket.on('endGame', ({ roomCode } = {}) => {
            const room = rooms[roomCode];
            if (!room || !isTV(room, socket)) return;
            socket.leave(roomCode);
            closeRoom(roomCode, 'Thanks for playing! The host ended the game.');
        });

        socket.on('leaveRoom', ({ roomCode } = {}) => {
            const code = String(roomCode || '').trim().toUpperCase();
            if (!rooms[code]?.players[socket.id]) return;
            socket.leave(code);
            playerLeft(socket.id, code);
        });
        socket.on('disconnect', () => {
            Object.keys(rooms).filter((code) => rooms[code].players[socket.id]).forEach((code) => playerLeft(socket.id, code));
        });
    });
}
