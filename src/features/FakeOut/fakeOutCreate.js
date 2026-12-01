import { fakeOutSocket } from "../../socket.js";
import { unlockVoice } from "../../voice.js";
import { enterFullscreen } from "../../fullscreen.js";
import { startLobbyMusic, stopLobbyMusic, lobbyTrackFor } from "../CouchCast/lobbyMusic.js";

/**
 * Creates a Fake Out room, then opens it.
 *   mode 'tv'     -> this device becomes the TV
 *   mode 'phones' -> this device joins as the first player (the room leader)
 */
export function createFakeOutRoom(navigate, setIsCreatingRoom, { mode, rounds, writeTime, playerName = 'Host' }) {
    const onTv = mode === 'tv';
    if (onTv) {
        enterFullscreen();
        unlockVoice();
        startLobbyMusic(lobbyTrackFor('fakeout'));
    }
    setIsCreatingRoom(true);

    const timeout = setTimeout(() => {
        setIsCreatingRoom(false);
        if (onTv) stopLobbyMusic();
        fakeOutSocket.off('roomCreated');
        alert("The server is taking too long to wake up. Please try again.");
    }, 60000);

    const emitCreate = () => fakeOutSocket.emit('createRoom', {
        mode, rounds, writeTime, playerName: onTv ? 'Caster' : playerName,
    });

    fakeOutSocket.off('roomCreated');
    fakeOutSocket.once('roomCreated', ({ roomCode }) => {
        clearTimeout(timeout);
        setIsCreatingRoom(false);
        document.body.style.overflow = 'unset';
        document.body.classList.remove('modal-open');
        document.body.style.paddingRight = '';
        if (onTv) navigate(`/fakeout?room=${roomCode}&role=caster&name=Caster`);
        else navigate(`/fakeout?room=${roomCode}&role=guest&name=${encodeURIComponent(playerName)}`);
    });

    if (fakeOutSocket.connected) emitCreate();
    else {
        fakeOutSocket.connect();
        fakeOutSocket.once('connect', emitCreate);
    }
}
