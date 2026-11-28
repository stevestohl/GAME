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
