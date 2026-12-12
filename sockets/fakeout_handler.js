// 🎭 Fake Out: the bluffing trivia game, on a TV or on just phones.
//
// Every round there's a strange-but-true question with a blank in it. Everyone writes a fake answer that sounds real
// (a fake that IS the real answer is sent back: "That's the real answer! Write a fake one."). Then the real answer is
// hidden among the fakes and everyone picks the one they think is true, then (with 3 or more players) the one that made
// them laugh. Every player who picks your fake gets you 100 points; finding the truth is worth 50; a fake 2 or more
// players pick as the funniest gets its writer 50. Most points after the last round wins.
//
// The room's `mode` says how it's played:
//   'tv'     -> one device casts to the TV (the question, the answers, the reveal); phones write and pick
//   'phones' -> no TV: whoever made the room plays too, as the room leader, and every phone shows the lot
//
//   lobby -> rules -> write -> vote -> reveal -> write ... -> final
//
// Room codes start with "F". The checks and the points are in sockets/fakeoutRules.js. The questions are in MongoDB
// (models/FakeOutQuestion.js, edited on the admin site): a game's are picked when it starts (db/drawFakeOut.js).
// Nobody sees the real answer, or who wrote which fake, until the reveal.
import { newBreakout, breakoutBreak, breakoutPlayerGone } from "./breakoutGame.js";
import { guardCreateRoom } from '../db/gameVisibility.js';
import { pickFakeOutQuestions } from '../db/drawFakeOut.js';
import { randomUUID } from "crypto";
import { startRoomJanitor } from "./roomJanitor.js";
import {
    MIN_PLAYERS, MAX_PLAYERS, isRounds, isWriteTime, DEFAULT_ROUNDS, DEFAULT_WRITE_TIME, pickSeconds, hasFunnyPick,
    FUNNY_SECONDS, isTruth, isSameAnswer, cleanFake, buildOptions, ownOption, scoreRound, revealDuration, truthOutcome,
    fillBlank, truthBeatMs, voteSeconds, botFake, botPick, botFunny,
} from "./fakeoutRules.js";
import { handleBotLobby, botLater, clearBotTimers, nobodyLeft, between } from "./bots.js";

const activeFakeOutRooms = {};

// Lets the HTTP side (voice-overs) check that a room is real and still open. Both kinds have a narrator: the TV, or on
// just phones the leader's phone (the reveal's lines and the winner). Refusing just-phones rooms here sent every one of
// those lines to the phone's own built-in voice.
export const getFakeOutRoom = (roomCode) => activeFakeOutRooms[roomCode] || null;

const SECOND = 1000;
const RULES_TIME = { tv: 50 * SECOND, phones: 40 * SECOND };   // the TV moves on when its narration ends
const VOTING_GRACE = 1500;   // the last vote lands, everyone sees it counted, then the reveal

const makeRoomCode = () => {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let code;
    do {
        code = 'F';
        for (let i = 0; i < 3; i++) code += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
    } while (activeFakeOutRooms[code]);
    return code;
};

const people = (room) => Object.values(room.players).filter((p) => !p.isCaster);
const here = (room) => people(room).filter((p) => p.isConnected);
const bots = (room) => people(room).filter((p) => p.isBot);
const byJoinOrder = (a, b) => a.joinOrder - b.joinOrder;
const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object || {}, key);
// 😂 Done picking: the truth, then (when the round has one) the funniest fake, or "none of them"
const pickedFunny = (room, p) => !room.funnyOn || hasOwn(room.funny, p.key);
const donePicking = (room, p) => !!room.votes[p.key] && pickedFunny(room, p);

