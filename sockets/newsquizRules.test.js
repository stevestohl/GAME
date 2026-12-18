import test from 'node:test';
import assert from 'node:assert/strict';
import { answerSeconds, nextStep, optionsFor, scoreQuestion, truthAt, REVEAL } from './newsquizRules.js';
import { goesLiveAt, isDeckWeek, deckWeeks, questionLines, revealLine, segmentOf } from '../shared/newsQuiz.js';
import { rowProblem, isEmptyRow, deckStatus } from '../db/newsDecks.js';

const choice = { slot: 1, type: 'choice', question: 'Who?', answer: 'A goat', wrong: ['B', 'C', 'D'] };
const tf = { slot: 2, type: 'truefalse', question: 'It happened.', answer: 'False', wrong: [] };
const fake = { slot: 3, type: 'fakeout', question: 'It was _____.', answer: 'the moon', accept: ['moon'], fakes: ['a hat', 'soup', 'jazz'] };

test('a whole deck plays in order, with bumpers only where there are some', () => {
    const questions = Array.from({ length: 20 }, (_, i) => ({ ...(i % 3 === 2 ? fake : choice), slot: i + 1, leadIn: i === 1 ? { line: 'hi' } : null, leadOut: i === 1 ? { line: 'bye' } : null }));
    const seen = [];
    let at = { state: 'rules', index: 0 };
    while (at.state !== 'final') { at = nextStep(at.state, at.index, questions); seen.push(at.state); assert.ok(seen.length < 200); }
    const count = (state) => seen.filter((s) => s === state).length;
    assert.equal(count('segment'), 4);
    assert.equal(count('scores'), 3);
    assert.equal(count('reveal'), 20);
    assert.equal(count('write'), 6);
    assert.equal(count('vote'), 6);
    assert.equal(count('question'), 14);
    assert.equal(count('leadin'), 1);
    assert.equal(count('leadout'), 1);
    assert.deepEqual(seen.slice(0, 7), ['segment', 'question', 'reveal', 'leadin', 'question', 'reveal', 'leadout']);
});

test('a half-written deck still plays through', () => {
    const questions = [{ ...choice, slot: 4 }, { ...tf, slot: 12 }];
    const seen = [];
    let at = { state: 'rules', index: 0 };
    while (at.state !== 'final') { at = nextStep(at.state, at.index, questions); seen.push(at.state); }
    assert.deepEqual(seen, ['segment', 'question', 'reveal', 'scores', 'segment', 'question', 'reveal', 'final']);
});

test('options: one right answer each, and nothing says which', () => {
    assert.deepEqual(optionsFor(tf).map((o) => [o.text, o.kind]), [['True', 'wrong'], ['False', 'truth']]);
    const four = optionsFor(choice);
    assert.equal(four.length, 4);
    assert.equal(four.filter((o) => o.kind === 'truth').length, 1);
    const mixed = optionsFor(fake, [{ key: 'a', text: 'a shoe' }]);
    assert.equal(mixed.length, 4);
    assert.ok(mixed.every((o) => /^[A-Z]/.test(o.text)));
});

test('points: 100, 50, and 100 plus 50 for each player fooled', () => {
    const c = optionsFor(choice);
    const right = c.find((o) => o.kind === 'truth').id;
    const wrong = c.find((o) => o.kind === 'wrong').id;
    assert.deepEqual(scoreQuestion(choice, c, { a: right, b: wrong }).points, { a: 100 });
    assert.deepEqual(scoreQuestion(tf, optionsFor(tf), { a: 'o2', b: 'o1' }).points, { a: 50 });
    const f = optionsFor(fake, [{ key: 'a', text: 'a shoe' }, { key: 'b', text: 'a boat' }]);
    const truth = f.find((o) => o.kind === 'truth').id;
    const byA = f.find((o) => o.authorKey === 'a').id;
    const score = scoreQuestion(fake, f, { a: truth, b: byA, c: byA });
    assert.deepEqual(score.points, { a: 200 });
    assert.deepEqual(score.fooled, { a: 2 });
    assert.equal(truthAt(score.results), REVEAL.suspense + REVEAL.fake);
    // Picking your own fake never counts
    assert.deepEqual(scoreQuestion(fake, f, { a: byA }).points, {});
});

test('clocks grow with the question', () => {
    assert.ok(answerSeconds({ ...choice, question: 'word '.repeat(40) }) > answerSeconds(choice));
    assert.ok(answerSeconds(fake) >= 50);
});

test('weeks: every other Friday, live Thursday 6 PM Pacific in winter and summer', () => {
    assert.equal(goesLiveAt('2026-12-25').toISOString(), '2026-12-25T02:00:00.000Z');
    assert.equal(goesLiveAt('2027-07-09').toISOString(), '2027-07-09T01:00:00.000Z');
    assert.ok(isDeckWeek('2027-01-08'));
    assert.ok(!isDeckWeek('2027-01-01'));
    assert.ok(!isDeckWeek('2026-12-11'));
    assert.deepEqual(deckWeeks(Date.parse('2026-12-17')).slice(0, 2), ['2026-12-25', '2027-01-08']);
    assert.deepEqual([1, 5, 6, 20].map(segmentOf), [0, 0, 1, 3]);
});

test('what a row still needs', () => {
    assert.equal(rowProblem(null), 'Empty');
    assert.ok(isEmptyRow({ type: 'fakeout', wrong: [], pictures: [] }));
    assert.ok(!isEmptyRow({ type: 'truefalse', isTrue: false }));
    assert.equal(rowProblem(choice), null);
    assert.equal(rowProblem({ ...choice, wrong: ['B', 'C'] }), 'Needs 3 wrong choices');
    assert.equal(rowProblem({ ...choice, wrong: ['B', 'C', 'a goat'] }), 'Two of the choices are the same');
    assert.equal(rowProblem({ type: 'truefalse', question: 'x', isTrue: null }), 'Needs the answer: true or false');
    assert.equal(rowProblem({ type: 'truefalse', question: 'x', isTrue: false }), null);
    assert.equal(rowProblem(fake), null);
    assert.match(rowProblem({ ...fake, fakes: ['Moon', 'b', 'c'] }), /counts as the real answer/);
});

test('a deck goes live by itself', () => {
    const liveAt = new Date('2026-12-25T02:00:00Z');
    assert.equal(deckStatus(null), 'draft');
    assert.equal(deckStatus({ ready: false, liveAt }), 'draft');
    assert.equal(deckStatus({ ready: true, liveAt }, liveAt.getTime() - 1), 'scheduled');
    assert.equal(deckStatus({ ready: true, liveAt }, liveAt.getTime()), 'live');
});

test('what the host says', () => {
    assert.equal(revealLine({ type: 'fakeout', question: 'It was _____.', answer: 'the moon' }), 'It was the moon.');
    assert.equal(revealLine({ type: 'fakeout', question: 'What was it?', answer: 'The moon' }), 'The real answer: The moon.');
    assert.equal(questionLines({ ...choice, leadOutLine: 'Bye.' }).length, 3);
});
