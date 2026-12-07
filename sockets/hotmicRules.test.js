// 🎤 Hot Mic's rules. Run: node --test sockets/hotmicRules.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import {
    roundDuration, tempoTimes, teamForNewPlayer, shuffleTeams, canStart, nextHolder, scoreBuzz, winnerOf,
    newDeck, drawWord, otherTeam, ROUND_LENGTHS, TARGET_OPTIONS, CATEGORY_IDS, isTarget, isRoundLength, isCategory,
    GAME_TYPES, isGameType, isTeamGame, POINTS, nextInCircle, isGameOver, standings, soloWinners,
} from './hotmicRules.js';
import { WORDS, CATEGORIES, wordsFor } from './hotmicWords.js';

const P = (key, team, joinOrder, isConnected = true) => ({ key, team, joinOrder, isConnected });

test('the phrase list: our own, every category full, nothing twice', () => {
    const all = Object.values(WORDS).flat();
    assert.equal(new Set(all.map((w) => w.toLowerCase())).size, all.length);
    Object.entries(WORDS).forEach(([id, list]) => assert.ok(list.length >= 50, `${id} has ${list.length}`));
    assert.ok(all.every((w) => typeof w === 'string' && w.trim() === w && w.length >= 2));
    // Every category on the picker has words (Everything has them all)
    CATEGORIES.forEach((c) => assert.ok(wordsFor(c.id).length >= 50, c.id));
    assert.equal(wordsFor('everything').length, all.length);
    assert.deepEqual(CATEGORY_IDS, CATEGORIES.map((c) => c.id));
});

test('settings are checked', () => {
    assert.ok(isTarget(5) && isTarget('7') && !isTarget(4));
    assert.ok(isRoundLength('short') && !isRoundLength('toString') && !isRoundLength('forever'));
    assert.ok(isCategory('food') && isCategory('everything') && !isCategory('rude'));
    assert.deepEqual(TARGET_OPTIONS, [3, 5, 7, 10]);
    assert.deepEqual(GAME_TYPES, ['teams', 'solo', 'points']);
    assert.ok(isGameType('points') && isGameType('solo') && !isGameType('constructor') && !isGameType(undefined));
    assert.ok(isTeamGame('teams') && !isTeamGame('solo') && !isTeamGame('points'));
});

test('a round lasts somewhere in its range, and speeds up halfway and at 80%', () => {
    assert.equal(roundDuration('medium', () => 0), 45000);
    assert.equal(roundDuration('medium', () => 1), 75000);
    assert.equal(roundDuration('short', () => 0.5), 40000);
    assert.equal(roundDuration('nonsense', () => 0), ROUND_LENGTHS.medium[0] * 1000);
    for (let i = 0; i < 200; i++) {
        const ms = roundDuration('long');
        assert.ok(ms >= 60000 && ms <= 100000);
    }
    assert.deepEqual(tempoTimes(60000), [30000, 48000]);
});

test('new players balance the teams', () => {
    assert.equal(teamForNewPlayer([]), 'coral');
    assert.equal(teamForNewPlayer([P('a', 'coral', 0)]), 'teal');
    assert.equal(teamForNewPlayer([P('a', 'coral', 0), P('b', 'teal', 1)]), 'coral');
    // Someone who's dropped out doesn't count
    assert.equal(teamForNewPlayer([P('a', 'coral', 0), P('b', 'teal', 1, false)]), 'teal');
});

test('mixing up the teams deals everyone here out evenly', () => {
    const players = ['a', 'b', 'c', 'd', 'e'].map((k, i) => P(k, 'coral', i));
    players.push(P('gone', 'teal', 9, false));
    const teams = shuffleTeams(players);
    assert.equal(Object.keys(teams).length, 5);
    assert.equal(teams.gone, undefined);
    const coral = Object.values(teams).filter((t) => t === 'coral').length;
    assert.ok(coral === 3 || coral === 2);
});

