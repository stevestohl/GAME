// 🎤 Hot Mic: the pass-the-mic word game, on a TV or on just phones, with teams or without.
//
// Whoever holds the mic sees a phrase on their phone and describes it without saying it; the others shout guesses.
// Got it passes the mic on, with a new phrase. A hidden timer ticks faster and faster, and when it runs out the mic
// goes live: whoever is holding it is caught.
//
// The room's `gameType` says how it's scored (the details are in sockets/hotmicRules.js):
//   'teams'  -> Coral v Teal; the mic goes to the other team each pass; caught, and the other team scores. First to
//               the target wins.
//   'solo'   -> no teams; the mic goes round everyone; caught counts against you. Fewest catches after the rounds wins.
//   'points' -> no teams, round everyone: the holder taps who guessed it (+200 them, +100 the holder); caught is -100.
//               Most points after the rounds wins.
//
// The room's `mode` says how it's played:
//   'tv'     -> one device casts to the TV (the mic, the ticking, the scores); phones show the phrase to the holder
//   'phones' -> no TV: whoever made the room plays too, as the room leader, and the ticking travels with the mic
//
//   lobby -> rules -> intro (round N, 3-2-1) -> live (passing the mic) -> buzz (who got caught) -> intro ... -> final
//
// Room codes start with "H". The teams, turns, timer and score are in sockets/hotmicRules.js; the phrases in
// sockets/hotmicWords.js. Nobody but the holder ever sees the phrase until the mic goes live.
import { newPotato, potatoStep, potatoPass, potatoView } from "./hotPotatoGame.js";
import { guardCreateRoom } from '../db/gameVisibility.js';
import { randomUUID } from "crypto";
import { startRoomJanitor } from "./roomJanitor.js";
import {
    TEAMS, otherTeam, isTarget, isRoundLength, isCategory, DEFAULT_TARGET, DEFAULT_ROUND_LENGTH, DEFAULT_CATEGORY,
    roundDuration, tempoTimes, teamForNewPlayer, shuffleTeams, canStart, nextHolder, scoreBuzz, winnerOf, drawWord,
    isGameType, isTeamGame, DEFAULT_GAME_TYPE, POINTS, MIN_SOLO_PLAYERS, nextInCircle, isGameOver, soloWinners,
} from "./hotmicRules.js";
import { CATEGORIES } from "./hotmicWords.js";

const activeHotMicRooms = {};

// Lets the HTTP side (voice-overs) check that a TV room is real and still open
export const getHotMicRoom = (roomCode) => {
    const room = activeHotMicRooms[roomCode];
    return room && room.mode === 'tv' ? room : null;
};

const MAX_PLAYERS = 16;
const SECOND = 1000;
const RULES_TIME = { tv: 50 * SECOND, phones: 40 * SECOND };   // the TV moves on when its narration ends
const INTRO_TIME = 4 * SECOND;     // "Round 3", who starts, 3-2-1
const BUZZ_TIME = 8 * SECOND;      // who got caught, the phrase, the point (the leader or the TV can go sooner)

const makeRoomCode = () => {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let code;
    do {
        code = 'H';
        for (let i = 0; i < 3; i++) code += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
    } while (activeHotMicRooms[code]);
    return code;
};

const people = (room) => Object.values(room.players).filter((p) => !p.isCaster);
const here = (room) => people(room).filter((p) => p.isConnected);
const byJoinOrder = (a, b) => a.joinOrder - b.joinOrder;
const byKey = (room, key) => people(room).find((p) => p.key === key) || null;
const categoryName = (id) => CATEGORIES.find((c) => c.id === id)?.name || 'Everything';

