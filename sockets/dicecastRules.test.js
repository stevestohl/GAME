// 🎲 Dice Cast's scoring, box by box. Run: node --test sockets/dicecastRules.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import {
    scoreBox, optionsFor, cardTotals, rollDice, autoBox, isFullCast, isDice, BOX_IDS, ROUNDS,
    TOP_BONUS, TOP_BONUS_AT, FULL_HOUSE_POINTS, SMALL_RUN_POINTS, BIG_RUN_POINTS, FULL_CAST_POINTS,
} from './dicecastRules.js';

test('thirteen boxes, so thirteen rounds', () => {
    assert.equal(BOX_IDS.length, 13);
    assert.equal(ROUNDS, 13);
    assert.equal(new Set(BOX_IDS).size, 13);
});

test('number boxes count only their own number', () => {
    const dice = [1, 3, 3, 6, 3];
    assert.equal(scoreBox('ones', dice), 1);
    assert.equal(scoreBox('twos', dice), 0);
    assert.equal(scoreBox('threes', dice), 9);
    assert.equal(scoreBox('fours', dice), 0);
    assert.equal(scoreBox('fives', dice), 0);
    assert.equal(scoreBox('sixes', dice), 6);
    assert.equal(scoreBox('sixes', [6, 6, 6, 6, 6]), 30);
    assert.equal(scoreBox('fives', [5, 5, 2, 5, 1]), 15);
    assert.equal(scoreBox('fours', [4, 4, 4, 4, 1]), 16);
    assert.equal(scoreBox('twos', [2, 1, 2, 1, 1]), 4);
    assert.equal(scoreBox('ones', [1, 1, 1, 1, 1]), 5);
});

test('three of a kind: all five dice, with three or more the same', () => {
    assert.equal(scoreBox('threeKind', [4, 4, 4, 2, 1]), 15);
    assert.equal(scoreBox('threeKind', [6, 6, 6, 6, 3]), 27);   // four counts as three
    assert.equal(scoreBox('threeKind', [2, 2, 2, 2, 2]), 10);   // so does five
    assert.equal(scoreBox('threeKind', [4, 4, 3, 3, 1]), 0);
});

test('four of a kind: all five dice, with four or more the same', () => {
    assert.equal(scoreBox('fourKind', [5, 5, 5, 5, 2]), 22);
    assert.equal(scoreBox('fourKind', [3, 3, 3, 3, 3]), 15);
    assert.equal(scoreBox('fourKind', [5, 5, 5, 2, 2]), 0);
});

test('full house: three of one number and two of another', () => {
    assert.equal(scoreBox('fullHouse', [2, 2, 3, 3, 3]), FULL_HOUSE_POINTS);
    assert.equal(scoreBox('fullHouse', [6, 1, 6, 1, 6]), 25);
    assert.equal(scoreBox('fullHouse', [4, 4, 4, 4, 1]), 0);
    assert.equal(scoreBox('fullHouse', [5, 5, 5, 5, 5]), 0);   // five the same isn't three and two
    assert.equal(scoreBox('fullHouse', [1, 2, 3, 4, 5]), 0);
});

test('small straight: four numbers in a row', () => {
    assert.equal(scoreBox('smallRun', [1, 2, 3, 4, 6]), SMALL_RUN_POINTS);
    assert.equal(scoreBox('smallRun', [3, 4, 5, 6, 6]), 30);
    assert.equal(scoreBox('smallRun', [2, 3, 2, 4, 5]), 30);
    assert.equal(scoreBox('smallRun', [1, 2, 3, 4, 5]), 30);   // a large straight holds a small one
    assert.equal(scoreBox('smallRun', [1, 2, 3, 5, 6]), 0);
    assert.equal(scoreBox('smallRun', [1, 1, 2, 2, 3]), 0);
});

test('large straight: five numbers in a row', () => {
    assert.equal(scoreBox('bigRun', [1, 2, 3, 4, 5]), BIG_RUN_POINTS);
    assert.equal(scoreBox('bigRun', [6, 5, 4, 3, 2]), 40);
    assert.equal(scoreBox('bigRun', [1, 2, 3, 4, 6]), 0);
    assert.equal(scoreBox('bigRun', [2, 3, 4, 5, 5]), 0);
});

