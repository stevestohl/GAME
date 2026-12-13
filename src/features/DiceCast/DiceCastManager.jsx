import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Container, Alert, Spinner } from 'react-bootstrap';
import { diceCastSocket as socket } from '../../socket.js';

import useWakeLock from '../../hooks/useWakeLock.js';
import useRoomGone from '../../hooks/useRoomGone.js';
import ConnectionLost from '../Menu/ConnectionLost.jsx';
import useHideBrowserBar from '../../hooks/useHideBrowserBar.js';
import { useSetBackgroundTheme } from '../Menu/backgroundTheme.js';
import { speak, stopVoice, preloadVoice, unlockVoice, canPlaySound } from '../../voice.js';
import { startLobbyMusic, lobbyTrackFor } from '../CouchCast/lobbyMusic.js';
import { usePlayerSounds } from '../../playerSounds.js';
import { useFinale, DrumrollOverlay, Fireworks, FinaleConfetti, FINALE_DRUMROLL_MS } from '../CouchCast/CouchCastFinale.jsx';

import CouchCastLobby from '../CouchCast/CouchCastLobby.jsx';
import CouchCastCasterControls, { CouchCastPausedOverlay } from '../CouchCast/CouchCastCasterControls.jsx';
import GameOverActions from '../Menu/GameOverActions.jsx';
import { RulesTV, PlayingTV, FinalTV, finalLine } from './DiceCastTV.jsx';
import DiceCastPlayer from './DiceCastPlayer.jsx';
import { playDiceRattle, playFullCastFanfare } from './diceSound.js';
import { rulesNarration, ROUNDS } from './diceCastShared.js';
import '../../styles/dicecast.css';

/**
 * 🎲 Dice Cast. One address, two jobs:
 *   role=caster -> the TV (this component): the dice tumbling and everyone's cards
 *   role=guest  -> a player's phone (DiceCastPlayer), on a TV game or a just-phones one
 */
export default function DiceCastManager() {
    useWakeLock();
    const searchParams = new URLSearchParams(window.location.search);
    const isGuest = searchParams.get('role') === 'guest';
    useHideBrowserBar(!isGuest);
    const roomCode = (searchParams.get('room') || '').toUpperCase();
    const name = searchParams.get('name') || 'Caster';

    if (isGuest) {
        return (
            <div className="dc-root">
                <DiceCastPlayer roomCode={roomCode} playerName={name} />
                {roomCode && <div className="cc-room-code">Room <strong>{roomCode}</strong></div>}
            </div>
        );
    }
    return <DiceCastTV roomCode={roomCode} casterName={name} />;
}

const lobbyTrack = lobbyTrackFor('dicecast');

// The narrator's lines: short, and the same words each game, so they're saved and reused
const LINES = {
    fullCast: 'Full Cast!',
    last: 'Last round!',
};
const roundLine = (round) => (round === ROUNDS ? LINES.last : `Round ${round}!`);

