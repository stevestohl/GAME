// 🤖 Bots: computer players, for every game but Word Weave and Hot Mic (Spades has its own, in spadesRules.js).
//
// The room leader adds them in the lobby ('add_bot') and can take them out again ('remove_bot'). A bot sits in
// room.players like a person, with `isBot: true` and an id that starts with "bot-" (no phone has one), so the game's
// own code scores it, shows it and counts it when it checks whether everyone's done. The server plays its turns,
// a moment after a person would, and a bot never holds a round up: it always moves well inside the clock.
//
// Bots are never the room leader, never count when the server checks whether a room is empty, and never go into the
// saved stats (trivia answers, Couch Cast rounds). safety.js leaves them out of reports and removals too.
//
// Each game's moves are worked out in its own plain module, with tests: tictactoeBot.js, triviaBot.js,
// dicecastRules.js (botHolds, botBox), townBot.js, couchcastBot.js, listBot.js, fakeoutRules.js (botFake, botPick),
// mixupBot.js. This file is just the bits they share: names, faces and the bots' clocks.

import { randomUUID } from 'crypto';

export const MAX_BOTS = 6;   // per room (a game with a lower player limit stops sooner)

export const BOT_NAMES = ['Sprocket', 'Widget', 'Gizmo', 'Bolt', 'Pixel', 'Rivet', 'Dynamo', 'Nugget', 'Tinker', 'Ziggy', 'Bleep', 'Gadget'];
// Faces from src/avatars.jsx (and its partyAvatars/moreAvatars): the robot first, then ones people pick less often
export const BOT_AVATARS = ['robot', 'alien', 'monkey', 'otter', 'penguin', 'llama', 'sloth', 'frog-king', 't-rex', 'rubber-duck',
    'pet-rock', 'pickle', 'octopus', 'dolphin', 'unicorn', 'sasquatch'];

export const isBotId = (id) => typeof id === 'string' && id.startsWith('bot-');

const nameKey = (name) => String(name || '').trim().toLowerCase();

/** The first bot name nobody in the room has (people's names included) */
export const pickBotName = (takenNames = []) => {
    const taken = new Set(takenNames.map(nameKey));
    const free = BOT_NAMES.find((name) => !taken.has(nameKey(name)));
    if (free) return free;
    for (let n = 2; ; n++) if (!taken.has(`bot ${n}`)) return `Bot ${n}`;
};

/** A face nobody in the room is wearing, if there's one left; the robot goes first */
export const pickBotAvatar = (takenAvatars = [], rng = Math.random) => {
    const taken = new Set(takenAvatars.filter(Boolean));
    if (!taken.has('robot')) return 'robot';
    const free = BOT_AVATARS.filter((id) => !taken.has(id));
    const pool = free.length ? free : BOT_AVATARS;
    return pool[Math.floor(rng() * pool.length)];
};

/**
 * A new bot for a room, shaped like the room's players: pass the game's own fields in `fields`
 * (score, card, cash...). `players` is the room's players (an object or a list) for the name and face.
 */
export const newBot = (players, fields = {}) => {
    const list = Array.isArray(players) ? players : Object.values(players || {});
    const people = list.filter((p) => p && !p.isCaster);
    return {
        id: `bot-${randomUUID().slice(0, 8)}`,
        key: randomUUID().slice(0, 8),
        playerId: null,
        name: pickBotName(people.map((p) => p.name)),
        avatar: pickBotAvatar(people.map((p) => p.avatar)),
        isBot: true,
        isCaster: false,
        isPlayerHost: false,
        isConnected: true,
        ...fields,
    };
};

/** The bots in a room (players as an object or a list) */
export const botsIn = (players) => (Array.isArray(players) ? players : Object.values(players || {})).filter((p) => p?.isBot);
/** Room players who are people: not the TV, not a bot */
export const peopleIn = (players) => (Array.isArray(players) ? players : Object.values(players || {})).filter((p) => p && !p.isCaster && !p.isBot);

/** A number of milliseconds between `min` and `max` */
export const between = (min, max, rng = Math.random) => Math.round(min + (max - min) * rng());

