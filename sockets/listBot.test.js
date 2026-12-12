// 🤖 List Cast's computer players. Run: node --test sockets/listBot.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { answersFor, botList, botBallot } from './listBot.js';
import { LIST_BOT_ANSWERS } from './listBotAnswers.js';
import { LIST_CATEGORIES } from '../db/listCategories.js';
import { compareLists, CARD_ORDER, getCard, normalizeItem } from './listMatching.js';

test('every topic in the game has answers, plenty of them, with no repeats', () => {
    Object.values(LIST_CATEGORIES).flat().forEach((topic) => {
        const answers = LIST_BOT_ANSWERS[topic];
        assert.ok(answers, `no answers for "${topic}"`);
        assert.ok(answers.length >= 14, `only ${answers.length} for "${topic}"`);
        const keys = answers.map(normalizeItem);
        assert.equal(new Set(keys).size, keys.length, `a repeat in "${topic}"`);
        answers.forEach((a) => assert.ok(a.length <= 40, `too long: ${a}`));
    });
});

test('a topic it doesn\'t know borrows from the closest one, or gets nothing', () => {
    assert.equal(answersFor('  pizza TOPPINGS '), LIST_BOT_ANSWERS['Pizza toppings']);
    assert.equal(answersFor('Things in a kitchen'), LIST_BOT_ANSWERS['Kitchen appliances']);
    assert.equal(answersFor('Monster movies'), LIST_BOT_ANSWERS.Monsters);
    assert.deepEqual(answersFor('Zxqv blorp'), []);
    assert.deepEqual(botList('Zxqv blorp', 'threefold'), []);
});

test('each card gets a list of the right size, with no repeats', () => {
    for (let i = 0; i < 300; i++) {
        CARD_ORDER.forEach((cardId) => {
            const list = botList('Zoo animals', cardId);
            const size = getCard(cardId).listSize;
            assert.ok(list.length <= size && list.length >= Math.min(3, size), `${cardId}: ${list.length}`);
            assert.equal(new Set(list).size, list.length);
            list.forEach((a) => assert.ok(LIST_BOT_ANSWERS['Zoo animals'].includes(a)));
        });
    }
});

test('Threefold bots write what people write; Forgotten Four bots write what they don\'t', () => {
    // A person who writes the obvious answers (the front of the list), against a bot
    const person = { seat: 1, name: 'Amy', list: LIST_BOT_ANSWERS.Fruits.slice(0, 5) };
    const matched = (cardId) => {
        let total = 0;
        for (let i = 0; i < 400; i++) {
            const board = compareLists([{ seat: 0, name: 'bot', list: botList('Fruits', cardId) }, person], cardId);
            const mine = board[0].items;
            total += mine.filter((item) => item.matchCount > 0).length / mine.length;
        }
        return total / 400;   // the share of the bot's answers the person wrote too
    };
    const threefold = matched('threefold');
    const forgotten = matched('forgotten_four');
    assert.ok(threefold > 0.5, `threefold matched ${threefold}`);
    assert.ok(forgotten < 0.2, `forgotten four matched ${forgotten}`);
});

test('bots let nearly everything count, and never vote on their own answers', () => {
    const board = [
        { seat: 0, items: [{ id: '0-0', voteKey: 'k1', voteSeats: [0] }, { id: '0-1', voteKey: 'k2', voteSeats: [0] }] },
        { seat: 1, items: [{ id: '1-0', voteKey: 'k3', voteSeats: [1] }] },
    ];
    let downs = 0;
    for (let i = 0; i < 1000; i++) {
        const ballot = botBallot(board, 0);
        assert.ok(!ballot.includes('k1') && !ballot.includes('k2'));
        downs += ballot.length;
    }
    assert.ok(downs < 150, String(downs));
    assert.deepEqual(botBallot(board, 0, () => 0), ['k3']);
    assert.deepEqual(botBallot(null, 0), []);
});
