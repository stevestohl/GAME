// 🎭 Fake Out's rules. Run: node --test sockets/fakeoutRules.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import {
    isSameAnswer, isTruth, cleanFake, questionProblem, buildOptions, ownOption, scoreRound, revealOrder,
    revealDuration, leadersOf, voteSeconds, isRounds, isWriteTime, MIN_OPTIONS, FOOL_POINTS, TRUTH_POINTS, MAX_FAKE_LENGTH,
} from './fakeoutRules.js';

const Q = (a, accept = [], fakes = ['one fake', 'two fake', 'three fake']) => ({ q: 'Something is _____.', a, accept, fakes });
// A random number generator that always gives the same numbers, so the shuffles can be checked
const seeded = (seed = 1) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

// A few of the real questions (the rest are in MongoDB, edited on the admin site)
const SAMPLES = [
    { q: 'A group of ferrets is called a _____.', a: 'business', accept: ['busyness', 'fesnyng'], fakes: ['mischief', 'scramble', 'slink'] },
    { q: 'Wombats are famous for pooping in the shape of _____.', a: 'cubes', accept: ['squares', 'little cubes', 'dice', 'boxes'], fakes: ['stars', 'spirals', 'perfect spheres'] },
    { q: 'Under all that white fur, polar bears have _____ skin.', a: 'black', accept: ['dark', 'dark grey', 'blackish'], fakes: ['pink', 'blue', 'white'] },
    { q: 'Häagen-Dazs ice cream was started in _____.', a: 'New York', accept: ['the Bronx', 'New York City', 'NYC', 'America', 'USA', 'the US', 'the United States'], fakes: ['Copenhagen', 'Amsterdam', 'Oslo'] },
];
const asSaved = (q) => ({ question: q.q, answer: q.a, accept: q.accept, fakes: q.fakes });

test('a question is checked before it is saved: a blank, a short real answer, three fakes that are all false', () => {
    SAMPLES.forEach((q) => assert.equal(questionProblem(asSaved(q)), null, q.q));
    const good = asSaved(SAMPLES[0]);
    assert.match(questionProblem({ ...good, question: 'A group of ferrets is called a business.' }), /blank/);
    assert.match(questionProblem({ ...good, answer: '  ' }), /missing/);
    assert.match(questionProblem({ ...good, answer: 'x'.repeat(MAX_FAKE_LENGTH + 1) }), /limited/);
    assert.match(questionProblem({ ...good, fakes: ['mischief', 'scramble'] }), /at least 3/);
    assert.match(questionProblem({ ...good, fakes: ['mischief', 'scramble', 'The Business'] }), /counts as the real answer/);
    assert.match(questionProblem({ ...good, fakes: ['mischief', 'scramble', 'fesnyng'] }), /counts as the real answer/);
    assert.match(questionProblem({ ...good, fakes: ['mischief', 'scramble', 'Mischiefs'] }), /twice/);
    assert.match(questionProblem({ ...good, fakes: ['mischief', 'scramble', 'y'.repeat(MAX_FAKE_LENGTH + 1)] }), /longer/);
    assert.equal(questionProblem({ question: 'Cats can\'t taste _____.', answer: 'sweetness', fakes: ['salt', 'sour things', 'bitterness'] }), null);
});

test('the real answer is spotted however it is typed', () => {
    const flamingos = Q('flamboyance');
    assert.ok(isTruth('Flamboyance', flamingos));
    assert.ok(isTruth('a flamboyance', flamingos));
    assert.ok(isTruth('  FLAMBOYANCE!! ', flamingos));
    assert.ok(isTruth('flamboyence', flamingos));          // a typo in a long word
    assert.ok(!isTruth('flamingo party', flamingos));

    const hiccups = Q('68');
    assert.ok(isTruth('sixty eight', hiccups));
    assert.ok(isTruth('Sixty-eight', hiccups));
    assert.ok(isTruth('68 years', Q('68', ['68 years'])));
    assert.ok(!isTruth('69', hiccups));
    assert.ok(!isTruth('6', hiccups));

    assert.ok(isTruth('one hundred and sixteen', Q('116')));
    assert.ok(isTruth('a hundred', Q('100')));
    assert.ok(isTruth('4am', Q('4 a.m.')));
    assert.ok(isTruth('4 AM', Q('4 a.m.')));
    assert.ok(isTruth('jello', Q('Jell-O')));
    assert.ok(isTruth('Seuss', Q('Dr. Seuss', ['Seuss'])));
    assert.ok(isTruth('dr seuss', Q('Dr. Seuss')));
    assert.ok(isTruth('Potato Head', Q('Mr. Potato Head')));
    assert.ok(isTruth('it was a moth', Q('moth')));
    assert.ok(isTruth('moths', Q('moth')));
    assert.ok(isTruth('hotdog', Q('hot dog')));
    assert.ok(isTruth('Mars & Murrie', Q('Mars and Murrie')));
    assert.ok(isTruth('99.8%', Q('99.8')));
    assert.ok(isTruth("Kings George's", Q('King George')));
    assert.ok(isTruth('Häagen', Q('Haagen')));
    // ...and other true answers count too
    assert.ok(isTruth('blood', Q('brain', ['blood'])));
});

