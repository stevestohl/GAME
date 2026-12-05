// ♠️ Spade Slap: the game the phones play in Spades' lobby while everyone joins. The server flips one card at a
// time onto every phone at once. Slap it if it's a spade (the Ace of Spades is worth three), and keep your hands
// off anything else: slapping a club, a heart or a diamond costs you a point. The fastest slap on a spade takes it.
// It's fair on a slow connection: each phone times its own slap from the moment the card showed up on *that*
// phone, and the server compares those times once every phone has had its chance. Like Hot Potato Mic, the
// server runs this one, because everyone has to see the same card. The room keeps `room.slap`; its scores and the
// card go to every screen, but never who has slapped until the card is settled. It's reset for each new game.

export const FIRST_DEAL_MS = 2500;      // once there are two players, before the very first card
export const SLAP_WINDOW_MS = 1800;     // after a card goes out, how long the phones have to send their slaps
export const RESULT_MS = 1300;          // the result stays up this long...
export const GAP_MS = [300, 1300];      // ...then a pause, picked at random, before the next card
export const MIN_REACTION_MS = 100;     // faster than anyone can see a card: not a real slap
export const SPADE_SHARE = 0.36;
export const CLUB_SHARE = 0.3;          // clubs look the most like spades, so they turn up the most of the rest
export const MAX_DRY = 4;               // never more than this many cards in a row without a spade
export const ACE_OF_SPADES = 'AS';
const RANKS = 'A23456789TJQK';

export const newSlap = () => ({
    scores: Object.create(null),        // player name (unique in a room) -> { name, avatar, points, wins, oops, bestMs }
    card: null,                         // { id, code } face up now ('AS', 'TH', ...), or null
    cardId: 0,                          // goes up with every card, so a slap meant for an old card is ignored
    dealtAt: 0,
    resolveAt: 0,
    nextAt: 0,
    slaps: new Map(),                   // socket id -> reaction time (ms) for the card face up: never sent
    result: null,                       // how the last card went: { id, code, winner: { name, avatar, ms } | null, points, oops: [names] }
    deals: 0,
    sinceSpade: 0,                      // cards in a row without a spade
});

const scoreFor = (slap, player) => {
    const score = slap.scores[player.name] || (slap.scores[player.name] = { name: player.name, avatar: player.avatar, points: 0, wins: 0, oops: 0, bestMs: 0 });
    score.avatar = player.avatar;
    return score;
};

const isPlaying = (player) => !!player && !player.isCaster && player.isConnected !== false;
const playing = (room) => Object.values(room.players).filter(isPlaying);
const pick = (list, rand) => list[Math.min(list.length - 1, Math.floor(rand() * list.length))];

/** A card to flip: spades more often than their fair share, and clubs (the look-alikes) next. `spade`: it must be one. */
export function drawCard(rand = Math.random, spade = false) {
    const roll = rand();
    let suit;
    if (spade || roll < SPADE_SHARE) suit = 'S';
    else if (roll < SPADE_SHARE + CLUB_SHARE) suit = 'C';
    else suit = roll < SPADE_SHARE + CLUB_SHARE + (1 - SPADE_SHARE - CLUB_SHARE) / 2 ? 'H' : 'D';
    return `${pick(RANKS, rand)}${suit}`;
}

export const pointsForCard = (code) => (code === ACE_OF_SPADES ? 3 : code[1] === 'S' ? 1 : 0);

