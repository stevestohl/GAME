// 🎤 Hot Mic: the teams, who gets the mic next, the hidden round timer, the score and the phrases. Plain functions,
// no sockets, so they can be checked on their own (sockets/hotmicRules.test.js: `node --test sockets/hotmicRules.test.js`).
//
// Whoever holds the mic describes the phrase on their phone without saying it; when someone guesses it, they pass the
// mic on with a new phrase. A hidden timer ticks faster and faster; when it runs out the mic goes live, and whoever is
// holding it is caught. Three ways to play (the room's `gameType`):
//   'teams'  -> two teams; the mic always goes to the next player on the OTHER team. Caught? The other team scores a
//               point. First team to the target wins.
//   'solo'   -> no teams; the mic goes round everyone in turn. Caught? That's one against you. After the set number
//               of rounds, the fewest catches wins (a tie goes to whoever got the most phrases across).
//   'points' -> no teams, round everyone in turn, for points: a right answer is +200 to whoever guessed it and +100 to
//               whoever described it; caught holding the mic is -100. After the set number of rounds, most points wins.
// The pass-the-timer word game is an old party format; the name, the look and the phrases are Game Temple's own.

import { wordsFor, CATEGORIES } from './hotmicWords.js';

export const TEAMS = ['coral', 'teal'];
export const otherTeam = (team) => (team === 'coral' ? 'teal' : 'coral');

export const GAME_TYPES = ['teams', 'solo', 'points'];
export const DEFAULT_GAME_TYPE = 'teams';
export const isGameType = (id) => GAME_TYPES.includes(id);
export const isTeamGame = (gameType) => gameType === 'teams';
// The points game's scores
export const POINTS = { guess: 200, describe: 100, caught: -100 };

// Teams play to a score; without teams it's a set number of rounds (the same choices)
export const TARGET_OPTIONS = [3, 5, 7, 10];
export const DEFAULT_TARGET = 5;
// How long a round runs before the mic goes live: somewhere in the range, never the same twice
export const ROUND_LENGTHS = { short: [30, 50], medium: [45, 75], long: [60, 100] };
export const DEFAULT_ROUND_LENGTH = 'medium';
export const CATEGORY_IDS = CATEGORIES.map((c) => c.id);
export const DEFAULT_CATEGORY = 'everything';
// The ticking speeds up twice: halfway through, and at 80%
export const TEMPO_STEPS = [0.5, 0.8];
// Every team needs someone to describe and someone to guess
export const MIN_PER_TEAM = 2;
// Without teams: someone describing and at least two others, so there's someone to pass to and a race to guess
export const MIN_SOLO_PLAYERS = 3;

export const isTarget = (n) => TARGET_OPTIONS.includes(Number(n));
export const isRoundLength = (id) => Object.prototype.hasOwnProperty.call(ROUND_LENGTHS, id);
export const isCategory = (id) => CATEGORY_IDS.includes(id);

/** A round's length in ms, somewhere in its range. `rng()` gives 0 to 1. */
export function roundDuration(length = DEFAULT_ROUND_LENGTH, rng = Math.random) {
    const [min, max] = ROUND_LENGTHS[length] || ROUND_LENGTHS[DEFAULT_ROUND_LENGTH];
    return Math.round((min + (max - min) * rng()) * 1000);
}

/** When the ticking speeds up, in ms from the start of a round of `duration` ms */
export const tempoTimes = (duration) => TEMPO_STEPS.map((f) => Math.round(duration * f));

const here = (players) => players.filter((p) => p.isConnected);
const byJoinOrder = (a, b) => a.joinOrder - b.joinOrder;
export const teamOf = (players, team) => players.filter((p) => p.team === team).sort(byJoinOrder);

/** The team a new player joins: the one with fewer players here (Coral when it's even) */
export function teamForNewPlayer(players) {
    const now = here(players);
    const coral = now.filter((p) => p.team === 'coral').length;
    const teal = now.filter((p) => p.team === 'teal').length;
    return teal < coral ? 'teal' : 'coral';
}

/** New teams: everyone here shuffled, then dealt out alternately. Returns key -> team. */
export function shuffleTeams(players, rng = Math.random) {
    const deck = here(players).map((p) => p.key);
    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    const teams = {};
    deck.forEach((key, i) => { teams[key] = TEAMS[i % 2]; });
    return teams;
}

