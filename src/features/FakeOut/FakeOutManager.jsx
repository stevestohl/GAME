import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Container, Alert, Spinner } from 'react-bootstrap';
import { fakeOutSocket as socket } from '../../socket.js';

import useWakeLock from '../../hooks/useWakeLock.js';
import useRoomGone from '../../hooks/useRoomGone.js';
import ConnectionLost from '../Menu/ConnectionLost.jsx';
import useHideBrowserBar from '../../hooks/useHideBrowserBar.js';
import { useSetBackgroundTheme } from '../Menu/backgroundTheme.js';
import { speak, stopVoice, preloadVoice, unlockVoice, canPlaySound } from '../../voice.js';
import { startLobbyMusic, lobbyTrackFor } from '../CouchCast/lobbyMusic.js';
import { usePlayerSounds } from '../../playerSounds.js';
import { useTimerMusic, preloadTimerTrack } from '../../timerMusic.js';
import { toDeviceTime } from '../../serverClock.js';
import { useFinale, DrumrollOverlay, FinaleConfetti, FINALE_DRUMROLL_MS } from '../CouchCast/CouchCastFinale.jsx';

import CouchCastLobby from '../CouchCast/CouchCastLobby.jsx';
import CouchCastCasterControls, { CouchCastPausedOverlay } from '../CouchCast/CouchCastCasterControls.jsx';
import GameOverActions from '../Menu/GameOverActions.jsx';
import { RulesTV, WriteTV, VoteTV, RevealTV, FinalTV, finalLine } from './FakeOutTV.jsx';
import FakeOutPlayer from './FakeOutPlayer.jsx';
import FakeOutFireworks from './FakeOutFireworks.jsx';
import FakeOutCredits from './FakeOutCredits.jsx';
import { rulesNarration, VOTE_LINE, WRITE_LINE, WRITE_MUSIC, VOTE_MUSIC } from './fakeOutShared.js';
import { preloadFakeOutSounds } from './fakeOutSounds.js';
import { useRevealMoments, preloadTruthLines } from './fakeOutMoments.js';
import '../../styles/fakeout.css';

/**
 * 🎭 Fake Out. One address, two jobs:
 *   role=caster -> the TV (this component): the question, the answers, the reveal, the scores
 *   role=guest  -> a player's phone (FakeOutPlayer), on a TV game or a just-phones one
 */
export default function FakeOutManager() {
    useWakeLock();
    const searchParams = new URLSearchParams(window.location.search);
    const isGuest = searchParams.get('role') === 'guest';
    useHideBrowserBar(!isGuest);
    const roomCode = (searchParams.get('room') || '').toUpperCase();
    const name = searchParams.get('name') || 'Caster';

    if (isGuest) {
        return (
            <div className="fo-root">
                <FakeOutPlayer roomCode={roomCode} playerName={name} />
                {roomCode && <div className="cc-room-code">Room <strong>{roomCode}</strong></div>}
            </div>
        );
    }
    return <FakeOutTV roomCode={roomCode} casterName={name} />;
}

const lobbyTrack = lobbyTrackFor('fakeout');