test('it takes two on each team to start', () => {
    assert.ok(!canStart([P('a', 'coral', 0), P('b', 'teal', 1), P('c', 'coral', 2)]));
    assert.ok(canStart([P('a', 'coral', 0), P('b', 'teal', 1), P('c', 'coral', 2), P('d', 'teal', 3)]));
    assert.ok(!canStart([P('a', 'coral', 0), P('b', 'teal', 1), P('c', 'coral', 2), P('d', 'teal', 3, false)]));
});

test('the mic always goes to the other team, round each team in turn', () => {
    const players = [P('a1', 'coral', 0), P('b1', 'teal', 1), P('a2', 'coral', 2), P('b2', 'teal', 3), P('a3', 'coral', 4)];
    let pointers = { coral: 0, teal: 0 };
    let team = 'coral';
    const order = [];
    for (let i = 0; i < 10; i++) {
        const next = nextHolder(players, team, pointers);
        order.push(next.key);
        pointers = next.pointers;
        team = otherTeam(next.team);
    }
    assert.deepEqual(order, ['a1', 'b1', 'a2', 'b2', 'a3', 'b1', 'a1', 'b2', 'a2', 'b1']);
    // Teams alternate every pass
    order.forEach((key, i) => assert.equal(players.find((p) => p.key === key).team, i % 2 ? 'teal' : 'coral'));
});

test('someone who has dropped out is skipped; a team with nobody here gives it back', () => {
    const players = [P('a1', 'coral', 0), P('b1', 'teal', 1, false), P('a2', 'coral', 2), P('b2', 'teal', 3)];
    assert.equal(nextHolder(players, 'teal', { coral: 0, teal: 0 }).key, 'b2');
    const tealGone = [P('a1', 'coral', 0), P('b1', 'teal', 1, false)];
    const next = nextHolder(tealGone, 'teal', { coral: 0, teal: 0 });
    assert.equal(next.key, 'a1');
    assert.equal(next.team, 'coral');
    assert.equal(nextHolder([P('x', 'coral', 0, false)], 'coral'), null);
});

test('the team not holding the mic when it goes live scores; first to the target wins', () => {
    let { scores, scorer } = scoreBuzz({ coral: 0, teal: 0 }, 'coral');
    assert.equal(scorer, 'teal');
    assert.deepEqual(scores, { coral: 0, teal: 1 });
    ({ scores } = scoreBuzz(scores, 'teal'));
    assert.deepEqual(scores, { coral: 1, teal: 1 });
    assert.equal(winnerOf(scores, 3), null);
    assert.equal(winnerOf({ coral: 3, teal: 1 }, 3), 'coral');
    assert.equal(winnerOf({ coral: 2, teal: 5 }, 5), 'teal');
});

test('phrases come off a shuffled deck with no repeats until it runs out', () => {
    let deck = newDeck('food');
    assert.equal(deck.length, WORDS.food.length);
    const seen = new Set();
    for (let i = 0; i < WORDS.food.length; i++) {
        const drawn = drawWord(deck, 'food');
        assert.ok(!seen.has(drawn.word));
        seen.add(drawn.word);
        deck = drawn.deck;
    }
    assert.equal(deck.length, 0);
    const again = drawWord(deck, 'food');
    assert.ok(WORDS.food.includes(again.word));
    assert.equal(again.deck.length, WORDS.food.length - 1);
});

// ---------- Without teams ----------
const S = (key, joinOrder, extra = {}) => ({ key, joinOrder, isConnected: true, team: null, ...extra });

test('without teams it takes three players here to start', () => {
    const two = [S('a', 0), S('b', 1)];
    assert.ok(!canStart(two, 'solo') && !canStart(two, 'points'));
    const three = [...two, S('c', 2)];
    assert.ok(canStart(three, 'solo') && canStart(three, 'points'));
    // ...and nobody needs a team (the teams game still does)
    assert.ok(!canStart(three, 'teams'));
    assert.ok(!canStart([...two, S('c', 2, { isConnected: false })], 'points'));
});