// ---------- The bots' clocks ----------
// Each room has one game clock (room.timerId); the bots keep their own, beside the room rather than on it (some games
// send the whole room object to the phones). A bot's move that comes due while the game is paused waits until it's back
// on. The move itself always checks the game is still where it was (the same state and round) before it does anything.

const clocks = new WeakMap();   // room -> Set of timeouts

export function botLater(room, ms, move) {
    if (!room) return;
    if (!clocks.has(room)) clocks.set(room, new Set());
    const timers = clocks.get(room);
    const timer = setTimeout(() => {
        timers.delete(timer);
        if (room.isPaused) {
            botLater(room, 1000, move);
            return;
        }
        try {
            move();
        } catch (err) {
            console.error('[Bots] A bot move went wrong:', err);
        }
    }, Math.max(0, ms));
    timer.unref?.();
    timers.add(timer);
}

/** Stop every bot move waiting in a room (the room closed, or a new game) */
export function clearBotTimers(room) {
    const timers = room && clocks.get(room);
    if (!timers) return;
    timers.forEach((t) => clearTimeout(t));
    timers.clear();
}

/** A random item from a list (undefined for an empty one) */
export const pickOne = (list, rng = Math.random) => (list && list.length ? list[Math.floor(rng() * list.length)] : undefined);

/** A shuffled copy */
export const shuffled = (list, rng = Math.random) => {
    const out = [...(list || [])];
    for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
};

// ---------- The lobby: adding and removing bots ----------
/**
 * 'add_bot' and 'remove_bot' for one game's sockets. The room leader (or the TV) adds bots in the lobby, up to MAX_BOTS
 * and the game's own player limit, and can take any of them out again before the game starts.
 *   rooms:       the game's rooms (code -> room), with room.players as socket id -> player
 *   canControl:  (room, socket) => may this device run the lobby?
 *   inLobby:     room => true while players can still be added (default: room.gameState === 'lobby')
 *   maxPlayers:  room => the game's player limit (people and bots), if it has one
 *   fields:      room => the game's own player fields for a new bot (score: 0, card: {}...)
 *   changed:     (roomCode, room) => send the room to every screen
 */
export function handleBotLobby(socket, { rooms, canControl, inLobby = (room) => room.gameState === 'lobby', maxPlayers, fields = () => ({}), changed }) {
    const lobbyRoom = (roomCode) => {
        const code = String(roomCode || '').trim().toUpperCase();
        const room = rooms[code];
        if (!room || !inLobby(room) || !canControl(room, socket)) return [code, null];
        return [code, room];
    };

    socket.on('add_bot', ({ roomCode } = {}) => {
        const [code, room] = lobbyRoom(roomCode);
        if (!room) return;
        const players = Object.values(room.players).filter((p) => !p.isCaster && p.isConnected !== false);
        const limit = maxPlayers?.(room);
        if (botsIn(room.players).length >= MAX_BOTS || (limit && players.length >= limit)) {
            // Its own event: some phones take a 'joinError' to mean they couldn't get in (their button is greyed out anyway)
            socket.emit('bot_error', limit && players.length >= limit ? `The room is full (${limit} players).` : `That's the most bots a room can have (${MAX_BOTS}).`);
            return;
        }
        const bot = newBot(room.players, { joinOrder: room.playerCount ?? players.length, ...fields(room) });
        if (typeof room.playerCount === 'number') room.playerCount += 1;
        room.players[bot.id] = bot;
        console.log(`[Bots] Room ${code}: ${bot.name} joined.`);
        changed(code, room);
    });

    socket.on('remove_bot', ({ roomCode, botId } = {}) => {
        const [code, room] = lobbyRoom(roomCode);
        if (!room || !room.players[botId]?.isBot) return;
        console.log(`[Bots] Room ${code}: ${room.players[botId].name} left.`);
        delete room.players[botId];
        changed(code, room);
    });
}

/** Every person in the room has gone (bots don't count): time to tidy the room away */
export const nobodyLeft = (players) => (Array.isArray(players) ? players : Object.values(players || {}))
    .filter((p) => p && !p.isBot)
    .every((p) => !p.isConnected);