test('full cast: all five dice the same', () => {
    assert.equal(scoreBox('fullCast', [3, 3, 3, 3, 3]), FULL_CAST_POINTS);
    assert.equal(scoreBox('fullCast', [6, 6, 6, 6, 6]), 50);
    assert.equal(scoreBox('fullCast', [6, 6, 6, 6, 5]), 0);
    assert.ok(isFullCast([1, 1, 1, 1, 1]));
    assert.ok(!isFullCast([1, 1, 1, 1, 2]));
});

test('chance: all five dice, whatever they show', () => {
    assert.equal(scoreBox('chance', [1, 2, 3, 4, 6]), 16);
    assert.equal(scoreBox('chance', [6, 6, 6, 6, 6]), 30);
    assert.equal(scoreBox('chance', [1, 1, 1, 1, 1]), 5);
});

test('bad dice and unknown boxes score nothing', () => {
    assert.equal(scoreBox('chance', [1, 2, 3, 4]), 0);
    assert.equal(scoreBox('chance', [1, 2, 3, 4, 7]), 0);
    assert.equal(scoreBox('chance', null), 0);
    assert.equal(scoreBox('yacht', [1, 1, 1, 1, 1]), 0);
    assert.ok(!isDice([0, 1, 2, 3, 4]));
    assert.ok(isDice([1, 2, 3, 4, 5]));
});

test('options are the open boxes only', () => {
    const card = { ones: 2, fullHouse: 25 };
    const options = optionsFor(card, [2, 2, 3, 3, 3]);
    assert.equal(Object.keys(options).length, 11);
    assert.equal(options.ones, undefined);
    assert.equal(options.fullHouse, undefined);
    assert.equal(options.threes, 9);
    assert.equal(options.threeKind, 13);
    assert.equal(options.chance, 13);
});

test('top bonus at 63 or more, totals add up', () => {
    const exactly = { ones: 3, twos: 6, threes: 9, fours: 12, fives: 15, sixes: 18 };
    assert.deepEqual(cardTotals(exactly), { top: TOP_BONUS_AT, bonus: TOP_BONUS, bottom: 0, total: 98, filled: 6 });
    const short = { ...exactly, ones: 2 };
    assert.equal(cardTotals(short).bonus, 0);
    assert.equal(cardTotals(short).total, 62);
    const full = {
        ...exactly, threeKind: 20, fourKind: 0, fullHouse: 25, smallRun: 30, bigRun: 0, fullCast: 50, chance: 22,
    };
    const totals = cardTotals(full);
    assert.equal(totals.bottom, 147);
    assert.equal(totals.total, 63 + 35 + 147);
    assert.equal(totals.filled, 13);
    assert.deepEqual(cardTotals({}), { top: 0, bonus: 0, bottom: 0, total: 0, filled: 0 });
    // A zero is a filled box
    assert.equal(cardTotals({ fullCast: 0 }).filled, 1);
});

test('held dice stay, the rest are rolled', () => {
    let next = 0;
    const rng = () => [6, 5, 4][next++ % 3];
    assert.deepEqual(rollDice([1, 2, 3, 4, 5], [true, false, true, false, false], rng), [1, 6, 3, 5, 4]);
    // The first roll of a turn has nothing to hold
    next = 0;
    assert.deepEqual(rollDice(null, [true, true, true, true, true], rng), [6, 5, 4, 6, 5]);
    // The real dice: always 1 to 6
    for (let i = 0; i < 2000; i++) assert.ok(isDice(rollDice(null, [])));
});

test('an away turn takes the most points, Chance only when nothing else scores', () => {
    assert.deepEqual(autoBox({}, [3, 3, 3, 3, 3]), { box: 'fullCast', points: 50 });
    assert.deepEqual(autoBox({}, [1, 2, 3, 4, 5]), { box: 'bigRun', points: 40 });
    assert.deepEqual(autoBox({ ones: 0, twos: 0, threes: 0, fours: 0, fives: 0, sixes: 0, threeKind: 0, fourKind: 0, fullHouse: 0, smallRun: 0, bigRun: 0, fullCast: 0 }, [1, 2, 2, 4, 6]), { box: 'chance', points: 15 });
    // Nothing fits and Chance is gone: a zero where it matters least
    const allButTwo = { twos: 4, threes: 0, fours: 0, fives: 0, sixes: 0, threeKind: 0, fourKind: 0, fullHouse: 0, smallRun: 0, bigRun: 0, chance: 20 };
    assert.deepEqual(autoBox(allButTwo, [2, 3, 4, 6, 6]), { box: 'ones', points: 0 });
    assert.equal(autoBox(Object.fromEntries(BOX_IDS.map((id) => [id, 0])), [1, 1, 1, 1, 1]), null);
});