function DiceCastTV({ roomCode, casterName }) {
    const navigate = useNavigate();
    const [room, setRoom] = useState(null);
    const [errorMessage, setErrorMessage] = useState('');
    useRoomGone(socket, roomCode, !!room);
    const gameState = room?.gameState;

    useSetBackgroundTheme('dicecast', true);
    usePlayerSounds(room?.roomCode, room?.players);

    // --- SOCKET LISTENERS ---
    useEffect(() => {
        const joinMyRoom = () => socket.emit('joinRoom', { roomCode, playerName: casterName });
        const handleRoomUpdate = (update) => { if (update?.roomCode === roomCode) setRoom(update); };
        const handleJoinError = (msg) => {
            setErrorMessage(msg);
            setTimeout(() => setErrorMessage(''), 5000);
        };
        socket.on('room_updated', handleRoomUpdate);
        socket.on('joinError', handleJoinError);
        if (roomCode) {
            socket.on('connect', joinMyRoom);
            if (socket.connected) joinMyRoom();
            else socket.connect();
        } else {
            setErrorMessage('No room code found in the URL!');
        }
        return () => {
            socket.off('connect', joinMyRoom);
            socket.off('room_updated', handleRoomUpdate);
            socket.off('joinError', handleJoinError);
        };
    }, [roomCode, casterName]);

    const isPaused = !!room?.isPaused;
    const turn = gameState === 'playing' ? room?.turn : null;

    // 🎲 The rattle of every roll, and a fanfare (and the narrator) for a Full Cast
    const rollKey = turn?.rollId ? `${turn.id}-${turn.rollId}` : null;
    useEffect(() => {
        if (!rollKey) return undefined;
        playDiceRattle(turn.held.filter((h) => !h).length || 5);
        if (!turn.isFullCast) return undefined;
        const timer = setTimeout(() => {
            playFullCastFanfare();
            speak(LINES.fullCast, room.roomCode);
        }, 1000);
        return () => clearTimeout(timer);
    }, [rollKey]);

    // 🏆 The finale: a drum roll, then the winners
    const finalePhase = useFinale(gameState === 'final');

    // 🎙️ Voice-overs: one key per moment, so each is spoken exactly once
    let voiceMoment = null;
    if (gameState === 'playing' && room.round > 1) voiceMoment = `round-${room.round}`;
    else if (gameState === 'final') voiceMoment = 'final';
    useEffect(() => {
        if (!voiceMoment || !room || isPaused) return undefined;
        const code = room.roomCode;
        if (voiceMoment.startsWith('round-')) speak(roundLine(room.round), code);
        else if (voiceMoment === 'final') {
            stopVoice();
            const line = finalLine(room);
            const timer = setTimeout(() => speak(line, code), FINALE_DRUMROLL_MS);
            return () => clearTimeout(timer);
        }
        return undefined;
    }, [voiceMoment]);

    // Fetch the rules and round lines while everyone is still joining, so they start instantly
    const lobbyRoomCode = room?.roomCode;
    useEffect(() => {
        if (!lobbyRoomCode) return;
        const rounds = Array.from({ length: ROUNDS - 1 }, (_, i) => roundLine(i + 2));
        preloadVoice([...rulesNarration(), ...Object.values(LINES), ...rounds], lobbyRoomCode);
    }, [lobbyRoomCode]);

    // 🔇 After a page refresh the browser mutes us until someone taps the screen
    const [isSoundLocked, setIsSoundLocked] = useState(false);
    useEffect(() => {
        let isCurrent = true;
        canPlaySound().then((allowed) => { if (isCurrent) setIsSoundLocked(!allowed); });
        return () => { isCurrent = false; };
    }, []);
    const handleTurnSoundOn = () => {
        unlockVoice();
        if (gameState === 'lobby') startLobbyMusic(lobbyTrack);
        setIsSoundLocked(false);
    };

    const handlePlayAgain = () => {
        startLobbyMusic(lobbyTrack);
        socket.emit('playAgain', { roomCode: room?.roomCode });
    };
    const handleGoHome = () => {
        socket.emit('endGame', { roomCode: room?.roomCode });
        navigate('/home', { state: { toastMessage: 'Thanks for playing!' } });
    };

    // ⏸️ The caster can pause a running game
    const canPause = gameState === 'playing';
    const handleTogglePause = () => socket.emit('set_paused', { roomCode: room?.roomCode, paused: !isPaused });
    useEffect(() => { if (isPaused) stopVoice(); }, [isPaused]);
    useEffect(() => stopVoice, []);

    const renderGamePhase = () => {
        if (!room) {
            return (
                <div className="fullscreen-gameplay-container justify-content-center">
                    <Spinner animation="border" variant="light" />
                    <h3 className="mt-3 text-white">Shaking the dice...</h3>
                </div>
            );
        }
        if (gameState === 'lobby') {
            return <CouchCastLobby title="Dice Cast Room Created" roomCode={room.roomCode} players={Object.values(room.players)} musicTrack={lobbyTrack} scoreFor={(player) => room.copycat?.scores?.[player.name]?.points} />;
        }
        if (gameState === 'rules') return <RulesTV room={room} />;
        if (gameState === 'playing') return <PlayingTV room={room} />;
        return (
            <>
                <FinalTV room={room} isRevealed={finalePhase === 'reveal'} endActions={finalePhase === 'reveal' ? <GameOverActions onPlayAgain={handlePlayAgain} onGoHome={handleGoHome} lobby={{ game: 'copycat', scores: room.copycat?.scores }} /> : null} />
                {finalePhase === 'drumroll' && <DrumrollOverlay />}
                {finalePhase === 'reveal' && <><Fireworks /><FinaleConfetti /></>}
            </>
        );
    };

    return (
        <Container fluid className="p-0 dc-root" style={{ minHeight: '100vh' }}>
            <ConnectionLost socket={socket} />
            {errorMessage && (
                <Alert variant="danger" className="text-center m-2 position-absolute w-100" style={{ zIndex: 10002 }}>
                    {errorMessage}
                </Alert>
            )}
            {renderGamePhase()}
            {isPaused && <CouchCastPausedOverlay isCaster />}
            {room && <CouchCastCasterControls canPause={canPause || isPaused} isPaused={isPaused} onTogglePause={handleTogglePause} />}
            {isSoundLocked && (
                <button type="button" className="cc-sound-button" onClick={handleTurnSoundOn}>
                    Tap to turn sound back on
                </button>
            )}
            {room?.roomCode && <div className="cc-room-code">Room <strong>{room.roomCode}</strong></div>}
        </Container>
    );
}
