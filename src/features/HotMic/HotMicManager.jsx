import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Container, Alert, Spinner } from 'react-bootstrap';
import { hotMicSocket as socket } from '../../socket.js';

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
import { RulesTV, IntroTV, LiveTV, BuzzTV, FinalTV, finalLine } from './HotMicTV.jsx';
import HotMicPlayer from './HotMicPlayer.jsx';
import { startTicking, playBuzzer, playPass, playRegister } from './hotMicSound.js';
import { rulesNarration, TEAM_INFO, isTeamGame } from './hotMicShared.js';
import '../../styles/hotmic.css';

/**
 * 🎤 Hot Mic. One address, two jobs:
 *   role=caster -> the TV (this component): the mic ticking between the teams (or round everyone), the register's
 *                  ka-ching for each right answer, the buzz, the scores
 *   role=guest  -> a player's phone (HotMicPlayer), on a TV game or a just-phones one
 */
export default function HotMicManager() {
    useWakeLock();
    const searchParams = new URLSearchParams(window.location.search);
    const isGuest = searchParams.get('role') === 'guest';
    useHideBrowserBar(!isGuest);
    const roomCode = (searchParams.get('room') || '').toUpperCase();
    const name = searchParams.get('name') || 'Caster';

    if (isGuest) {
        return (
            <div className="hm-root">
                <HotMicPlayer roomCode={roomCode} playerName={name} />
                {roomCode && <div className="cc-room-code">Room <strong>{roomCode}</strong></div>}
            </div>
        );
    }
    return <HotMicTV roomCode={roomCode} casterName={name} />;
}

const lobbyTrack = lobbyTrackFor('hotmic');
// The narrator's lines: the same words every game, so they're saved and reused
const scoresLine = (team) => `${TEAM_INFO[team].name} scores!`;
// Who got caught, without teams
const caughtLine = (room) => {
    const name = room.lastBuzz?.holderName || 'Someone';
    return room.gameType === 'points' ? `${name} loses a hundred points!` : `${name} got caught!`;
};

function HotMicTV({ roomCode, casterName }) {
    const navigate = useNavigate();
    const [room, setRoom] = useState(null);
    const [errorMessage, setErrorMessage] = useState('');
    useRoomGone(socket, roomCode, !!room);
    const gameState = room?.gameState;

    useSetBackgroundTheme('hotmic', true);
    usePlayerSounds(room?.roomCode, room?.players);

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

    // ⏱️ The ticking, faster at each tempo, while the mic is on (it stops for a pause)
    const isLive = gameState === 'live' && !isPaused;
    const ticking = useRef(null);
    useEffect(() => {
        if (!isLive) return undefined;
        ticking.current = startTicking(room.tempo || 1);
        return () => { ticking.current?.stop(); ticking.current = null; };
    }, [isLive]);
    useEffect(() => { ticking.current?.setTempo(room?.tempo || 1); }, [room?.tempo]);
    // 💰 Each right answer rings the register as the mic moves on (a swish if the holder dropped out instead). A new
    // phrase from Skip doesn't change hands, so it makes no sound.
    const passKey = room?.lastPass?.id || null;
    const heardPass = useRef(passKey);
    useEffect(() => {
        if (gameState === 'live' && passKey && passKey !== heardPass.current) {
            if (room.lastPass.kind === 'got') playRegister();
            else playPass();
        }
        heardPass.current = passKey;
    }, [passKey]);

    const finalePhase = useFinale(gameState === 'final');

    // 🎙️ Voice-overs (and the buzzer): one key per moment, so each happens exactly once
    let voiceMoment = null;
    if (gameState === 'intro') voiceMoment = `round-${room.round}`;
    else if (gameState === 'buzz' && room.lastBuzz) voiceMoment = `buzz-${room.lastBuzz.round}`;
    else if (gameState === 'final') voiceMoment = 'final';
    useEffect(() => {
        if (!voiceMoment || !room) return undefined;
        const code = room.roomCode;
        if (voiceMoment.startsWith('buzz-')) {
            playBuzzer();
            if (isPaused) return undefined;
            const line = room.lastBuzz.scorer ? scoresLine(room.lastBuzz.scorer) : caughtLine(room);
            const timer = setTimeout(() => speak(line, code), 1200);
            return () => clearTimeout(timer);
        }
        if (isPaused) return undefined;
        if (voiceMoment.startsWith('round-')) speak(`Round ${room.round}!`, code);
        else if (voiceMoment === 'final') {
            stopVoice();
            const line = finalLine(room);
            const timer = setTimeout(() => speak(line, code), FINALE_DRUMROLL_MS);
            return () => clearTimeout(timer);
        }
        return undefined;
    }, [voiceMoment]);

    // Fetch the rules and the lines that come up every game while everyone's still joining
    const lobbyRoomCode = room?.roomCode;
    const target = room?.target;
    const gameType = room?.gameType;
    useEffect(() => {
        if (!lobbyRoomCode || !target) return;
        const rounds = Array.from({ length: 6 }, (_, i) => `Round ${i + 1}!`);
        const teamLines = isTeamGame(room) ? [scoresLine('coral'), scoresLine('teal')] : [];
        preloadVoice([...rulesNarration(gameType, target), ...teamLines, ...rounds], lobbyRoomCode);
    }, [lobbyRoomCode, target, gameType]);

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

    const canPause = ['intro', 'live', 'buzz'].includes(gameState);
    const handleTogglePause = () => socket.emit('set_paused', { roomCode: room?.roomCode, paused: !isPaused });
    useEffect(() => { if (isPaused) stopVoice(); }, [isPaused]);
    useEffect(() => stopVoice, []);

    const renderGamePhase = () => {
        if (!room) {
            return (
                <div className="fullscreen-gameplay-container justify-content-center">
                    <Spinner animation="border" variant="light" />
                    <h3 className="mt-3 text-white">Testing the mic...</h3>
                </div>
            );
        }
        if (gameState === 'lobby') {
            return <CouchCastLobby title="Hot Mic Room Created" roomCode={room.roomCode} players={Object.values(room.players)} musicTrack={lobbyTrack} scoreFor={(player) => room.snake?.scores?.[player.name]?.eaten} />;
        }
        if (gameState === 'rules') return <RulesTV room={room} />;
        if (gameState === 'intro') return <IntroTV room={room} />;
        if (gameState === 'live') return <LiveTV room={room} />;
        if (gameState === 'buzz') return <BuzzTV room={room} />;
        return (
            <>
                <FinalTV room={room} isRevealed={finalePhase === 'reveal'} endActions={finalePhase === 'reveal' ? <GameOverActions onPlayAgain={handlePlayAgain} onGoHome={handleGoHome} lobby={{ game: 'snake', scores: room.snake?.scores }} /> : null} />
                {finalePhase === 'drumroll' && <DrumrollOverlay />}
                {finalePhase === 'reveal' && <><Fireworks /><FinaleConfetti /></>}
            </>
        );
    };

    return (
        <Container fluid className="p-0 hm-root" style={{ minHeight: '100vh' }}>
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
