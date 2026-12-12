// 🎲 Dice Cast: the five-dice scoring game, on a TV or on just phones.
//
// Players take turns. On your turn you roll five dice up to three times, holding the ones you like between rolls,
// then fill one box on your card with what they're worth (a zero if they fit nothing). Thirteen boxes, so thirteen
// rounds; the highest card wins. Every card is open for everyone to see.
//
// The room's `mode` says how it's played:
//   'tv'     -> one device casts to the TV (the dice tumbling, everyone's cards); each phone holds, rolls and scores
//   'phones' -> no TV: whoever made the room plays too, as the room leader, and every phone shows the dice
//
//   lobby -> rules -> playing (turn after turn: rolling, then scored) -> final
//
// Room codes start with "D". The boxes and the scoring are in sockets/dicecastRules.js.
import { newCopycat, copycatStep, copycatStart, copycatCopy, copycatSend, copycatView } from "./copycatGame.js";
import { guardCreateRoom } from '../db/gameVisibility.js';
import { randomUUID } from "crypto";
import { startRoomJanitor } from "./roomJanitor.js";
import {
    DICE, ROLLS_PER_TURN, ROUNDS, isBox, scoreBox, optionsFor, cardTotals, rollDice, autoBox, isFullCast, botHolds, botBox,
} from "./dicecastRules.js";
import { handleBotLobby, nobodyLeft, between } from "./bots.js";

const activeDiceCastRooms = {};

// Lets the HTTP side (voice-overs) check that a TV room is real and still open
export const getDiceCastRoom = (roomCode) => {
    const room = activeDiceCastRooms[roomCode];
    return room && room.mode === 'tv' ? room : null;
};

// --- Game settings (the setup screen offers the same list: src/features/DiceCast/diceCastShared.js) ---
export const TURN_SECONDS_OPTIONS = [0, 30, 45, 60, 90, 120];   // 0: no turn clock
const DEFAULT_TURN_SECONDS = 60;
const MIN_PLAYERS = 1;
const MAX_PLAYERS = 8;

const SECOND = 1000;
const RULES_TIME = { tv: 50 * SECOND, phones: 40 * SECOND };   // the TV moves on when its narration ends
const SCORED_TIME = 2600;          // the filled box shows on every screen, then the next player's up
const ROLL_SETTLE = 1600;          // an away player's roll tumbles before their box is filled
const AWAY_WAIT = 20 * SECOND;     // the player whose turn it is has dropped out: wait this long for them
const AWAY_WAIT_AGAIN = 5 * SECOND;   // ...and only this long once they've already missed a turn
// 🤖 A bot's turn: a moment before it rolls, a look at the dice once they've landed, and a moment on the box it picks
const BOT_START = [1200, 2000];
const BOT_LOOK = [700, 1300];
const BOT_HOLD = [700, 1200];
const BOT_EYE = [900, 1500];

const makeRoomCode = () => {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let code;
    do {
        code = 'D';
        for (let i = 0; i < 3; i++) code += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
    } while (activeDiceCastRooms[code]);
    return code;
};

const people = (room) => Object.values(room.players).filter((p) => !p.isCaster);
const here = (room) => people(room).filter((p) => p.isConnected);
const herePeople = (room) => here(room).filter((p) => !p.isBot);   // the room leader is always one of these
const byJoinOrder = (a, b) => a.joinOrder - b.joinOrder;
const byKey = (room, key) => people(room).find((p) => p.key === key) || null;
// In the game: on the turn order and hasn't left for good
const inGame = (room, key) => { const p = byKey(room, key); return !!p && !p.hasLeft; };

/** Everyone's totals, best first (ties share a place) */
const standingsOf = (room) => {
    const list = people(room)
        .filter((p) => room.order.includes(p.key) || p.isConnected)
        .map((p) => ({ key: p.key, name: p.name, avatar: p.avatar || null, ...cardTotals(p.card), fullCasts: p.fullCasts || 0, isConnected: p.isConnected }))
        .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
    list.forEach((entry, i) => { entry.place = i > 0 && list[i - 1].total === entry.total ? list[i - 1].place : i + 1; });
    return list;
};

