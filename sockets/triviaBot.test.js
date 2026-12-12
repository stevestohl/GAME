// 🤖 Trivia for bots. Run: node --test sockets/triviaBot.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { botAnswer, chanceRight, answerDelay } from './triviaBot.js';

const options = ['Paris', 'Rome', 'Madrid', 'Berlin'];

test('a bot always taps one of the answers on offer', () => {
    for (let i = 0; i < 200; i++) assert.ok(options.includes(botAnswer(options, 'Paris', 'medium')));
    assert.equal(botAnswer([], 'Paris', 'easy'), null);
    // True/false questions work too
    for (let i = 0; i < 50; i++) assert.ok(['True', 'False'].includes(botAnswer(['True', 'False'], 'True', 'hard')));
});

test('it gets easy ones right more often than hard ones, but not every time', () => {
    const rate = (level) => {
        let right = 0;
        for (let i = 0; i < 4000; i++) if (botAnswer(options, 'Paris', level) === 'Paris') right++;
        return right / 4000;
    };
    const easy = rate('easy');
    const hard = rate('hard');
    assert.ok(Math.abs(easy - chanceRight('easy')) < 0.04, `easy ${easy}`);
    assert.ok(Math.abs(hard - chanceRight('hard')) < 0.04, `hard ${hard}`);
    assert.ok(easy > hard);
    assert.equal(chanceRight(undefined), chanceRight('medium'));
});

test('it answers inside the clock, never in the last five seconds', () => {
    for (let i = 0; i < 500; i++) {
        const ms = answerDelay(25000);
        assert.ok(ms >= 2000 && ms <= 20000, String(ms));
    }
    assert.ok(answerDelay(25000, () => 0) < answerDelay(25000, () => 1));
});