/** Enough players to start: at least two on each team (or three in all, without teams), here now */
export function canStart(players, gameType = DEFAULT_GAME_TYPE) {
    const now = here(players);
    if (!isTeamGame(gameType)) return now.length >= MIN_SOLO_PLAYERS;
    return TEAMS.every((team) => now.filter((p) => p.team === team).length >= MIN_PER_TEAM);
}

/**
 * Who gets the mic next: the next player on `team` (usually the other team from whoever had it), going round that
 * team in join order. `pointers` remembers each team's place: { coral: n, teal: n }. If nobody on that team is here,
 * it stays with the other team. Returns { key, team, pointers } or null when nobody's here at all.
 */
export function nextHolder(players, team, pointers = { coral: 0, teal: 0 }) {
    for (const t of [team, otherTeam(team)]) {
        const list = here(teamOf(players, t));
        if (!list.length) continue;
        const at = pointers[t] || 0;
        const holder = list[at % list.length];
        return { key: holder.key, team: t, pointers: { ...pointers, [t]: at + 1 } };
    }
    return null;
}

/**
 * Without teams the mic goes round everyone in join order: the next player here after `afterKey` (the first player
 * here when there's no `afterKey`, or it's nobody we know). Returns { key } or null when nobody's here at all.
 * Someone alone in the room keeps it.
 */
export function nextInCircle(players, afterKey = null) {
    const circle = [...players].sort(byJoinOrder);
    const at = afterKey ? circle.findIndex((p) => p.key === afterKey) : -1;
    for (let step = 1; step <= circle.length; step++) {
        const p = circle[(at + step + circle.length) % circle.length];
        if (p.isConnected && (p.key !== afterKey || step === circle.length)) return { key: p.key };
    }
    return null;
}

/** The mic went live in `holderTeam`'s hands: the other team scores */
export function scoreBuzz(scores, holderTeam) {
    const scorer = otherTeam(holderTeam);
    return { scores: { ...scores, [scorer]: (scores[scorer] || 0) + 1 }, scorer };
}

/** The team that's reached the target, or null */
export const winnerOf = (scores, target) => TEAMS.find((team) => (scores[team] || 0) >= target) || null;

/** Is that the last round? Teams play until one reaches the target; without teams, `target` is the number of rounds */
export const isGameOver = (gameType, { scores, target, round }) => (
    isTeamGame(gameType) ? !!winnerOf(scores || {}, target) : round >= target
);

/** Has this player been part of the game (here now, or already scored or got caught)? */
const hasPlayed = (p) => p.isConnected || p.described || p.caught || p.guessed || p.points;

/**
 * The standings without teams, best first, each with a `place` (players level on everything share it).
 *   'points' -> most points
 *   'solo'   -> fewest catches, then most phrases got across
 */
export function standings(players, gameType) {
    const val = (p, field) => p[field] || 0;
    const compare = gameType === 'points'
        ? (a, b) => val(b, 'points') - val(a, 'points')
        : (a, b) => (val(a, 'caught') - val(b, 'caught')) || (val(b, 'described') - val(a, 'described'));
    const list = players.filter(hasPlayed).sort((a, b) => compare(a, b) || a.joinOrder - b.joinOrder);
    return list.map((p, i) => {
        let first = i;
        while (first > 0 && compare(list[first - 1], p) === 0) first -= 1;
        return { key: p.key, place: first + 1 };
    });
}

/** Everyone in first place without teams (more than one is a tie) */
export const soloWinners = (players, gameType) => standings(players, gameType).filter((s) => s.place === 1).map((s) => s.key);

/** A shuffled deck of a category's phrases */
export function newDeck(category = DEFAULT_CATEGORY, rng = Math.random) {
    const deck = [...wordsFor(category)];
    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
}

/** The next phrase off the deck; a fresh shuffle when it runs out (no repeats until then). Returns { word, deck }. */
export function drawWord(deck, category = DEFAULT_CATEGORY, rng = Math.random) {
    const pile = deck?.length ? deck : newDeck(category, rng);
    return { word: pile[0], deck: pile.slice(1) };
}
