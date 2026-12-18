import { useEffect, useSyncExternalStore } from 'react';

/**
 * 🎨 Which look the animated background is wearing right now.
 * The background is rendered once (in Page.jsx); any screen can re-theme it
 * with useSetBackgroundTheme() and it snaps back to 'home' when that screen leaves.
 *
 * theme: a key of THEMES in AnimatedBackground.jsx ('home', 'couchcast', 'halloween', 'holiday', 'circus', 'trivia', 'animals', 'jeffinitely', 'spring', 'snacks', 'town', 'spades', 'wordweave', 'dicecast', 'hotmic', 'fakeout', 'newsquiz')
 * cover: true lifts the background above the nav bar (used by the fullscreen TV screens)
 */
const DEFAULT_THEME = { theme: 'home', cover: false };

let current = DEFAULT_THEME;
const listeners = new Set();

const setBackgroundTheme = (next) => {
    if (next.theme === current.theme && next.cover === current.cover) return;
    current = next;
    // Also stamped on <html> so plain CSS can follow the theme (e.g. the shimmer borders)
    document.documentElement.dataset.gtTheme = next.theme;
    listeners.forEach((listener) => listener());
};

const subscribe = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};

// Read the current theme (used by AnimatedBackground)
export function useBackgroundTheme() {
    return useSyncExternalStore(subscribe, () => current);
}

// Wear a theme for as long as the calling component is on screen
export function useSetBackgroundTheme(theme, cover = false) {
    useEffect(() => {
        setBackgroundTheme({ theme, cover });
        return () => setBackgroundTheme(DEFAULT_THEME);
    }, [theme, cover]);
}

// Couch Cast: each card deck (expansion) gets its own background
export function couchCastTheme(expansion) {
    if (expansion === 'holiday') return 'holiday';
    if (expansion === 'jeffinitely') return 'jeffinitely';   // 📼 sunset, neon grid and retro junk
    if (expansion === 'spring') return 'spring';             // 🌷 Full Bloom: spring sky, a meadow and flowers everywhere
    if (expansion === 'snacks') return 'snacks';             // 🍔 Snack Attack: a drive-thru's parking lot at night
    return expansion === 'halloween' ? 'halloween' : 'couchcast';
}

// List Cast and Listopia: purple, or Halloween orange for the Halloween deck
export function listsTheme(expansion) {
    return expansion === 'halloween' ? 'halloween' : 'lists';
}

// 3 Ring Circus (Temple Mix Up): the big top, from the lobby to the last round
export function mixupTheme() {
    return 'circus';
}

// Trivia Cast: each question deck gets its own background
export function triviaCastTheme(expansion) {
    if (expansion === 'halloween') return 'halloween';
    if (expansion === 'animals') return 'animals';
    return 'trivia';
}
