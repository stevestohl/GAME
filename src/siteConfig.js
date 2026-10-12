// 🎂 Everything that says "this is TopCake" lives here, so it's changed in one place.

export const SITE_NAME = 'TopCake';
export const SITE_DOMAIN = 'topcake.party';

// The minimum age for the adult-content gate
export const MINIMUM_AGE = 18;

// Where the game server lives.
// Local development talks to the server you run with `npm start` (port 5006, so it
// doesn't clash with Game Temple on 5005). The live site talks to TopCake's own Render service.
const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

export const BACKEND_URL = isLocal
    ? 'http://localhost:5006'
    : 'https://topcake-backend.onrender.com';   // 👈 change this to your Render service's address
