// 🎲 Copycat: the game the phones play in Dice Cast's lobby while everyone joins. Four dice to tap. Make a pattern of
// three taps and send it to a friend: they watch it, copy it, add one more tap, and send it on to anyone. Copy a
// chain right and you score a point for every tap in it, so chains are worth more the longer they last. One wrong
// tap and the chain breaks. The server holds the chains, so every phone agrees who has which, and checks each copy.
// The room keeps `room.copycat`; its scores and chains go to every screen. It's reset for each new game.

export const PADS = 4;
export const START_LENGTH = 3;
export const MAX_LENGTH = 40;
export const INBOX_MAX = 3;            // chains waiting for one player at most: you can't send to someone who's full
export const ANSWER_MS = 45000;        // a chain left this long at the front of someone's queue fizzles out
export const MIN_START_GAP_MS = 1500;  // between two new chains from one player

export const newCopycat = () => ({
    scores: Object.create(null),       // player name (unique in a room) -> { name, avatar, points, copies, longest, breaks }
    chains: [],                        // { id, steps, holderId, fromName, status: 'watch' | 'add', queuedAt, frontSince }
    chainId: 0,
    news: null,                        // the last chain to break or fizzle: { id, kind: 'broke' | 'fizzled', name, length }
    newsId: 0,
    lastStartAt: Object.create(null),  // socket id -> when they last started a chain
});

const scoreFor = (copycat, player) => {
    const score = copycat.scores[player.name] || (copycat.scores[player.name] = { name: player.name, avatar: player.avatar, points: 0, copies: 0, longest: 0, breaks: 0 });
    score.avatar = player.avatar;
    return score;
};

const isPlaying = (player) => !!player && !player.isCaster && player.isConnected !== false;
const isPad = (n) => Number.isInteger(n) && n >= 0 && n < PADS;

/** The chains waiting for `playerId`, the one to do now first */
export const queueOf = (copycat, playerId) => copycat.chains
    .filter((chain) => chain.holderId === playerId)
    .sort((a, b) => a.queuedAt - b.queuedAt || a.id - b.id);

const endChain = (copycat, chain, kind, name) => {
    copycat.chains = copycat.chains.filter((c) => c !== chain);
    copycat.newsId += 1;
    copycat.news = { id: copycat.newsId, kind, name, length: chain.steps.length };
};

/**
 * Tidies up: chains held by someone who's gone are dropped, a chain left too long fizzles, and the chain at the front of
 * each queue starts its clock. Call it after anything changes and when `wakeAt` comes. Returns { changed, wakeAt }.
 */
export function copycatStep(room, now = Date.now()) {
    const copycat = room.copycat;
    if (!copycat) return { changed: false };
    let changed = false;

    if (room.gameState !== 'lobby') {
        changed = copycat.chains.length > 0;
        copycat.chains = [];
        return { changed };
    }

    copycat.chains.filter((chain) => !isPlaying(room.players[chain.holderId])).forEach((chain) => {
        copycat.chains = copycat.chains.filter((c) => c !== chain);
        changed = true;
    });

    let wakeAt;
    const holders = [...new Set(copycat.chains.map((chain) => chain.holderId))];
    holders.forEach((id) => {
        const front = queueOf(copycat, id)[0];
        if (!front.frontSince) front.frontSince = now;
        if (now - front.frontSince >= ANSWER_MS) {
            endChain(copycat, front, 'fizzled', room.players[id].name);
            changed = true;
            const next = queueOf(copycat, id)[0];
            if (next) next.frontSince = now;
        }
        const due = queueOf(copycat, id)[0];
        if (due) wakeAt = Math.min(wakeAt ?? Infinity, due.frontSince + ANSWER_MS);
    });
    return { changed, wakeAt };
}

const canTake = (copycat, room, toId, fromId) => toId !== fromId && isPlaying(room.players[toId]) && queueOf(copycat, toId).length < INBOX_MAX;

/**
 * `fromId` made a new chain, `steps`, for `toId`. You can only start one with nothing waiting for you yourself.
 * Returns { ok: true, chain } or { ok: false, reason } ('full': their queue is full; 'busy': copy yours first).
 */
