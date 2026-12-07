import { useEffect, useState } from 'react';
import { serverNow } from '../../serverClock.js';

// 🎤 Hot Mic: the settings, the teams and the words the screens share. The server picks the phrases and keeps the
// hidden timer (sockets/hotmic_handler.js); the screens never know when the mic will go live, only how fast it ticks.

export const TEAM_INFO = {
    coral: { name: 'Team Coral', short: 'Coral', color: '#ff6b57', soft: '#ffe3dd' },
    teal: { name: 'Team Teal', short: 'Teal', color: '#14a99a', soft: '#d6f5f1' },
};
export const TEAMS = ['coral', 'teal'];
export const otherTeam = (team) => (team === 'coral' ? 'teal' : 'coral');

// The three ways to play (the same ids as sockets/hotmicRules.js)
export const GAME_TYPE_OPTIONS = [
    { value: 'teams', label: 'Teams', blurb: 'Coral v Teal. Get caught and the other team scores.' },
    { value: 'solo', label: 'No Teams', blurb: 'Everyone for themselves. Fewest catches wins.' },
    { value: 'points', label: 'Points', blurb: 'No teams. Guess it: +200. Describe it: +100. Caught: −100.' },
];
export const DEFAULT_GAME_TYPE = 'teams';
export const isTeamGame = (room) => (room?.gameType || 'teams') === 'teams';
export const POINTS = { guess: 200, describe: 100, caught: -100 };
/** A points change as it's shown: +200, −100 (a real minus sign) */
export const signed = (n) => (n < 0 ? `−${Math.abs(n)}` : `+${n}`);

// Teams play to a score; without teams it's a set number of rounds (the same choices)
export const TARGET_OPTIONS = [3, 5, 7, 10];
export const DEFAULT_TARGET = 5;
export const ROUND_LENGTH_OPTIONS = [
    { value: 'short', label: 'Short' },
    { value: 'medium', label: 'Medium' },
    { value: 'long', label: 'Long' },
];
export const DEFAULT_ROUND_LENGTH = 'medium';
// The same ids as sockets/hotmicWords.js
export const CATEGORY_OPTIONS = [
    { value: 'everything', label: 'Everything' },
    { value: 'everyday', label: 'Around the House' },
    { value: 'food', label: 'Food & Drink' },
    { value: 'places', label: 'Places' },
    { value: 'nature', label: 'Animals & Nature' },
    { value: 'doing', label: 'Things to Do' },
    { value: 'people', label: 'People & Jobs' },
    { value: 'sayings', label: 'Sayings' },
    { value: 'sports', label: 'Sports & Games' },
];
export const DEFAULT_CATEGORY = 'everything';

// How fast the ticking goes at each tempo (ms between ticks): it speeds up twice before the mic goes live
export const TICK_MS = { 1: 640, 2: 400, 3: 210 };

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

export const playersOn = (room, team) => Object.values(room.players)
    .filter((p) => !p.isCaster && p.team === team && (p.isConnected || p.described || p.caught))
    .sort((a, b) => a.joinOrder - b.joinOrder);
export const holderOf = (room) => (room?.holderKey ? Object.values(room.players).find((p) => p.key === room.holderKey) || null : null);

/** The best describer, the best guesser (points game) and who got caught most, for the end */
export const gameStats = (room) => {
    const players = Object.values(room.players).filter((p) => !p.isCaster);
    const most = (field) => {
        const top = Math.max(0, ...players.map((p) => p[field] || 0));
        return top > 0 ? { count: top, names: players.filter((p) => (p[field] || 0) === top).map((p) => p.name) } : null;
    };
    return { described: most('described'), guessed: most('guessed'), caught: most('caught') };
};

/**
 * Without teams: everyone in the game, best first, with their place (players level on everything share it). The
 * same order as the server's (sockets/hotmicRules.js standings).
 *   points -> most points;  solo -> fewest catches, then (once the game's over) most phrases got across. Mid-game a
 *   no-teams place is by catches alone, so players showing the same "Caught 0" share it.
 */
