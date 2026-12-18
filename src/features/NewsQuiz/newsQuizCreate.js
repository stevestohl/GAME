import { newsQuizSocket } from "../../socket.js";
import { unlockVoice } from "../../voice.js";
import { enterFullscreen } from "../../fullscreen.js";
import { isInApp } from "../../inApp.js";
import { startLobbyMusic, stopLobbyMusic, lobbyTrackFor } from "../CouchCast/lobbyMusic.js";

/**
 * 📺 The TV page for a room. The phone apps only hand the TV pages they know by name, and the ones already on people's
 * phones came out before this game did. Trivia Cast's page is on their list, so inside an app the room opens there, and
 * that page shows the news quiz for a code that starts with N (Contents.jsx). Everywhere else it has its own address.
 */
const tvPage = (roomCode) => `${isInApp ? '/triviacast' : '/newsquiz'}?room=${roomCode}&role=caster&name=Caster`;

/** Makes a room for a week's deck, with this device as the TV. `onError(message)`: the deck can't be played. */
export function createNewsQuizRoom(navigate, setIsCreatingRoom, { week, onError }) {
    enterFullscreen();
    unlockVoice();
    startLobbyMusic(lobbyTrackFor('newsquiz'));
    setIsCreatingRoom(true);

    const finish = () => {
        clearTimeout(timeout);
        newsQuizSocket.off('roomCreated', opened);
        newsQuizSocket.off('joinError', refused);
        newsQuizSocket.off('connect', emitCreate);
        setIsCreatingRoom(false);
    };
    const refused = (message) => {
        finish();
        stopLobbyMusic();
        onError(message);
    };
    const opened = ({ roomCode }) => {
        finish();
        document.body.style.overflow = 'unset';
        document.body.classList.remove('modal-open');
        document.body.style.paddingRight = '';
        navigate(tvPage(roomCode));
    };
    const emitCreate = () => newsQuizSocket.emit('createRoom', { week, playerName: 'Caster' });
    const timeout = setTimeout(() => refused('The server is taking too long to wake up. Please try again.'), 60000);

    newsQuizSocket.on('roomCreated', opened);
    newsQuizSocket.on('joinError', refused);
    if (newsQuizSocket.connected) emitCreate();
    else {
        newsQuizSocket.once('connect', emitCreate);
        newsQuizSocket.connect();
    }
}
