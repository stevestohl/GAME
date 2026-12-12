// 🤖 List Cast's computer players: the list a bot writes for a topic, and how it votes.
// Plain functions, no sockets: node --test sockets/listBot.test.js
//
// The answers come from sockets/listBotAnswers.js (most obvious first). The round's card decides which end a bot
// leans on: One-on-One wants exactly one other player to match, so a long list of everyday answers; Threefold wants
// matches, so the obvious ones; Forgotten Four wants answers nobody else wrote, so the odd ones. Bots vote like
// easygoing players: nearly everything counts.

import { LIST_BOT_ANSWERS } from './listBotAnswers.js';
import { getCard } from './listMatching.js';

const STOP_WORDS = new Set(['things', 'thing', 'that', 'are', 'you', 'your', 'in', 'a', 'an', 'the', 'of', 'at', 'on', 'to',
    'do', 'with', 'for', 'or', 'and', 'can', 'be', 'is', 'people', 'might', 'say', 'find', 'see', 'hear', 'buy', 'make', 'have']);
const wordsOf = (text) => String(text || '').toLowerCase().replace(/[^a-z\s']/g, ' ').split(/\s+/)
    .map((w) => w.replace(/'s$/, '').replace(/s$/, ''))
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));

const TOPICS = Object.keys(LIST_BOT_ANSWERS);
const byLower = Object.fromEntries(TOPICS.map((t) => [t.trim().toLowerCase(), t]));

/** The answers a bot knows for a topic: its own list, the closest topic's, or none */
export function answersFor(topic) {
    const exact = byLower[String(topic || '').trim().toLowerCase()];
    if (exact) return LIST_BOT_ANSWERS[exact];
    const words = new Set(wordsOf(topic));
    if (!words.size) return [];
    // The most words in common, and on a tie the topic those words cover most of ("Monster movies": Monsters, not
    // Snacks at the movies)
    let best = null;
    let bestScore = 0;
    TOPICS.forEach((t) => {
        const own = wordsOf(t);
        const shared = own.filter((w) => words.has(w)).length;
        const score = shared ? shared + shared / own.length / 2 : 0;
        if (score > bestScore) { best = t; bestScore = score; }
    });
    return best ? LIST_BOT_ANSWERS[best] : [];
}

// Pick `count` answers without repeats, favouring the front of the list (lean 'front') or the back ('back')
const leaning = (answers, count, lean, rng) => {
    const pool = answers.map((text, i) => {
        const fromFront = i / Math.max(1, answers.length - 1);
        const weight = lean === 'front' ? 1 - fromFront * 0.85 : lean === 'back' ? 0.05 + fromFront ** 2 : 1;
        return { text, weight };
    });
    const out = [];
    while (out.length < count && pool.length) {
        const total = pool.reduce((sum, p) => sum + p.weight, 0);
        let roll = rng() * total;
        let i = 0;
        while (i < pool.length - 1 && roll >= pool[i].weight) { roll -= pool[i].weight; i++; }
        out.push(pool[i].text);
        pool.splice(i, 1);
    }
    return out;
};

/** The list a bot writes for this topic and card (never longer than the card allows; empty if it knows nothing) */
export function botList(topic, cardId, rng = Math.random) {
    const answers = answersFor(topic);
    const card = getCard(cardId);
    if (!answers.length) return [];
    if (card.id === 'one_on_one') return leaning(answers, Math.min(card.listSize, 6 + Math.floor(rng() * 4)), 'front', rng);
    if (card.id === 'threefold') return leaning(answers.slice(0, 8), card.listSize, 'front', rng);
    return leaning(answers, card.listSize, 'back', rng);
}

/**
 * A bot's ballot: the answers up for a vote that it says DON'T count (List Cast's submit_votes).
 * It lets nearly everything through: each answer it may vote on has a small chance of a thumbs down.
 */
export function botBallot(board, seat, rng = Math.random) {
    const ballot = [];
    (board || []).forEach((entry) => (entry.items || []).forEach((item) => {
        if (!item.voteKey || (item.voteSeats || []).includes(seat) || ballot.includes(item.voteKey)) return;
        if (rng() < 0.06) ballot.push(item.voteKey);
    }));
    return ballot;
}
