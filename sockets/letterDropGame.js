// 🔤 Letter Drop: the game the phones play in Word Weave's lobby while everyone joins. Letters fall into a pile on
// your phone; swipe through letters that touch to spell a word, and they pop. Each phone runs its own pile, so the
// swiping never lags; the server checks the words against Word Weave's list and keeps the score.
// Every word you make drops a gold letter, wearing your face, onto a friend's pile. If they use it in a word, you
// both get a bonus. The room keeps `room.drop` (its scores go to every screen); it's reset for each new game.

import { cleanWord, isWord, isBlocked, pointsFor, MIN_LENGTH } from './wordweaveRules.js';

export const MAX_LENGTH = 12;           // the longest word a pile can hold
export const MIN_WORD_GAP_MS = 250;     // faster than anyone can trace two words: ignore it
export const GIFT_BONUS = 2;            // for each of you, when a friend uses your gold letter
export const MAX_GIFTS_HELD = 6;        // a phone keeps this many unused gold letters; older ones lapse
const GIFT_LETTERS = 'EEEAAARRSSTTIIOONNL';   // easy letters to use

const lastWordAt = new Map();           // socket id -> when their last word counted

export const newDrop = () => ({
    scores: Object.create(null),        // player name (unique in a room) -> { name, avatar, points, words, best, giftsUsed }
    gifts: new Map(),                   // gift id -> { id, letter, fromId, fromName, fromAvatar, toId }: never sent
    giftId: 0,
});

const scoreFor = (drop, name, avatar) => {
    const score = drop.scores[name] || (drop.scores[name] = { name, avatar: avatar || null, points: 0, words: 0, best: '', giftsUsed: 0 });
    if (avatar !== undefined) score.avatar = avatar || null;
    return score;
};

const isPlaying = (player) => !!player && !player.isCaster && player.isConnected !== false;

// Takes each letter of `used` out of `letters` once; false if one isn't there
const hasLetters = (letters, used) => {
    const left = letters.split('');
    return used.every((letter) => {
        const at = left.indexOf(letter);
        if (at < 0) return false;
        left.splice(at, 1);
        return true;
    });
};

/**
 * `playerId` spelled `word`, using the gold letters `giftIds` from their friends.
 * Returns null if it can't count at all (not playing, or too fast), else
 *   { ok: false, reason }                         'short', 'long', 'word' or 'blocked'
 *   { ok: true, word, points, bonus, gift, thanks }
 * `gift` is the gold letter to drop on a friend ({ toId, id, letter, fromName, fromAvatar }, or null with nobody to
 * send it to), and `thanks` the friends whose gold letters were used ([{ toId, name, letter }]).
 */
export function dropWord(room, playerId, word, giftIds = [], now = Date.now(), rand = Math.random) {
    const drop = room.drop;
    const player = room.players[playerId];
    if (!drop || room.gameState !== 'lobby' || !isPlaying(player)) return null;
    if (now - (lastWordAt.get(playerId) || 0) < MIN_WORD_GAP_MS) return null;

    const clean = cleanWord(word);
    if (clean.length < MIN_LENGTH) return { ok: false, reason: 'short' };
    if (clean.length > MAX_LENGTH) return { ok: false, reason: 'long' };
    if (isBlocked(clean)) return { ok: false, reason: 'blocked' };
    if (!isWord(clean)) return { ok: false, reason: 'word' };
    lastWordAt.set(playerId, now);

    // Gold letters: each must be one this player was given, still unused, and its letter must be in the word
    const ids = [...new Set(Array.isArray(giftIds) ? giftIds.slice(0, MAX_LENGTH).map(Number) : [])];
    const used = ids.map((id) => drop.gifts.get(id)).filter((gift) => gift && gift.toId === playerId);
    const usable = hasLetters(clean.toUpperCase(), used.map((gift) => gift.letter)) ? used : [];

    const score = scoreFor(drop, player.name, player.avatar);
    const points = pointsFor(clean);
    const bonus = usable.length * GIFT_BONUS;
    score.points += points + bonus;
    score.words += 1;
    if (clean.length > score.best.length) score.best = clean;

    const thanks = usable.map((gift) => {
        drop.gifts.delete(gift.id);
        const sender = scoreFor(drop, gift.fromName, room.players[gift.fromId]?.avatar);
        sender.points += GIFT_BONUS;
        sender.giftsUsed += 1;
        return { toId: gift.fromId, name: player.name, letter: gift.letter };
    });

    return { ok: true, word: clean, points, bonus, gift: giveGift(room, player, rand), thanks };
}

// A gold letter for a friend: whoever's holding the fewest, and never more than MAX_GIFTS_HELD each
const giveGift = (room, from, rand) => {
    const drop = room.drop;
    // Gold letters held by someone who's gone are dropped
    drop.gifts.forEach((gift, id) => { if (!isPlaying(room.players[gift.toId])) drop.gifts.delete(id); });
    const friends = Object.values(room.players).filter((p) => isPlaying(p) && p.id !== from.id);
    if (!friends.length) return null;

    const held = (id) => [...drop.gifts.values()].filter((gift) => gift.toId === id);
    const fewest = Math.min(...friends.map((f) => held(f.id).length));
    const choices = friends.filter((f) => held(f.id).length === fewest);
    const to = choices[Math.min(choices.length - 1, Math.floor(rand() * choices.length))];
    const theirs = held(to.id);
    if (theirs.length >= MAX_GIFTS_HELD) drop.gifts.delete(theirs[0].id);   // the oldest lapses

    drop.giftId += 1;
    const gift = {
        id: drop.giftId,
        letter: GIFT_LETTERS[Math.min(GIFT_LETTERS.length - 1, Math.floor(rand() * GIFT_LETTERS.length))],
        fromId: from.id,
        fromName: from.name,
        fromAvatar: from.avatar || null,
        toId: to.id,
    };
    drop.gifts.set(gift.id, gift);
    return { ...gift };
};

/** What the screens may see: the scores (the gold letters go only to the phone they drop on) */
export const dropView = (drop) => (drop ? { scores: drop.scores } : null);

export function dropPlayerGone(socketId) {
    lastWordAt.delete(socketId);
}
