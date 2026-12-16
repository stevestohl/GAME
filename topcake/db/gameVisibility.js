import SiteSettings from "../models/SiteSettings.js";
import { GAMES, findGame } from "./gameCatalog.js";

// 🙈 Which games and decks are hidden from the public. The owner still sees and plays them after signing in
// with the key in the nav bar; everyone else can't see them on the menus or start a room with them.
// Joining a room is always open, so friends scanning the QR code never need an account.

// The switches are on another site, so the choices are read again every so often
const SETTINGS_MS = 15 * 1000;
let settings = null;
let settingsAt = 0;

const load = async () => {
    if (settings && Date.now() - settingsAt < SETTINGS_MS) return settings;
    const doc = await SiteSettings.findById('site').lean();
    settings = new Map(Object.entries(doc?.hidden || {}));
    settingsAt = Date.now();
    return settings;
};

const keyFor = (game, deck) => (deck ? `${game}/${deck}` : game);
const isHidden = (map, game, deck) => !!map.get(keyFor(game.id, deck));

// 🔑 Accounts live on Game Temple's server, so it's the one that says who a sign-in token belongs to.
// (That server is only asked when someone signed in shows up: the public never depends on it.)
const GAME_TEMPLE = process.env.GAME_TEMPLE_URL || (process.env.RENDER ? 'https://game-temple-backend.onrender.com' : 'http://localhost:5005');
const OWNER_CHECK_MS = 60 * 1000;
const ownerChecks = new Map();   // token -> { isOwner, at }

export const isOwnerToken = async (token) => {
    if (!token || typeof token !== 'string') return false;
    const known = ownerChecks.get(token);
    if (known && Date.now() - known.at < OWNER_CHECK_MS) return known.isOwner;
    try {
        const response = await fetch(`${GAME_TEMPLE}/api/admin/me`, {
            headers: { Authorization: `Bearer ${token}` },
            signal: AbortSignal.timeout(20 * 1000),   // it may be waking up
        });
        const isOwner = response.ok && (await response.json()).user?.role === 'owner';
        if (ownerChecks.size > 100) ownerChecks.clear();
        ownerChecks.set(token, { isOwner, at: Date.now() });
        return isOwner;
    } catch (err) {
        console.error('[Visibility] Could not check a sign-in:', err.message);
        return false;
    }
};

const describe = (map) => GAMES.map((game) => ({
    id: game.id,
    hidden: isHidden(map, game),
    decks: game.decks.map(({ id }) => ({ id, hidden: isHidden(map, game, id) })),
}));

/** The games and decks this person may see. Hidden ones aren't even mentioned to the public. */
export const gamesFor = async (isOwner) => {
    const all = describe(await load());
    if (isOwner) return all;
    return all.filter((g) => !g.hidden).map((g) => ({ ...g, decks: g.decks.filter((d) => !d.hidden) }));
};

/**
 * Wraps a game's `createRoom` socket handler: a hidden game or deck only starts for the owner.
 * `game`: the game's id, or a function from the request to its id. The sign-in token comes from
 * src/socket.js, which adds it to every createRoom. A refused host gets `gameHidden` back.
 */
export const guardCreateRoom = (game, socket, handler) => async (data = {}) => {
    const entry = findGame(typeof game === 'function' ? game(data) : game);
    try {
        const map = await load();
        const deck = typeof data.expansion === 'string' && data.expansion.trim() ? data.expansion.trim().toLowerCase() : 'core';
        const hasDeck = entry.decks.some((d) => d.id === deck);
        const blocked = isHidden(map, entry) || (hasDeck && isHidden(map, entry, deck));
        if (blocked && !await isOwnerToken(data.authToken)) {
            socket.emit('gameHidden');
            return;
        }
    } catch (err) {
        // Can't read the settings: games stay open
        console.error('[Visibility]', err.message);
    }
    handler(data);
};