test('different answers stay different', () => {
    assert.ok(!isSameAnswer('moose', 'mouse'));          // short words must match exactly
    assert.ok(!isSameAnswer('snack', 'smack'));
    assert.ok(!isSameAnswer('38', '40'));
    assert.ok(!isSameAnswer('1977', '1971'));
    assert.ok(!isSameAnswer('', 'anything'));
    assert.ok(!isSameAnswer('the', 'a'));                // nothing left once "a"/"the" are gone
    assert.ok(isSameAnswer('A talking fish', 'talking fishes'));
});

test('every question knows its own answer and its other wordings', () => {
    SAMPLES.forEach((q) => {
        assert.ok(isTruth(q.a, q), q.q);
        assert.ok(isTruth(q.a.toUpperCase(), q), q.q);
        q.accept.forEach((a) => assert.ok(isTruth(a, q), a));
    });
});

test('a fake is tidied up for the screen', () => {
    assert.equal(cleanFake('  a   lazy\tdonkey.  '), 'a lazy donkey');
    assert.equal(cleanFake('x'.repeat(80)).length, MAX_FAKE_LENGTH);
    assert.equal(cleanFake('...'), '');
    assert.equal(cleanFake(null), '');
});

test('settings are checked', () => {
    assert.ok(isRounds(5) && isRounds('3') && !isRounds(4) && !isRounds('toString'));
    assert.ok(isWriteTime(60) && !isWriteTime(10));
    assert.equal(voteSeconds(4), 28);
    assert.equal(voteSeconds(30), 45);
});

test('the answer list: the truth, every fake, and ours to make at least four', () => {
    const q = Q('flamboyance', [], ['parade', 'blush', 'pinkening']);
    const two = buildOptions(q, [{ key: 'ann', text: 'flock' }, { key: 'ben', text: 'pink party' }], seeded(2));
    assert.equal(two.length, MIN_OPTIONS);
    assert.equal(two.filter((o) => o.kind === 'truth').length, 1);
    assert.equal(two.filter((o) => o.kind === 'house').length, 1);
    assert.deepEqual(two.map((o) => o.id).sort(), ['o1', 'o2', 'o3', 'o4']);
    assert.equal(ownOption(two, 'ann').text, 'flock');
    assert.equal(ownOption(two, 'nobody'), null);

    const many = buildOptions(q, ['a', 'b', 'c', 'd', 'e'].map((key) => ({ key, text: `fake ${key}` })), seeded(5));
    assert.equal(many.length, 6);
    assert.equal(many.filter((o) => o.kind === 'house').length, 0);

    // Ours never repeat a player's fake
    const clash = buildOptions(q, [{ key: 'ann', text: 'Parade' }], seeded(7));
    assert.equal(clash.filter((o) => isSameAnswer(o.text, 'parade')).length, 1);
    assert.equal(clash.length, MIN_OPTIONS);
});

test('points: 100 for each person you fool, 50 for finding the truth, nothing for picking your own', () => {
    const options = [
        { id: 'o1', text: 'truth', kind: 'truth', authorKey: null },
        { id: 'o2', text: 'ann fake', kind: 'fake', authorKey: 'ann' },
        { id: 'o3', text: 'ben fake', kind: 'fake', authorKey: 'ben' },
        { id: 'o4', text: 'ours', kind: 'house', authorKey: null },
        { id: 'o5', text: 'cal fake', kind: 'fake', authorKey: 'cal' },
    ];
    // cal picking his own fake doesn't count
    const round = scoreRound(options, { ann: 'o3', ben: 'o2', cal: 'o5', dee: 'o1', eve: 'o4', fay: 'o2', gus: 'o2' });
    assert.equal(round.points.ann, 3 * FOOL_POINTS);
    assert.equal(round.points.ben, FOOL_POINTS);
    assert.equal(round.points.dee, TRUTH_POINTS);
    assert.equal(round.points.eve, undefined);
    assert.equal(round.points.cal, undefined);
    assert.deepEqual(round.fooled, { ann: 3, ben: 1 });
    assert.deepEqual(round.found, ['dee']);
    assert.equal(round.fellFor.eve, 'o4');
    // The reveal: picked fakes fewest votes first, then the truth, then the ones nobody picked
    assert.deepEqual(round.results.map((r) => r.id), ['o3', 'o4', 'o2', 'o1', 'o5']);
    assert.ok(round.results[4].quiet);
    assert.deepEqual(round.results.find((r) => r.id === 'o2').voterKeys, ['ben', 'fay', 'gus']);
    assert.equal(revealDuration(round.results), 1500 + 3 * 4500 + 5500 + 10500);
    // Votes for options that don't exist are ignored
    assert.deepEqual(scoreRound(options, { ann: 'o99' }).points, {});
});

test('the reveal order puts the truth after every fake somebody fell for', () => {
    const order = revealOrder([
        { id: 't', kind: 'truth', voterKeys: [] },
        { id: 'a', kind: 'fake', voterKeys: ['x', 'y'] },
        { id: 'b', kind: 'house', voterKeys: ['z'] },
    ]);
    assert.deepEqual(order.map((r) => r.id), ['b', 'a', 't']);
});

test('whoever has the top score leads (ties share it)', () => {
    assert.deepEqual(leadersOf([{ name: 'a', score: 0 }]), []);
    assert.deepEqual(leadersOf([{ name: 'a', score: 300 }, { name: 'b', score: 300 }, { name: 'c', score: 50 }]).map((p) => p.name), ['a', 'b']);
});
