import { useEffect, useState } from 'react';
import { BACKEND_URL } from './siteConfig.js';
import { getToken, onAuthChange } from './auth.js';

// 🙈 Which games and decks this visitor may see, from the server (db/gameVisibility.js).
// The menus show the last answer straight away (the server can take a minute to wake up) and update when
// the new one arrives. Hiding here is for tidiness: the server also refuses to start a hidden game.

const URL = `${BACKEND_URL}/api/visible-games`;
const CACHE_KEY = 'tcVisibleGames';
const REFRESH_MS = 30000;

const readCache = () => {
    try { return JSON.parse(localStorage.getItem(CACHE_KEY)); } catch { return null; }
};

let state = { games: readCache(), confirmed: false };
let lastFetch = 0;
const listeners = new Set();

const publish = (next) => {
    state = next;
    listeners.forEach((listener) => listener(state));
};

let requestNumber = 0;
const refresh = async () => {
    lastFetch = Date.now();
    requestNumber += 1;
    const mine = requestNumber;
    try {
        const token = getToken();
        const response = await fetch(URL, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
        if (!response.ok) return;
        const { games } = await response.json();
        if (mine !== requestNumber) return;   // signing in or out mid-request: only the newest counts
        try { localStorage.setItem(CACHE_KEY, JSON.stringify(games)); } catch { /* private mode */ }
        publish({ games, confirmed: true });
    } catch {
        // The server's asleep or unreachable: keep what we have
    }
};

onAuthChange(() => {
    // Signed in or out: what was showing no longer applies
    publish({ ...state, confirmed: false });
    refresh();
});

/** `decks` is a list from cardDecks.js. Each deck in the answer knows if it's `hidden` (a badge for the owner). */
const describeDecks = (entry, decks) => {
    if (!entry) return decks;
    return decks.flatMap((deck) => {
        const known = entry.decks.find((d) => d.id === deck.id);
        return known ? [{ ...deck, hidden: known.hidden }] : [];
    });
};

export function useGameVisibility() {
    const [current, setCurrent] = useState(state);

    useEffect(() => {
        listeners.add(setCurrent);
        setCurrent(state);
        if (Date.now() - lastFetch > REFRESH_MS) refresh();
        return () => listeners.delete(setCurrent);
    }, []);

    const entryFor = (id) => current.games?.find((g) => g.id === id);
    return {
        // true once the server has answered for whoever is signed in right now
        confirmed: current.confirmed,
        canSeeGame: (id) => (current.games ? !!entryFor(id) : true),
        isGameHidden: (id) => !!entryFor(id)?.hidden,
        visibleDecks: (id, decks) => describeDecks(entryFor(id), decks),
    };
}

/** A deck picker with a preselected deck: if that deck is hidden, move to the first one that isn't */
export function useKeepDeckVisible(decks, selected, select) {
    const firstVisible = decks[0]?.id;
    const isVisible = decks.some((deck) => deck.id === selected);
    useEffect(() => {
        if (!isVisible && firstVisible) select(firstVisible);
    }, [isVisible, firstVisible]);
}
