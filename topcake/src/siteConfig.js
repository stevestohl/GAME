// 🎂 Everything that says "this is TopCake" lives here, so it's changed in one place.

export const SITE_NAME = 'TopCake';
export const SITE_DOMAIN = 'topcake.party';

// The minimum age for the adult-content gate
export const MINIMUM_AGE = 18;

// Where the game server lives. On Render, TopCake's server runs inside Game Temple's (one service for both
// sites), with everything under /topcake: the API at /topcake/api/... and the sockets at the path /topcake/socket.io.
// Local development talks to the server you run with `npm start` here (port 5006, so it doesn't clash with
// Game Temple on 5005), which answers the same way. To try it inside Game Temple's local server instead, set
// localStorage topcakeBackend to 'http://localhost:5005'.
const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

const BACKEND_ORIGIN = isLocal
    ? (window.localStorage.getItem('topcakeBackend') || 'http://localhost:5006')
    : 'https://game-temple-backend.onrender.com';   // Game Temple's Render service

// API calls: `${BACKEND_URL}/api/...`
export const BACKEND_URL = `${BACKEND_ORIGIN}/topcake`;

// Sockets: io(`${SOCKET_ORIGIN}/trivia`, { path: SOCKET_PATH })
export const SOCKET_ORIGIN = BACKEND_ORIGIN;
export const SOCKET_PATH = '/topcake/socket.io';
