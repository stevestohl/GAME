// 🤖 Couch Cast's computer players. Run: node --test sockets/couchcastBot.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { botCard, botPrompt, botWinner, cardForSlot } from './couchcastBot.js';

const hand = [
    { _id: 'a', text: 'A fragile ego.', kinds: ['thing'], forms: { bare: 'Fragile Ego' } },
    { _id: 'b', text: 'Taking over the world.', kinds: ['action'], forms: { verb: 'take over the world' } },
    { _id: 'c', text: 'Grandma.', kinds: ['thing'], forms: { bare: 'Grandma' } },
];

test('a bot plays a card that fits the blank, worded the way the phones show it', () => {
    for (let i = 0; i < 50; i++) {
        assert.equal(botCard(hand, 'action').card._id, 'b');
        assert.equal(botCard(hand, 'verb').text, 'take over the world');
        assert.ok(['a', 'c'].includes(botCard(hand, 'thing').card._id));
        const word = botCard(hand, 'word');
        assert.equal(word.text, word.card.forms.bare);
    }
    // 'any' (or no slot): any card, as written
    const any = botCard(hand, 'any');
    assert.equal(any.text, any.card.text);
});

test('with nothing that fits, a bot still plays something', () => {
    const things = [hand[0], hand[2]];
    const played = botCard(things, 'action');
    assert.ok(played && played.text);
    assert.equal(botCard([], 'any'), null);
    assert.equal(botCard(undefined, 'any'), null);
});

test('cardForSlot matches the phones', () => {
    assert.deepEqual(cardForSlot(hand[1], 'verb'), { fits: true, text: 'take over the world' });
    assert.deepEqual(cardForSlot(hand[2], 'verb'), { fits: false, text: 'Grandma.' });
    assert.deepEqual(cardForSlot(hand[0], 'thing'), { fits: true, text: 'A fragile ego.' });
});

test('a bot judge picks one of the prompts and one of the answers', () => {
    const prompts = [{ _id: 'p1' }, { _id: 'p2' }, { _id: 'p3' }];
    const seen = new Set();
    for (let i = 0; i < 200; i++) seen.add(botPrompt(prompts)._id);
    assert.equal(seen.size, 3);
    assert.equal(botPrompt([]), null);
    const subs = [{ playerId: 'x', answer: 'one' }, { playerId: 'y', answer: 'two' }];
    for (let i = 0; i < 20; i++) assert.ok(['x', 'y'].includes(botWinner(subs)));
    assert.equal(botWinner([]), null);
});