test('without teams the mic goes round everyone in join order, skipping anyone who has dropped out', () => {
    const players = [S('c', 2), S('a', 0), S('d', 3, { isConnected: false }), S('b', 1)];
    assert.equal(nextInCircle(players).key, 'a');
    assert.equal(nextInCircle(players, null).key, 'a');
    assert.equal(nextInCircle(players, 'a').key, 'b');
    assert.equal(nextInCircle(players, 'b').key, 'c');
    assert.equal(nextInCircle(players, 'c').key, 'a');   // d has dropped out
    // The holder who just dropped out still has a place in the circle
    assert.equal(nextInCircle(players, 'd').key, 'a');
    // Somebody we don't know: start from the top
    assert.equal(nextInCircle(players, 'zz').key, 'a');
    // Alone in the room, you keep it; nobody here, nobody gets it
    assert.equal(nextInCircle([S('a', 0), S('b', 1, { isConnected: false })], 'a').key, 'a');
    assert.equal(nextInCircle([S('a', 0, { isConnected: false })], 'a'), null);
    assert.equal(nextInCircle([], null), null);
});

test('the points game: +200 for guessing it, +100 for describing it, -100 for getting caught', () => {
    assert.deepEqual(POINTS, { guess: 200, describe: 100, caught: -100 });
});

test('teams play to the target; without teams the target is the number of rounds', () => {
    assert.ok(!isGameOver('teams', { scores: { coral: 4, teal: 2 }, target: 5, round: 9 }));
    assert.ok(isGameOver('teams', { scores: { coral: 4, teal: 5 }, target: 5, round: 9 }));
    assert.ok(!isGameOver('solo', { scores: { coral: 0, teal: 0 }, target: 5, round: 4 }));
    assert.ok(isGameOver('solo', { target: 5, round: 5 }));
    assert.ok(isGameOver('points', { target: 3, round: 3 }));
    assert.ok(!isGameOver('points', { target: 3, round: 2 }));
});

test('points standings: most points first, level scores share a place (and a win)', () => {
    const players = [
        S('a', 0, { points: 300 }),
        S('b', 1, { points: -100, caught: 1 }),
        S('c', 2, { points: 500 }),
        S('d', 3, { points: 300 }),
        S('e', 4, { points: 0 }),
        // dropped out without ever playing: not in the standings
        S('gone', 5, { isConnected: false }),
        // dropped out after scoring: still counts
        S('left', 6, { isConnected: false, points: 100, guessed: 1 }),
    ];
    assert.deepEqual(standings(players, 'points'), [
        { key: 'c', place: 1 }, { key: 'a', place: 2 }, { key: 'd', place: 2 },
        { key: 'left', place: 4 }, { key: 'e', place: 5 }, { key: 'b', place: 6 },
    ]);
    assert.deepEqual(soloWinners(players, 'points'), ['c']);
    // A tie at the top
    const tied = [S('a', 0, { points: 400 }), S('b', 1, { points: 400 }), S('c', 2, { points: -100 })];
    assert.deepEqual(soloWinners(tied, 'points'), ['a', 'b']);
    // Nobody scored at all: everyone shares it
    assert.deepEqual(soloWinners([S('a', 0), S('b', 1), S('c', 2)], 'points'), ['a', 'b', 'c']);
});

test('no-teams standings: fewest catches, then most phrases got across; still level is a shared place', () => {
    const players = [
        S('a', 0, { caught: 1, described: 9 }),
        S('b', 1, { caught: 0, described: 2 }),
        S('c', 2, { caught: 0, described: 5 }),
        S('d', 3, { caught: 2, described: 1 }),
        S('e', 4, { caught: 0, described: 5 }),
    ];
    assert.deepEqual(standings(players, 'solo'), [
        { key: 'c', place: 1 }, { key: 'e', place: 1 }, { key: 'b', place: 3 }, { key: 'a', place: 4 }, { key: 'd', place: 5 },
    ]);
    assert.deepEqual(soloWinners(players, 'solo'), ['c', 'e']);
    // Points don't count in this game
    assert.deepEqual(soloWinners([S('a', 0, { points: 900, caught: 1 }), S('b', 1)], 'solo'), ['b']);
});