// What every screen may see. The phrase itself only ever goes to the holder ('your_word'), until the mic goes live.
const getSafeRoom = (room) => {
    if (!room) return null;
    const players = {};
    Object.values(room.players).forEach((p) => {
        players[p.id] = {
            id: p.id,
            key: p.key || null,
            name: p.name,
            avatar: p.avatar || null,
            team: p.team || null,
            isCaster: p.isCaster,
            isPlayerHost: p.isPlayerHost,
            isConnected: p.isConnected,
            joinOrder: p.joinOrder,
            described: p.described || 0,
            caught: p.caught || 0,
            guessed: p.guessed || 0,
            points: p.points || 0,
        };
    });
    const holder = byKey(room, room.holderKey);
    const holding = ['intro', 'live'].includes(room.gameState);
    return {
        roomCode: room.roomCode,
        mode: room.mode,
        gameType: room.gameType,
        gameState: room.gameState,
        hostId: room.hostId,
        target: room.target,
        roundLength: room.roundLength,
        category: room.category,
        categoryName: categoryName(room.category),
        round: room.round,
        scores: room.scores,
        endTime: room.endTime,
        serverTime: Date.now(),
        isPaused: !!room.isPaused,
        canStart: canStart(people(room), room.gameType),
        maxPlayers: MAX_PLAYERS,
        potato: potatoView(room.potato),   // 🎤 the lobby game: scores and who has the mic
        holderKey: holding ? room.holderKey : null,
        holderTeam: holding ? holder?.team || null : null,
        // Without teams, who it goes to next (round everyone in turn)
        nextKey: holding && !isTeamGame(room.gameType) ? nextInCircle(people(room), room.holderKey)?.key || null : null,
        passId: room.passId,
        passes: room.passes,
        // The last time the mic changed hands: 'got' (a right answer: the TV's register rings), or 'away' (the holder
        // dropped out). In the points game, who guessed it.
        lastPass: room.gameState === 'live' ? room.lastPass : null,
        tempo: room.gameState === 'live' ? room.tempo : 0,
        lastBuzz: ['buzz', 'final'].includes(room.gameState) ? room.lastBuzz : null,
        winner: room.winner,
        winners: room.winners,        // without teams: everyone in first place at the end (more than one is a tie)
        isOver: !!room.isOver,        // that buzz was the last one
        players,
    };
};

