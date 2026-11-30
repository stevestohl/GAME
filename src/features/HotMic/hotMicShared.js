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

/** The best describer and who got caught most, for the end */
export const gameStats = (room) => {
    const players = Object.values(room.players).filter((p) => !p.isCaster);
    const most = (field) => {
        const top = Math.max(0, ...players.map((p) => p[field] || 0));
        return top > 0 ? { count: top, names: players.filter((p) => (p[field] || 0) === top).map((p) => p.name) } : null;
    };
    return { described: most('described'), caught: most('caught') };
};

/** The narrator's welcome on the TV (the same words every game, so they're saved and reused) */
export const rulesNarration = (target) => [
    'Welcome to Hot Mic!',
    'Two teams. Whoever has the mic sees a phrase on their phone. Describe it to your team, without saying any part of it.',
    'When your team gets it, tap Got it, and the mic goes to the other team.',
    'The mic is ticking, and it gets faster. When it goes live, whoever is holding it gets caught, and the other team scores.',
    `First team to ${target} points wins. Get talking!`,
];

export const RULE_STEPS = [
    { icon: 'mic', title: 'Describe it', text: 'Got the mic? Get your team to say the phrase on your phone. No saying any part of it!' },
    { icon: 'pass', title: 'Pass it on', text: 'They got it? Tap Got it and the mic goes to the other team.' },
    { icon: 'tick', title: 'Hear it tick', text: 'It ticks faster and faster. Nobody knows when it goes live.' },
    { icon: 'buzz', title: "Don't get caught", text: "Holding the mic when it goes live? The other team scores." },
];