// What every screen may see. During the round nobody gets the real answer or who wrote what: only the answers
// themselves (when it's time to pick), and who's done.
const getSafeRoom = (room) => {
    if (!room) return null;
    const players = {};
    Object.values(room.players).forEach((p) => {
        players[p.id] = {
            id: p.id,
            key: p.key || null,
            name: p.name,
            avatar: p.avatar || null,
            isCaster: p.isCaster,
            isBot: !!p.isBot,
            isPlayerHost: p.isPlayerHost,
            isConnected: p.isConnected,
            joinOrder: p.joinOrder,
            score: p.score || 0,
            roundPoints: p.roundPoints || 0,
            fooled: p.fooled || 0,
            found: p.found || 0,
            laughs: p.laughs || 0,
        };
    });
    const state = room.gameState;
    const inRound = ['write', 'vote', 'reveal'].includes(state);
    return {
        roomCode: room.roomCode,
        mode: room.mode,
        gameState: state,
        hostId: room.hostId,
        rounds: room.rounds,
        writeTime: room.writeTime,
        round: room.round,
        endTime: room.endTime,
        serverTime: Date.now(),
        isPaused: !!room.isPaused,
        canStart: here(room).length >= MIN_PLAYERS,
        minPlayers: MIN_PLAYERS,
        maxPlayers: MAX_PLAYERS,
        breakout: room.breakout ? { scores: room.breakout.scores } : null,   // 🧱 the lobby game's scores
        lineSeed: room.lineSeed || 0,   // 🎙️ where this game's reveal lines start (src/features/FakeOut/fakeOutMoments.js)
        question: inRound && room.question ? { text: room.question.q } : null,
        writtenKeys: state === 'write' ? Object.keys(room.fakes) : [],
        options: state === 'vote' ? room.options.map(({ id, text }) => ({ id, text })) : null,
        votedKeys: state === 'vote' ? Object.keys(room.votes) : [],                // picked the truth...
        funnyOn: state === 'vote' && !!room.funnyOn,                               // ...and this round, the funniest
        doneKeys: state === 'vote' ? people(room).filter((p) => donePicking(room, p)).map((p) => p.key) : [],
        reveal: state === 'reveal' || state === 'final' ? room.reveal : null,
        players,
    };
};

