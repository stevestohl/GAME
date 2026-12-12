// 🎲 Dice Cast: the boxes, the scoring and the dice. Plain functions, no sockets, so they can be checked on their own
// (sockets/dicecastRules.test.js: `node --test sockets/dicecastRules.test.js`).
//
// Five dice, up to three rolls a turn, then one box on your card gets filled (a zero if the dice don't fit it).
// Thirteen boxes, so thirteen rounds. The rules belong to the old public-domain family of five-dice games;
// the names, the card and the words are Dice Cast's own.

import { randomInt } from 'crypto';

export const DICE = 5;
export const ROLLS_PER_TURN = 3;

// The top of the card: each counts only the dice showing that number
export const NUMBER_BOXES = [
    { id: 'ones', face: 1, name: 'Ones' },
    { id: 'twos', face: 2, name: 'Twos' },
    { id: 'threes', face: 3, name: 'Threes' },
    { id: 'fours', face: 4, name: 'Fours' },
    { id: 'fives', face: 5, name: 'Fives' },
    { id: 'sixes', face: 6, name: 'Sixes' },
];
// The top bonus: number boxes that add up to this much or more earn it (three of each number is exactly 63)
export const TOP_BONUS_AT = 63;
export const TOP_BONUS = 35;

// The bottom of the card: the combinations
export const FULL_HOUSE_POINTS = 25;
export const SMALL_RUN_POINTS = 30;
export const BIG_RUN_POINTS = 40;
export const FULL_CAST_POINTS = 50;
export const COMBO_BOXES = [
    { id: 'threeKind', name: 'Three of a Kind' },   // all five dice
    { id: 'fourKind', name: 'Four of a Kind' },     // all five dice
    { id: 'fullHouse', name: 'Full House' },        // three of one number and two of another: 25
    { id: 'smallRun', name: 'Small Straight' },     // four in a row: 30
    { id: 'bigRun', name: 'Large Straight' },       // five in a row: 40
    { id: 'fullCast', name: 'Full Cast' },          // all five the same: 50
    { id: 'chance', name: 'Chance' },               // anything: all five dice
];

export const BOXES = [...NUMBER_BOXES, ...COMBO_BOXES];
export const BOX_IDS = BOXES.map((b) => b.id);
export const ROUNDS = BOXES.length;   // 13
export const isBox = (id) => typeof id === 'string' && BOX_IDS.includes(id);

const sum = (dice) => dice.reduce((total, d) => total + d, 0);
/** How many of each face: counts[1] .. counts[6] */
const countsOf = (dice) => {
    const counts = [0, 0, 0, 0, 0, 0, 0];
    dice.forEach((d) => { counts[d] += 1; });
    return counts;
};
const hasRun = (dice, length) => {
    const faces = new Set(dice);
    for (let start = 1; start + length - 1 <= 6; start++) {
        let ok = true;
        for (let f = start; f < start + length; f++) if (!faces.has(f)) { ok = false; break; }
        if (ok) return true;
    }
    return false;
};

/** Five whole numbers from 1 to 6 */
export const isDice = (dice) => Array.isArray(dice) && dice.length === DICE && dice.every((d) => Number.isInteger(d) && d >= 1 && d <= 6);

/** What these five dice are worth in one box (0 when they don't fit it) */
export function scoreBox(box, dice) {
    if (!isDice(dice)) return 0;
    const counts = countsOf(dice);
    const most = Math.max(...counts);
    const numberBox = NUMBER_BOXES.find((b) => b.id === box);
    if (numberBox) return counts[numberBox.face] * numberBox.face;
    switch (box) {
        case 'threeKind': return most >= 3 ? sum(dice) : 0;
        case 'fourKind': return most >= 4 ? sum(dice) : 0;
        case 'fullHouse': return counts.includes(3) && counts.includes(2) ? FULL_HOUSE_POINTS : 0;
        case 'smallRun': return hasRun(dice, 4) ? SMALL_RUN_POINTS : 0;
        case 'bigRun': return hasRun(dice, 5) ? BIG_RUN_POINTS : 0;
        case 'fullCast': return most === 5 ? FULL_CAST_POINTS : 0;
        case 'chance': return sum(dice);
        default: return 0;
    }
}

/** Every box still open on this card, and what these dice would score in it */
export function optionsFor(card, dice) {
    const options = {};
    BOX_IDS.forEach((id) => { if (card[id] === undefined) options[id] = scoreBox(id, dice); });
    return options;
}

/** A card's totals. `card`: box id -> points, for the boxes filled so far */
export function cardTotals(card = {}) {
    const top = NUMBER_BOXES.reduce((total, b) => total + (card[b.id] || 0), 0);
    const bottom = COMBO_BOXES.reduce((total, b) => total + (card[b.id] || 0), 0);
    const bonus = top >= TOP_BONUS_AT ? TOP_BONUS : 0;
    const filled = BOX_IDS.filter((id) => card[id] !== undefined).length;
    return { top, bonus, bottom, total: top + bonus + bottom, filled };
}

export const isFullCast = (dice) => isDice(dice) && dice.every((d) => d === dice[0]);

