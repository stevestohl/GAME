// 🎤 Hot Mic: the teams, who gets the mic next, the hidden round timer, the score and the phrases. Plain functions,
// no sockets, so they can be checked on their own (sockets/hotmicRules.test.js: `node --test sockets/hotmicRules.test.js`).
//
// Two teams. Whoever holds the mic describes the phrase on their phone without saying it; when their team guesses,
// they tap Got it and the mic goes to the next player on the OTHER team. A hidden timer ticks faster and faster; when
// it runs out the mic goes live, and the team that ISN'T holding it scores a point. First team to the target wins.
// The pass-the-timer word game is an old party format; the name, the look and the phrases are Game Temple's own.

import { wordsFor, CATEGORIES } from './hotmicWords.js';

export const TEAMS = ['coral', 'teal'];
export const otherTeam = (team) => (team === 'coral' ? 'teal' : 'coral');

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

/** Enough players to start: at least two on each team, here now */
export function canStart(players) {
    const now = here(players);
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

/** The mic went live in `holderTeam`'s hands: the other team scores */
export function scoreBuzz(scores, holderTeam) {
    const scorer = otherTeam(holderTeam);
    return { scores: { ...scores, [scorer]: (scores[scorer] || 0) + 1 }, scorer };
}

/** The team that's reached the target, or null */
export const winnerOf = (scores, target) => TEAMS.find((team) => (scores[team] || 0) >= target) || null;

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
