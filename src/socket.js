import { io } from 'socket.io-client';
import { watchServerClock } from './serverClock.js';
import { getToken } from './auth.js';
import { getDeviceId } from './deviceId.js';
import { getVoiceAnswer } from './playerAgreement.js';
import { trackGameEvent } from './analytics.js';

// Locally, the server that sent the page (5005 normally; another port when a second copy is running for testing)
const SOCKET_URL = window.location.hostname === 'localhost'
    ? `http://localhost:${window.location.port || 5005}`
    : 'https://game-temple-backend.onrender.com'; 

// Every game connects with this phone's random ID, for keeping removed and blocked players out (see deviceId.js)
const WHO = { device: getDeviceId() };

// Render handles both polling and websockets
const socket = io(SOCKET_URL, {
    transports: ['websocket', 'polling'],
    autoConnect: false,
    auth: WHO
});

export const tictactoeSocket = io(`${SOCKET_URL}/tictactoe`, {
    transports: ['websocket', 'polling'],
    autoConnect: false,
    auth: WHO
})

export const triviaSocket = io(`${SOCKET_URL}/trivia`, {
    transports: ['websocket', 'polling'],
    autoConnect: false,
    auth: WHO
})

export const prompt2Socket = io(`${SOCKET_URL}/prompt2`, {
    transports: ['websocket', 'polling'],
    autoConnect: false,
    auth: WHO
})

export const couchCastSocket = io(`${SOCKET_URL}/couchcast`, {
    transports: ['websocket', 'polling'],
    autoConnect: false,
    auth: WHO
})
// ⏱️ Couch Cast's countdowns follow the server's clock (see serverClock.js)
watchServerClock(couchCastSocket)
export const triviaCastSocket = io(`${SOCKET_URL}/triviacast`, {
    transports: ['websocket', 'polling'],
    autoConnect: false,
    auth: WHO
})
// 🎪 Temple Mix Up
export const mixupSocket = io(`${SOCKET_URL}/mixup`, {
    transports: ['websocket', 'polling'],
    autoConnect: false,
    auth: WHO
})
// 🏙️ Temple Town
export const townSocket = io(`${SOCKET_URL}/town`, {
    transports: ['websocket', 'polling'],
    autoConnect: false,
    auth: WHO
})
// ♠️ Spades
export const spadesSocket = io(`${SOCKET_URL}/spades`, {
    transports: ['websocket', 'polling'],
    autoConnect: false,
    auth: WHO
})
// 🧶 Word Weave (on a TV and just phones): its round clock follows the server's (see serverClock.js)
export const wordWeaveSocket = io(`${SOCKET_URL}/wordweave`, {
    transports: ['websocket', 'polling'],
    autoConnect: false,
    auth: WHO
})
watchServerClock(wordWeaveSocket)
// 🎲 Dice Cast (on a TV and just phones): its turn clock follows the server's (see serverClock.js)
export const diceCastSocket = io(`${SOCKET_URL}/dicecast`, {
    transports: ['websocket', 'polling'],
    autoConnect: false,
    auth: WHO
})
watchServerClock(diceCastSocket)
// 🎤 Hot Mic (on a TV and just phones): its countdowns follow the server's clock (see serverClock.js)
export const hotMicSocket = io(`${SOCKET_URL}/hotmic`, {
    transports: ['websocket', 'polling'],
    autoConnect: false,
    auth: WHO
})
watchServerClock(hotMicSocket)
// 🎭 Fake Out (on a TV and just phones): its countdowns and reveal follow the server's clock (see serverClock.js)
export const fakeOutSocket = io(`${SOCKET_URL}/fakeout`, {
    transports: ['websocket', 'polling'],
    autoConnect: false,
    auth: WHO
})
watchServerClock(fakeOutSocket)
// 📰 The news quiz (on a TV; its name is in shared/newsQuiz.js): its countdowns follow the server's clock
export const newsQuizSocket = io(`${SOCKET_URL}/newsquiz`, {
    transports: ['websocket', 'polling'],
    autoConnect: false,
    auth: WHO
})
watchServerClock(newsQuizSocket)
// List Cast and Listopia
export const listsSocket = io(`${SOCKET_URL}/lists`, {
    transports: ['websocket', 'polling'],
    autoConnect: false,
    auth: WHO
})

// 🔑 Starting a room: every game's createRoom carries the sign-in token (if any), and a refused host
// (a game or deck hidden from the public, see db/gameVisibility.js on the server) goes back to the menu
export const allSockets = [socket, tictactoeSocket, triviaSocket, prompt2Socket, couchCastSocket, triviaCastSocket, mixupSocket, townSocket, spadesSocket, wordWeaveSocket, diceCastSocket, hotMicSocket, fakeOutSocket, newsQuizSocket, listsSocket];
allSockets.forEach((s) => {
    const send = s.emit.bind(s);
    s.emit = (event, data, ...rest) => {
        // 📊 Creating, joining and starting a room count in Google Analytics (just the game's name, see analytics.js)
        trackGameEvent(s.nsp, event, data);
        if (event === 'createRoom') return send(event, { ...data, authToken: getToken() }, ...rest);
        // 🎙️ Joining a room says whether this player allows the AI voice (the server ignores it from the TV)
        if (event === 'joinRoom') return send(event, { ...data, voiceOk: getVoiceAnswer() === 'yes' }, ...rest);
        return send(event, data, ...rest);
    };
    s.on('gameHidden', () => {
        window.alert("That game isn't available right now.");
        window.location.assign('/home');
    });
});

export default socket;