export default function registerHotMicNamespace(HNS) {
    // 🎤 The lobby game moves along whenever the room changes, and wakes itself for the squeal and the next round
    const syncPotato = (roomCode, room) => {
        if (!room.potato) return;
        const { popped, wakeAt } = potatoStep(room);
        if (popped) HNS.to(roomCode).emit('potato_pop', popped);
        clearTimeout(room.potatoTimer);
        room.potatoTimer = wakeAt ? setTimeout(() => {
            room.potatoTimer = null;
            if (activeHotMicRooms[roomCode] === room) broadcast(roomCode);
        }, Math.max(0, wakeAt - Date.now()) + 5) : null;
    };

    const broadcast = (roomCode) => {
        const room = activeHotMicRooms[roomCode];
        if (!room) return;
        syncPotato(roomCode, room);
        HNS.to(roomCode).emit('room_updated', getSafeRoom(room));
    };

    // The phrase, to the holder only
    const sendWord = (room) => {
        const holder = byKey(room, room.holderKey);
        if (!holder?.isConnected || room.gameState !== 'live') return;
        HNS.to(holder.id).emit('your_word', { passId: room.passId, word: room.word, category: categoryName(room.category) });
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
            if (activeHotMicRooms[roomCode] !== room || !stillDue()) return;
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

    const HELD_WHILE_PAUSED = new Set(['startRounds', 'got_it', 'skip', 'next_round']);
    const inState = (room, state) => () => room.gameState === state;

    // ===================== A ROUND =====================

    // A new phrase for whoever has the mic
    const newWord = (room) => {
        const { word, deck } = drawWord(room.deck, room.category);
        room.word = word;
        room.deck = deck;
    };

    // Round N: the next player on the starting team will have the mic
    const startRound = (roomCode) => {
        const room = activeHotMicRooms[roomCode];
        if (!room) return;
        clearTimer(room);
        let next;
        if (isTeamGame(room.gameType)) {
            // Round one starts with Coral; after that, with the team after the one that just got caught
            const startTeam = room.lastBuzz ? otherTeam(room.lastBuzz.team) : TEAMS[0];
            next = nextHolder(people(room), startTeam, room.pointers);
            if (next) room.pointers = next.pointers;
        } else {
            // Without teams: round one starts with the first player in; after that, with whoever's after the one caught
            next = nextInCircle(people(room), room.lastBuzz?.holderKey || null);
        }
        if (!next) return;
        room.round += 1;
        room.holderKey = next.key;
        room.lastPass = null;
        room.passes = 0;
        room.tempo = 1;
        room.gameState = 'intro';
        room.endTime = Date.now() + INTRO_TIME;
        broadcast(roomCode);
        schedule(roomCode, room, inState(room, 'intro'), INTRO_TIME, () => goLive(roomCode));
    };

    // 🎤 The mic is on: a hidden timer, ticking faster at the halfway mark and at 80%, then it goes live
    const goLive = (roomCode) => {
        const room = activeHotMicRooms[roomCode];
        if (!room) return;
        room.gameState = 'live';
        room.endTime = null;
        room.tempo = 1;
        room.passId += 1;
        newWord(room);
        const duration = roundDuration(room.roundLength);
        const [faster, fastest] = tempoTimes(duration);
        console.log(`[Hot Mic] Room ${roomCode}: round ${room.round} is on (${Math.round(duration / 1000)}s, hidden).`);
        broadcast(roomCode);
        sendWord(room);
        const live = inState(room, 'live');
        schedule(roomCode, room, live, faster, () => {
            room.tempo = 2;
            broadcast(roomCode);
            schedule(roomCode, room, live, fastest - faster, () => {
                room.tempo = 3;
                broadcast(roomCode);
                schedule(roomCode, room, live, duration - fastest, () => buzz(roomCode));
            });
        });
    };

    // Got it: the mic goes to the next player on the other team (round everyone, without teams), with a new phrase.
    // `kind` is 'got' for a right answer, 'away' when the holder dropped out; `guesserKey` is who got it (points game).
    const passMic = (roomCode, room, kind = 'got', guesserKey = null) => {
        const holder = byKey(room, room.holderKey);
        let next;
        if (isTeamGame(room.gameType)) {
            next = nextHolder(people(room), otherTeam(holder?.team || TEAMS[0]), room.pointers);
            if (next) room.pointers = next.pointers;
        } else {
            next = nextInCircle(people(room), room.holderKey);
        }
        if (!next) return;
        const fromKey = room.holderKey;
        room.holderKey = next.key;
        room.passes += 1;
        room.passId += 1;
        room.lastPass = { id: room.passId, kind, fromKey, toKey: next.key, guesserKey };
        newWord(room);
        broadcast(roomCode);
        sendWord(room);
    };

    // 📢 The mic went live: whoever's holding it got caught, and the other team scores
    const buzz = (roomCode) => {
        const room = activeHotMicRooms[roomCode];
        if (!room || room.gameState !== 'live') return;
        clearTimer(room);
        const holder = byKey(room, room.holderKey);
        const teams = isTeamGame(room.gameType);
        const team = teams ? holder?.team || TEAMS[0] : null;
        let scorer = null;
        if (teams) ({ scores: room.scores, scorer } = scoreBuzz(room.scores, team));
        if (holder) {
            holder.caught = (holder.caught || 0) + 1;
            if (room.gameType === 'points') holder.points = (holder.points || 0) + POINTS.caught;
        }
        room.lastBuzz = {
            round: room.round, holderKey: room.holderKey, holderName: holder?.name || 'Someone', holderAvatar: holder?.avatar || null,
            team, scorer, word: room.word, passes: room.passes,
            points: room.gameType === 'points' ? POINTS.caught : 0,
        };
        room.isOver = isGameOver(room.gameType, room);
        room.winner = teams ? winnerOf(room.scores, room.target) : null;
        room.winners = !teams && room.isOver ? soloWinners(people(room), room.gameType) : [];
        room.gameState = 'buzz';
        room.tempo = 0;
        room.endTime = Date.now() + BUZZ_TIME;
        const result = teams ? `${scorer} scores: ${room.scores.coral}-${room.scores.teal}` : `${holder?.name} is caught (${holder?.caught}x, ${holder?.points || 0} pts)`;
        console.log(`[Hot Mic] Room ${roomCode}: buzz! ${holder?.name}${team ? ` (${team})` : ''} was holding "${room.word}". ${result}.`);
        broadcast(roomCode);
        schedule(roomCode, room, inState(room, 'buzz'), BUZZ_TIME, () => afterBuzz(roomCode));
    };

    const afterBuzz = (roomCode) => {
        const room = activeHotMicRooms[roomCode];
        if (!room || room.gameState !== 'buzz') return;
        clearTimer(room);
        if (room.isOver) {
            room.gameState = 'final';
            room.endTime = null;
            const names = (room.winners || []).map((key) => byKey(room, key)?.name).join(' & ');
            console.log(`[Hot Mic] Room ${roomCode}: ${room.winner ? `${room.winner} wins ${room.scores.coral}-${room.scores.teal}` : `${names} win${room.winners?.length > 1 ? ' (a tie)' : 's'}`}.`);
            broadcast(roomCode);
            return;
        }
        startRound(roomCode);
    };

    // ===================== PEOPLE =====================

    const newGame = (room) => {
        clearTimer(room);
        room.round = 0;
        room.scores = { coral: 0, teal: 0 };
        room.pointers = { coral: 0, teal: 0 };
        room.holderKey = null;
        room.passId = 0;
        room.passes = 0;
        room.tempo = 0;
        room.word = null;
        room.deck = [];
        room.lastBuzz = null;
        room.lastPass = null;
        room.winner = null;
        room.winners = [];
        room.isOver = false;
        room.endTime = null;
        room.isPaused = false;
        people(room).forEach((p) => {
            p.described = 0;
            p.skipped = 0;
            p.caught = 0;
            p.guessed = 0;
            p.points = 0;
        });
    };

    const handLeaderOn = (room) => {
        const next = here(room).sort(byJoinOrder)[0];
        room.hostId = next ? next.id : null;
        Object.values(room.players).forEach((p) => { p.isPlayerHost = !!next && p.id === next.id; });
    };

    const playerLeftRoom = (socketId, roomCode) => {
        const room = activeHotMicRooms[roomCode];
        const player = room?.players[socketId];
        if (!room || !player) return;

        player.isConnected = false;
        console.log(`[Hot Mic] ${player.name} left room ${roomCode}`);

        if (Object.values(room.players).every((p) => !p.isConnected)) {
            room.destroyTimer = setTimeout(() => {
                console.log(`[Hot Mic] Destroying abandoned room ${roomCode}`);
                clearTimer(room);
                clearTimeout(room.potatoTimer);
                delete activeHotMicRooms[roomCode];
            }, 5 * 60 * 1000);
        }

        if (socketId === room.hostId) handLeaderOn(room);

        // In the lobby, someone who leaves is gone for good
        if (room.gameState === 'lobby' && !player.isCaster) delete room.players[socketId];

        // The holder dropped out mid-round: the mic moves on (no point for anyone), so the round keeps going
        if (!player.isCaster && room.gameState === 'live' && room.holderKey === player.key && !room.isPaused) {
            passMic(roomCode, room, 'away');
            return;
        }
        broadcast(roomCode);
    };

    const closeRoom = (roomCode, message) => {
        const room = activeHotMicRooms[roomCode];
        if (!room) return;
        clearTimer(room);
        clearTimeout(room.potatoTimer);
        if (room.destroyTimer) clearTimeout(room.destroyTimer);
        console.log(`[Hot Mic] Room ${roomCode} closed: ${message}`);
        HNS.to(roomCode).emit('room_closed', { roomCode, message });
        HNS.in(roomCode).socketsLeave(roomCode);
        delete activeHotMicRooms[roomCode];
    };

    const resetForNewGame = (roomCode) => {
        const room = activeHotMicRooms[roomCode];
        if (!room) return;
        Object.keys(room.players).forEach((id) => {
            const p = room.players[id];
            if (!p.isCaster && !p.isConnected) delete room.players[id];
        });
        handLeaderOn(room);
        room.gameId = randomUUID();
        clearTimeout(room.potatoTimer);
        room.potato = newPotato();
        newGame(room);
        room.gameState = 'lobby';
        console.log(`[Hot Mic] Room ${roomCode}: playing again.`);
        broadcast(roomCode);
    };

    const leaveOtherRooms = (socket, exceptCode) => {
        Object.keys(activeHotMicRooms).forEach((code) => {
            if (code === exceptCode) return;
            const player = activeHotMicRooms[code].players[socket.id];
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
    // The holder, acting on this pass (a tap meant for the last phrase is ignored)
    const holderOf = (room, socket, passId) => {
        const player = room?.players[socket.id];
        if (!room || room.gameState !== 'live' || room.isPaused || !player || player.isCaster) return null;
        if (player.key !== room.holderKey || Number(passId) !== room.passId) return null;
        return player;
    };

    startRoomJanitor({
        label: 'Hot Mic',
        namespace: HNS,
        rooms: activeHotMicRooms,
        isFinished: (room) => room.gameState === 'final',
        closeRoom,
    });

    HNS.on('connection', (socket) => {

        socket.use(([event, data], next) => {
            if (HELD_WHILE_PAUSED.has(event) && activeHotMicRooms[data?.roomCode]?.isPaused) return;
            next();
        });

        // ---------- Event: Making a room (the TV, or the leader's phone on just phones) ----------
        socket.on('createRoom', guardCreateRoom((data) => (data.mode === 'phones' ? 'hotmicphones' : 'hotmic'), socket, (data) => {
            leaveOtherRooms(socket);
            const mode = data.mode === 'phones' ? 'phones' : 'tv';
            const roomCode = makeRoomCode();
            const room = {
                roomCode,
                mode,
                gameType: isGameType(data.gameType) ? data.gameType : DEFAULT_GAME_TYPE,
                gameId: randomUUID(),
                gameState: 'lobby',
                target: isTarget(data.target) ? Number(data.target) : DEFAULT_TARGET,
                roundLength: isRoundLength(data.roundLength) ? data.roundLength : DEFAULT_ROUND_LENGTH,
                category: isCategory(data.category) ? data.category : DEFAULT_CATEGORY,
                hostId: null,
                timerId: null,
                potato: newPotato(),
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
            activeHotMicRooms[roomCode] = room;
            console.log(`[Hot Mic] Room ${roomCode} made (${mode === 'tv' ? 'on a TV' : 'just phones'}, ${room.gameType}, ${isTeamGame(room.gameType) ? 'to' : 'rounds:'} ${room.target}, ${room.roundLength}, ${room.category}).`);
            socket.emit('roomCreated', { roomCode });
        }));

        // ---------- 🎤 Event: The lobby game ----------
        // The holder tossed the mic to a friend. The reply says whether it counted (it may have just squealed).
        socket.on('potato_pass', ({ roomCode, toId, potatoId } = {}, reply) => {
            const answer = typeof reply === 'function' ? reply : () => {};
            const room = activeHotMicRooms[roomCode];
            const passed = room ? potatoPass(room, socket.id, toId, potatoId) : null;
            answer({ ok: !!passed });
            if (passed) broadcast(roomCode);
        });

        // ---------- Event: Joining (phones, and the TV after a refresh) ----------
        socket.on('joinRoom', ({ roomCode, playerName, playerId, avatar } = {}) => {
            const cleanAvatar = typeof avatar === 'string' && /^[a-z0-9-]{1,24}$/.test(avatar) ? avatar : null;
            if (!roomCode) return;
            const code = String(roomCode).trim().toUpperCase();
            const room = activeHotMicRooms[code];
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
                const isFirstPlayer = !here(room).length;
                player = {
                    playerId,
                    key: randomUUID().slice(0, 8),
                    avatar: cleanAvatar,
                    id: socket.id,
                    name: requestedName,
                    team: isTeamGame(room.gameType) ? teamForNewPlayer(people(room)) : null,
                    isCaster: false,
                    isPlayerHost: false,
                    isConnected: true,
                    joinOrder: room.playerCount,
                    described: 0,
                    skipped: 0,
                    caught: 0,
                };
                room.players[socket.id] = player;
                room.playerCount += 1;
                if (isFirstPlayer) handLeaderOn(room);
            }

            broadcast(code);
            // Back on the holder's phone: the phrase again
            if (!player.isCaster && room.gameState === 'live' && room.holderKey === player.key) sendWord(room);
        });

        // ---------- Teams, in the lobby: switch your own, or the leader mixes them all up ----------
        socket.on('switch_team', ({ roomCode } = {}) => {
            const room = activeHotMicRooms[roomCode];
            const player = room?.players[socket.id];
            if (!room || room.gameState !== 'lobby' || !player || player.isCaster || !isTeamGame(room.gameType)) return;
            player.team = otherTeam(player.team);
            broadcast(roomCode);
        });
        socket.on('shuffle_teams', ({ roomCode } = {}) => {
            const room = activeHotMicRooms[roomCode];
            if (!room || room.gameState !== 'lobby' || !canControl(room, socket) || !isTeamGame(room.gameType)) return;
            const teams = shuffleTeams(people(room));
            people(room).forEach((p) => { if (teams[p.key]) p.team = teams[p.key]; });
            broadcast(roomCode);
        });

        // ---------- Event: The room leader starts the game (lobby -> rules) ----------
        socket.on('startGame', ({ roomCode } = {}) => {
            const room = activeHotMicRooms[roomCode];
            if (!room || room.gameState !== 'lobby' || !canControl(room, socket)) return;
            if (!canStart(people(room), room.gameType)) {
                return socket.emit('joinError', isTeamGame(room.gameType) ? 'Each team needs at least 2 players.' : `Hot Mic needs at least ${MIN_SOLO_PLAYERS} players.`);
            }
            newGame(room);
            room.gameState = 'rules';
            room.endTime = Date.now() + RULES_TIME[room.mode];
            broadcast(roomCode);
            schedule(roomCode, room, inState(room, 'rules'), RULES_TIME[room.mode], () => startRound(roomCode));
        });

        // ---------- Event: Rules are done (rules -> round 1) ----------
        socket.on('startRounds', ({ roomCode } = {}) => {
            const room = activeHotMicRooms[roomCode];
            if (!room || room.gameState !== 'rules' || !canControl(room, socket)) return;
            startRound(roomCode);
        });

        // ---------- 🎤 Somebody guessed it: pass the mic ----------
        // In the points game the holder says who guessed it (`guesserKey`): +200 to them, +100 to the holder.
        socket.on('got_it', ({ roomCode, passId, guesserKey } = {}) => {
            const room = activeHotMicRooms[roomCode];
            const player = holderOf(room, socket, passId);
            if (!player) return;
            let guesser = null;
            if (room.gameType === 'points') {
                guesser = byKey(room, guesserKey);
                if (!guesser || !guesser.isConnected || guesser.key === player.key) return;
                guesser.points = (guesser.points || 0) + POINTS.guess;
                guesser.guessed = (guesser.guessed || 0) + 1;
                player.points = (player.points || 0) + POINTS.describe;
            }
            player.described = (player.described || 0) + 1;
            passMic(roomCode, room, 'got', guesser?.key || null);
        });

        // ---------- A phrase the holder can't do: another one (the clock keeps running) ----------
        socket.on('skip', ({ roomCode, passId } = {}) => {
            const room = activeHotMicRooms[roomCode];
            const player = holderOf(room, socket, passId);
            if (!player) return;
            player.skipped = (player.skipped || 0) + 1;
            room.passId += 1;
            newWord(room);
            broadcast(roomCode);
            sendWord(room);
        });

        // ---------- The leader (or the TV) moves on from the buzz ----------
        socket.on('next_round', ({ roomCode } = {}) => {
            const room = activeHotMicRooms[roomCode];
            if (!room || room.gameState !== 'buzz' || !canControl(room, socket)) return;
            afterBuzz(roomCode);
        });

        // ---------- ⏸️ Event: Pause (or un-pause) a running game ----------
        socket.on('set_paused', ({ roomCode, paused } = {}) => {
            const room = activeHotMicRooms[roomCode];
            if (!room || !canRun(room, socket)) return;
            if (!['intro', 'live', 'buzz'].includes(room.gameState)) return;
            if (paused) pauseRoom(room); else resumeRoom(room);
            console.log(`[Hot Mic] Room ${roomCode}: ${room.isPaused ? 'paused' : 'back on'}.`);
            broadcast(roomCode);
            // The holder dropped out during the break: the mic moves on now
            if (!room.isPaused && room.gameState === 'live' && !byKey(room, room.holderKey)?.isConnected) passMic(roomCode, room, 'away');
        });

        // ---------- Event: Another game with the same players ----------
        socket.on('playAgain', ({ roomCode } = {}) => {
            const room = activeHotMicRooms[roomCode];
            if (!room || !canRun(room, socket) || room.gameState !== 'final') return;
            resetForNewGame(roomCode);
        });

        // ---------- Event: Done for the night ----------
        socket.on('endGame', ({ roomCode } = {}) => {
            const room = activeHotMicRooms[roomCode];
            if (!room || !canRun(room, socket)) return;
            socket.leave(roomCode);
            closeRoom(roomCode, 'Thanks for playing! The host ended the game.');
        });

        socket.on('leaveRoom', ({ roomCode } = {}) => {
            const code = String(roomCode || '').trim().toUpperCase();
            if (!activeHotMicRooms[code]?.players[socket.id]) return;
            socket.leave(code);
            playerLeftRoom(socket.id, code);
        });

        socket.on('disconnect', () => {
            Object.keys(activeHotMicRooms)
                .filter((code) => activeHotMicRooms[code].players[socket.id])
                .forEach((code) => playerLeftRoom(socket.id, code));
        });
    });
}
