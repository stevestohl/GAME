import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Container, Alert, Spinner } from 'react-bootstrap';
import { newsQuizSocket as socket } from '../../socket.js';
import useWakeLock from '../../hooks/useWakeLock.js';
import useRoomGone from '../../hooks/useRoomGone.js';
import useHideBrowserBar from '../../hooks/useHideBrowserBar.js';
import ConnectionLost from '../Menu/ConnectionLost.jsx';
import GameOverActions from '../Menu/GameOverActions.jsx';
import { useSetBackgroundTheme } from '../Menu/backgroundTheme.js';
import { speak, stopVoice, preloadVoice, unlockVoice, canPlaySound } from '../../voice.js';
import { startLobbyMusic, lobbyTrackFor } from '../CouchCast/lobbyMusic.js';
import { usePlayerSounds } from '../../playerSounds.js';
import { useTimerMusic } from '../../timerMusic.js';
import { toDeviceTime } from '../../serverClock.js';
import { useFinale, DrumrollOverlay, FinaleConfetti, FINALE_DRUMROLL_MS } from '../CouchCast/CouchCastFinale.jsx';
import CouchCastLobby from '../CouchCast/CouchCastLobby.jsx';
import CouchCastCasterControls, { CouchCastPausedOverlay } from '../CouchCast/CouchCastCasterControls.jsx';
import MoonAnchor from './MoonAnchor.jsx';
import NewsQuizPlayer from './NewsQuizPlayer.jsx';
import { RulesTV, SegmentTV, BumperTV, QuestionTV, RevealTV, ScoresTV, FinalTV } from './NewsQuizTV.jsx';
import { playSting } from './newsQuizSounds.js';
import { GAME_NAME, LAST_SCORES_LINE, MUSIC, showLines, useHost, useRevealClock, weekLabel, winnerLine } from './newsQuizShared.js';
import '../../styles/newsquiz.css';

/**
 * 📰 The news quiz. One address, two jobs:
 *   role=caster -> the TV (this component): the host, the questions, the answers, the scores
 *   role=guest  -> a player's phone (NewsQuizPlayer)
 */
export default function NewsQuizManager() {
    useWakeLock();
    const searchParams = new URLSearchParams(window.location.search);
    const isGuest = searchParams.get('role') === 'guest';
    useHideBrowserBar(!isGuest);
    const roomCode = (searchParams.get('room') || '').toUpperCase();
    const name = searchParams.get('name') || 'Caster';
    if (!isGuest) return <NewsQuizTV roomCode={roomCode} casterName={name} />;
    return (
        <div className="nq-root">
            <NewsQuizPlayer roomCode={roomCode} playerName={name} />
            {roomCode && <div className="cc-room-code">Room <strong>{roomCode}</strong></div>}
        </div>
    );
}

const lobbyTrack = lobbyTrackFor('newsquiz');

