import { hotMicSocket } from "../../socket.js";
import { unlockVoice } from "../../voice.js";
import { enterFullscreen } from "../../fullscreen.js";
import { startLobbyMusic, stopLobbyMusic, lobbyTrackFor } from "../CouchCast/lobbyMusic.js";

/**
 * Creates a Hot Mic room, then opens it.
 *   mode 'tv'     -> this device becomes the TV
 *   mode 'phones' -> this device joins as the first player (the room leader)
 * gameType: 'teams', 'solo' (no teams) or 'points' (no teams, for points)
 */
export function createHotMicRoom(navigate, setIsCreatingRoom, { mode, gameType, target, roundLength, category, playerName = 'Host' }) {
    const onTv = mode === 'tv';
    if (onTv) {
        enterFullscreen();
        unlockVoice();
        startLobbyMusic(lobbyTrackFor('hotmic'));
    }
    setIsCreatingRoom(true);

    const timeout = setTimeout(() => {
        setIsCreatingRoom(false);
        if (onTv) stopLobbyMusic();
        hotMicSocket.off('roomCreated');
        alert("The server is taking too long to wake up. Please try again.");
    }, 60000);

    const emitCreate = () => hotMicSocket.emit('createRoom', {
        mode, gameType, target, roundLength, category, playerName: onTv ? 'Caster' : playerName,
    });

    hotMicSocket.off('roomCreated');
    hotMicSocket.once('roomCreated', ({ roomCode }) => {
        clearTimeout(timeout);
        setIsCreatingRoom(false);
        document.body.style.overflow = 'unset';
        document.body.classList.remove('modal-open');
        document.body.style.paddingRight = '';
        if (onTv) navigate(`/hotmic?room=${roomCode}&role=caster&name=Caster`);
        else navigate(`/hotmic?room=${roomCode}&role=guest&name=${encodeURIComponent(playerName)}`);
    });

    if (hotMicSocket.connected) emitCreate();
    else {
        hotMicSocket.connect();
        hotMicSocket.once('connect', emitCreate);
    }
}
