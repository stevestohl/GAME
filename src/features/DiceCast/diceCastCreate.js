import { diceCastSocket } from "../../socket.js";
import { unlockVoice } from "../../voice.js";
import { enterFullscreen } from "../../fullscreen.js";
import { startLobbyMusic, stopLobbyMusic, lobbyTrackFor } from "../CouchCast/lobbyMusic.js";

/**
 * Creates a Dice Cast room, then opens it.
 *   mode 'tv'     -> this device becomes the TV
 *   mode 'phones' -> this device joins as the first player (the room leader)
 */
export function createDiceCastRoom(navigate, setIsCreatingRoom, { mode, turnSeconds, playerName = 'Host' }) {
    const onTv = mode === 'tv';

    // We're inside a tap: the moment browsers allow fullscreen and sound to be switched on
    if (onTv) {
        enterFullscreen();
        unlockVoice();
        startLobbyMusic(lobbyTrackFor('dicecast'));
    }
    setIsCreatingRoom(true);

    const timeout = setTimeout(() => {
        setIsCreatingRoom(false);
        if (onTv) stopLobbyMusic();
        diceCastSocket.off('roomCreated');
        alert("The server is taking too long to wake up. Please try again.");
    }, 60000);

    const emitCreate = () => diceCastSocket.emit('createRoom', {
        mode, turnSeconds, playerName: onTv ? 'Caster' : playerName,
    });

    diceCastSocket.off('roomCreated');
    diceCastSocket.once('roomCreated', ({ roomCode }) => {
        clearTimeout(timeout);
        setIsCreatingRoom(false);
        // Strip away Bootstrap modal scroll locks before React Router takes us away
        document.body.style.overflow = 'unset';
        document.body.classList.remove('modal-open');
        document.body.style.paddingRight = '';
        if (onTv) navigate(`/dicecast?room=${roomCode}&role=caster&name=Caster`);
        else navigate(`/dicecast?room=${roomCode}&role=guest&name=${encodeURIComponent(playerName)}`);
    });

    if (diceCastSocket.connected) emitCreate();
    else {
        diceCastSocket.connect();
        diceCastSocket.once('connect', emitCreate);
    }
}
