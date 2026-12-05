// 🎤 Hot Potato Mic: the game the phones play in Hot Mic's lobby while everyone joins. A buzzing microphone lands
// on one player's phone; they tap a friend to toss it on. It squeals at a moment nobody knows, and whoever's
// holding it then is caught: everyone else scores a point. Unlike the other lobby games, the server runs this
// one, because everyone has to agree who has the mic. The room keeps `room.potato`; its scores and who's holding
// the mic go to every screen, but never when it'll squeal. It's reset for each new game.

export const FUSE_MIN_MS = 7000;       // how long a round lasts: somewhere between these, picked at random
export const FUSE_MAX_MS = 16000;
export const REST_MS = 3500;           // after a squeal, before the next mic
export const FIRST_ROUND_MS = 2500;    // once there are two players, before the very first mic
export const MIN_HOLD_MS = 250;        // a mic that's only just arrived can't go straight back out

export const newPotato = () => ({
    scores: Object.create(null),       // player name (unique in a room) -> { name, avatar, safe, squeals, passes }
    holderId: null,                    // socket id of whoever has the mic, or null between rounds
    potatoId: 0,                       // goes up every time the mic moves, so a tap meant for an old mic is ignored
    heldSince: 0,
    fuseAt: 0,                         // when it squeals: never sent to the screens
    restUntil: 0,
    rounds: 0,
    lastCaughtName: null,              // they start the next round
});

const scoreFor = (potato, player) => {
    const score = potato.scores[player.name] || (potato.scores[player.name] = { name: player.name, avatar: player.avatar, safe: 0, squeals: 0, passes: 0 });
    score.avatar = player.avatar;
    return score;
};

const isPlaying = (player) => !!player && !player.isCaster && player.isConnected !== false;
const playing = (room) => Object.values(room.players).filter(isPlaying);
const pick = (list, rand) => list[Math.min(list.length - 1, Math.floor(rand() * list.length))];

/**
 * Moves the game along: starts a round, squeals, or moves the mic on from someone who's left. Call it after
 * anything changes in the room and when `wakeAt` comes. Returns { changed, popped, wakeAt }: `popped` is who got
 * caught ({ id, name, avatar }), and `wakeAt` is when to call it again (none if there's nothing to wait for).
 */
export function potatoStep(room, now = Date.now(), rand = Math.random) {
    const potato = room.potato;
    if (!potato) return { changed: false };
    const here = room.gameState === 'lobby' ? playing(room) : [];

    // Hot potato needs two: with fewer (or once the real game starts) the mic is put away
    if (here.length < 2) {
        const changed = potato.holderId !== null;
        potato.holderId = null;
        return { changed };
    }

    let changed = false;
    if (potato.holderId && !here.some((p) => p.id === potato.holderId)) {
        // The holder left: the mic jumps to someone else, still ticking
        potato.holderId = pick(here, rand).id;
        potato.heldSince = now;
        potato.potatoId += 1;
        changed = true;
    }

    if (potato.holderId) {
        if (now < potato.fuseAt) return { changed, wakeAt: potato.fuseAt };
        // SQUEAL! Whoever's holding it is caught, and everyone else scores
        const holder = room.players[potato.holderId];
        scoreFor(potato, holder).squeals += 1;
        here.forEach((p) => { if (p.id !== holder.id) scoreFor(potato, p).safe += 1; });
        potato.lastCaughtName = holder.name;
        potato.holderId = null;
        potato.potatoId += 1;
        potato.restUntil = now + REST_MS;
        return { changed: true, popped: { id: holder.id, name: holder.name, avatar: holder.avatar || null }, wakeAt: potato.restUntil };
    }

    if (potato.rounds === 0 && potato.restUntil === 0) potato.restUntil = now + FIRST_ROUND_MS;   // a moment to get ready
    if (now < potato.restUntil) return { changed, wakeAt: potato.restUntil };

    // A new round: whoever got caught last starts with the mic
    const starter = here.find((p) => p.name === potato.lastCaughtName) || pick(here, rand);
    potato.holderId = starter.id;
    potato.heldSince = now;
    potato.potatoId += 1;
    potato.rounds += 1;
    potato.fuseAt = now + FUSE_MIN_MS + rand() * (FUSE_MAX_MS - FUSE_MIN_MS);
    return { changed: true, wakeAt: potato.fuseAt };
}

/**
 * `fromId` tossed mic `potatoId` to `toId`. Returns { from, to }, or null if it doesn't count: they don't have
 * that mic, it's already squealing, it only just arrived, or `toId` isn't someone playing.
 */
export function potatoPass(room, fromId, toId, potatoId, now = Date.now()) {
    const potato = room.potato;
    if (!potato || room.gameState !== 'lobby' || !potato.holderId) return null;
    if (fromId !== potato.holderId || Number(potatoId) !== potato.potatoId || fromId === toId) return null;
    const from = room.players[fromId];
    const to = room.players[toId];
    if (!isPlaying(from) || !isPlaying(to)) return null;
    if (now >= potato.fuseAt || now - potato.heldSince < MIN_HOLD_MS) return null;

    potato.holderId = toId;
    potato.heldSince = now;
    potato.potatoId += 1;
    scoreFor(potato, from).passes += 1;
    return { from, to };
}

/** What the screens may see: the scores and who has the mic, never when it'll squeal */
export const potatoView = (potato, now = Date.now()) => (potato ? {
    scores: potato.scores,
    holderId: potato.holderId,
    potatoId: potato.potatoId,
    resting: !potato.holderId && now < potato.restUntil,
} : null);