// The card's settled: the fastest slap on a spade scores, and every slap on anything else costs a point
const settle = (room, slap) => {
    const { code, id } = slap.card;
    const slappers = [...slap.slaps.entries()].map(([sid, ms]) => ({ player: room.players[sid], ms })).filter((s) => isPlaying(s.player));
    const result = { id, code, winner: null, points: 0, oops: [] };
    if (code[1] === 'S') {
        // The quickest reaction wins (on a tie, whoever's slap reached the server first)
        const best = slappers.reduce((b, s) => (!b || s.ms < b.ms ? s : b), null);
        if (best) {
            const points = pointsForCard(code);
            const score = scoreFor(slap, best.player);
            score.points += points;
            score.wins += 1;
            score.bestMs = score.bestMs ? Math.min(score.bestMs, best.ms) : best.ms;
            result.winner = { name: best.player.name, avatar: best.player.avatar || null, ms: best.ms };
            result.points = points;
        }
    } else {
        slappers.forEach(({ player }) => {
            const score = scoreFor(slap, player);
            score.points = Math.max(0, score.points - 1);
            score.oops += 1;
            result.oops.push(player.name);
        });
    }
    slap.result = result;
    slap.slaps.clear();
    return result;
};

/**
 * Moves the game along: flips the next card, or settles the one face up. Call it after anything changes in the
 * room and when `wakeAt` comes. Returns { changed, settled, wakeAt }: `settled` is how the card went (as in
 * `result`), and `wakeAt` is when to call it again (none if there's nothing to wait for).
 */
export function slapStep(room, now = Date.now(), rand = Math.random) {
    const slap = room.slap;
    if (!slap) return { changed: false };
    const here = room.gameState === 'lobby' ? playing(room) : [];

    // Slapping needs two: with fewer (or once the real game starts) the cards are put away
    if (here.length < 2) {
        const changed = slap.card !== null || slap.result !== null;
        slap.card = null;
        slap.result = null;
        slap.slaps.clear();
        slap.nextAt = 0;
        return { changed };
    }

    if (slap.card && !slap.result) {
        // Settled when the time's up, or as soon as everyone has slapped
        const everyoneIn = here.every((p) => slap.slaps.has(p.id));
        if (now < slap.resolveAt && !everyoneIn) return { changed: false, wakeAt: slap.resolveAt };
        const settled = settle(room, slap);
        slap.nextAt = now + RESULT_MS + GAP_MS[0] + rand() * (GAP_MS[1] - GAP_MS[0]);
        return { changed: true, settled, wakeAt: slap.nextAt };
    }

    if (!slap.nextAt) slap.nextAt = now + FIRST_DEAL_MS;   // a moment to get ready
    if (now < slap.nextAt) return { changed: false, wakeAt: slap.nextAt };

    // The next card goes out to every phone at once
    slap.cardId += 1;
    slap.deals += 1;
    slap.card = { id: slap.cardId, code: drawCard(rand, slap.sinceSpade >= MAX_DRY) };
    slap.sinceSpade = slap.card.code[1] === 'S' ? 0 : slap.sinceSpade + 1;
    slap.result = null;
    slap.slaps.clear();
    slap.dealtAt = now;
    slap.resolveAt = now + SLAP_WINDOW_MS;
    return { changed: true, wakeAt: slap.resolveAt };
}

/**
 * `playerId` slapped card `cardId`, `ms` after it showed up on their phone. Returns true if the slap counts: the
 * card is still face up, they haven't slapped it already, and the time is one a person could manage.
 */
export function slapHit(room, playerId, cardId, ms, now = Date.now()) {
    const slap = room.slap;
    if (!slap || room.gameState !== 'lobby' || !slap.card || slap.result) return false;
    if (Number(cardId) !== slap.card.id || now >= slap.resolveAt) return false;
    if (!isPlaying(room.players[playerId]) || slap.slaps.has(playerId)) return false;
    const reaction = Number(ms);
    if (!Number.isFinite(reaction) || reaction < MIN_REACTION_MS || reaction > SLAP_WINDOW_MS) return false;
    if (reaction > now - slap.dealtAt + 50) return false;   // longer than the card's been out: that's not right
    slap.slaps.set(playerId, Math.round(reaction));
    return true;
}

/** What the screens may see: the scores, the card, and how the last one went. Never who has slapped so far. */
export const slapView = (slap) => (slap ? {
    scores: slap.scores,
    card: slap.card ? { id: slap.card.id, code: slap.card.code } : null,
    result: slap.result,
} : null);
