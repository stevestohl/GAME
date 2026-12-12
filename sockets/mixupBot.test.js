// 🤖 3 Ring Circus's computer players. Run: node --test sockets/mixupBot.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { ART_CAPTIONS, ANY_CAPTIONS, botCaption, botMemeVote, botGuessPlan, artKey, BOT_GUESS_RIGHT } from './mixupBot.js';
import { artMemes } from '../db/memeArt.js';
import { normalizeItem } from './listMatching.js';

const MAX_CAPTION = 120;   // mixup_handler.js

test('every meme we drew has its own captions, and every caption fits', () => {
    const arts = artMemes();
    assert.ok(arts.length >= 20);
    arts.forEach((meme) => {
        const own = ART_CAPTIONS[artKey(meme)];
        assert.ok(own && own.length >= 3, `no captions for ${meme._id}`);
    });
    [...Object.values(ART_CAPTIONS).flat(), ...ANY_CAPTIONS].forEach((c) => assert.ok(c.length <= MAX_CAPTION && c.trim() === c, c));
    assert.ok(ANY_CAPTIONS.length >= 40);
});

test('a bot captions our drawings mostly with their own lines, and uploads with general ones', () => {
    const meme = artMemes().find((m) => m._id === 'art:cat-laptop');
    let own = 0;
    for (let i = 0; i < 400; i++) if (ART_CAPTIONS['cat-laptop'].includes(botCaption(meme))) own++;
    assert.ok(own > 250, String(own));
    const upload = { _id: '665f00000000000000000000', name: 'Stern husky', url: 'https://example.com/husky.jpg' };
    for (let i = 0; i < 50; i++) assert.ok(ANY_CAPTIONS.includes(botCaption(upload)));
});

test('two bots never write the same caption (that would be an instant "great minds" win)', () => {
    const meme = artMemes()[0];
    const taken = [];
    for (let i = 0; i < 30; i++) {
        const caption = botCaption(meme, taken);
        assert.ok(caption);
        assert.ok(!taken.map(normalizeItem).includes(normalizeItem(caption)));
        taken.push(caption);
    }
});

test('a bot votes for someone else\'s caption', () => {
    const captions = [{ id: 'a', playerId: 'bot-1' }, { id: 'b', playerId: 'amy' }, { id: 'c', playerId: 'bob' }];
    for (let i = 0; i < 50; i++) assert.ok(['b', 'c'].includes(botMemeVote(captions, 'bot-1')));
    assert.equal(botMemeVote([{ id: 'a', playerId: 'bot-1' }], 'bot-1'), null);
});

test('Draw It: a few wrong guesses inside the clock, and the word now and then, late', () => {
    let right = 0;
    for (let i = 0; i < 2000; i++) {
        const plan = botGuessPlan('giraffe', 80000, (g) => g === 'giraffe');
        assert.ok(plan.filter((g) => !g.right).length >= 1);
        plan.forEach((g) => {
            assert.ok(g.at > 0 && g.at < 80000);
            if (!g.right) assert.notEqual(g.text, 'giraffe');
        });
        const hit = plan.find((g) => g.right);
        if (hit) {
            right++;
            assert.ok(hit.at >= 80000 * 0.55);
            assert.equal(hit.text, 'giraffe');
        }
        for (let j = 1; j < plan.length; j++) assert.ok(plan[j].at >= plan[j - 1].at);
    }
    assert.ok(Math.abs(right / 2000 - BOT_GUESS_RIGHT) < 0.04, String(right));
    // A wrong guess is never accidentally right
    const plan = botGuessPlan('cat', 80000, (g) => g === 'cat' || g === 'dog');
    plan.filter((g) => !g.right).forEach((g) => assert.ok(!['cat', 'dog'].includes(g.text)));
});
