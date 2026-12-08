import { getToken } from './auth.js';
import { io } from 'socket.io-client';

import { BACKEND_URL } from './siteConfig.js';

const SOCKET_URL = BACKEND_URL;

// Render handles both polling and websockets
const socket = io(SOCKET_URL, {
    transports: ['websocket', 'polling'],
    autoConnect: false 
});

export const tictactoeSocket = io(`${SOCKET_URL}/tictactoe`, {
    transports: ['websocket', 'polling'],
    autoConnect: false
})

export const triviaSocket = io(`${SOCKET_URL}/trivia`, {
    transports: ['websocket', 'polling'],
    autoConnect: false
})

export const prompt2Socket = io(`${SOCKET_URL}/prompt2`, {
    transports: ['websocket', 'polling'],
    autoConnect: false
})

export const couchCastSocket = io(`${SOCKET_URL}/couchcast`, {
    transports: ['websocket', 'polling'],
    autoConnect: false
})
export const triviaCastSocket = io(`${SOCKET_URL}/triviacast`, {
    transports: ['websocket', 'polling'],
    autoConnect: false
})
// 💪 Throuple Trouble
export const throupleSocket = io(`${SOCKET_URL}/throuple`, {
    transports: ['websocket', 'polling'],
    autoConnect: false
})
// 🔄 Cast Around Bottom Re-Flipped (experimental)
export const reflippedSocket = io(`${SOCKET_URL}/reflipped`, {
    transports: ['websocket', 'polling'],
    autoConnect: false
})
export const spadesSocket = io(`${SOCKET_URL}/spades`, {
    transports: ['websocket', 'polling'],
    autoConnect: false
})
export const listsSocket = io(`${SOCKET_URL}/lists`, {
    transports: ['websocket', 'polling'],
    autoConnect: false
})
// 🔑 Starting a room: every game's createRoom carries the owner's sign-in token (if any), and a refused host
// (a game or deck hidden from the public, see db/gameVisibility.js on the server) goes back to the menu
const allSockets = [socket, tictactoeSocket, triviaSocket, prompt2Socket, couchCastSocket, triviaCastSocket, throupleSocket, reflippedSocket, listsSocket];
allSockets.forEach((s) => {
    const send = s.emit.bind(s);
    s.emit = (event, data, ...rest) => (event === 'createRoom' ? send(event, { ...data, authToken: getToken() }, ...rest) : send(event, data, ...rest));
    s.on('gameHidden', () => {
        window.alert("That game isn't available right now.");
        window.location.assign('/topcast');
    });
});

export default socket;