function FakeOutTV({ roomCode, casterName }) {
    const navigate = useNavigate();
    const [room, setRoom] = useState(null);
    const [errorMessage, setErrorMessage] = useState('');
    useRoomGone(socket, roomCode, !!room);
    const gameState = room?.gameState;

    useSetBackgroundTheme('fakeout', true);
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
    const isFinalState = gameState === 'final';
    const sharedPhase = useFinale(isFinalState);
    // useFinale starts the drum roll a render after the game ends: until it has, show the drum roll anyway, or the
    // winner flashes up first
    const [hasRolled, setHasRolled] = useState(false);
    if (!isFinalState && hasRolled) setHasRolled(false);
    if (isFinalState && sharedPhase === 'drumroll' && !hasRolled) setHasRolled(true);
    const finalePhase = isFinalState && !hasRolled ? 'drumroll' : sharedPhase;
    // 🎬 The credits roll once the winner's had their moment
    const [showCredits, setShowCredits] = useState(false);
    useEffect(() => { if (gameState !== 'final') setShowCredits(false); }, [gameState]);

    // 🔔 The reveal's bells, waa-waas and lines, and the top agent's sting (the sounds download while they join)
    useEffect(() => { preloadFakeOutSounds(); }, []);
    useRevealMoments(room, true);

    // 🕵️ Spy music while everyone writes a fake (downloaded while they're still joining), and while they vote
    useEffect(() => { preloadTimerTrack(WRITE_MUSIC); }, []);
    const isMusicPhase = (gameState === 'write' || gameState === 'vote') && !isPaused;
    useTimerMusic(isMusicPhase, {
        endTime: toDeviceTime(room?.endTime), key: `${gameState}-${room?.round}`, trackId: gameState === 'vote' ? VOTE_MUSIC : WRITE_MUSIC,
    });

    // 🎙️ Voice-overs: one key per moment, so each is said exactly once
    let voiceMoment = null;
    if (gameState === 'write') voiceMoment = `write-${room.round}`;
    else if (gameState === 'vote') voiceMoment = `vote-${room.round}`;
    else if (gameState === 'final') voiceMoment = 'final';
    useEffect(() => {
        if (!voiceMoment || !room || isPaused) return undefined;
        const code = room.roomCode;
        if (voiceMoment.startsWith('write-')) speak(WRITE_LINE(room.round), code);
        else if (voiceMoment.startsWith('vote-')) {
            speak(VOTE_LINE, code);
            preloadTruthLines(room);   // this round's "nobody found it" and "everybody did" lines
        } else if (voiceMoment === 'final') {
            // The narrator names the winner over the cheers, the fireworks get their moment, then the credits roll
            stopVoice();
            const line = finalLine(room);
            let isCurrent = true;
            let timer = setTimeout(() => {
                speak(line, code).then((spoken) => {
                    if (isCurrent) timer = setTimeout(() => setShowCredits(true), spoken ? 6500 : 9000);
                });
            }, FINALE_DRUMROLL_MS);
            return () => {
                isCurrent = false;
                clearTimeout(timer);
            };
        }
        return undefined;
    }, [voiceMoment]);

    // Fetch the rules and the lines that come up every game while everyone's still joining
    const lobbyRoomCode = room?.roomCode;
    const rounds = room?.rounds;
    useEffect(() => {
        if (!lobbyRoomCode || !rounds) return;
        const roundLines = Array.from({ length: rounds }, (_, i) => WRITE_LINE(i + 1));
        preloadVoice([...rulesNarration(rounds), VOTE_LINE, ...roundLines], lobbyRoomCode);
    }, [lobbyRoomCode, rounds]);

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
        setShowCredits(false);
        startLobbyMusic(lobbyTrack);
        socket.emit('playAgain', { roomCode: room?.roomCode });
    };
    const handleGoHome = () => {
        socket.emit('endGame', { roomCode: room?.roomCode });
        navigate('/home', { state: { toastMessage: 'Thanks for playing!' } });
    };

    const canPause = ['write', 'vote', 'reveal'].includes(gameState);
    const handleTogglePause = () => socket.emit('set_paused', { roomCode: room?.roomCode, paused: !isPaused });
    useEffect(() => { if (isPaused) stopVoice(); }, [isPaused]);
    useEffect(() => stopVoice, []);

    const renderGamePhase = () => {
        if (!room) {
            return (
                <div className="fullscreen-gameplay-container justify-content-center">
                    <Spinner animation="border" variant="light" />
                    <h3 className="mt-3 text-white">Shuffling the questions...</h3>
                </div>
            );
        }
        if (gameState === 'lobby') {
            return <CouchCastLobby title="Fake Out Room Created" roomCode={room.roomCode} players={Object.values(room.players)} musicTrack={lobbyTrack} spyShow scoreFor={(player) => room.breakout?.scores?.[player.name]?.broken} />;
        }
        if (gameState === 'rules') return <RulesTV room={room} />;
        if (gameState === 'write') return <WriteTV room={room} />;
        if (gameState === 'vote') return <VoteTV room={room} />;
        if (gameState === 'reveal') return <RevealTV room={room} />;
        return (
            <>
                <FinalTV room={room} isRevealed={finalePhase === 'reveal'} spies={finalePhase === 'reveal' && !showCredits} endActions={finalePhase === 'reveal' ? <GameOverActions onPlayAgain={handlePlayAgain} onGoHome={handleGoHome} lobby={{ game: 'breakout', scores: room.breakout?.scores }} /> : null} />
                {finalePhase === 'drumroll' && <DrumrollOverlay />}
                {finalePhase === 'reveal' && <><FakeOutFireworks durationMs={16000} sound /><FinaleConfetti /></>}
                {showCredits && <FakeOutCredits room={room} sound onDone={() => setShowCredits(false)} />}
            </>
        );
    };

    return (
        <Container fluid className="p-0 fo-root" style={{ minHeight: '100vh' }}>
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
