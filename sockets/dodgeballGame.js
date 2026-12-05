// 🏐 Dodgeball: the game the phones play in 3 Ring Circus's lobby while everyone joins. Your friends stand along
// the top of your court; tap one to throw at them, and the ball leaves your phone and comes flying down theirs,
// where they slide to dodge it. The thrower's phone asks for a throw, the server passes it to the target's phone,
// and the target's phone (the only one that knows where they are) says whether it hit. The room keeps
// `room.dodge` (its scores go to every screen); it's reset for each new game.

export const MIN_THROW_GAP_MS = 600;   // the phones reload in 900ms: anything quicker isn't a real throw
export const MAX_INCOMING = 3;         // balls on their way to one player at once; more and they're "busy"
export const FLIGHT_TIMEOUT_MS = 8000; // a ball nobody reported on (the phone went to sleep, say) is forgotten

const lastThrowAt = new Map();         // thrower's socket id -> when their last throw counted
let nextThrow = 1;

export const newDodge = () => ({
    scores: Object.create(null),       // player name (unique in a room) -> { name, avatar, hits, dodges, timesHit, throws }
    flying: Object.create(null),       // throw id -> { throwerId, throwerName, targetId, at }: not sent to the screens
});

const scoreFor = (dodge, player) => {
    const score = dodge.scores[player.name] || (dodge.scores[player.name] = { name: player.name, avatar: player.avatar, hits: 0, dodges: 0, timesHit: 0, throws: 0 });
    score.avatar = player.avatar;
    return score;
};

const isPlaying = (player) => !!player && !player.isCaster && player.isConnected !== false;

const forgetOldThrows = (dodge, now) => {
    Object.entries(dodge.flying).forEach(([id, ball]) => {
        if (now - ball.at > FLIGHT_TIMEOUT_MS) delete dodge.flying[id];
    });
};

/**
 * `throwerId` threw at `targetId`. Returns { throwId, target, power } to pass along to the target's phone,
 * { busy: true, target } if they already have MAX_INCOMING balls coming, or null if it doesn't count.
 * `power` is the thrower's hits so far: good throwers throw faster balls.
 */
export function dodgeThrow(room, throwerId, targetId, now = Date.now()) {
    const thrower = room.players[throwerId];
    const target = room.players[targetId];
    if (room.gameState !== 'lobby' || !room.dodge) return null;
    if (!isPlaying(thrower) || !isPlaying(target) || throwerId === targetId) return null;
    if (now - (lastThrowAt.get(throwerId) || 0) < MIN_THROW_GAP_MS) return null;

    forgetOldThrows(room.dodge, now);
    const coming = Object.values(room.dodge.flying).filter((ball) => ball.targetId === targetId).length;
    if (coming >= MAX_INCOMING) return { busy: true, target };

    lastThrowAt.set(throwerId, now);
    const throwId = `b${nextThrow++}`;
    room.dodge.flying[throwId] = { throwerId, throwerName: thrower.name, targetId, at: now };
    const score = scoreFor(room.dodge, thrower);
    score.throws += 1;
    return { throwId, target, power: score.hits };
}

/**
 * The target's phone says how throw `throwId` went: `hit` it or they dodged it. Returns
 * { thrower, target, hit } (thrower is null if they've left), or null if it doesn't count.
 */
export function dodgeResult(room, targetId, throwId, hit, now = Date.now()) {
    if (!room.dodge || typeof throwId !== 'string') return null;
    const ball = room.dodge.flying[throwId];
    if (!ball || ball.targetId !== targetId) return null;
    delete room.dodge.flying[throwId];
    if (room.gameState !== 'lobby' || now - ball.at > FLIGHT_TIMEOUT_MS) return null;   // a sleeping phone's late news doesn't count

    const target = room.players[targetId];
    if (!target || target.isCaster) return null;
    // Scores go by name, so a thrower who refreshed (and got a new socket) still gets the hit
    const thrower = room.players[ball.throwerId] || Object.values(room.players).find((p) => p.name === ball.throwerName && !p.isCaster) || null;

    if (hit) {
        if (thrower) scoreFor(room.dodge, thrower).hits += 1;
        else if (room.dodge.scores[ball.throwerName]) room.dodge.scores[ball.throwerName].hits += 1;
        scoreFor(room.dodge, target).timesHit += 1;
    } else {
        scoreFor(room.dodge, target).dodges += 1;
    }
    return { thrower, target, hit: !!hit };
}

export function dodgePlayerGone(socketId) {
    lastThrowAt.delete(socketId);
}
