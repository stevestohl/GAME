import { getToken } from './auth.js';
import { io } from 'socket.io-client';

import { SOCKET_ORIGIN, SOCKET_PATH } from './siteConfig.js';

// TopCake's sockets have their own path on Game Temple's server (see siteConfig.js)
const SOCKET_URL = SOCKET_ORIGIN;

// Render handles both polling and websockets
const socket = io(SOCKET_URL, {
    path: SOCKET_PATH,
    transports: ['websocket', 'polling'],
    autoConnect: false 
});

export const tictactoeSocket = io(`${SOCKET_URL}/tictactoe`, {
    path: SOCKET_PATH,
    transports: ['websocket', 'polling'],
    autoConnect: false
})

export const triviaSocket = io(`${SOCKET_URL}/trivia`, {
    path: SOCKET_PATH,
    transports: ['websocket', 'polling'],
    autoConnect: false
})

export const prompt2Socket = io(`${SOCKET_URL}/prompt2`, {
    path: SOCKET_PATH,
    transports: ['websocket', 'polling'],
    autoConnect: false
})

export const couchCastSocket = io(`${SOCKET_URL}/couchcast`, {
    path: SOCKET_PATH,
    transports: ['websocket', 'polling'],
    autoConnect: false
})
export const triviaCastSocket = io(`${SOCKET_URL}/triviacast`, {
    path: SOCKET_PATH,
    transports: ['websocket', 'polling'],
    autoConnect: false
})
// 💪 Throuple Trouble
export const throupleSocket = io(`${SOCKET_URL}/throuple`, {
    path: SOCKET_PATH,
    transports: ['websocket', 'polling'],
    autoConnect: false
})
// 🔄 Cast Around Bottom Re-Flipped (experimental)
export const reflippedSocket = io(`${SOCKET_URL}/reflipped`, {
    path: SOCKET_PATH,
    transports: ['websocket', 'polling'],
    autoConnect: false
})
export const spadesSocket = io(`${SOCKET_URL}/spades`, {
    path: SOCKET_PATH,
    transports: ['websocket', 'polling'],
    autoConnect: false
})
export const listsSocket = io(`${SOCKET_URL}/lists`, {
    path: SOCKET_PATH,
    transports: ['websocket', 'polling'],
    autoConnect: false
})
// 🔑 Starting a room: every game's createRoom carries the owner's sign-in token (if any), and a refused host
// (a game or deck hidden from the public, see db/gameVisibility.js on the server) goes back to the menu
const allSockets = [socket, tictactoeSocket, triviaSocket, prompt2Socket, couchCastSocket, triviaCastSocket, throupleSocket, reflippedSocket, listsSocket, spadesSocket];
allSockets.forEach((s) => {
    const send = s.emit.bind(s);
    s.emit = (event, data, ...rest) => (event === 'createRoom' ? send(event, { ...data, authToken: getToken() }, ...rest) : send(event, data, ...rest));
    s.on('gameHidden', () => {
        window.alert("That game isn't available right now.");
        window.location.assign('/topcast');
    });
});

export default socket;