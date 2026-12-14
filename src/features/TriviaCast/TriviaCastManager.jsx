import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Container, Alert, Spinner } from 'react-bootstrap';
import { triviaCastSocket as socket } from '../../socket';

import useWakeLock from '../../hooks/useWakeLock.js';
import useRoomGone from '../../hooks/useRoomGone.js';
import ConnectionLost from '../Menu/ConnectionLost.jsx';
import useHideBrowserBar from '../../hooks/useHideBrowserBar.js';
import { useSetBackgroundTheme, triviaCastTheme } from '../Menu/backgroundTheme.js';
import { speak, stopVoice, preloadVoice, unlockVoice, canPlaySound, isVoiceBusy } from '../../voice.js';
import { startLobbyMusic, lobbyTrackFor } from '../CouchCast/lobbyMusic.js';
import { useTimerMusic } from '../../timerMusic.js';

// TV screens (the lobby and scoreboard are shared with Couch Cast)
import CouchCastLobby from '../CouchCast/CouchCastLobby.jsx';
import CouchCastRoundIntro from '../CouchCast/CouchCastRoundIntro.jsx';
import CouchCastCasterControls, { CouchCastPausedOverlay } from '../CouchCast/CouchCastCasterControls.jsx';
import CouchCastScoreboardTV from '../CouchCast/CouchCastScoreboardTV.jsx';
import { FINALE_DRUMROLL_MS } from '../CouchCast/CouchCastFinale.jsx';
import QuizFinale from './QuizFinale.jsx';
import { preloadCurtainCall } from './curtainCallMusic.js';
import { QuizRoundScene, SCENE_MS as ROUND_SCENE_MS } from './QuizScenes.jsx';
import { TriviaCastRulesTV, TriviaCastQuestionTV, TRIVIA_CAST_RULES_NARRATION, roundKicker, roundIntroLine } from './TriviaCastScreensTV.jsx';

// Phone controller
import TriviaCastPlayer from './TriviaCastPlayer.jsx';
import { scoreRecap } from '../../scoreRecap.js';
import GameOverActions from '../Menu/GameOverActions.jsx';
import { usePlayerSounds } from '../../playerSounds.js';

const CHAMPION_MOMENT_MS = 3500;   // 🏆 fireworks on the winner, after the narrator's done, before the curtain

/**
 * 📺❔ Trivia Cast. One address, two jobs:
 *   role=caster -> the TV screen (this component)
 *   role=guest  -> a player's phone (TriviaCastPlayer)
 */