// What every screen may see: the dice, the turn and every card are open to everyone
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
            hasLeft: !!p.hasLeft,
            joinOrder: p.joinOrder,
            card: p.card || {},
            totals: p.isCaster ? null : cardTotals(p.card),
            fullCasts: p.fullCasts || 0,
        };
    });
    const { turn } = room;
    const turnPlayer = turn ? byKey(room, turn.key) : null;
    return {
        roomCode: room.roomCode,
        mode: room.mode,
        gameState: room.gameState,
        hostId: room.hostId,
        turnSeconds: room.turnSeconds,
        rounds: ROUNDS,
        round: room.round,
        endTime: room.endTime,
        serverTime: Date.now(),
        isPaused: !!room.isPaused,
        isGameOver: !!room.isGameOver,
        minPlayers: MIN_PLAYERS,
        maxPlayers: MAX_PLAYERS,
        copycat: copycatView(room.copycat),   // 🎲 the lobby game: scores and who has which chain
        order: room.order.filter((key) => inGame(room, key)),
        turn: turn ? {
            id: turn.id,
            key: turn.key,
            rolls: turn.rolls,
            rollsLeft: ROLLS_PER_TURN - turn.rolls,
            dice: turn.dice,
            held: turn.held,
            rollId: turn.rollId,
            eyeing: turn.eyeing,
            phase: turn.phase,
            scored: turn.scored,
            isAway: !!turn.isAway,
            auto: turn.auto || null,
            isFullCast: turn.isFullCast,
            // What these dice would score in each open box of the player whose turn it is
            options: turn.dice && turn.phase === 'rolling' && turnPlayer ? optionsFor(turnPlayer.card, turn.dice) : null,
        } : null,
        standings: standingsOf(room),
        players,
    };
};