function NewsQuizTV({ roomCode, casterName }) {
    const navigate = useNavigate();
    const [room, setRoom] = useState(null);
    const [errorMessage, setErrorMessage] = useState('');
    const [ruleCard, setRuleCard] = useState(0);
    useRoomGone(socket, roomCode, !!room);
    useSetBackgroundTheme('newsquiz', true);
    usePlayerSounds(room?.roomCode, room?.players);
    const gameState = room?.gameState;
    const isPaused = !!room?.isPaused;

    useEffect(() => {
        const joinMyRoom = () => socket.emit('joinRoom', { roomCode, playerName: casterName });
        const handleRoom = (update) => { if (update?.roomCode === roomCode) setRoom(update); };
        const handleJoinError = (msg) => {
            setErrorMessage(msg);
            setTimeout(() => setErrorMessage(''), 5000);
        };
        // The deck's pictures and the next lines, ahead of time, so nothing pops in late
        const kept = [];
        const handlePictures = (urls) => urls.forEach((url) => {
            const image = new Image();
            image.src = url;
            kept.push(image);
        });
        const handleLines = (lines) => preloadVoice(lines, roomCode);
        socket.on('room_updated', handleRoom);
        socket.on('joinError', handleJoinError);
        socket.on('pictures', handlePictures);
        socket.on('coming_up', handleLines);
        if (roomCode) {
            socket.on('connect', joinMyRoom);
            if (socket.connected) joinMyRoom();
            else socket.connect();
        } else setErrorMessage('No room code found in the URL!');
        return () => {
            socket.off('connect', joinMyRoom);
            socket.off('room_updated', handleRoom);
            socket.off('joinError', handleJoinError);
            socket.off('pictures', handlePictures);
            socket.off('coming_up', handleLines);
        };
    }, [roomCode, casterName]);

    // 🎙️ The host
    const elapsed = useRevealClock(room?.reveal, isPaused, 100);
    useHost(socket, room, { onLine: (i) => { if (gameState === 'rules') setRuleCard(i); }, now: () => elapsed });
    const lobbyCode = gameState === 'lobby' ? room.roomCode : null;
    useEffect(() => { if (lobbyCode) { setRuleCard(0); preloadVoice(showLines(room.total), lobbyCode); } }, [lobbyCode, room?.total]);
    useEffect(() => stopVoice, []);

    // 🎺 The sting opens the show and each part of it; 🎵 something quiet plays while everyone thinks
    useEffect(() => { if (gameState === 'rules' || gameState === 'segment') playSting(); }, [gameState, room?.segment]);
    const isThinking = ['question', 'write', 'vote'].includes(gameState) && !isPaused;
    useTimerMusic(isThinking, { endTime: toDeviceTime(room?.endTime), key: `${gameState}-${room?.number}`, trackId: MUSIC[gameState] });

    // 🏆 The end: a drum roll under his last line, then the front page
    const isFinal = gameState === 'final';
    const sharedPhase = useFinale(isFinal);
    const [hasRolled, setHasRolled] = useState(false);   // (useFinale starts a render late: no peeking at the winner)
    if (!isFinal && hasRolled) setHasRolled(false);
    if (isFinal && sharedPhase === 'drumroll' && !hasRolled) setHasRolled(true);
    const finalePhase = isFinal && !hasRolled ? 'drumroll' : sharedPhase;
    useEffect(() => {
        if (!isFinal) return undefined;
        speak(LAST_SCORES_LINE, roomCode);
        const timer = setTimeout(() => speak(winnerLine(room), roomCode), FINALE_DRUMROLL_MS);
        return () => { clearTimeout(timer); stopVoice(); };
    }, [isFinal]);

    // 🔇 After a page refresh the browser mutes us until someone taps the screen
    const [isSoundLocked, setIsSoundLocked] = useState(false);
    useEffect(() => {
        let isCurrent = true;
        canPlaySound().then((allowed) => { if (isCurrent) setIsSoundLocked(!allowed); });
        return () => { isCurrent = false; };
    }, []);
    const turnSoundOn = () => {
        unlockVoice();
        if (gameState === 'lobby') startLobbyMusic(lobbyTrack);
        setIsSoundLocked(false);
    };

    const playAgain = () => { startLobbyMusic(lobbyTrack); socket.emit('playAgain', { roomCode }); };
    const goHome = () => {
        socket.emit('endGame', { roomCode });
        navigate('/home', { state: { toastMessage: 'Thanks for playing!' } });
    };

    const renderPart = () => {
        if (!room) {
            return (
                <div className="fullscreen-gameplay-container justify-content-center">
                    <Spinner animation="border" variant="light" />
                    <h3 className="mt-3 text-white">Waking the host...</h3>
                </div>
            );
        }
        switch (gameState) {
            case 'lobby': return (
                <CouchCastLobby title={`${GAME_NAME}: the week ending ${weekLabel(room.week, { short: true })}${room.isPreview ? ' (not live yet)' : ''}`} roomCode={roomCode}
                    players={Object.values(room.players)} musicTrack={lobbyTrack} qrColor="#14151c" stage={<MoonAnchor mood="asleep" className="nq-lobby-moon" />} />
            );
            case 'rules': return <RulesTV total={room.total} card={ruleCard} onSkip={() => socket.emit('skip', { roomCode, step: room.step })} />;
            case 'segment': return <SegmentTV room={room} />;
            case 'leadin':
            case 'leadout': return <BumperTV room={room} />;
            case 'question':
            case 'write':
            case 'vote': return <QuestionTV room={room} />;
            case 'reveal': return <RevealTV room={room} elapsed={elapsed} />;
            case 'scores': return <ScoresTV room={room} />;
            default: return (
                <>
                    <FinalTV room={room} isRevealed={finalePhase === 'reveal'} endActions={<GameOverActions onPlayAgain={playAgain} onGoHome={goHome} />} />
                    {finalePhase === 'drumroll' && <DrumrollOverlay />}
                    {finalePhase === 'reveal' && <FinaleConfetti />}
                </>
            );
        }
    };
    const canPause = room && !['lobby', 'final'].includes(gameState);

    return (
        <Container fluid className="p-0 nq-root" style={{ minHeight: '100vh' }}>
            <ConnectionLost socket={socket} />
            {errorMessage && <Alert variant="danger" className="text-center m-2 position-absolute w-100" style={{ zIndex: 10002 }}>{errorMessage}</Alert>}
            {renderPart()}
            {isPaused && <CouchCastPausedOverlay isCaster />}
            {room && <CouchCastCasterControls canPause={canPause} isPaused={isPaused} onTogglePause={() => socket.emit('set_paused', { roomCode, paused: !isPaused })} />}
            {isSoundLocked && <button type="button" className="cc-sound-button" onClick={turnSoundOn}>Tap to turn sound back on</button>}
            {room && <div className="cc-room-code">Room <strong>{roomCode}</strong></div>}
        </Container>
    );
}