export default function registerFakeOutNamespace(FNS) {
    const broadcast = (roomCode) => {
        const room = activeFakeOutRooms[roomCode];
        if (room) FNS.to(roomCode).emit('room_updated', getSafeRoom(room));
    };

    // A player's own fake (and, while picking, which answer is theirs so they can't pick it), to them only
    const sendYourFake = (room, player) => {
        if (!player?.isConnected || !['write', 'vote'].includes(room.gameState)) return;
        const text = room.fakes[player.key];
        if (!text) return;
        const option = room.gameState === 'vote' ? ownOption(room.options, player.key) : null;
        FNS.to(player.id).emit('your_fake', { round: room.round, text, optionId: option?.id || null });
    };
    const sendYourVote = (room, player) => {
        if (!player?.isConnected || room.gameState !== 'vote' || !room.votes[player.key]) return;
        const funnyDone = hasOwn(room.funny, player.key);
        FNS.to(player.id).emit('your_vote', { round: room.round, optionId: room.votes[player.key], funnyDone, funnyId: funnyDone ? room.funny[player.key] : null });
    };

    const clearTimer = (room) => {
        if (room.timerId) {
            clearTimeout(room.timerId);
            room.timerId = null;
        }
        room.timerFn = null;
        room.pausedTimerLeft = null;
    };

    // Runs `next` after `ms`, but only if the room is still open and `stillDue()` says so.
    // ⏸️ It remembers what it will do and when, so a pause can stop the clock and pick up exactly where it left off.
    const schedule = (roomCode, room, stillDue, ms, next) => {
        clearTimer(room);
        const fire = () => {
            if (activeFakeOutRooms[roomCode] !== room || !stillDue()) return;
            next();
        };
        room.timerFn = fire;
        if (room.isPaused) {
            room.pausedTimerLeft = ms;
            return;
        }
        room.timerDueAt = Date.now() + ms;
        room.timerId = setTimeout(() => {
            room.timerId = null;
            room.timerFn = null;
            fire();
        }, ms);
    };

    const pauseRoom = (room) => {
        if (room.isPaused) return;
        const now = Date.now();
        room.isPaused = true;
        room.pausedTimerLeft = room.timerId ? Math.max(0, room.timerDueAt - now) : null;
        if (room.timerId) clearTimeout(room.timerId);
        room.timerId = null;
        room.pausedEndTimeLeft = room.endTime ? Math.max(0, room.endTime - now) : null;
        room.endTime = null;
        if (room.reveal?.startedAt) room.pausedRevealAt = now;
    };

    const resumeRoom = (room) => {
        if (!room.isPaused) return;
        const now = Date.now();
        const { pausedTimerLeft, pausedEndTimeLeft, timerFn } = room;
        room.isPaused = false;
        room.pausedTimerLeft = null;
        room.pausedEndTimeLeft = null;
        if (pausedEndTimeLeft !== null && pausedEndTimeLeft !== undefined) room.endTime = now + pausedEndTimeLeft;
        // The reveal picks up where it stopped
        if (room.reveal?.startedAt && room.pausedRevealAt) room.reveal.startedAt += now - room.pausedRevealAt;
        room.pausedRevealAt = null;
        if (timerFn && pausedTimerLeft !== null && pausedTimerLeft !== undefined) {
            room.timerFn = timerFn;
            room.timerDueAt = now + pausedTimerLeft;
            room.timerId = setTimeout(() => {
                room.timerId = null;
                room.timerFn = null;
                timerFn();
            }, pausedTimerLeft);
        }
    };

    // Writing and picking wait while the game is paused (everyone's looking at the pause screen anyway)
    const HELD_WHILE_PAUSED = new Set(['startRounds', 'next_round', 'submit_fake', 'submit_vote', 'submit_funny']);
    const inState = (room, state) => () => room.gameState === state;

    // ===================== A ROUND =====================

    // ✍️ A new question: everyone writes a fake
    const startRound = (roomCode) => {
        const room = activeFakeOutRooms[roomCode];
        if (!room) return;
        clearTimer(room);
        // This game's questions were picked when it started (one per round)
        const question = room.questions.shift();
        if (!question) {
            room.gameState = 'final';
            room.endTime = null;
            broadcast(roomCode);
            return;
        }
        if (!room.used.includes(question.id)) room.used.push(question.id);
        room.question = question;
        room.round += 1;
        room.fakes = {};
        room.options = [];
        room.votes = {};
        room.funny = {};
        room.funnyOn = false;
        room.reveal = null;
        people(room).forEach((p) => { p.roundPoints = 0; });
        room.gameState = 'write';
        room.endTime = Date.now() + room.writeTime * SECOND;
        console.log(`[Fake Out] Room ${roomCode}: round ${room.round} of ${room.rounds}: "${question.q}" (${question.a}).`);
        broadcast(roomCode);
        schedule(roomCode, room, inState(room, 'write'), room.writeTime * SECOND, () => startVoting(roomCode));
        botsWrite(roomCode, room);
    };

    // ✍️ A fake from a player (a phone, or a bot). Returns what the phone is told: { ok, text } or { ok: false, reason, message }
    const takeFake = (roomCode, room, player, text) => {
        const fake = cleanFake(text);
        if (!fake) return { ok: false, reason: 'empty', message: 'Write something first!' };
        // 🎯 They wrote the real answer: tell them (only them), and keep it out of the game
        if (isTruth(fake, room.question)) {
            console.log(`[Fake Out] Room ${roomCode}: ${player.name} wrote the real answer and was asked for a fake.`);
            return { ok: false, reason: 'truth', message: "That's actually the real answer! Nice one, but you need to write a fake. Try another answer." };
        }
        const taken = Object.entries(room.fakes).some(([key, other]) => key !== player.key && isSameAnswer(fake, other));
        if (taken) return { ok: false, reason: 'taken', message: 'Someone else already wrote that one. Try something different!' };
        room.fakes[player.key] = fake;
        if (!checkRoundDone(roomCode, room)) broadcast(roomCode);
        return { ok: true, text: fake };
    };

    // 🤖 Each bot writes one of the question's house fakes, a while into the clock (always well before it runs out)
    const botsWrite = (roomCode, room) => {
        const round = room.round;
        const writeMs = room.writeTime * SECOND;
        bots(room).forEach((bot) => {
            botLater(room, between(writeMs * 0.2, writeMs * 0.6), () => {
                if (activeFakeOutRooms[roomCode] !== room || room.gameState !== 'write' || room.round !== round || room.fakes[bot.key]) return;
                const others = Object.entries(room.fakes).filter(([key]) => key !== bot.key).map(([, text]) => text);
                const fake = botFake(room.question, others);
                if (fake) takeFake(roomCode, room, bot, fake);
            });
        });
    };

    // 🔎 A player's pick for the truth, then (when the round has one) the funniest fake (optionId null: none of them)
    const takeVote = (roomCode, room, player, optionId) => {
        if (room.votes[player.key]) return false;
        const option = room.options.find((o) => o.id === optionId);
        if (!option || ownOption(room.options, player.key)?.id === option.id) return false;
        room.votes[player.key] = option.id;
        sendYourVote(room, player);
        checkRoundDone(roomCode, room);
        broadcast(roomCode);
        return true;
    };
    const takeFunny = (roomCode, room, player, optionId) => {
        if (!room.funnyOn || !room.votes[player.key] || hasOwn(room.funny, player.key)) return false;
        if (optionId !== null) {
            const option = room.options.find((o) => o.id === optionId);
            if (!option || ownOption(room.options, player.key)?.id === option.id) return false;
        }
        room.funny[player.key] = optionId;
        sendYourVote(room, player);
        checkRoundDone(roomCode, room);
        broadcast(roomCode);
        return true;
    };

    // 🤖 Each bot reads the answers for a moment, picks one, then (if the round has it) the funniest
    const botsVote = (roomCode, room, seconds) => {
        const round = room.round;
        const stillVoting = () => activeFakeOutRooms[roomCode] === room && room.gameState === 'vote' && room.round === round;
        const readMs = Math.min(voteSeconds(room.options.length), seconds) * SECOND;
        bots(room).forEach((bot) => {
            botLater(room, between(Math.min(4000, readMs * 0.3), readMs * 0.6), () => {
                if (!stillVoting()) return;
                takeVote(roomCode, room, bot, botPick(room.options, bot.key));
                if (!room.funnyOn) return;
                botLater(room, between(2000, 6000), () => {
                    if (stillVoting()) takeFunny(roomCode, room, bot, botFunny(room.options, bot.key));
                });
            });
        });
    };

    const everyoneWrote = (room) => {
        const writers = here(room);
        return writers.length > 0 && writers.every((p) => room.fakes[p.key]);
    };
    const everyonePickedTruth = (room) => {
        const voters = here(room);
        return voters.length > 0 && voters.every((p) => room.votes[p.key]);
    };
    const everyoneVoted = (room) => everyonePickedTruth(room) && here(room).every((p) => pickedFunny(room, p));

    // 🔎 Time to pick: the real answer, hidden among the fakes (and ours, if there aren't many)
    const startVoting = (roomCode) => {
        const room = activeFakeOutRooms[roomCode];
        if (!room || room.gameState !== 'write') return;
        clearTimer(room);
        const fakes = people(room)
            .filter((p) => room.fakes[p.key])
            .sort(byJoinOrder)
            .map((p) => ({ key: p.key, text: room.fakes[p.key] }));
        room.options = buildOptions(room.question, fakes);
        room.votes = {};
        room.funny = {};
        room.funnyOn = hasFunnyPick(here(room).length);   // 😂 enough players for a fake to get 2 funny picks
        room.gameState = 'vote';
        const seconds = pickSeconds(room.options.length, room.funnyOn);
        room.endTime = Date.now() + seconds * SECOND;
        broadcast(roomCode);
        people(room).forEach((p) => sendYourFake(room, p));
        schedule(roomCode, room, inState(room, 'vote'), seconds * SECOND, () => startReveal(roomCode));
        botsVote(roomCode, room, seconds);
    };

    // 🎭 Who fell for what, and the truth
    const startReveal = (roomCode) => {
        const room = activeFakeOutRooms[roomCode];
        if (!room || room.gameState !== 'vote') return;
        clearTimer(room);
        const { points, fooled, found, laughs, funny, results } = scoreRound(room.options, room.votes, room.funnyOn ? room.funny : {});
        people(room).forEach((p) => {
            p.roundPoints = points[p.key] || 0;
            p.score = (p.score || 0) + p.roundPoints;
            p.fooled = (p.fooled || 0) + (fooled[p.key] || 0);
            p.laughs = (p.laughs || 0) + (laughs[p.key] || 0);
            if (found.includes(p.key)) p.found = (p.found || 0) + 1;
        });
        // 🎙️ The narrator reads the truth out after its bell (and says a line when nobody, or everybody, found it): its
        // beat is as long as that takes
        const outcome = truthOutcome(found.length, here(room).length);
        const truthMs = truthBeatMs(fillBlank(room.question.q, room.question.a), outcome !== 'some');
        const duration = revealDuration(results, { truthMs, funny });
        room.reveal = {
            round: room.round,
            question: room.question.q,
            truth: room.question.a,
            outcome,
            truthMs,
            results: results.map(({ id, text, kind, authorKey, voterKeys, laughKeys, points: pts, quiet }) => ({ id, text, kind, authorKey, voterKeys, laughKeys, points: pts, quiet: !!quiet })),
            funny,
            startedAt: Date.now(),
            duration,
        };
        room.gameState = 'reveal';
        room.endTime = Date.now() + duration;
        const fooledLine = Object.entries(fooled).map(([key, n]) => `${people(room).find((p) => p.key === key)?.name} fooled ${n}`).join(', ');
        const funnyLine = funny.map((f) => `${people(room).find((p) => p.key === f.authorKey)?.name} made ${f.laughKeys.length} laugh`).join(', ');
        console.log(`[Fake Out] Room ${roomCode}: round ${room.round} revealed. ${found.length} found the truth. ${fooledLine || 'Nobody was fooled'}.${funnyLine ? ` Funniest: ${funnyLine}.` : ''}`);
        broadcast(roomCode);
        schedule(roomCode, room, inState(room, 'reveal'), duration, () => afterReveal(roomCode));
    };

    const afterReveal = (roomCode) => {
        const room = activeFakeOutRooms[roomCode];
        if (!room || room.gameState !== 'reveal') return;
        clearTimer(room);
        if (room.round >= room.rounds) {
            room.gameState = 'final';
            room.endTime = null;
            const top = [...people(room)].sort((a, b) => (b.score || 0) - (a.score || 0))[0];
            console.log(`[Fake Out] Room ${roomCode}: game over. ${top ? `${top.name} has the most points (${top.score}).` : ''}`);
            broadcast(roomCode);
            return;
        }
        startRound(roomCode);
    };

    // ===================== PEOPLE =====================

    const newGame = (room) => {
        clearTimer(room);
        clearBotTimers(room);
        room.lineSeed = Math.floor(Math.random() * 1000);
        room.round = 0;
        room.question = null;
        room.fakes = {};
        room.options = [];
        room.votes = {};
        room.funny = {};
        room.funnyOn = false;
        room.reveal = null;
        room.endTime = null;
        room.isPaused = false;
        room.questions = [];             // this game's, picked from the database when it starts
        room.used = room.used || [];     // ids of every question this room has played, so playing again brings new ones
        people(room).forEach((p) => {
            p.score = 0;
            p.roundPoints = 0;
            p.fooled = 0;
            p.found = 0;
            p.laughs = 0;
        });
    };

    const handLeaderOn = (room) => {
        const next = here(room).filter((p) => !p.isBot).sort(byJoinOrder)[0];
        room.hostId = next ? next.id : null;
        Object.values(room.players).forEach((p) => { p.isPlayerHost = !!next && p.id === next.id; });
    };

    // Someone left or came back: the round may be able to move on now
    const checkRoundDone = (roomCode, room) => {
        if (room.isPaused) return false;
        if (room.gameState === 'write' && everyoneWrote(room)) { startVoting(roomCode); return true; }
        if (room.gameState === 'vote' && everyoneVoted(room)) {
            schedule(roomCode, room, inState(room, 'vote'), VOTING_GRACE, () => startReveal(roomCode));
            return false;
        }
        // 😂 Everyone has picked the truth: the ones still choosing the funniest get FUNNY_SECONDS at most
        if (room.gameState === 'vote' && room.funnyOn && everyonePickedTruth(room) && room.endTime) {
            const last = Date.now() + FUNNY_SECONDS * SECOND;
            if (room.endTime > last) {
                room.endTime = last;
                schedule(roomCode, room, inState(room, 'vote'), FUNNY_SECONDS * SECOND, () => startReveal(roomCode));
            }
        }
        return false;
    };

    const playerLeftRoom = (socketId, roomCode) => {
        const room = activeFakeOutRooms[roomCode];
        const player = room?.players[socketId];
        if (!room || !player) return;

        player.isConnected = false;
        console.log(`[Fake Out] ${player.name} left room ${roomCode}`);

        if (nobodyLeft(room.players)) {
            room.destroyTimer = setTimeout(() => {
                console.log(`[Fake Out] Destroying abandoned room ${roomCode}`);
                clearTimer(room);
                clearBotTimers(room);
                delete activeFakeOutRooms[roomCode];
            }, 5 * 60 * 1000);
        }

        if (socketId === room.hostId) handLeaderOn(room);

        // In the lobby, someone who leaves is gone for good
        if (room.gameState === 'lobby' && !player.isCaster) delete room.players[socketId];

        // Everyone still here is done: no need to wait for the one who left
        if (!player.isCaster && checkRoundDone(roomCode, room)) return;
        broadcast(roomCode);
    };

    const closeRoom = (roomCode, message) => {
        const room = activeFakeOutRooms[roomCode];
        if (!room) return;
        clearTimer(room);
        clearBotTimers(room);
        if (room.destroyTimer) clearTimeout(room.destroyTimer);
        console.log(`[Fake Out] Room ${roomCode} closed: ${message}`);
        FNS.to(roomCode).emit('room_closed', { roomCode, message });
        FNS.in(roomCode).socketsLeave(roomCode);
        delete activeFakeOutRooms[roomCode];
    };

    const resetForNewGame = (roomCode) => {
        const room = activeFakeOutRooms[roomCode];
        if (!room) return;
        Object.keys(room.players).forEach((id) => {
            const p = room.players[id];
            if (!p.isCaster && !p.isConnected) delete room.players[id];
        });
        handLeaderOn(room);
        room.gameId = randomUUID();
        room.breakout = newBreakout();
        newGame(room);
        room.gameState = 'lobby';
        console.log(`[Fake Out] Room ${roomCode}: playing again.`);
        broadcast(roomCode);
    };

    const leaveOtherRooms = (socket, exceptCode) => {
        Object.keys(activeFakeOutRooms).forEach((code) => {
            if (code === exceptCode) return;
            const player = activeFakeOutRooms[code].players[socket.id];
            if (!player) return;
            socket.leave(code);
            if (player.isCaster) closeRoom(code, 'The host ended that game.');
            else playerLeftRoom(socket.id, code);
        });
    };

    // The leader's phone or the TV moves the game along. Pausing, Play Again and ending the game belong to the TV;
    // on just phones, to the leader.
    const canControl = (room, socket) => socket.id === room.hostId || !!room.players[socket.id]?.isCaster;
    const canRun = (room, socket) => (room.mode === 'tv' ? !!room.players[socket.id]?.isCaster : socket.id === room.hostId);
    // A player acting in this round (a tap meant for the last round is ignored)
    const playerIn = (room, socket, state, round) => {
        const player = room?.players[socket.id];
        if (!room || room.gameState !== state || room.isPaused || !player || player.isCaster) return null;
        if (Number(round) !== room.round) return null;
        return player;
    };

    startRoomJanitor({
        label: 'Fake Out',
        namespace: FNS,
        rooms: activeFakeOutRooms,
        isFinished: (room) => room.gameState === 'final',
        closeRoom,
    });

    FNS.on('connection', (socket) => {

        socket.use(([event, data], next) => {
            if (HELD_WHILE_PAUSED.has(event) && activeFakeOutRooms[data?.roomCode]?.isPaused) return;
            next();
        });

        // ---------- Event: Making a room (the TV, or the leader's phone on just phones) ----------
        socket.on('createRoom', guardCreateRoom((data) => (data.mode === 'phones' ? 'fakeoutphones' : 'fakeout'), socket, (data) => {
            leaveOtherRooms(socket);
            const mode = data.mode === 'phones' ? 'phones' : 'tv';
            const roomCode = makeRoomCode();
            const room = {
                roomCode,
                mode,
                gameId: randomUUID(),
                gameState: 'lobby',
                rounds: isRounds(data.rounds) ? Number(data.rounds) : DEFAULT_ROUNDS,
                writeTime: isWriteTime(data.writeTime) ? Number(data.writeTime) : DEFAULT_WRITE_TIME,
                hostId: null,
                timerId: null,
                breakout: newBreakout(),
                playerCount: 0,
                used: [],
                players: {},
            };
            if (mode === 'tv') {
                room.players[socket.id] = {
                    id: socket.id, name: data.playerName || 'Caster', isCaster: true, isPlayerHost: false, isConnected: true, joinOrder: -1,
                };
                socket.join(roomCode);
            }
            newGame(room);
            activeFakeOutRooms[roomCode] = room;
            console.log(`[Fake Out] Room ${roomCode} made (${mode === 'tv' ? 'on a TV' : 'just phones'}, ${room.rounds} rounds, ${room.writeTime}s to write).`);
            socket.emit('roomCreated', { roomCode });
        }));

        // ---------- 🧱 Events: The lobby game ----------
        // Scores can change many times a second: send them a few times a second at most
        const sendBreakoutScores = (roomCode, room) => {
            if (room.breakoutTimer) return;
            room.breakoutTimer = setTimeout(() => {
                room.breakoutTimer = null;
                if (activeFakeOutRooms[roomCode]) broadcast(roomCode);
            }, 250);
        };
        // A player broke a block wearing someone's face: that someone hears about it
        socket.on('breakout_break', ({ roomCode, targetId } = {}) => {
            const room = activeFakeOutRooms[roomCode];
            if (!room) return;
            const target = breakoutBreak(room, socket.id, targetId);
            if (!target) return;
            socket.to(target.id).emit('breakout_gotcha', { name: room.players[socket.id].name });
            sendBreakoutScores(roomCode, room);
        });
        socket.on('disconnect', () => breakoutPlayerGone(socket.id));

        // ---------- Event: Joining (phones, and the TV after a refresh) ----------
        socket.on('joinRoom', ({ roomCode, playerName, playerId, avatar } = {}) => {
            const cleanAvatar = typeof avatar === 'string' && /^[a-z0-9-]{1,24}$/.test(avatar) ? avatar : null;
            if (!roomCode) return;
            const code = String(roomCode).trim().toUpperCase();
            const room = activeFakeOutRooms[code];
            if (!room) return socket.emit('joinError', 'Room not found!');

            leaveOtherRooms(socket, code);

            const requestedName = String(playerName || 'Anonymous').trim().slice(0, 12) || 'Anonymous';
            const joiningName = requestedName.toLowerCase();
            const existingKey = Object.keys(room.players).find(
                (key) => room.players[key].playerId === playerId
                    && room.players[key].name.trim().toLowerCase() === joiningName
            );
            if (!existingKey) {
                if (Object.values(room.players).some((p) => p.name.trim().toLowerCase() === joiningName)) {
                    return socket.emit('joinError', 'That name is already taken in this room. Pick another!');
                }
                if (here(room).length >= MAX_PLAYERS) {
                    return socket.emit('joinError', `This room is full (${MAX_PLAYERS} players).`);
                }
            }

            socket.join(code);
            if (room.destroyTimer) {
                clearTimeout(room.destroyTimer);
                room.destroyTimer = null;
            }

            let player;
            if (existingKey) {
                player = room.players[existingKey];
                player.id = socket.id;
                player.isConnected = true;
                if (cleanAvatar) player.avatar = cleanAvatar;
                if (room.hostId === existingKey) room.hostId = socket.id;
                delete room.players[existingKey];
                room.players[socket.id] = player;
                if (!player.isCaster) handLeaderOn(room);
            } else {
                const isFirstPlayer = !here(room).some((p) => !p.isBot);
                player = {
                    playerId,
                    key: randomUUID().slice(0, 8),
                    avatar: cleanAvatar,
                    id: socket.id,
                    name: requestedName,
                    isCaster: false,
                    isPlayerHost: false,
                    isConnected: true,
                    joinOrder: room.playerCount,
                    score: 0,
                    roundPoints: 0,
                    fooled: 0,
                    found: 0,
                    laughs: 0,
                };
                room.players[socket.id] = player;
                room.playerCount += 1;
                if (isFirstPlayer) handLeaderOn(room);
            }

            broadcast(code);
            // Back on a player's phone mid-round: their fake, and what they picked
            if (!player.isCaster) {
                sendYourFake(room, player);
                sendYourVote(room, player);
            }
        });

        // ---------- Event: The room leader starts the game (lobby -> rules) ----------
        socket.on('startGame', async ({ roomCode } = {}) => {
            const room = activeFakeOutRooms[roomCode];
            if (!room || room.gameState !== 'lobby' || room.starting || !canControl(room, socket)) return;
            if (here(room).length < MIN_PLAYERS) {
                return socket.emit('joinError', `Fake Out needs at least ${MIN_PLAYERS} players.`);
            }
            // 🎲 This game's questions, one per round, from the database
            room.starting = true;
            let questions = [];
            try {
                questions = await pickFakeOutQuestions(room.rounds, room.used);
            } catch (err) {
                console.error(`[Fake Out] Room ${roomCode}: couldn't load the questions:`, err.message);
            }
            room.starting = false;
            if (activeFakeOutRooms[roomCode] !== room || room.gameState !== 'lobby') return;
            if (!questions.length) {
                return socket.emit('joinError', "Couldn't load the questions just now. Try starting again in a moment.");
            }
            // Fewer questions in play than rounds (only if most have been switched off): go round them again
            const inPlay = questions.length;
            for (let i = 0; questions.length < room.rounds; i++) questions.push(questions[i % inPlay]);
            newGame(room);
            room.questions = questions;
            room.gameState = 'rules';
            room.endTime = Date.now() + RULES_TIME[room.mode];
            broadcast(roomCode);
            schedule(roomCode, room, inState(room, 'rules'), RULES_TIME[room.mode], () => startRound(roomCode));
        });

        // ---------- Event: Rules are done (rules -> round 1) ----------
        socket.on('startRounds', ({ roomCode } = {}) => {
            const room = activeFakeOutRooms[roomCode];
            if (!room || room.gameState !== 'rules' || !canControl(room, socket)) return;
            startRound(roomCode);
        });

        // ---------- ✍️ A player's fake answer ----------
        socket.on('submit_fake', ({ roomCode, round, text } = {}) => {
            const room = activeFakeOutRooms[roomCode];
            const player = playerIn(room, socket, 'write', round);
            if (!player) return;
            const thisRound = room.round;
            const result = takeFake(roomCode, room, player, text);
            socket.emit('fake_result', { round: thisRound, ...result });
        });

        // ---------- Taking a fake back to change it (before everyone's in) ----------
        socket.on('change_fake', ({ roomCode, round } = {}) => {
            const room = activeFakeOutRooms[roomCode];
            const player = playerIn(room, socket, 'write', round);
            if (!player || !room.fakes[player.key]) return;
            delete room.fakes[player.key];
            broadcast(roomCode);
        });

        // ---------- 🔎 A player's pick ----------
        socket.on('submit_vote', ({ roomCode, round, optionId } = {}) => {
            const room = activeFakeOutRooms[roomCode];
            const player = playerIn(room, socket, 'vote', round);
            if (player) takeVote(roomCode, room, player, optionId);
        });

        // ---------- 😂 Then the one that made them laugh (optionId null: none of them did) ----------
        socket.on('submit_funny', ({ roomCode, round, optionId = null } = {}) => {
            const room = activeFakeOutRooms[roomCode];
            const player = playerIn(room, socket, 'vote', round);
            if (player) takeFunny(roomCode, room, player, optionId);
        });

        // ---------- 🤖 Events: The room leader (or the TV) adds and removes bots in the lobby ----------
        handleBotLobby(socket, {
            rooms: activeFakeOutRooms,
            canControl,
            maxPlayers: () => MAX_PLAYERS,
            fields: () => ({ score: 0, roundPoints: 0, fooled: 0, found: 0, laughs: 0 }),
            changed: (code) => broadcast(code),
        });

        // ---------- The leader (or the TV) moves on from the reveal ----------
        socket.on('next_round', ({ roomCode } = {}) => {
            const room = activeFakeOutRooms[roomCode];
            if (!room || room.gameState !== 'reveal' || !canControl(room, socket)) return;
            afterReveal(roomCode);
        });

        // ---------- ⏸️ Event: Pause (or un-pause) a running game ----------
        socket.on('set_paused', ({ roomCode, paused } = {}) => {
            const room = activeFakeOutRooms[roomCode];
            if (!room || !canRun(room, socket)) return;
            if (!['write', 'vote', 'reveal'].includes(room.gameState)) return;
            if (paused) pauseRoom(room); else resumeRoom(room);
            console.log(`[Fake Out] Room ${roomCode}: ${room.isPaused ? 'paused' : 'back on'}.`);
            if (!room.isPaused && checkRoundDone(roomCode, room)) return;
            broadcast(roomCode);
        });

        // ---------- Event: Another game with the same players ----------
        socket.on('playAgain', ({ roomCode } = {}) => {
            const room = activeFakeOutRooms[roomCode];
            if (!room || !canRun(room, socket) || room.gameState !== 'final') return;
            resetForNewGame(roomCode);
        });

        // ---------- Event: Done for the night ----------
        socket.on('endGame', ({ roomCode } = {}) => {
            const room = activeFakeOutRooms[roomCode];
            if (!room || !canRun(room, socket)) return;
            socket.leave(roomCode);
            closeRoom(roomCode, 'Thanks for playing! The host ended the game.');
        });

        socket.on('leaveRoom', ({ roomCode } = {}) => {
            const code = String(roomCode || '').trim().toUpperCase();
            if (!activeFakeOutRooms[code]?.players[socket.id]) return;
            socket.leave(code);
            playerLeftRoom(socket.id, code);
        });

        socket.on('disconnect', () => {
            Object.keys(activeFakeOutRooms)
                .filter((code) => activeFakeOutRooms[code].players[socket.id])
                .forEach((code) => playerLeftRoom(socket.id, code));
        });
    });
}
