// 🤖 Temple Town's computer players. Run: node --test sockets/townBot.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { botBids, botBuilds, botNight, reserveFor } from './townBot.js';

const lots = [
    { id: 'docks-0', price: 100, hood: 'docks' },
    { id: 'fair-1', price: 200, hood: 'fair' },
    { id: 'hill-2', price: 300, hood: 'hill' },
];
const seeded = (seed) => () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
};

test('bids are at least the asking price, in $10s, and never more than the bot can spend', () => {
    for (let s = 1; s < 300; s++) {
        const cash = 200 + (s * 37) % 1800;
        const bids = botBids({ cash, forSale: lots, round: 2, totalRounds: 8, rng: seeded(s) });
        const total = Object.values(bids).reduce((a, b) => a + b, 0);
        assert.ok(total <= cash - reserveFor(2, 8), `spent ${total} of ${cash}`);
        Object.entries(bids).forEach(([id, amount]) => {
            const lot = lots.find((l) => l.id === id);
            assert.ok(amount >= lot.price);
            assert.equal(amount % 10, 0);
        });
        assert.ok(Object.keys(bids).length <= 2);
    }
});

test('a bot with no spare cash bids nothing; early in the game it usually wants land', () => {
    assert.deepEqual(botBids({ cash: 150, forSale: lots, round: 2, totalRounds: 8 }), {});
    assert.deepEqual(botBids({ cash: 1500, forSale: [], round: 1, totalRounds: 8 }), {});
    let bidding = 0;
    for (let s = 1; s <= 100; s++) if (Object.keys(botBids({ cash: 1500, forSale: lots, round: 1, totalRounds: 8, rng: seeded(s) })).length) bidding++;
    assert.ok(bidding >= 90);
});

test('it builds what it can afford, keeping cash back for rent (except on the last night)', () => {
    const mine = [
        { id: 'docks-0', hood: 'docks', level: 0, cost: 100 },
        { id: 'hill-2', hood: 'hill', level: 1, cost: 450 },
        { id: 'fair-1', hood: 'fair', level: 2, cost: null },
    ];
    const built = botBuilds({ cash: 400, lots: mine, round: 3, totalRounds: 8 });
    assert.deepEqual(built, ['docks-0']);   // the Tower is too dear with $200 kept back; the full lot can't go higher
    assert.deepEqual(botBuilds({ cash: 250, lots: mine, round: 3, totalRounds: 8 }), []);
    const last = botBuilds({ cash: 560, lots: mine, round: 8, totalRounds: 8, rng: () => 0 });
    assert.deepEqual([...last].sort(), ['docks-0', 'hill-2']);
});

test('at night it goes where the payout beats the rent, or stays in', () => {
    const hoods = [
        { id: 'docks', payout: 200, bill: 0 },
        { id: 'hill', payout: 900, bill: 60 },
        { id: 'neon', payout: 400, bill: 400 },
    ];
    const counts = {};
    for (let s = 1; s <= 200; s++) {
        const where = botNight({ hoods, homePay: 100, others: 3, rng: seeded(s) });
        counts[where] = (counts[where] || 0) + 1;
    }
    assert.ok(counts.hill > 100, JSON.stringify(counts));
    assert.ok(!counts.neon, 'never where the rent eats the whole night');
    // Rent everywhere and a rainy night that pays well at home: stays in
    assert.equal(botNight({ hoods: [{ id: 'docks', payout: 200, bill: 150 }], homePay: 300, others: 3 }), 'home');
    assert.equal(botNight({ hoods: [], homePay: 100 }), 'home');
});
