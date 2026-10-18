import { listsSocket } from "../../socket.js";
import { unlockVoice } from "../../voice.js";
import { startLobbyMusic, stopLobbyMusic, lobbyTrackFor } from "../CouchCast/lobbyMusic.js";

// Ask for fullscreen; phones that don't allow it (iOS Safari) just carry on
const enterFullscreen = async () => {
    try {
        if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
            await document.documentElement.requestFullscreen();
        }
    } catch (err) {
        console.warn("Fullscreen bypassed:", err.message);
    }
};

/**
 * Creates a Gay Agenda Cast (TV) or Gay Agenda (phones) room, then opens it.
 *   mode 'cast'   -> this device becomes the TV
 *   mode 'phones' -> this device joins as the first player (the room leader)
 */
export function createListRoom(navigate, setIsCreatingRoom, { mode, expansion = 'core', totalRounds = 5, playerName = 'Host' }) {
    const isCast = mode === 'cast';

    // We're inside a tap: the moment browsers allow fullscreen and sound to be switched on
    if (isCast) {
        enterFullscreen();
        unlockVoice();
        startLobbyMusic(lobbyTrackFor('gayAgenda', expansion));
    }

    setIsCreatingRoom(true);

    const giveUp = (message) => {
        clearTimeout(timeout);
        setIsCreatingRoom(false);
        if (isCast) stopLobbyMusic();
        listsSocket.off('roomCreated');
        listsSocket.off('connect_error', onConnectError);
        alert(message);
    };

    const timeout = setTimeout(() => giveUp("The server is taking too long to wake up. Please try again."), 60000);

    // The server doesn't know this game (e.g. it hasn't been updated yet): say so instead of spinning forever
    const onConnectError = (err) => {
        if (err?.message === 'Invalid namespace') giveUp("This game isn't available on the server yet. Please try again later.");
    };
    listsSocket.on('connect_error', onConnectError);

    const emitCreate = () => {
        listsSocket.emit('createRoom', { mode, playerName: isCast ? 'Caster' : playerName, expansion, totalRounds });
    };

    listsSocket.off('roomCreated');
    listsSocket.once('roomCreated', ({ roomCode }) => {
        clearTimeout(timeout);
        listsSocket.off('connect_error', onConnectError);
        setIsCreatingRoom(false);

        // Strip away Bootstrap modal scroll locks before React Router takes us away
        document.body.style.overflow = 'unset';
        document.body.classList.remove('modal-open');
        document.body.style.paddingRight = '';

        if (isCast) navigate(`/gay-agenda-cast?room=${roomCode}&role=caster&name=Caster`);
        else navigate(`/gay-agenda?room=${roomCode}&name=${encodeURIComponent(playerName)}`);
    });

    if (listsSocket.connected) {
        emitCreate();
    } else {
        listsSocket.connect();
        listsSocket.once('connect', emitCreate);
    }
}