export default function TriviaCastManager() {

    useWakeLock();
    // 📱 iPhone: room to swipe the browser bar away (the TV screen only, not the players' phones)
    useHideBrowserBar(new URLSearchParams(window.location.search).get('role') !== 'guest');

    const searchParams = new URLSearchParams(window.location.search);
    const urlRoomCode = (searchParams.get('room') || '').toUpperCase();
    const urlPlayerName = searchParams.get('name') || 'Caster';
    const urlRole = searchParams.get('role');

    if (urlRole === 'guest') {
        return (
            <>
                <TriviaCastPlayer roomCode={urlRoomCode} playerName={urlPlayerName} />
                {urlRoomCode && (
                    <div className="cc-room-code">
                        Room <strong>{urlRoomCode}</strong>
                    </div>
                )}
            </>
        );
    }

    // --- TV STATE ---
    const navigate = useNavigate();
    const [room, setRoom] = useState(null);
    const [errorMessage, setErrorMessage] = useState("");
    useRoomGone(socket, urlRoomCode, !!room);

    const gameState = room?.gameState;
    const [showFinale, setShowFinale] = useState(false);   // 🎭 the curtain call, after the final scores
    // 🎭 Fetch the curtain call's music once the game's under way, so it's ready for the end
    useEffect(() => { if (gameState && gameState !== 'lobby') preloadCurtainCall(); }, [gameState]);

    // 🎨 Background follows the question deck, and covers the nav bar on the TV
    useSetBackgroundTheme(triviaCastTheme(room?.expansion), true);
    // 🔊 Each player's own sound: when they join, and each time they answer
    usePlayerSounds(room?.roomCode, room?.players);
    const lobbyTrack = lobbyTrackFor('triviaCast', room?.expansion);

    // --- SOCKET LISTENERS ---
    useEffect(() => {
        // (Re)join our room on every connection: first load, a refresh, or a network blip
        const joinMyRoom = () => {
            socket.emit('joinRoom', { roomCode: urlRoomCode, playerName: urlPlayerName });
        };

        const handleRoomUpdate = (update) => {
            if (update?.roomCode === urlRoomCode) setRoom(update);
        };

        const handleJoinError = (msg) => {
            setErrorMessage(msg);
            setTimeout(() => setErrorMessage(""), 5000);
        };

        socket.on('room_updated', handleRoomUpdate);
        socket.on('joinError', handleJoinError);

        if (urlRoomCode) {
            socket.on('connect', joinMyRoom);
            if (socket.connected) joinMyRoom();
            else socket.connect();
        } else {
            setErrorMessage("No room code found in the URL!");
        }

        return () => {
            socket.off('connect', joinMyRoom);
            socket.off('room_updated', handleRoomUpdate);
            socket.off('joinError', handleJoinError);
        };
    }, [urlRoomCode, urlPlayerName]);

    // 🎙️ Voice-overs: one key per moment, so each is spoken exactly once
    let voiceMoment = null;
    if (gameState === 'round_intro') voiceMoment = `round-intro-${room.currentRound}`;
    else if (gameState === 'question' && room.question) voiceMoment = `question-${room.currentRound}`;
    else if (gameState === 'reveal' && room.correctAnswer) voiceMoment = `reveal-${room.currentRound}`;
    else if (gameState === 'scoreboard' && room.isGameOver) voiceMoment = 'game-over';
    else if (gameState === 'scoreboard') voiceMoment = `scores-${room.currentRound}`;

    // 🏆 The score recap: on the scoreboard headline and read by the narrator
    const recap = useMemo(() => {
        if (gameState !== 'scoreboard' || !room) return null;
        const players = Object.values(room.players).filter((p) => !p.isCaster);
        return scoreRecap({
            players,
            roundHadWinner: players.some((p) => (p.lastPoints || 0) > 0),
            round: room.currentRound,
            isGameOver: !!room.isGameOver,
        });
    }, [gameState, room]);
    // When everyone answers before the narrator has finished reading the question, the reveal used to cut the question
    // off mid-sentence and start it again from the top: it sounded like the voice was cutting out. Now the question
    // gets to finish, and the answer follows it.
    const lastVoiceMoment = useRef(null);
    useEffect(() => {
        const last = lastVoiceMoment.current;
        lastVoiceMoment.current = voiceMoment;
        const isStillReadingQuestion = !!room && voiceMoment === `reveal-${room.currentRound}`
            && last === `question-${room.currentRound}` && isVoiceBusy();
        if (!isStillReadingQuestion) stopVoice();
        if (!voiceMoment || !room) return;
        const code = room.roomCode;

        if (voiceMoment.startsWith('round-intro')) {
            // 🎬 The card stays up while the narrator calls the round, then it's on to the question
            const round = room.currentRound;
            const startedAt = Date.now();
            let isCurrent = true;
            let timer;
            speak(roundIntroLine(round, room.totalRounds), code).then((spoken) => {
                // ...and the cast's bit along the bottom gets to finish
                const sceneLeft = ROUND_SCENE_MS - (Date.now() - startedAt);
                if (isCurrent) timer = setTimeout(() => socket.emit('round_intro_read', { roomCode: code, round }), Math.max(spoken ? 500 : 3000, sceneLeft));
            });
            return () => {
                isCurrent = false;
                clearTimeout(timer);
            };
        }
        if (voiceMoment.startsWith('question')) {
            // Two lines, so the question on its own is cached and re-reading it at the reveal is free
            speak([`Question ${room.currentRound}.`, room.question.text], code);
        } else if (voiceMoment.startsWith('reveal')) {
            // Read the question again, then the answer (the question is already cached, so it's instant), or just the
            // answer after the question that's still being read. A long question doesn't fit the reveal's usual 7
            // seconds, so the server holds the answer on screen while the narrator reads ('reveal_reading') until it's
            // done ('reveal_read'), instead of cutting it off.
            const round = room.currentRound;
            let isCurrent = true;
            socket.emit('reveal_reading', { roomCode: code, round });
            const answer = `The answer is: ${room.correctAnswer}.`;
            speak(isStillReadingQuestion ? [answer] : [room.question.text, answer], code).then(() => {
                if (isCurrent) socket.emit('reveal_read', { roomCode: code, round });
            });
            return () => { isCurrent = false; };
        } else if (voiceMoment === 'game-over') {
            // 🥁 The narrator waits for the drum roll and announces the champion over the cheers, the fireworks
            // get their moment, then the curtain comes down
            let isCurrent = true;
            let timer = setTimeout(() => {
                Promise.resolve(recap ? speak(recap.spoken, code) : false).then((spoken) => {
                    if (isCurrent) timer = setTimeout(() => setShowFinale(true), spoken ? CHAMPION_MOMENT_MS : 7000);
                });
            }, FINALE_DRUMROLL_MS + 600);
            return () => {
                isCurrent = false;
                clearTimeout(timer);
            };
        } else if (voiceMoment.startsWith('scores')) {
            if (recap) speak(recap.spoken, code);
            // Get the next round's line ready behind it
            if (!room.isGameOver) preloadVoice(roundIntroLine(room.currentRound + 1, room.totalRounds), code);
        }
        return undefined;
    }, [voiceMoment]);

    // 🔁 End of the game: the caster picks what happens next
    const handlePlayAgain = () => {
        setShowFinale(false);
        startLobbyMusic(lobbyTrack);   // this tap lets the lobby music play again
        socket.emit('playAgain', { roomCode: room?.roomCode });
    };
    const handleGoHome = () => {
        socket.emit('endGame', { roomCode: room?.roomCode });
        navigate('/home', { state: { toastMessage: 'Thanks for playing!' } });
    };

    // ⏸️ The caster can pause a running game: the server stops every clock, the phones show "Paused"
    const isPaused = !!room?.isPaused;
    const canPause = gameState === 'round_intro' || gameState === 'question' || gameState === 'reveal' || (gameState === 'scoreboard' && !room?.isGameOver);
    const handleTogglePause = () => socket.emit('set_paused', { roomCode: room?.roomCode, paused: !isPaused });
    useEffect(() => {
        if (isPaused) stopVoice();
    }, [isPaused]);

    // ⏳ Tick-tock music while everyone answers (it stops for a pause)
    useTimerMusic(gameState === 'question' && !isPaused, { endTime: room?.endTime, key: room?.currentRound });

    // Fetch the rules narration while everyone is still joining, so it starts instantly
    const lobbyRoomCode = room?.roomCode;
    useEffect(() => {
        if (lobbyRoomCode) preloadVoice(TRIVIA_CAST_RULES_NARRATION, lobbyRoomCode);
    }, [lobbyRoomCode]);

    // 🔇 After a page refresh the browser mutes us until someone taps the screen
    const [isSoundLocked, setIsSoundLocked] = useState(false);

    useEffect(() => {
        let isCurrent = true;
        canPlaySound().then((allowed) => {
            if (isCurrent) setIsSoundLocked(!allowed);
        });
        return () => { isCurrent = false; };
    }, []);

    const handleTurnSoundOn = () => {
        unlockVoice();
        if (gameState === 'lobby') startLobbyMusic(lobbyTrack);
        setIsSoundLocked(false);
    };

    // Leaving the game: stop talking
    useEffect(() => stopVoice, []);

    // --- TV RENDER ---
    const renderGamePhase = () => {
        if (!room) {
            return (
                <div className="fullscreen-gameplay-container justify-content-center">
                    <Spinner animation="border" variant="light" />
                    <h3 className="mt-3 text-white">Powering up the TV...</h3>
                </div>
            );
        }

        const playersArray = Object.values(room.players);

        switch (gameState) {
            case 'lobby':
                return <CouchCastLobby title="Trivia Cast Room Created" roomCode={room.roomCode} players={playersArray} musicTrack={lobbyTrack} quizShow scoreFor={(player) => room.whack?.scores?.[player.name]?.whacks} />;

            case 'rules':
                return <TriviaCastRulesTV roomCode={room.roomCode} />;

            case 'round_intro':
                return <CouchCastRoundIntro round={room.currentRound} totalRounds={room.totalRounds} kicker={roundKicker(room.currentRound, room.totalRounds)} tagline="Up next, get ready!" scene={<QuizRoundScene round={room.currentRound} />} />;

            case 'question':
            case 'reveal':
                return <TriviaCastQuestionTV room={room} />;

            case 'scoreboard':
                return (
                    <CouchCastScoreboardTV
                        players={playersArray}
                        isGameOver={room.isGameOver}
                        celebrate
                        nextLabel="Next question coming up..."
                        headline={recap?.headline}
                        endActions={<GameOverActions onPlayAgain={handlePlayAgain} onGoHome={handleGoHome} lobby={{ game: 'whack', scores: room.whack?.scores }} />}
                    />
                );

            default:
                return <div><h3 className="text-white">Unknown Game State: {gameState}</h3></div>;
        }
    };

    return (
        <Container fluid className="p-0" style={{ minHeight: '100vh' }}>
            <ConnectionLost socket={socket} />
            {errorMessage && (
                <Alert variant="danger" className="text-center m-2 position-absolute w-100" style={{ zIndex: 10002 }}>
                    {errorMessage}
                </Alert>
            )}

            {renderGamePhase()}

            {isPaused && <CouchCastPausedOverlay isCaster />}
            {showFinale && gameState === 'scoreboard' && <QuizFinale scores={room?.whack?.scores} onDone={() => setShowFinale(false)} />}
            {room && <CouchCastCasterControls canPause={canPause || isPaused} isPaused={isPaused} onTogglePause={handleTogglePause} />}

            {isSoundLocked && (
                <button type="button" className="cc-sound-button" onClick={handleTurnSoundOn}>
                    🔇 Tap to turn sound back on
                </button>
            )}

            {/* Room code stays in the corner of every TV screen so latecomers can still join */}
            {room?.roomCode && (
                <div className="cc-room-code">
                    Room <strong>{room.roomCode}</strong>
                </div>
            )}
        </Container>
    );
}