/** Roll every die that isn't held. `held`: five true/false. `rng(min, max)` gives a whole number, max not included. */
export function rollDice(dice, held, rng = randomInt) {
    return Array.from({ length: DICE }, (_, i) => (dice && held?.[i] && isDice(dice) ? dice[i] : rng(1, 7)));
}

// The order an away player's turn gives up a box when the dice fit nothing: the ones least likely to matter first
const GIVE_UP_ORDER = ['ones', 'fullCast', 'twos', 'bigRun', 'fourKind', 'threes', 'smallRun', 'fullHouse', 'threeKind', 'fours', 'fives', 'sixes', 'chance'];

/**
 * The box a turn that runs out of time (or a player who's away) fills: the most points, but Chance only when
 * nothing else scores, and a zero in the box that matters least. Returns { box, points }.
 */
export function autoBox(card, dice) {
    const options = optionsFor(card, dice);
    const open = Object.keys(options);
    if (!open.length) return null;
    const scoring = open.filter((id) => id !== 'chance' && options[id] > 0);
    if (scoring.length) {
        const box = scoring.reduce((best, id) => (options[id] > options[best] ? id : best), scoring[0]);
        return { box, points: options[box] };
    }
    if (options.chance !== undefined) return { box: 'chance', points: options.chance };
    const box = GIVE_UP_ORDER.find((id) => options[id] !== undefined) || open[0];
    return { box, points: options[box] };
}

// ===================== 🤖 BOTS =====================
// A computer player (sockets/bots.js) plays like a sensible person, not a perfect one: it chases what its dice are
// already close to, stops rolling when it has something good, and fills the box that's worth the most for the card.

// About what a box is usually worth by the end of a game: a box scores well when it beats this, and a zero costs this
export const BOX_PAR = {
    ones: 2, twos: 5, threes: 8, fours: 11, fives: 14, sixes: 17,
    threeKind: 18, fourKind: 9, fullHouse: 16, smallRun: 20, bigRun: 14, fullCast: 8, chance: 22,
};
const GOOD_ENOUGH = 20;   // a box this far above par: stop rolling and take it

/** How good it would be to put these dice in this box now (points above or below par, plus the top bonus) */
export function boxValue(card, box, dice) {
    const points = scoreBox(box, dice);
    let value = points - BOX_PAR[box];
    const numberBox = NUMBER_BOXES.find((b) => b.id === box);
    if (numberBox) {
        const { top } = cardTotals(card);
        if (top < TOP_BONUS_AT && top + points >= TOP_BONUS_AT) value += TOP_BONUS;
    }
    return value;
}

/** The box a bot fills with these dice: the one worth the most against its par. Returns { box, points } */
export function botBox(card, dice) {
    const open = BOX_IDS.filter((id) => card[id] === undefined);
    if (!open.length || !isDice(dice)) return null;
    const box = open.reduce((best, id) => (boxValue(card, id, dice) > boxValue(card, best, dice) ? id : best), open[0]);
    return { box, points: scoreBox(box, dice) };
}

// The longest run of different faces in a row these dice hold, as [face, face, ...]
const longestRun = (dice) => {
    const faces = new Set(dice);
    let best = [];
    for (let start = 1; start <= 6; start++) {
        const run = [];
        for (let f = start; f <= 6 && faces.has(f); f++) run.push(f);
        if (run.length > best.length) best = run;
    }
    return best;
};

// Hold one die of each of these faces
const holdFaces = (dice, faces) => {
    const left = [...faces];
    return dice.map((d) => {
        const i = left.indexOf(d);
        if (i < 0) return false;
        left.splice(i, 1);
        return true;
    });
};

/**
 * What a bot does after a roll: { stop: true } to fill a box now, or { stop: false, held } to roll the rest again.
 * `rollsLeft`: how many rolls the turn still has.
 */
export function botHolds(card, dice, rollsLeft) {
    if (!isDice(dice) || rollsLeft <= 0) return { stop: true };
    const open = new Set(BOX_IDS.filter((id) => card[id] === undefined));
    const best = botBox(card, dice);
    if (!best) return { stop: true };
    if (boxValue(card, best.box, dice) >= GOOD_ENOUGH) return { stop: true };

    const counts = countsOf(dice);
    const run = longestRun(dice);
    const wantsRun = open.has('bigRun') || open.has('smallRun');

    // Four in a row: go for the big run (or take the small one if that's all that's left)
    if (run.length >= 4 && wantsRun) {
        if (!open.has('bigRun')) return { stop: true };
        return { stop: false, held: holdFaces(dice, run.slice(0, 4)) };
    }

    // The most of one face (the higher face on a tie) is usually the way to go
    let face = 6;
    for (let f = 6; f >= 1; f--) if (counts[f] > counts[face]) face = f;
    const most = counts[face];

    // A full house it still needs: keep it
    if (open.has('fullHouse') && counts.includes(3) && counts.includes(2)) return { stop: true };
    // Three in a row and no pair: try for a run
    if (most < 2 && run.length === 3 && wantsRun) return { stop: false, held: holdFaces(dice, run) };
    if (most >= 2) return { stop: false, held: dice.map((d) => d === face) };
    // Nothing yet: keep the highest die and try again
    const high = Math.max(...dice);
    return { stop: false, held: holdFaces(dice, [high]) };
}