export default function registerDiceCastNamespace(DNS) {
    // 🎲 The lobby game tidies itself whenever the room changes, and wakes itself when a chain's been left too long
    const syncCopycat = (roomCode, room) => {
        if (!room.copycat) return;
        const { wakeAt } = copycatStep(room);
        clearTimeout(room.copycatTimer);
        room.copycatTimer = wakeAt ? setTimeout(() => {
            room.copycatTimer = null;
            if (activeDiceCastRooms[roomCode] === room) broadcast(roomCode);
        }, Math.max(0, wakeAt - Date.now()) + 5) : null;
    };

    const broadcast = (roomCode) => {
        const room = activeDiceCastRooms[roomCode];
        if (!room) return;
        syncCopycat(roomCode, room);
        DNS.to(roomCode).emit('room_updated', getSafeRoom(room));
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
            if (activeDiceCastRooms[roomCode] !== room || !stillDue()) return;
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
    const whileTurn = (room, turnId, phase) => () => room.gameState === 'playing' && room.turn?.id === turnId && room.turn.phase === phase;

    // ⏸️ Paused: the clock stops, and the dice wait until it's back on
    const pauseRoom = (room) => {
        if (room.isPaused) return;
        const now = Date.now();
        room.isPaused = true;
        room.pausedTimerLeft = room.timerId ? Math.max(0, room.timerDueAt - now) : null;
        if (room.timerId) clearTimeout(room.timerId);
        room.timerId = null;
        room.pausedEndTimeLeft = room.endTime ? Math.max(0, room.endTime - now) : null;
        room.endTime = null;
    };

    const resumeRoom = (room) => {
        if (!room.isPaused) return;
        const now = Date.now();
        const { pausedTimerLeft, pausedEndTimeLeft, timerFn } = room;
        room.isPaused = false;
        room.pausedTimerLeft = null;
        room.pausedEndTimeLeft = null;
        if (pausedEndTimeLeft !== null && pausedEndTimeLeft !== undefined) room.endTime = now + pausedEndTimeLeft;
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

    const HELD_WHILE_PAUSED = new Set(['startRounds', 'roll', 'hold', 'eye', 'score']);

    // ===================== TURNS =====================

    // The clock for the turn: the turn clock, or a short wait when the player whose turn it is has dropped out
    const startTurnClock = (roomCode, room) => {
        const { turn } = room;
        const player = byKey(room, turn.key);
        if (player?.isBot) {
            turn.isAway = false;
            room.endTime = null;
            botTurn(roomCode, room);
            return;
        }
        if (!player?.isConnected && !here(room).length) {
            // Nobody's here at all: the turn waits for someone to come back, rather than playing itself
            turn.isAway = true;
            room.endTime = null;
            clearTimer(room);
            return;
        }
        if (!player?.isConnected) {
            turn.isAway = true;
            const wait = (player?.missedInARow || 0) > 0 ? AWAY_WAIT_AGAIN : AWAY_WAIT;
            room.endTime = Date.now() + wait;
            schedule(roomCode, room, whileTurn(room, turn.id, 'rolling'), wait, () => playForThem(roomCode, 'away'));
            return;
        }
        turn.isAway = false;
        if (room.turnSeconds) {
            const time = room.turnSeconds * SECOND;
            room.endTime = Date.now() + time;
            schedule(roomCode, room, whileTurn(room, turn.id, 'rolling'), time, () => playForThem(roomCode, 'time'));
        } else {
            room.endTime = null;
            clearTimer(room);
        }
    };

    // 🤖 A bot plays its turn: rolls, keeps what it likes (the TV shows the dice it holds), rolls again, then fills a box
    const botTurn = (roomCode, room) => {
        const { turn } = room;
        const player = byKey(room, turn.key);
        const due = whileTurn(room, turn.id, 'rolling');
        const later = (range, next) => schedule(roomCode, room, due, between(...range), next);
        const rolled = (held) => {
            doRoll(room, held);
            broadcast(roomCode);
            later([ROLL_SETTLE + BOT_LOOK[0], ROLL_SETTLE + BOT_LOOK[1]], step);
        };
        const step = () => {
            if (!turn.rolls) return rolled(null);
            const move = botHolds(player.card, turn.dice, ROLLS_PER_TURN - turn.rolls);
            if (move.stop) {
                const pick = botBox(player.card, turn.dice);
                if (!pick) return nextTurn(roomCode);
                turn.eyeing = pick.box;
                broadcast(roomCode);
                return later(BOT_EYE, () => scoreTurn(roomCode, room, player, pick.box));
            }
            turn.held = move.held;
            broadcast(roomCode);
            return later(BOT_HOLD, () => rolled(move.held));
        };
        later(BOT_START, step);
    };

    const beginTurn = (roomCode, room, key) => {
        room.turn = {
            id: randomUUID().slice(0, 8),
            key,
            rolls: 0,
            dice: null,
            held: Array(DICE).fill(false),
            rollId: 0,
            eyeing: null,
            phase: 'rolling',
            scored: null,
            auto: null,
            isFullCast: false,
        };
        startTurnClock(roomCode, room);
    };

    const endGame = (roomCode, room) => {
        clearTimer(room);
        room.gameState = 'final';
        room.isGameOver = true;
        room.endTime = null;
        room.turn = null;
        console.log(`[Dice Cast] Room ${roomCode}: game over. ${standingsOf(room).map((s) => `${s.name} ${s.total}`).join(', ')}`);
        broadcast(roomCode);
    };

    // The next player on the order, round after round, until every box is filled
    const nextTurn = (roomCode) => {
        const room = activeDiceCastRooms[roomCode];
        if (!room || room.gameState !== 'playing') return;
        const { order } = room;
        const canPlay = (key) => inGame(room, key) && cardTotals(byKey(room, key).card).filled < ROUNDS;
        let index = room.turn ? order.indexOf(room.turn.key) : -1;
        for (let steps = 0; steps <= order.length; steps++) {
            index += 1;
            if (index >= order.length) {
                index = 0;
                room.round += 1;
                if (room.round > ROUNDS) return endGame(roomCode, room);
            }
            if (canPlay(order[index])) {
                beginTurn(roomCode, room, order[index]);
                broadcast(roomCode);
                return undefined;
            }
        }
        // Nobody left who can play
        return endGame(roomCode, room);
    };

    const startPlaying = (roomCode) => {
        const room = activeDiceCastRooms[roomCode];
        if (!room) return;
        clearTimer(room);
        room.gameState = 'playing';
        room.round = 1;
        room.turn = null;
        room.order = here(room).sort(byJoinOrder).map((p) => p.key);
        console.log(`[Dice Cast] Room ${roomCode}: rolling, ${room.order.length} on the order.`);
        nextTurn(roomCode);
    };

    const doRoll = (room, held) => {
        const { turn } = room;
        const keep = turn.rolls === 0 ? Array(DICE).fill(false) : held;
        turn.dice = rollDice(turn.dice, keep);
        turn.held = keep;
        turn.rolls += 1;
        turn.rollId += 1;
        turn.eyeing = null;
        turn.isFullCast = isFullCast(turn.dice);
        const player = byKey(room, turn.key);
        if (turn.isFullCast && player) player.fullCasts = (player.fullCasts || 0) + 1;
    };

    // Fill a box, show it everywhere for a moment, then the next turn
    const scoreTurn = (roomCode, room, player, box, auto = null) => {
        const { turn } = room;
        const points = scoreBox(box, turn.dice);
        player.card[box] = points;
        turn.phase = 'scored';
        turn.eyeing = box;
        turn.auto = auto;
        turn.scored = { box, points };
        room.endTime = null;
        console.log(`[Dice Cast] Room ${roomCode}: round ${room.round}, ${player.name} ${auto ? `(${auto}) ` : ''}puts ${points} in ${box} with ${turn.dice.join(' ')}.`);
        broadcast(roomCode);
        schedule(roomCode, room, whileTurn(room, turn.id, 'scored'), SCORED_TIME, () => nextTurn(roomCode));
    };

    // Out of time, or the player isn't here: roll for them if they haven't, then fill the box worth the most
    const playForThem = (roomCode, reason) => {
        const room = activeDiceCastRooms[roomCode];
        const turn = room?.turn;
        if (!room || room.gameState !== 'playing' || !turn || turn.phase !== 'rolling') return;
        const player = byKey(room, turn.key);
        if (!player) return nextTurn(roomCode);
        if (reason === 'away') player.missedInARow = (player.missedInARow || 0) + 1;
        const finish = () => {
            const pick = autoBox(player.card, turn.dice);
            if (!pick) return nextTurn(roomCode);
            return scoreTurn(roomCode, room, player, pick.box, reason);
        };
        if (turn.rolls > 0) return finish();
        turn.auto = reason;
        doRoll(room, null);
        room.endTime = null;
        broadcast(roomCode);
        schedule(roomCode, room, whileTurn(room, turn.id, 'rolling'), ROLL_SETTLE, finish);
        return undefined;
    };

    // ===================== PEOPLE =====================

    const newGame = (room) => {
        clearTimer(room);
        room.round = 0;
        room.order = [];
        room.turn = null;
        room.isGameOver = false;
        room.endTime = null;
        room.isPaused = false;
        people(room).forEach((p) => {
            p.card = {};
            p.fullCasts = 0;
            p.missedInARow = 0;
            p.hasLeft = false;
        });
    };

    const handLeaderOn = (room) => {
        const next = herePeople(room).sort(byJoinOrder)[0];
        room.hostId = next ? next.id : null;
        Object.values(room.players).forEach((p) => { p.isPlayerHost = !!next && p.id === next.id; });
    };

    const playerLeftRoom = (socketId, roomCode, { forGood = false } = {}) => {
        const room = activeDiceCastRooms[roomCode];
        const player = room?.players[socketId];
        if (!room || !player) return;

        player.isConnected = false;
        console.log(`[Dice Cast] ${player.name} ${forGood ? 'left' : 'dropped out of'} room ${roomCode}`);

        if (nobodyLeft(room.players)) {
            room.destroyTimer = setTimeout(() => {
                console.log(`[Dice Cast] Destroying abandoned room ${roomCode}`);
                clearTimer(room);
                clearTimeout(room.copycatTimer);
                delete activeDiceCastRooms[roomCode];
            }, 5 * 60 * 1000);
        }

        // The room leader left: hand the leader's buttons to the next player
        if (socketId === room.hostId) handLeaderOn(room);

        // In the lobby, someone who leaves is gone for good
        if (room.gameState === 'lobby' && !player.isCaster) {
            delete room.players[socketId];
            broadcast(roomCode);
            return;
        }

        if (!player.isCaster && room.gameState === 'playing') {
            // Left on purpose (the Leave button): off the turn order. Dropped out (a locked phone, a blip): their
            // turns wait a little for them, then play themselves.
            if (forGood) player.hasLeft = true;
            const isTheirTurn = room.turn?.key === player.key && room.turn.phase === 'rolling';
            if (isTheirTurn && forGood) {
                clearTimer(room);
                room.turn.phase = 'scored';   // nothing filled: just move on
                nextTurn(roomCode);
                return;
            }
            if (isTheirTurn && !room.isPaused) {
                startTurnClock(roomCode, room);
            }
            if (!room.order.some((key) => inGame(room, key))) return endGame(roomCode, room);
        }
        broadcast(roomCode);
        return undefined;
    };

    const closeRoom = (roomCode, message) => {
        const room = activeDiceCastRooms[roomCode];
        if (!room) return;
        clearTimer(room);
        clearTimeout(room.copycatTimer);
        if (room.destroyTimer) clearTimeout(room.destroyTimer);
        console.log(`[Dice Cast] Room ${roomCode} closed: ${message}`);
        DNS.to(roomCode).emit('room_closed', { roomCode, message });
        DNS.in(roomCode).socketsLeave(roomCode);
        delete activeDiceCastRooms[roomCode];
    };

    // --- Same players, fresh game ("Play Again") ---
    const resetForNewGame = (roomCode) => {
        const room = activeDiceCastRooms[roomCode];
        if (!room) return;
        Object.keys(room.players).forEach((id) => {
            const p = room.players[id];
            if (!p.isCaster && (!p.isConnected || p.hasLeft)) delete room.players[id];
        });
        handLeaderOn(room);
        room.gameId = randomUUID();
        clearTimeout(room.copycatTimer);
        room.copycat = newCopycat();
        newGame(room);
        room.gameState = 'lobby';
        console.log(`[Dice Cast] Room ${roomCode}: playing again.`);
        broadcast(roomCode);
    };

    // --- One device, one game ---
    const leaveOtherRooms = (socket, exceptCode) => {
        Object.keys(activeDiceCastRooms).forEach((code) => {
            if (code === exceptCode) return;
            const player = activeDiceCastRooms[code].players[socket.id];
            if (!player) return;
            socket.leave(code);
            if (player.isCaster) closeRoom(code, 'The host ended that game.');
            else playerLeftRoom(socket.id, code, { forGood: true });
        });
    };

    // The leader's phone or the TV moves the game along. Pausing, Play Again and ending the game belong to the TV;
    // on just phones, to the leader.
    const canControl = (room, socket) => socket.id === room.hostId || !!room.players[socket.id]?.isCaster;
    const canRun = (room, socket) => (room.mode === 'tv' ? !!room.players[socket.id]?.isCaster : socket.id === room.hostId);

    // The player whose turn it is, sending for this turn (an old tap from the last turn is ignored)
    const turnOf = (room, socket, turnId) => {
        const player = room?.players[socket.id];
        const { turn } = room || {};
        if (!room || room.gameState !== 'playing' || room.isPaused || !turn || turn.phase !== 'rolling') return null;
        if (!player || player.isCaster || player.key !== turn.key) return null;
        if (turnId !== undefined && turnId !== turn.id) return null;
        return player;
    };
    const cleanHeld = (held) => Array.from({ length: DICE }, (_, i) => !!(Array.isArray(held) && held[i]));

    // 🧹 Close rooms that are empty, finished or idle
    startRoomJanitor({
        label: 'Dice Cast',
        namespace: DNS,
        rooms: activeDiceCastRooms,
        isFinished: (room) => room.gameState === 'final',
        closeRoom,
    });

    DNS.on('connection', (socket) => {

        // ⏸️ The dice wait while it's paused
        socket.use(([event, data], next) => {
            if (HELD_WHILE_PAUSED.has(event) && activeDiceCastRooms[data?.roomCode]?.isPaused) return;
            next();
        });

        // ---------- Event: Making a room (the TV, or the leader's phone on just phones) ----------
        socket.on('createRoom', guardCreateRoom((data) => (data.mode === 'phones' ? 'dicecastphones' : 'dicecast'), socket, (data) => {
            leaveOtherRooms(socket);
            const mode = data.mode === 'phones' ? 'phones' : 'tv';
            const roomCode = makeRoomCode();
            const turnSeconds = Number(data.turnSeconds);
            const room = {
                roomCode,
                mode,
                gameId: randomUUID(),
                gameState: 'lobby',
                turnSeconds: TURN_SECONDS_OPTIONS.includes(turnSeconds) ? turnSeconds : DEFAULT_TURN_SECONDS,
                hostId: null,
                timerId: null,
                copycat: newCopycat(),
                playerCount: 0,
                players: {},
            };
            if (mode === 'tv') {
                room.players[socket.id] = {
                    id: socket.id, name: data.playerName || 'Caster', isCaster: true, isPlayerHost: false, isConnected: true, joinOrder: -1,
                };
                socket.join(roomCode);
            }
            newGame(room);
            activeDiceCastRooms[roomCode] = room;
            console.log(`[Dice Cast] Room ${roomCode} made (${mode === 'tv' ? 'on a TV' : 'just phones'}, turn clock ${room.turnSeconds || 'off'}).`);
            socket.emit('roomCreated', { roomCode });
        }));

        // ---------- 🎲 Events: The lobby game ----------
        // Each reply says whether it counted. A wrong copy breaks the chain; anything that changes goes to every screen.
        const lobbyMove = (roomCode, reply, move) => {
            const answer = typeof reply === 'function' ? reply : () => {};
            const room = activeDiceCastRooms[roomCode];
            if (!room) return answer({ ok: false, reason: 'closed' });
            const result = move(room);
            answer(result.chain ? { ok: true } : result);
            if (result.ok || result.broken) broadcast(roomCode);
            return undefined;
        };
        // A new chain of taps, for a friend
        socket.on('copycat_start', ({ roomCode, steps, toId } = {}, reply) => lobbyMove(roomCode, reply, (room) => copycatStart(room, socket.id, toId, steps)));
        // A copy of the chain that's waiting for you: all of it, or up to the first wrong tap
        socket.on('copycat_copy', ({ roomCode, chainId, taps } = {}, reply) => lobbyMove(roomCode, reply, (room) => copycatCopy(room, socket.id, chainId, taps)));
        // One more tap on the chain you just copied, and who it goes to next
        socket.on('copycat_send', ({ roomCode, chainId, step, toId } = {}, reply) => lobbyMove(roomCode, reply, (room) => copycatSend(room, socket.id, chainId, step, toId)));

        // ---------- Event: Joining (phones, and the TV after a refresh) ----------
        socket.on('joinRoom', ({ roomCode, playerName, playerId, avatar } = {}) => {
            const cleanAvatar = typeof avatar === 'string' && /^[a-z0-9-]{1,24}$/.test(avatar) ? avatar : null;
            if (!roomCode) return;
            const code = String(roomCode).trim().toUpperCase();
            const room = activeDiceCastRooms[code];
            if (!room) return socket.emit('joinError', 'Room not found!');

            leaveOtherRooms(socket, code);

            const requestedName = String(playerName || 'Anonymous').trim().slice(0, 12) || 'Anonymous';
            const joiningName = requestedName.toLowerCase();

            // A returning device: same saved ID and the same name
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
                player.missedInARow = 0;
                if (cleanAvatar) player.avatar = cleanAvatar;
                if (room.hostId === existingKey) room.hostId = socket.id;
                delete room.players[existingKey];
                room.players[socket.id] = player;
                // The first to join who's still here leads: a leader whose phone dropped out (a refresh, a locked
                // screen) gets the leader's buttons back. On just phones that's whoever made the room.
                if (!player.isCaster) handLeaderOn(room);
                if (player.hasLeft && room.gameState === 'playing') player.hasLeft = false;
            } else {
                const isFirstPlayer = !herePeople(room).length;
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
                    card: {},
                    fullCasts: 0,
                    missedInARow: 0,
                    hasLeft: false,
                };
                room.players[socket.id] = player;
                room.playerCount += 1;
                // Joining part-way: on the end of the turn order, from this round on
                if (room.gameState === 'playing') room.order.push(player.key);
                if (isFirstPlayer) handLeaderOn(room);
            }

            // A turn that was waiting on someone who's away: back in time for their own turn, the turn clock starts
            // again for them (and a room where nobody was here starts moving again)
            const { turn } = room;
            if (!player.isCaster && room.gameState === 'playing' && turn?.phase === 'rolling' && turn.isAway && !turn.auto && !room.isPaused) {
                startTurnClock(code, room);
            }

            broadcast(code);
        });

        // ---------- 🤖 Events: The room leader (or the TV) adds and removes bots in the lobby ----------
        handleBotLobby(socket, {
            rooms: activeDiceCastRooms,
            canControl,
            maxPlayers: () => MAX_PLAYERS,
            fields: () => ({ card: {}, fullCasts: 0, missedInARow: 0, hasLeft: false }),
            changed: (code) => broadcast(code),
        });

        // ---------- Event: The room leader starts the game (lobby -> rules) ----------
        socket.on('startGame', ({ roomCode } = {}) => {
            const room = activeDiceCastRooms[roomCode];
            if (!room || room.gameState !== 'lobby' || !canControl(room, socket)) return;
            if (here(room).length < MIN_PLAYERS) {
                return socket.emit('joinError', `You need at least ${MIN_PLAYERS} player to start.`);
            }
            newGame(room);
            room.gameState = 'rules';
            room.endTime = Date.now() + RULES_TIME[room.mode];
            broadcast(roomCode);
            // The TV's narration (or the leader) usually moves on first; this is in case nobody does
            schedule(roomCode, room, () => room.gameState === 'rules', RULES_TIME[room.mode], () => startPlaying(roomCode));
        });

        // ---------- Event: Rules are done (rules -> the first turn) ----------
        socket.on('startRounds', ({ roomCode } = {}) => {
            const room = activeDiceCastRooms[roomCode];
            if (!room || room.gameState !== 'rules' || !canControl(room, socket)) return;
            startPlaying(roomCode);
        });

        // ---------- 🎲 Rolling: the dice that aren't held ----------
        socket.on('roll', ({ roomCode, turnId, held } = {}) => {
            const room = activeDiceCastRooms[roomCode];
            const player = turnOf(room, socket, turnId);
            if (!player || room.turn.rolls >= ROLLS_PER_TURN || room.turn.auto) return;
            const keep = cleanHeld(held);
            if (room.turn.rolls > 0 && keep.every(Boolean)) return;   // every die held: nothing to roll
            player.missedInARow = 0;
            doRoll(room, keep);
            broadcast(roomCode);
        });

        // ---------- Holding a die (or letting it go), so the TV shows it straight away ----------
        socket.on('hold', ({ roomCode, turnId, index, held } = {}) => {
            const room = activeDiceCastRooms[roomCode];
            const player = turnOf(room, socket, turnId);
            const i = Number(index);
            if (!player || !room.turn.rolls || room.turn.rolls >= ROLLS_PER_TURN || !Number.isInteger(i) || i < 0 || i >= DICE) return;
            room.turn.held[i] = !!held;
            broadcast(roomCode);
        });

        // ---------- The box the player is thinking about (lit up on the TV) ----------
        socket.on('eye', ({ roomCode, turnId, box } = {}) => {
            const room = activeDiceCastRooms[roomCode];
            const player = turnOf(room, socket, turnId);
            if (!player || !room.turn.rolls) return;
            const next = isBox(box) && player.card[box] === undefined ? box : null;
            if (room.turn.eyeing === next) return;
            room.turn.eyeing = next;
            broadcast(roomCode);
        });

        // ---------- Filling a box ----------
        socket.on('score', ({ roomCode, turnId, box } = {}) => {
            const room = activeDiceCastRooms[roomCode];
            const player = turnOf(room, socket, turnId);
            if (!player || !room.turn.rolls || room.turn.auto) return;
            if (!isBox(box) || player.card[box] !== undefined) return;
            player.missedInARow = 0;
            scoreTurn(roomCode, room, player, box);
        });

        // ---------- ⏸️ Event: Pause (or un-pause) a running game ----------
        socket.on('set_paused', ({ roomCode, paused } = {}) => {
            const room = activeDiceCastRooms[roomCode];
            if (!room || !canRun(room, socket)) return;
            if (room.gameState !== 'playing') return;
            if (paused) pauseRoom(room);
            else {
                resumeRoom(room);
                // Someone dropped out during the pause on their own turn: their short wait starts now
                const { turn } = room;
                if (turn?.phase === 'rolling' && !turn.auto && !byKey(room, turn.key)?.isConnected) startTurnClock(roomCode, room);
            }
            console.log(`[Dice Cast] Room ${roomCode}: ${room.isPaused ? 'paused' : 'back on'}.`);
            broadcast(roomCode);
        });

        // ---------- Event: Another game with the same players ----------
        socket.on('playAgain', ({ roomCode } = {}) => {
            const room = activeDiceCastRooms[roomCode];
            if (!room || !canRun(room, socket) || room.gameState !== 'final') return;
            resetForNewGame(roomCode);
        });

        // ---------- Event: Done for the night ----------
        socket.on('endGame', ({ roomCode } = {}) => {
            const room = activeDiceCastRooms[roomCode];
            if (!room || !canRun(room, socket)) return;
            socket.leave(roomCode);
            closeRoom(roomCode, 'Thanks for playing! The host ended the game.');
        });

        // ---------- Event: Leave / Disconnect ----------
        socket.on('leaveRoom', ({ roomCode } = {}) => {
            const code = String(roomCode || '').trim().toUpperCase();
            if (!activeDiceCastRooms[code]?.players[socket.id]) return;
            socket.leave(code);
            playerLeftRoom(socket.id, code, { forGood: true });
        });

        socket.on('disconnect', () => {
            Object.keys(activeDiceCastRooms)
                .filter((code) => activeDiceCastRooms[code].players[socket.id])
                .forEach((code) => playerLeftRoom(socket.id, code));
        });
    });
}
