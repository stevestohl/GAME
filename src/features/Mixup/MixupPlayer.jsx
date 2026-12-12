import React, { useState, useEffect, useRef } from 'react';
import { Card, Button, Spinner, Alert, Form } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { ROOM_NOT_FOUND, joinAgain } from '../../hooks/useRoomGone.js';
import { mixupSocket as socket } from '../../socket.js';
import { playChime } from '../../chime.js';
import { useSetBackgroundTheme, mixupTheme } from '../Menu/backgroundTheme.js';
import { DrawingPad, DrawingView } from './DrawingCanvas.jsx';
import { MemeImage, ROUND_LOOKS, RINGS, useCountdown, roundKicker } from './MixupScreensTV.jsx';
import Dodgeball from './Dodgeball.jsx';
import CouchCastScoreboard, { preloadBurglar } from '../CouchCast/CouchCastScoreboard.jsx';
import { CouchCastPausedOverlay } from '../CouchCast/CouchCastCasterControls.jsx';
import ListBoard from '../Lists/ListBoard.jsx';
import { JudgeReview, ReviewWatch } from './MatchReview.jsx';
import '../../styles/mixup.css';
import { getMyAvatar } from '../../avatars.jsx';
import { ClockIcon } from '../Menu/LineIcons.jsx';
import LobbyGameCard from '../Menu/LobbyGameCard.jsx';
import { botsOf } from '../Menu/BotControls.jsx';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

/**
 * 📱 Temple Mix Up on a player's phone: write captions, vote, draw or guess, answer the trivia
 * (and match the group's answers, in Threefold, which is parked for now).
 * The TV shows everything big; the phone is the controller.
 */