export function standingsOf(room) {
    const val = (p, field) => p[field] || 0;
    const isSettled = room.gameState === 'final' || !!room.isOver;
    const compare = room.gameType === 'points'
        ? (a, b) => val(b, 'points') - val(a, 'points')
        : (a, b) => (val(a, 'caught') - val(b, 'caught')) || (isSettled ? val(b, 'described') - val(a, 'described') : 0);
    const list = Object.values(room.players)
        .filter((p) => !p.isCaster && (p.isConnected || p.described || p.caught || p.guessed || p.points))
        .sort((a, b) => compare(a, b) || a.joinOrder - b.joinOrder);
    return list.map((p, i) => {
        let first = i;
        while (first > 0 && compare(list[first - 1], p) === 0) first -= 1;
        return { player: p, place: first + 1 };
    });
}
export const ordinal = (n) => {
    const tens = n % 100;
    if (tens >= 11 && tens <= 13) return `${n}th`;
    return `${n}${{ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'}`;
};
/**
 * A player's score line without teams: "300 pts", or "Caught 2". At the end of a no-teams game (`detail`) it adds the
 * phrases they got across too, since that settles a tie on catches: "Caught 0 · 6 described".
 */
export const soloScore = (room, p, detail = false) => {
    if (room.gameType === 'points') return `${(p.points || 0) < 0 ? signed(p.points) : p.points || 0} pts`;
    return `Caught ${p.caught || 0}${detail ? ` · ${p.described || 0} described` : ''}`;
};
/** Without teams, the winners' names at the end (more than one is a tie) */
export const winnerNames = (room) => (room.winners || []).map((key) => Object.values(room.players).find((p) => p.key === key)?.name).filter(Boolean);
export const roundsLeftLine = (room) => {
    const left = Math.max(0, room.target - room.round);
    return left ? `${plural(left, 'round')} to go` : 'Last round!';
};

/** The narrator's welcome on the TV (the same words every game, so they're saved and reused) */
export const rulesNarration = (gameType, target) => {
    if (gameType === 'points') {
        return [
            'Welcome to Hot Mic!',
            'No teams this time. Whoever has the mic sees a phrase on their phone. Describe it, without saying any part of it.',
            'When somebody gets it, tap their name. They get two hundred points, you get one hundred, and the mic moves on.',
            'The mic is ticking, and it gets faster. When it goes live, whoever is holding it loses one hundred points.',
            `${target} rounds. Most points wins. Get talking!`,
        ];
    }
    if (gameType === 'solo') {
        return [
            'Welcome to Hot Mic!',
            'No teams this time. Whoever has the mic sees a phrase on their phone. Describe it, without saying any part of it.',
            'When somebody gets it, tap Got it, and the mic goes to the next player.',
            'The mic is ticking, and it gets faster. When it goes live, whoever is holding it gets caught.',
            `${target} rounds. Fewest catches wins. Get talking!`,
        ];
    }
    return [
        'Welcome to Hot Mic!',
        'Two teams. Whoever has the mic sees a phrase on their phone. Describe it to your team, without saying any part of it.',
        'When your team gets it, tap Got it, and the mic goes to the other team.',
        'The mic is ticking, and it gets faster. When it goes live, whoever is holding it gets caught, and the other team scores.',
        `First team to ${target} points wins. Get talking!`,
    ];
};

/** The four rule cards on the TV */
export const ruleSteps = (gameType) => {
    if (gameType === 'points') {
        return [
            { icon: 'mic', title: 'Describe it', text: 'Got the mic? Get anyone to say the phrase on your phone. No saying any part of it!' },
            { icon: 'pass', title: 'Tap who got it', text: `They get ${POINTS.guess} points, you get ${POINTS.describe}, and the mic moves on.` },
            { icon: 'tick', title: 'Hear it tick', text: 'It ticks faster and faster. Nobody knows when it goes live.' },
            { icon: 'buzz', title: "Don't get caught", text: `Holding the mic when it goes live? You lose ${Math.abs(POINTS.caught)} points.` },
        ];
    }
    if (gameType === 'solo') {
        return [
            { icon: 'mic', title: 'Describe it', text: 'Got the mic? Get anyone to say the phrase on your phone. No saying any part of it!' },
            { icon: 'pass', title: 'Pass it on', text: 'Somebody got it? Tap Got it and the mic goes to the next player.' },
            { icon: 'tick', title: 'Hear it tick', text: 'It ticks faster and faster. Nobody knows when it goes live.' },
            { icon: 'buzz', title: "Don't get caught", text: 'Holding the mic when it goes live? That one counts against you.' },
        ];
    }
    return [
        { icon: 'mic', title: 'Describe it', text: 'Got the mic? Get your team to say the phrase on your phone. No saying any part of it!' },
        { icon: 'pass', title: 'Pass it on', text: 'They got it? Tap Got it and the mic goes to the other team.' },
        { icon: 'tick', title: 'Hear it tick', text: 'It ticks faster and faster. Nobody knows when it goes live.' },
        { icon: 'buzz', title: "Don't get caught", text: 'Holding the mic when it goes live? The other team scores.' },
    ];
};
