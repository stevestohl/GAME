// 🧱 Avatar Breakout: the game the phones play in Fake Out's lobby while everyone joins. Bounce the ball off your
// paddle to break the wall at the top, where every block wears another player's face. Each phone runs its own
// wall and tells the server whose block it broke, so a slow connection never gets in the way of the paddle.
// The room keeps `room.breakout` (its scores go to every screen); it's reset for each new game.

export const MIN_BREAK_GAP_MS = 60;    // the ball can't break blocks quicker than this: anything faster isn't real

const lastBreakAt = new Map();         // breaker's socket id -> when their last block counted

export const newBreakout = () => ({
    scores: Object.create(null),       // player name (unique in a room) -> { name, avatar, broken, timesBroken }
});

const scoreFor = (breakout, player) => {
    const score = breakout.scores[player.name] || (breakout.scores[player.name] = { name: player.name, avatar: player.avatar, broken: 0, timesBroken: 0 });
    score.avatar = player.avatar;
    return score;
};

const isPlaying = (player) => !!player && !player.isCaster && player.isConnected !== false;

/** `breakerId` broke a block wearing `targetId`'s face. Returns the target, or null if it doesn't count. */
export function breakoutBreak(room, breakerId, targetId, now = Date.now()) {
    const breaker = room.players[breakerId];
    const target = room.players[targetId];
    if (room.gameState !== 'lobby' || !room.breakout) return null;
    if (!isPlaying(breaker) || !target || target.isCaster || breakerId === targetId) return null;
    if (now - (lastBreakAt.get(breakerId) || 0) < MIN_BREAK_GAP_MS) return null;
    lastBreakAt.set(breakerId, now);

    scoreFor(room.breakout, breaker).broken += 1;
    scoreFor(room.breakout, target).timesBroken += 1;
    return target;
}

export function breakoutPlayerGone(socketId) {
    lastBreakAt.delete(socketId);
}