export default function MixupPlayer({ roomCode, playerName }) {
    const navigate = useNavigate();
    const [room, setRoom] = useState(null);
    const [mine, setMine] = useState({});          // this phone's private bits (my caption id, my word to draw)
    const [error, setError] = useState('');
    const [caption, setCaption] = useState('');
    const [guess, setGuess] = useState('');
    const [answers, setAnswers] = useState(['', '', '']);
    const answerTimer = useRef(null);
    const [guessFeedback, setGuessFeedback] = useState(null);   // 'wrong' | 'right'
    const [myGuesses, setMyGuesses] = useState([]);
    const [isSwapping, setIsSwapping] = useState(false);   // 🔄 waiting for a new word to draw
    const [triviaPick, setTriviaPick] = useState(null);    // ❓ the answer this phone tapped
    const lastRound = useRef(null);

    useSetBackgroundTheme(mixupTheme());
    useEffect(preloadBurglar, []);

    // --- Join, and stay joined through refreshes and network blips ---
    useEffect(() => {
        let playerId = localStorage.getItem('templePlayerId');
        if (!playerId) {
            playerId = 'player_' + Math.random().toString(36).substr(2, 9);
            localStorage.setItem('templePlayerId', playerId);
        }
        const joinMyRoom = () => socket.emit('joinRoom', { roomCode, playerName, playerId, avatar: getMyAvatar() });
        const handleRoom = (update) => { if (update?.roomCode === roomCode) setRoom(update); };
        const handleMyState = (state) => setMine((prev) => ({ ...prev, ...state }));
        const handleJoinError = (msg) => {
            if (msg === ROOM_NOT_FOUND) {
                navigate(...joinAgain(roomCode));
                return;
            }
            setError(msg);
        };
        const handleClosed = ({ message } = {}) => navigate('/home', { state: { toastMessage: message || 'That game has ended.' } });
        const handleGuessResult = ({ correct }) => {
            setGuessFeedback(correct ? 'right' : 'wrong');
            if (correct) playChime();
        };
        const handleSwapFailed = () => setIsSwapping(false);

        socket.on('room_updated', handleRoom);
        socket.on('my_state', handleMyState);
        socket.on('joinError', handleJoinError);
        socket.on('room_closed', handleClosed);
        socket.on('guess_result', handleGuessResult);
        socket.on('swap_failed', handleSwapFailed);
        socket.on('connect', joinMyRoom);
        if (socket.connected) joinMyRoom();
        else socket.connect();

        return () => {
            socket.off('room_updated', handleRoom);
            socket.off('my_state', handleMyState);
            socket.off('joinError', handleJoinError);
            socket.off('room_closed', handleClosed);
            socket.off('guess_result', handleGuessResult);
            socket.off('swap_failed', handleSwapFailed);
            socket.off('connect', joinMyRoom);
        };
    }, [roomCode, playerName]);

    // A new round: clear the boxes
    const roundKey = room ? `${room.currentRound}-${room.round?.type}` : null;
    useEffect(() => {
        if (!roundKey || roundKey === lastRound.current) return;
        lastRound.current = roundKey;
        setCaption('');
        setAnswers(['', '', '']);
        setGuess('');
        setGuessFeedback(null);
        setMyGuesses([]);
        setTriviaPick(null);
        setMine({});
    }, [roundKey]);

    // ❓ The question's up: a chime, so nobody misses it (same as Trivia Cast's phones)
    const isTriviaQuestion = room?.gameState === 'trivia_question';
    useEffect(() => { if (isTriviaQuestion) playChime(); }, [isTriviaQuestion, room?.currentRound]);

    const timeLeft = useCountdown(room?.endTime);

    // 🔄 The new word arrived
    useEffect(() => setIsSwapping(false), [mine.drawWord]);

    // A refresh mid-round: pick the answers back up from the server
    useEffect(() => {
        if (mine.matchList?.length) setAnswers([0, 1, 2].map((i) => mine.matchList[i] || ''));
    }, [mine.matchList]);

    // Answers are saved as they're typed, so what's written when the clock runs out still counts
    const handleAnswerChange = (index, value) => {
        const next = answers.map((item, i) => (i === index ? value : item));
        setAnswers(next);
        clearTimeout(answerTimer.current);
        answerTimer.current = setTimeout(() => socket.emit('update_answers', { roomCode, items: next }), 300);
    };

    if (error && !room) {
        return (
            <Frame title="3 Ring Circus">
                <Alert variant="danger">{error}</Alert>
                <Button variant="primary" className="w-100" onClick={() => navigate('/join')}>Back to Join</Button>
            </Frame>
        );
    }
    if (!room) {
        return (
            <Frame title="3 Ring Circus">
                <Spinner animation="border" variant="primary" />
                <p className="text-muted mt-2 mb-0">Joining room {roomCode}...</p>
            </Frame>
        );
    }
    // ⏸️ The caster paused the game: "Paused" covers whatever this phone was showing
    if (room.isPaused) return <CouchCastPausedOverlay />;

    const me = Object.values(room.players).find((p) => p.id === socket.id) || {};
    const round = room.round;
    const isLeader = room.hostId === socket.id;
    const players = Object.values(room.players).filter((p) => !p.isCaster && p.isConnected);
    const roundTitle = round ? ROUND_LOOKS[round.type].title : '3 Ring Circus';
    const clock = timeLeft !== null && <span className={`mx-phone-clock ${timeLeft <= 10 ? 'low' : ''}`}><span className="gt-timer"><ClockIcon />{timeLeft}s</span></span>;

    switch (room.gameState) {
        // ===================== LOBBY / RULES =====================
        case 'lobby':
            // 🏐 Something to do while everyone joins
            return (
                <LobbyGameCard
                    isLeader={isLeader}
                    bots={botsOf(room.players)}
                    onAddBot={() => socket.emit('add_bot', { roomCode })}
                    onRemoveBot={(botId) => socket.emit('remove_bot', { roomCode, botId })}
                    onStart={() => { setError(''); socket.emit('startGame', { roomCode }); }}
                    canStart={players.length >= room.minPlayers}
                    startDisabledLabel={`Need ${room.minPlayers} players (${players.length} so far)`}
                    waitingFor={players.find((p) => p.id === room.hostId)?.name}
                    game={<Dodgeball socket={socket} roomCode={roomCode} room={room} />}
                >
                    {error && <Alert variant="warning" className="py-2 mt-2 mb-0">{error}</Alert>}
                </LobbyGameCard>
            );
        case 'rules':
            return (
                <Frame title="How to Play">
                    <div className="mx-phone-rules text-start">
                        {RINGS.map((type) => (
                            <div key={type} className="mb-2"><span className="me-2">{ROUND_LOOKS[type].icon}</span><strong>{ROUND_LOOKS[type].title}</strong> {ROUND_LOOKS[type].blurb}</div>
                        ))}
                    </div>
                    <p className="text-muted small mb-0 mt-2">Listen to the TV. The game starts in a moment!</p>
                </Frame>
            );

        // ===================== A ROUND'S TITLE CARD =====================
        case 'intro': {
            const look = ROUND_LOOKS[round.type];
            const amDrawing = round.type === 'draw' && round.drawerId === socket.id;
            const amJudging = round.type === 'match' && round.judgeId === socket.id;
            return (
                <Frame title={`Round ${room.currentRound}`}>
                    {roundKicker(room.currentRound, room.totalRounds) && <div className="cc-round-intro-final mb-2">{roundKicker(room.currentRound, room.totalRounds)}</div>}
                    <div className="mx-phone-intro-icon">{look.icon}</div>
                    <h2 className="fw-bold">{look.title}</h2>
                    <p className="text-muted mb-0">
                        {round.type === 'draw'
                            ? (amDrawing ? "🎨 You're drawing! Get ready..." : <><strong>{round.drawerName}</strong> is drawing. Get ready to guess!</>)
                            : look.blurb}
                    </p>
                    {round.type === 'match' && round.judgeName && (
                        <p className="fw-bold mt-2 mb-0">{amJudging ? "⚖️ You're the judge! After the writing, you check the matches." : `⚖️ ${round.judgeName} judges the matches.`}</p>
                    )}
                </Frame>
            );
        }

        // ===================== MEMES =====================
        case 'meme_write':
            if (me.hasSubmitted) return <Waiting title={roundTitle} icon="✅" text="Caption in! Waiting for everyone else..." />;
            return (
                <Frame title={roundTitle} right={clock}>
                    <MemeImage meme={round.meme} className="mx-meme-small mb-3" />
                    <Form onSubmit={(e) => { e.preventDefault(); if (caption.trim()) socket.emit('submit_caption', { roomCode, caption }); }}>
                        <Form.Control
                            as="textarea"
                            rows={2}
                            maxLength={120}
                            value={caption}
                            onChange={(e) => setCaption(e.target.value)}
                            placeholder="Write the funniest caption..."
                            className="fs-5 fw-bold mb-2"
                            aria-label="Your caption"
                        />
                        <Button type="submit" variant="success" size="lg" className="w-100 fw-bold" disabled={!caption.trim()}>
                            Send caption
                        </Button>
                    </Form>
                </Frame>
            );
        case 'meme_vote': {
            const choices = (round.captions || []).filter((c) => c.id !== mine.myCaptionId);
            if (me.hasVoted) return <Waiting title={roundTitle} icon="🗳️" text="Vote in! Waiting for everyone else..." />;
            if (!choices.length) return <Waiting title={roundTitle} icon="🍿" text="Nothing to vote on this time. Watch the TV!" />;
            return (
                <Frame title={roundTitle} right={clock}>
                    <h5 className="fw-bold mb-1">Which caption is funniest?</h5>
                    <p className="small text-muted mb-3">Tap one. Yours isn't on the list.</p>
                    <div className="d-flex flex-column gap-2">
                        {choices.map((c) => (
                            <Button key={c.id} variant="outline-primary" className="text-start p-3 text-wrap fw-bold bg-white text-dark cc-tap-option" onClick={() => socket.emit('submit_vote', { roomCode, captionId: c.id })}>
                                {c.text}
                            </Button>
                        ))}
                    </div>
                </Frame>
            );
        }
        case 'meme_results': {
            const winners = (round.captions || []).filter((c) => (round.winnerIds || []).includes(c.id));
            const iWon = winners.some((c) => c.playerId === socket.id);
            return (
                <Frame title={roundTitle}>
                    <div className="mx-phone-intro-icon">{iWon ? '🏆' : winners.length ? '😂' : '🦗'}</div>
                    <h3 className="fw-bold">
                        {round.greatMinds && iWon ? '🧠 Great minds think alike! +200' : round.greatMinds ? '🧠 Great minds think alike!' : iWon ? 'Your caption won! +100' : winners.length ? `${winners.map((w) => w.name).join(' & ')} ${winners.length > 1 ? 'tie!' : 'wins!'}` : 'No captions this time'}
                    </h3>
                    {winners[0] && <MemeImage meme={round.meme} caption={winners[0].text} className="mx-meme-small mt-2" />}
                </Frame>
            );
        }

        // ===================== DRAW IT =====================
        case 'draw': {
            if (round.drawerId === socket.id) {
                return (
                    <Frame title="🎨 You're drawing!" right={clock}>
                        <div className="d-flex align-items-center justify-content-between gap-2 mb-1">
                            <div className="mx-draw-word mb-0">Draw: <strong>{mine.drawWord || '...'}</strong></div>
                            {/* 🔄 Don't fancy that one? Another word, for a few points */}
                            {(round.wordSwaps || 0) < (round.maxWordSwaps || 0) && (
                                <Button
                                    size="sm"
                                    variant="outline-primary"
                                    className="fw-bold text-nowrap flex-shrink-0"
                                    disabled={isSwapping || !mine.drawWord}
                                    onClick={() => { setIsSwapping(true); socket.emit('swap_word', { roomCode }); }}
                                >
                                    {isSwapping ? 'Finding one...' : `🔄 New word (−${round.wordSwapCost} pts)`}
                                </Button>
                            )}
                        </div>
                        <p className="small text-muted mb-2">No letters or numbers! Everyone's guessing on their phones.</p>
                        <DrawingPad roomCode={roomCode} />
                    </Frame>
                );
            }
            const sendGuess = (e) => {
                e.preventDefault();
                const text = guess.trim();
                if (!text) return;
                socket.emit('submit_guess', { roomCode, guess: text });
                setMyGuesses((prev) => [text, ...prev].slice(0, 5));
                setGuess('');
            };
            return (
                <Frame title={`${round.drawerName} is drawing`} right={clock}>
                    <DrawingView roomCode={roomCode} className="mx-canvas-small mb-2" />
                    <Form onSubmit={sendGuess} className="d-flex gap-2">
                        <Form.Control
                            value={guess}
                            onChange={(e) => { setGuess(e.target.value); setGuessFeedback(null); }}
                            placeholder="Type a guess..."
                            maxLength={40}
                            autoComplete="off"
                            className="fs-5 fw-bold"
                            aria-label="Your guess"
                        />
                        <Button type="submit" variant="success" className="fw-bold px-3" disabled={!guess.trim()}>Guess</Button>
                    </Form>
                    {guessFeedback === 'wrong' && <div className="mx-guess-nope mt-2">❌ Nope! Keep guessing.</div>}
                    {myGuesses.length > 0 && <div className="small text-muted mt-1">Tried: {myGuesses.join(', ')}</div>}
                </Frame>
            );
        }
        case 'draw_results': {
            const iGuessed = round.guessedBy && round.guessedBy === me.name;
            const iDrew = round.drawerId === socket.id;
            return (
                <Frame title={roundTitle}>
                    <div className="mx-phone-intro-icon">{iGuessed ? '🎯' : iDrew && round.guessedBy ? '🎨' : round.guessedBy ? '✏️' : <ClockIcon className="gt-icon-big" />}</div>
                    <h3 className="fw-bold">
                        {iGuessed ? 'You got it! +100' : iDrew && round.guessedBy ? `${round.guessedBy} guessed your drawing! +50` : round.guessedBy ? `${round.guessedBy} got it!` : "Time's up!"}
                    </h3>
                    <p className="fs-5 mb-0">It was <strong>{round.word}</strong>.</p>
                </Frame>
            );
        }

        // ===================== THREEFOLD =====================
        case 'match_write': {
            if (me.hasSubmitted) return <Waiting title={roundTitle} icon="🔒" text="Answers locked in! Waiting for everyone else..." />;
            const filled = answers.filter((item) => item.trim()).length;
            return (
                <Frame title={roundTitle} right={clock}>
                    <div className="mx-phone-topic"><span>The list</span>{round.topic}</div>
                    <p className="small text-muted mb-2">
                        Write what everyone else will write! You score for every player who matches you.
                        {round.judgeName && <> <strong>{round.judgeId === socket.id ? "⚖️ You're judging" : `⚖️ ${round.judgeName} judges`}</strong> the matches after.</>}
                    </p>
                    <div className="d-flex flex-column gap-2 mb-3">
                        {answers.map((item, i) => (
                            <Form.Control
                                key={i}
                                type="text"
                                value={item}
                                placeholder={`Answer ${i + 1}`}
                                maxLength={40}
                                autoComplete="off"
                                aria-label={`Answer ${i + 1}`}
                                className="fw-semibold"
                                onChange={(e) => handleAnswerChange(i, e.target.value)}
                            />
                        ))}
                    </div>
                    <Button
                        variant="primary"
                        size="lg"
                        className="w-100 fw-bold"
                        disabled={filled === 0}
                        onClick={() => {
                            clearTimeout(answerTimer.current);
                            socket.emit('submit_answers', { roomCode, items: answers });
                        }}
                    >
                        {filled === 0 ? 'Write at least one answer' : `I'm done (${filled} of 3)`}
                    </Button>
                </Frame>
            );
        }
        case 'match_review':
            if (!round.review) return <Waiting title={roundTitle} icon="⚖️" text="Checking the matches..." />;
            if (round.judgeId === socket.id) return <JudgeReview roomCode={roomCode} round={round} Frame={Frame} />;
            return <ReviewWatch round={round} mySeat={me.seat} Frame={Frame} />;
        case 'match_compare':
        case 'match_results': {
            const mySeat = me.seat;
            const myEntry = round.board?.find((entry) => entry.seat === mySeat);
            return (
                <Frame title={roundTitle}>
                    <div className="mx-phone-topic"><span>The list</span>{round.topic}</div>
                    {room.gameState === 'match_results' && <h3 className="fw-bold mb-2">{myEntry?.points ? `You matched! +${myEntry.points}` : 'No matches this time'}</h3>}
                    <ListBoard
                        board={myEntry ? [myEntry] : []}
                        phase={room.gameState === 'match_compare' ? 'compare' : 'results'}
                        mySeat={mySeat}
                        pointsPerItem={round.pointsPerItem}
                        listSize={round.listSize}
                    />
                    {myEntry?.items.some((item) => item.judged) && <p className="small text-muted mt-2 mb-0">⚖️ changed by the judge, {round.judgeName}</p>}
                </Frame>
            );
        }

        // ===================== QUIZ IT (TRIVIA) =====================
        case 'trivia_question': {
            const pick = triviaPick || mine.triviaPick;
            const question = round.question || {};
            if (me.hasSubmitted || pick) {
                return (
                    <Frame title={roundTitle} right={clock}>
                        <div className="mx-phone-intro-icon">🔒</div>
                        <h3 className="fw-bold mb-2">Answer locked in!</h3>
                        {pick && <p className="fs-5 fw-semibold text-primary mb-2">{pick}</p>}
                        <p className="text-muted mb-0">Waiting for everyone else...</p>
                    </Frame>
                );
            }
            return (
                <Frame title={roundTitle} right={clock}>
                    <div className="fw-bold text-dark text-start mb-3">{question.text}</div>
                    <div className="d-flex flex-column gap-2">
                        {(question.options || []).map((option, i) => (
                            <button
                                key={option}
                                type="button"
                                className={`tc-answer-btn tc-answer-${i % 4}`}
                                onClick={() => {
                                    if (triviaPick) return;   // one answer per question
                                    setTriviaPick(option);
                                    socket.emit('submit_trivia', { roomCode, answer: option });
                                }}
                            >
                                <span className="tc-answer-letter">{LETTERS[i]}</span>
                                <span>{option}</span>
                            </button>
                        ))}
                    </div>
                </Frame>
            );
        }
        case 'trivia_reveal':
            return (
                <Frame title={roundTitle}>
                    {me.triviaCorrect ? (
                        <>
                            <div className="mx-phone-intro-icon">✅</div>
                            <h3 className="fw-bold text-success mb-1">Correct!</h3>
                            <p className="fs-4 fw-bold text-success mb-2">+{round.pointsPerAnswer} points</p>
                        </>
                    ) : (
                        <>
                            <div className="mx-phone-intro-icon">{me.triviaAnswer ? '❌' : <ClockIcon className="gt-icon-big" />}</div>
                            <h3 className="fw-bold text-danger mb-2">{me.triviaAnswer ? 'Not quite!' : "Time's up!"}</h3>
                        </>
                    )}
                    <div className="p-2 bg-light rounded border">
                        <div className="small text-muted text-uppercase fw-bold">The answer</div>
                        <div className="fw-bold text-dark fs-5">{round.correctAnswer}</div>
                    </div>
                </Frame>
            );

        case 'nobody':
            return (
                <Frame title={roundTitle}>
                    <div className="mx-phone-intro-icon">🥺</div>
                    <h3 className="fw-bold">Awww...</h3>
                    <p className="text-muted mb-0">Is it just me here? On to the {room.currentRound >= room.totalRounds ? 'scoreboard' : 'next round'}.</p>
                </Frame>
            );

        // ===================== SCORES =====================
        case 'scoreboard': {
            return <CouchCastScoreboard playerData={me} players={players} isGameOver={room.isGameOver} expansion={room.expansion} />;
        }
        default:
            return <Frame title="3 Ring Circus"><Spinner animation="border" /></Frame>;
    }
}

function Frame({ title, right, children }) {
    return (
        <div className="page-container">
            <Card className="main-card">
                <Card.Header className="main-card-header d-flex justify-content-between align-items-center">
                    <span>{title}</span>
                    {right}
                </Card.Header>
                <Card.Body className="text-center p-3">{children}</Card.Body>
            </Card>
        </div>
    );
}

function Waiting({ title, icon, text }) {
    return (
        <Frame title={title}>
            <div className="mx-phone-intro-icon">{icon}</div>
            <p className="fs-5 fw-bold mb-0">{text}</p>
        </Frame>
    );
}
