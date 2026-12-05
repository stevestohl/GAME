// ♠️ Spade Slap's server side. Run: node --test sockets/spadeSlapGame.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import {
    newSlap, slapStep, slapHit, slapView, drawCard, pointsForCard,
    FIRST_DEAL_MS, SLAP_WINDOW_MS, RESULT_MS, GAP_MS, MIN_REACTION_MS,
} from './spadeSlapGame.js';

const player = (id, name, extra = {}) => ({ id, name, avatar: 'cat', isCaster: false, isConnected: true, ...extra });
const makeRoom = (ids = ['a', 'b', 'c']) => {
    const names = { a: 'Ann', b: 'Ben', c: 'Cat', d: 'Dot' };
    const players = { tv: player('tv', 'TV', { isCaster: true }) };
    ids.forEach((id) => { players[id] = player(id, names[id]); });
    return { gameState: 'lobby', slap: newSlap(), players };
};
const first = () => 0;   // "random" that picks the shortest gap

// The first card, dealt, then turned into `code`: returns the time it went out
const dealCard = (room, code, t0 = 1000) => {
    const wait = slapStep(room, t0, first);
    assert.equal(wait.wakeAt, t0 + FIRST_DEAL_MS);
    const deal = slapStep(room, wait.wakeAt, first);
    assert.equal(deal.changed, true);
    assert.equal(deal.wakeAt, wait.wakeAt + SLAP_WINDOW_MS);
    room.slap.card.code = code;
    return wait.wakeAt;
};

test('nothing is dealt with fewer than two players', () => {
    const room = makeRoom(['a']);
    assert.deepEqual(slapStep(room, 1000, first), { changed: false });
    assert.equal(room.slap.card, null);
});

test('the cards are mostly spades and clubs, with the right odds', () => {
    let n = 0;
    const counts = { S: 0, C: 0, H: 0, D: 0 };
    const seq = () => ((n++ * 0.6180339887) % 1);
    for (let i = 0; i < 4000; i++) counts[drawCard(seq)[1]] += 1;
    assert.ok(counts.S > counts.C && counts.C > counts.H && counts.H > 0 && counts.D > 0);
    assert.match(drawCard(), /^[A2-9TJQK][SCHD]$/);
    assert.equal(pointsForCard('AS'), 3);
    assert.equal(pointsForCard('7S'), 1);
    assert.equal(pointsForCard('AC'), 0);
});

test('a spade turns up at least every fifth card', () => {
    const room = makeRoom();
    const clubs = () => 0.5;   // "random" that always picks a club
    let t = 1000;
    const suits = [];
    for (let i = 0; i < 12; i++) {
        let step = slapStep(room, t, clubs);
        while (!step.changed || room.slap.result) { t = step.wakeAt; step = slapStep(room, t, clubs); }
        suits.push(room.slap.card.code[1]);
    }
    assert.equal(suits.join(''), 'CCCCSCCCCSCC');
    assert.equal(drawCard(clubs, true)[1], 'S');
});

test('the fastest slap on a spade takes it, timed by each phone, not by who reached the server first', () => {
    const room = makeRoom();
    const t = dealCard(room, '7S');
    assert.equal(slapHit(room, 'a', room.slap.card.id, 420, t + 600), true);
    assert.equal(slapHit(room, 'b', room.slap.card.id, 310, t + 900), true);   // later to arrive, quicker hand
    const done = slapStep(room, t + SLAP_WINDOW_MS, first);
    assert.equal(done.settled.winner.name, 'Ben');
    assert.equal(done.settled.winner.ms, 310);
    assert.equal(room.slap.scores.Ben.points, 1);
    assert.equal(room.slap.scores.Ben.bestMs, 310);
    assert.equal(room.slap.scores.Ann, undefined);
    assert.equal(done.wakeAt, t + SLAP_WINDOW_MS + RESULT_MS + GAP_MS[0]);
});

test('the Ace of Spades is worth three', () => {
    const room = makeRoom();
    const t = dealCard(room, 'AS');
    slapHit(room, 'c', room.slap.card.id, 250, t + 400);
    slapStep(room, t + SLAP_WINDOW_MS, first);
    assert.equal(room.slap.scores.Cat.points, 3);
    assert.equal(room.slap.result.points, 3);
});