export function copycatStart(room, fromId, toId, steps, now = Date.now()) {
    const copycat = room.copycat;
    const from = room.players[fromId];
    if (!copycat || room.gameState !== 'lobby' || !isPlaying(from)) return { ok: false, reason: 'closed' };
    if (!Array.isArray(steps) || steps.length !== START_LENGTH || !steps.every(isPad)) return { ok: false, reason: 'bad' };
    if (queueOf(copycat, fromId).length) return { ok: false, reason: 'busy' };
    const lastStart = copycat.lastStartAt[fromId];
    if (lastStart !== undefined && now - lastStart < MIN_START_GAP_MS) return { ok: false, reason: 'busy' };
    if (!canTake(copycat, room, toId, fromId)) return { ok: false, reason: 'full' };

    copycat.lastStartAt[fromId] = now;
    copycat.chainId += 1;
    const chain = { id: copycat.chainId, steps: [...steps], holderId: toId, fromName: from.name, status: 'watch', queuedAt: now, frontSince: 0 };
    copycat.chains.push(chain);
    return { ok: true, chain };
}

/**
 * `playerId` copied chain `chainId` with `taps`. Only the chain at the front of their queue, and only before they've
 * added to it. Returns { ok: true, points } if it's right, { ok: false, broken: true } if a tap was wrong (the chain
 * breaks), or { ok: false } if it doesn't count (not theirs, or not finished).
 */
export function copycatCopy(room, playerId, chainId, taps, now = Date.now()) {
    const copycat = room.copycat;
    const player = room.players[playerId];
    if (!copycat || room.gameState !== 'lobby' || !isPlaying(player) || !Array.isArray(taps)) return { ok: false };
    const chain = queueOf(copycat, playerId)[0];
    if (!chain || chain.id !== Number(chainId) || chain.status !== 'watch') return { ok: false };

    const { steps } = chain;
    const wrongAt = taps.slice(0, steps.length).findIndex((tap, i) => tap !== steps[i]);
    if (wrongAt >= 0) {
        scoreFor(copycat, player).breaks += 1;
        endChain(copycat, chain, 'broke', player.name);
        const next = queueOf(copycat, playerId)[0];
        if (next) next.frontSince = now;
        return { ok: false, broken: true, length: steps.length };
    }
    if (taps.length !== steps.length) return { ok: false };

    const score = scoreFor(copycat, player);
    score.points += steps.length;
    score.copies += 1;
    score.longest = Math.max(score.longest, steps.length);
    chain.status = 'add';
    chain.frontSince = now;   // a fresh clock to add a tap and pass it on
    return { ok: true, points: steps.length };
}

/**
 * `playerId` added `step` to the chain they just copied and sent it to `toId`. Returns { ok: true, chain } or
 * { ok: false, reason } ('full': their queue is full).
 */
export function copycatSend(room, playerId, chainId, step, toId, now = Date.now()) {
    const copycat = room.copycat;
    const player = room.players[playerId];
    if (!copycat || room.gameState !== 'lobby' || !isPlaying(player)) return { ok: false, reason: 'closed' };
    const chain = queueOf(copycat, playerId)[0];
    if (!chain || chain.id !== Number(chainId) || chain.status !== 'add' || !isPad(step)) return { ok: false, reason: 'bad' };
    if (!canTake(copycat, room, toId, playerId)) return { ok: false, reason: 'full' };

    if (chain.steps.length < MAX_LENGTH) chain.steps.push(step);
    chain.holderId = toId;
    chain.fromName = player.name;
    chain.status = 'watch';
    chain.queuedAt = now;
    chain.frontSince = 0;
    const next = queueOf(copycat, playerId)[0];
    if (next) next.frontSince = now;
    return { ok: true, chain };
}

/** What the screens see: the scores, every chain and who has it, and the last one to break */
export const copycatView = (copycat) => (copycat ? {
    scores: copycat.scores,
    chains: copycat.chains.map(({ id, steps, holderId, fromName, status, queuedAt }) => ({ id, steps, holderId, fromName, status, queuedAt })),
    news: copycat.news,
} : null);
