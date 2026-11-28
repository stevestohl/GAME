import { useEffect, useState } from 'react';
import { serverNow } from '../../serverClock.js';

// 🎲 Dice Cast: the settings, the boxes and the words the screens share.
// The server rolls the dice and scores every box (sockets/dicecastRules.js); it sends each open box's points with
// the dice, so the screens only show them.

export const ROUNDS = 13;
export const ROLLS_PER_TURN = 3;
export const TOP_BONUS_AT = 63;
export const TOP_BONUS = 35;

// The turn clock: 0 is no clock. The server takes the same list (sockets/dicecast_handler.js).
export const TURN_SECONDS_OPTIONS = [0, 30, 45, 60, 90, 120];
export const DEFAULT_TURN_SECONDS = 60;

/** 75 -> "1:15" */
export const clockText = (seconds) => {
    const s = Math.max(0, Math.round(seconds));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
export const turnClockLabel = (seconds) => {
    if (!seconds) return 'Off';
    if (seconds < 60) return `${seconds} sec`;
    return seconds % 60 ? clockText(seconds) : `${seconds / 60} min`;
};

// The card, top to bottom. `hint`: what fills it, in a few words.
export const NUMBER_BOXES = [
    { id: 'ones', face: 1, name: 'Ones', short: '1s', hint: 'Add up the 1s' },
    { id: 'twos', face: 2, name: 'Twos', short: '2s', hint: 'Add up the 2s' },
    { id: 'threes', face: 3, name: 'Threes', short: '3s', hint: 'Add up the 3s' },
    { id: 'fours', face: 4, name: 'Fours', short: '4s', hint: 'Add up the 4s' },
    { id: 'fives', face: 5, name: 'Fives', short: '5s', hint: 'Add up the 5s' },
    { id: 'sixes', face: 6, name: 'Sixes', short: '6s', hint: 'Add up the 6s' },
];
export const COMBO_BOXES = [
    { id: 'threeKind', name: '3 of a Kind', short: '3 Kind', hint: '3 alike: all five count' },
    { id: 'fourKind', name: '4 of a Kind', short: '4 Kind', hint: '4 alike: all five count' },
    { id: 'fullHouse', name: 'Full House', short: 'House', hint: '3 alike and a pair: 25' },
    { id: 'smallRun', name: 'Small Straight', short: 'Sm Str', hint: '4 in a row: 30' },
    { id: 'bigRun', name: 'Large Straight', short: 'Lg Str', hint: '5 in a row: 40' },
    { id: 'fullCast', name: 'Full Cast', short: 'Full Cast', hint: 'All five alike: 50' },
    { id: 'chance', name: 'Chance', short: 'Chance', hint: 'Anything: all five count' },
];
export const BOXES = [...NUMBER_BOXES, ...COMBO_BOXES];
export const boxById = (id) => BOXES.find((b) => b.id === id) || null;
export const boxName = (id) => boxById(id)?.name || id;

/** A card's totals (the server sends these too; this is for a card on its own) */
export const cardTotals = (card = {}) => {
    const top = NUMBER_BOXES.reduce((total, b) => total + (card[b.id] || 0), 0);
    const bottom = COMBO_BOXES.reduce((total, b) => total + (card[b.id] || 0), 0);
    const bonus = top >= TOP_BONUS_AT ? TOP_BONUS : 0;
    return { top, bonus, bottom, total: top + bonus + bottom, filled: BOXES.filter((b) => card[b.id] !== undefined).length };
};

/** Seconds left until the server's `endTime` (null when there's no clock), on the server's clock */
export function useCountdown(endTime) {
    const [timeLeft, setTimeLeft] = useState(null);
    useEffect(() => {
        if (!endTime) { setTimeLeft(null); return undefined; }
        const update = () => setTimeLeft(Math.max(0, Math.ceil((endTime - serverNow()) / 1000)));
        update();
        const timer = setInterval(update, 250);
        return () => clearInterval(timer);
    }, [endTime]);
    return timeLeft;
}

export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const namesList = (names) => (names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);

/** The players' place on the standings, as words: 1 -> "1st" */
export const placeText = (n) => {
    if (n % 100 >= 11 && n % 100 <= 13) return `${n}th`;
    return `${n}${['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;
};

/** The player whose turn it is */
export const turnPlayerOf = (room) => (room?.turn ? Object.values(room.players).find((p) => p.key === room.turn.key) || null : null);

/** The players on the turn order, in order */
export const playersInOrder = (room) => {
    const byKey = new Map(Object.values(room.players).filter((p) => !p.isCaster).map((p) => [p.key, p]));
    const listed = (room.order || []).map((key) => byKey.get(key)).filter(Boolean);
    if (listed.length) return listed;
    return [...byKey.values()].filter((p) => p.isConnected).sort((a, b) => a.joinOrder - b.joinOrder);
};

/** What the last filled box says, for the banner: "Ann +25 Full House" */
export const scoredLine = (room) => {
    const { turn } = room;
    if (!turn?.scored) return '';
    const who = turnPlayerOf(room)?.name || 'Someone';
    const { box, points } = turn.scored;
    if (points === 0) return `${who} takes a zero in ${boxName(box)}`;
    return `${who} scores ${points} in ${boxName(box)}`;
};

/** Why a turn played itself */
export const autoLine = (room) => {
    const who = turnPlayerOf(room)?.name || 'This player';
    if (room.turn?.auto === 'time') return `Time's up: ${who}'s best box was filled for them`;
    if (room.turn?.auto === 'away') return `${who} is away: their turn played itself`;
    return '';
};

/** The narrator's welcome on the TV */
export const rulesNarration = () => [
    'Welcome to Dice Cast!',
    'On your turn, roll five dice up to three times. Between rolls, tap the dice you want to keep on your phone.',
    'Then fill one box on your card with your dice. If they fit nothing, you take a zero somewhere.',
    'Score sixty three or more in the numbers for a thirty five point bonus.',
    'And five of a kind is a Full Cast, worth fifty!',
    'Thirteen rounds. Highest card wins. Let\'s roll!',
];

export const RULE_STEPS = [
    { icon: 'roll', title: 'Roll', text: 'Five dice, up to three rolls a turn.' },
    { icon: 'hold', title: 'Hold', text: 'Tap the dice you want to keep on your phone, then roll the rest.' },
    { icon: 'card', title: 'Fill a box', text: 'One box a turn, a zero if nothing fits. 13 boxes, 13 rounds.' },
    { icon: 'star', title: 'Go big', text: '63+ in the numbers earns 35 more. Five alike is a Full Cast: 50!' },
];