test('slapping anything but a spade costs a point, never going below none', () => {
    const room = makeRoom();
    room.slap.scores.Ann = { name: 'Ann', avatar: 'cat', points: 2, wins: 2, oops: 0, bestMs: 300 };
    const t = dealCard(room, 'KC');
    slapHit(room, 'a', room.slap.card.id, 300, t + 500);
    slapHit(room, 'b', room.slap.card.id, 280, t + 500);
    const done = slapStep(room, t + SLAP_WINDOW_MS, first);
    assert.equal(done.settled.winner, null);
    assert.deepEqual(done.settled.oops.sort(), ['Ann', 'Ben']);
    assert.equal(room.slap.scores.Ann.points, 1);
    assert.equal(room.slap.scores.Ben.points, 0);
    assert.equal(room.slap.scores.Ben.oops, 1);
});

test('a card settles as soon as everyone has slapped', () => {
    const room = makeRoom(['a', 'b']);
    const t = dealCard(room, '2S');
    slapHit(room, 'a', room.slap.card.id, 500, t + 600);
    assert.equal(slapStep(room, t + 700, first).changed, false);
    slapHit(room, 'b', room.slap.card.id, 450, t + 700);
    assert.equal(slapStep(room, t + 710, first).settled.winner.name, 'Ben');
});

test('slaps that don\'t count: twice, too fast, too slow, an old card, the TV, or after it settled', () => {
    const room = makeRoom();
    const t = dealCard(room, '9S');
    const id = room.slap.card.id;
    assert.equal(slapHit(room, 'a', id - 1, 400, t + 500), false);                     // an old card
    assert.equal(slapHit(room, 'a', id, MIN_REACTION_MS - 1, t + 500), false);         // nobody's that quick
    assert.equal(slapHit(room, 'a', id, 900, t + 500), false);                         // longer than it's been out
    assert.equal(slapHit(room, 'a', id, 'soon', t + 500), false);
    assert.equal(slapHit(room, 'tv', id, 400, t + 500), false);
    assert.equal(slapHit(room, 'a', id, 400, t + 500), true);
    assert.equal(slapHit(room, 'a', id, 300, t + 600), false);                         // once a card
    assert.equal(slapHit(room, 'b', id, 400, t + SLAP_WINDOW_MS), false);              // the time's up
    slapStep(room, t + SLAP_WINDOW_MS, first);
    assert.equal(slapHit(room, 'c', id, 400, t + SLAP_WINDOW_MS + 10), false);         // settled
});

test('after the result, the next card goes out with a new id', () => {
    const room = makeRoom();
    const t = dealCard(room, '3H');
    const settled = slapStep(room, t + SLAP_WINDOW_MS, first);
    assert.equal(room.slap.card.code, '3H');   // the settled card stays up under its result
    const next = slapStep(room, settled.wakeAt, first);
    assert.equal(next.changed, true);
    assert.equal(room.slap.card.id, 2);
    assert.equal(room.slap.result, null);
});

test('the cards are put away when a player leaves or the game starts', () => {
    const room = makeRoom(['a', 'b']);
    dealCard(room, '5S');
    room.players.b.isConnected = false;
    assert.equal(slapStep(room, 5000, first).changed, true);
    assert.equal(room.slap.card, null);

    const started = makeRoom();
    dealCard(started, '5S');
    started.gameState = 'bidding';
    assert.equal(slapStep(started, 5000, first).changed, true);
    assert.equal(slapHit(started, 'a', 1, 300, 5000), false);
});

test('the view never shows who has slapped before the card settles', () => {
    const room = makeRoom();
    const t = dealCard(room, '8S');
    slapHit(room, 'a', room.slap.card.id, 300, t + 400);
    const view = slapView(room.slap);
    assert.deepEqual(Object.keys(view).sort(), ['card', 'result', 'scores']);
    assert.equal(JSON.stringify(view).includes('300'), false);
    assert.equal(slapView(null), null);
});
