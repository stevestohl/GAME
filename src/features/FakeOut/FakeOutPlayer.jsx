import React, { useState, useEffect, useRef } from 'react';
import { Card, Button, Spinner, Alert, Form } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { ROOM_NOT_FOUND, joinAgain } from '../../hooks/useRoomGone.js';
import { fakeOutSocket as socket } from '../../socket.js';
import { useSetBackgroundTheme } from '../Menu/backgroundTheme.js';
import AvatarBreakout from './AvatarBreakout.jsx';
import TempleWaitingRoom from '../Menu/TempleWaitingRoom.jsx';
import LobbyGameCard from '../Menu/LobbyGameCard.jsx';
import { botsOf } from '../Menu/BotControls.jsx';
import { CouchCastPausedOverlay } from '../CouchCast/CouchCastCasterControls.jsx';
import { PauseIcon, PlayIcon, AgainIcon, HomeIcon, ClockIcon } from '../Menu/LineIcons.jsx';
import { Avatar, getMyAvatar } from '../../avatars.jsx';
import { PencilIcon, SearchIcon, MaskIcon, CheckIcon, SendIcon, TrophyIcon, LaughIcon } from './FakeOutIcons.jsx';
import { useTimerMusic, preloadTimerTrack } from '../../timerMusic.js';
import { toDeviceTime } from '../../serverClock.js';
import { speak, stopVoice, unlockVoice } from '../../voice.js';
import { playCelebration, stopCelebration } from '../../celebrationSounds.js';
import { playChime } from '../../chime.js';
import { DrumrollOverlay, FINALE_DRUMROLL_MS } from '../CouchCast/CouchCastFinale.jsx';
import {
    MAX_FAKE_LENGTH, playersOf, byKey, standings, leadersOf, gameStats, useCountdown, useRevealClock, revealStep,
    splitQuestion, letterFor, plural, namesList, WRITE_MUSIC, VOTE_MUSIC, hasFunnyPick, FUNNY_POINTS, FUNNY_MIN_VOTES, FOOL_POINTS, TRUTH_POINTS,
} from './fakeOutShared.js';
import SpyScene, { ROUND_SCENE_MS } from './FakeOutScenes.jsx';
import { AgentDossier, WinnerHero, ConfettiBurst } from './FakeOutWinners.jsx';
import FakeOutFireworks from './FakeOutFireworks.jsx';
import FakeOutCredits from './FakeOutCredits.jsx';
import { preloadFakeOutSounds } from './fakeOutSounds.js';
import { useRevealMoments, preloadTruthLines, revealSceneParams, roundWinnersOf, WINNER_MS } from './fakeOutMoments.js';
import { finalLine } from './FakeOutTV.jsx';

/**
 * 📱 Fake Out on a player's phone: write a fake answer (the real answer is sent back: write a fake one), pick the
 * answer you think is true, then (with 3 or more players) the one that made you laugh, then see who fell for what. On just phones (room.mode 'phones') this is the whole game:
 * the reveal plays out here too, and the leader runs it.
 */
const buzz = (pattern) => { try { navigator.vibrate?.(pattern); } catch { /* not on this phone */ } };

export default function FakeOutPlayer({ roomCode, playerName }) {
    const navigate = useNavigate();
    const [room, setRoom] = useState(null);
    const [myFake, setMyFake] = useState(null);     // { round, text, optionId }
    const [myVote, setMyVote] = useState(null);     // { round, optionId }
    const [myFunny, setMyFunny] = useState(null);   // { round, optionId }: the funniest (optionId null: none was)
    const [draft, setDraft] = useState('');
    const [notice, setNotice] = useState(null);     // { round, reason, message }: why the last fake was sent back
    const [error, setError] = useState('');
    const [isSending, setIsSending] = useState(false);
    useSetBackgroundTheme('fakeout');

    useEffect(() => {
        let playerId = localStorage.getItem('templePlayerId');
        if (!playerId) {
            playerId = 'player_' + Math.random().toString(36).substr(2, 9);
            localStorage.setItem('templePlayerId', playerId);
        }
        const joinMyRoom = () => socket.emit('joinRoom', { roomCode, playerName, playerId, avatar: getMyAvatar() });
        const handleRoom = (update) => { if (update?.roomCode === roomCode) setRoom(update); };
        const handleYourFake = (update) => setMyFake(update);
        const handleYourVote = (update) => {
            setMyVote({ round: update.round, optionId: update.optionId });
            if (update.funnyDone) setMyFunny({ round: update.round, optionId: update.funnyId ?? null });
        };
        const handleFakeResult = (result) => {
            setIsSending(false);
            if (result.ok) {
                setNotice(null);
                setMyFake({ round: result.round, text: result.text, optionId: null });
            } else {
                setNotice(result);
                if (result.reason === 'truth') buzz([60, 40, 60]);
            }
        };
        const handleJoinError = (msg) => {
            if (msg === ROOM_NOT_FOUND) {
                navigate(...joinAgain(roomCode));
                return;
            }
            setError(msg);
        };
        const handleClosed = ({ message } = {}) => navigate('/home', { state: { toastMessage: message || 'That game has ended.' } });
        socket.on('room_updated', handleRoom);
        socket.on('your_fake', handleYourFake);
        socket.on('your_vote', handleYourVote);
        socket.on('fake_result', handleFakeResult);
        socket.on('joinError', handleJoinError);
        socket.on('room_closed', handleClosed);
        socket.on('connect', joinMyRoom);
        if (socket.connected) joinMyRoom();
        else socket.connect();
        return () => {
            socket.off('room_updated', handleRoom);
            socket.off('your_fake', handleYourFake);
            socket.off('your_vote', handleYourVote);
            socket.off('fake_result', handleFakeResult);
            socket.off('joinError', handleJoinError);
            socket.off('room_closed', handleClosed);
            socket.off('connect', joinMyRoom);
        };
    }, [roomCode, playerName]);

    const gameState = room?.gameState;
    const round = room?.round;
    const onPhones = room?.mode === 'phones';
    const me = room?.players[socket.id];
    const isLeader = !!room && room.hostId === socket.id;

    // 🔔 Your turn: a ding (and a buzz, on phones that can) when the writing starts, and when the answers come up to
    // pick from. Not when the page is opened (or reloaded) part way through.
    const seenState = useRef(null);
    useEffect(() => {
        if (!gameState) return;
        const before = seenState.current;
        seenState.current = gameState;
        if (before && before !== gameState && (gameState === 'write' || gameState === 'vote') && me) playChime();
    }, [gameState]);

    // A new question: a clean slate
    useEffect(() => {
        if (gameState !== 'write') return;
        setDraft('');
        setNotice(null);
        setIsSending(false);
    }, [round, gameState === 'write']);

    const countdown = useCountdown(['write', 'vote', 'rules'].includes(gameState) && !room?.isPaused ? room.endTime : null);

    // 🕵️ On just phones, the leader's phone plays the spy music while everyone writes, and makes the rest of the
    // game's noises: the spies' sound effects, the reveal's bells and waa-waas and lines, the finale
    const playsMusic = onPhones && isLeader;
    useEffect(() => { if (playsMusic) preloadTimerTrack(WRITE_MUSIC); }, [playsMusic]);
    useTimerMusic(playsMusic && (gameState === 'write' || gameState === 'vote') && !room?.isPaused, {
        endTime: toDeviceTime(room?.endTime), key: `${gameState}-${round}`, trackId: gameState === 'vote' ? VOTE_MUSIC : WRITE_MUSIC,
    });
    useEffect(() => { if (playsMusic) preloadFakeOutSounds(); }, [playsMusic]);
    useRevealMoments(room, playsMusic);
    useEffect(() => { if (playsMusic && gameState === 'vote') preloadTruthLines(room); }, [playsMusic, gameState, round]);
    useEffect(() => { if (room?.isPaused) stopVoice(); }, [room?.isPaused]);

    // 🏆 The end on just phones: a drum roll, the winner with fireworks, then the credits roll on every phone
    const isFinal = gameState === 'final';
    const [finale, setFinale] = useState('done');   // 'drumroll' -> 'reveal' -> 'credits' -> 'done'
    // Straight to the drum roll the moment the game ends (not a render later, which would flash the winner first)
    const finaleOn = isFinal && onPhones;
    const [wasFinaleOn, setWasFinaleOn] = useState(finaleOn);
    if (finaleOn !== wasFinaleOn) {
        setWasFinaleOn(finaleOn);
        setFinale(finaleOn ? 'drumroll' : 'done');
    }
    useEffect(() => {
        if (!isFinal || !onPhones) { setFinale('done'); return undefined; }
        setFinale('drumroll');
        if (playsMusic) playCelebration(FINALE_DRUMROLL_MS / 1000);
        const timers = [setTimeout(() => {
            setFinale('reveal');
            if (playsMusic) speak(finalLine(room), roomCode);
        }, FINALE_DRUMROLL_MS)];
        timers.push(setTimeout(() => setFinale('credits'), FINALE_DRUMROLL_MS + 10000));
        return () => {
            timers.forEach(clearTimeout);
            if (playsMusic) { stopCelebration(); stopVoice(); }
        };
    }, [isFinal, onPhones]);

    if (error && !room) {
        return (
            <Frame title="Fake Out">
                <Alert variant="danger">{error}</Alert>
                <Button variant="primary" className="gt-btn-glossy w-100" onClick={() => navigate('/join')}>Back to Join</Button>
            </Frame>
        );
    }
    if (!room) {
        return (
            <Frame title="Fake Out">
                <Spinner animation="border" variant="primary" />
                <p className="text-muted mt-2 mb-0">Joining room {roomCode}...</p>
            </Frame>
        );
    }

    const leaderName = room.players[room.hostId]?.name || 'the leader';
    const errorBox = error && <Alert variant="warning" className="py-2 small mt-2 mb-0" onClose={() => setError('')} dismissible>{error}</Alert>;
    const people = playersOf(room);
    const clockChip = countdown !== null && <span className={`fo-clock-chip ${countdown <= 5 ? 'is-low' : ''}`} aria-label={`${countdown} seconds left`}><ClockIcon />{countdown}</span>;
    const headerRight = (
        <span className="d-flex align-items-center gap-2">
            {clockChip}
            {onPhones && isLeader && ['write', 'vote', 'reveal'].includes(gameState) && <PauseButton roomCode={roomCode} />}
        </span>
    );

    // ⏸️ Paused: on just phones the leader has the play button
    if (room.isPaused) {
        if (onPhones && isLeader) {
            return (
                <Frame title="Paused">
                    <PauseIcon className="fo-icon-big mb-2" />
                    <p className="fw-bold">The game is paused for everyone.</p>
                    <Button variant="primary" size="lg" className="gt-btn-glossy w-100 fw-bold fo-icon-btn" onClick={() => socket.emit('set_paused', { roomCode, paused: false })}>
                        <PlayIcon /> Carry on
                    </Button>
                </Frame>
            );
        }
        return <CouchCastPausedOverlay />;
    }

    // ===================== LOBBY =====================
    if (gameState === 'lobby') {
        const start = () => {
            setError('');
            if (onPhones) unlockVoice();   // so the leader's phone can do the narrator's lines later
            socket.emit('startGame', { roomCode });
        };
        const needMore = `Need ${room.minPlayers} players`;
        if (onPhones) {
            return (
                <TempleWaitingRoom
                    game="fakeout"
                    title="Fake Out"
                    roomCode={roomCode}
                    players={people}
                    meId={socket.id}
                    onStart={isLeader ? start : undefined}
                    onAddBot={isLeader ? () => socket.emit('add_bot', { roomCode }) : undefined}
                    onRemoveBot={isLeader ? (botId) => socket.emit('remove_bot', { roomCode, botId }) : undefined}
                    canAddBot={people.length < (room.maxPlayers || Infinity)}
                    canStart={room.canStart}
                    startLabel="All in!"
                    startDisabledLabel={needMore}
                    status={`${room.rounds} rounds. ${isLeader ? 'Start when everyone is in.' : `Waiting for ${leaderName} to start...`}`}
                >
                    {errorBox}
                </TempleWaitingRoom>
            );
        }
        return (
            <LobbyGameCard
                isLeader={isLeader}
                bots={botsOf(room.players)}
                onAddBot={() => socket.emit('add_bot', { roomCode })}
                onRemoveBot={(botId) => socket.emit('remove_bot', { roomCode, botId })}
                canAddBot={people.length < (room.maxPlayers || Infinity)}
                onStart={start}
                canStart={room.canStart}
                startDisabledLabel={needMore}
                waitingFor={leaderName}
                game={<AvatarBreakout socket={socket} roomCode={roomCode} room={room} />}
            >
                {errorBox}
            </LobbyGameCard>
        );
    }

    // ===================== RULES =====================
    if (gameState === 'rules') {
        return (
            <Frame title="How to Play">
                {/* 🚁 The spies drop in */}
                <div className="fo-phone-scene is-rules"><SpyScene scene="rules" sound={playsMusic} /></div>
                <div className="fo-rules-phone">
                    <p><PencilIcon className="fo-inline-icon" /> <strong>Write a fake.</strong> You'll get a strange but true question. Make up an answer that sounds real.</p>
                    <p><SearchIcon className="fo-inline-icon" /> <strong>Find the truth.</strong> The real answer hides among everyone's fakes. Pick the one you think is true.</p>
                    <p className={hasFunnyPick(people.length) ? '' : 'mb-1'}><MaskIcon className="fo-inline-icon" /> <strong>Score.</strong> +{FOOL_POINTS} for everyone who falls for your fake, +{TRUTH_POINTS} for finding the truth.</p>
                    {hasFunnyPick(people.length) && (
                        <p className="mb-1"><LaughIcon className="fo-inline-icon" /> <strong>Make them laugh.</strong> Then vote for the funniest fake. +{FUNNY_POINTS} if {FUNNY_MIN_VOTES} or more players pick yours.</p>
                    )}
                </div>
                {onPhones && isLeader
                    ? <Button variant="primary" size="lg" className="gt-btn-glossy w-100 fw-bold mt-3 fo-icon-btn" onClick={() => { unlockVoice(); socket.emit('startRounds', { roomCode }); }}><PencilIcon /> Let's go!</Button>
                    : <p className="text-muted small mt-3 mb-0">{onPhones ? `${leaderName} will start the first round${countdown ? ` (or it starts in ${countdown}s)` : ''}.` : 'Listen to the TV!'}</p>}
            </Frame>
        );
    }

    const title = `Round ${round} of ${room.rounds}`;
    // 🎬 On just phones, the spies bring on each round above the question (it stays put when you send your fake)
    const roundIntro = onPhones ? <PhoneRoundIntro key={round} room={room} sound={playsMusic} /> : null;

    // ===================== ✍️ WRITE A FAKE =====================
    if (gameState === 'write') {
        const isIn = !!me && room.writtenKeys.includes(me.key);
        const waiting = people.filter((p) => !room.writtenKeys.includes(p.key)).length;
        if (isIn) {
            const changeIt = () => {
                setDraft(myFake?.round === round ? myFake.text : '');
                socket.emit('change_fake', { roomCode, round });
            };
            return (
                <Frame title={title} right={headerRight}>
                    {roundIntro}
                    <PhoneQuestion text={room.question?.text} />
                    <div className="fo-my-fake">
                        <div className="fo-my-fake-label">Your fake</div>
                        <div className="fo-my-fake-text">{myFake?.round === round ? myFake.text : '...'}</div>
                    </div>
                    <p className="small text-muted mb-2">{waiting ? `Waiting for ${plural(waiting, 'more fake')}...` : 'Everyone is in!'}</p>
                    {waiting > 0 && <Button variant="outline-secondary" size="sm" className="gt-btn-clear fw-bold" onClick={changeIt}>Change my fake</Button>}
                </Frame>
            );
        }
        const send = (event) => {
            event?.preventDefault();
            if (!draft.trim() || isSending) return;
            setIsSending(true);
            socket.emit('submit_fake', { roomCode, round, text: draft });
            setTimeout(() => setIsSending(false), 4000);   // the server didn't answer: let them try again
        };
        const isTruth = notice?.round === round && notice.reason === 'truth';
        return (
            <Frame title={title} right={headerRight}>
                {roundIntro}
                <PhoneQuestion text={room.question?.text} />
                <Form onSubmit={send}>
                    <Form.Control
                        className={`fo-input ${isTruth ? 'is-truth' : ''}`}
                        value={draft}
                        onChange={(e) => { setDraft(e.target.value.slice(0, MAX_FAKE_LENGTH)); if (notice) setNotice(null); }}
                        placeholder="Type your fake answer"
                        maxLength={MAX_FAKE_LENGTH}
                        autoComplete="off"
                        autoCapitalize="off"
                        enterKeyHint="send"
                        aria-label="Your fake answer"
                    />
                    <div className="fo-count">{draft.length}/{MAX_FAKE_LENGTH}</div>
                    {notice?.round === round && (
                        <div className={`fo-notice ${isTruth ? 'is-truth' : ''}`} role="alert">
                            {isTruth && <div className="fo-notice-title"><CheckIcon /> That's the real answer!</div>}
                            {isTruth ? 'Nice one, but you need to write a fake. Try a different answer.' : notice.message}
                        </div>
                    )}
                    <Button type="submit" variant="primary" size="lg" className="gt-btn-glossy w-100 fw-bold mt-2 fo-icon-btn" disabled={!draft.trim() || isSending}>
                        <SendIcon /> Send my fake
                    </Button>
                </Form>
            </Frame>
        );
    }

    // ===================== 🔎 FIND THE TRUTH (then 😂 the funniest) =====================
    if (gameState === 'vote') {
        const mine = myFake?.round === round ? myFake.optionId : null;
        const picked = myVote?.round === round ? myVote.optionId : null;
        const funnyOn = !!room.funnyOn;
        const funny = myFunny?.round === round ? myFunny : null;    // { optionId }: done (optionId null: none was)
        const onFunny = !!picked && funnyOn && !funny;
        const isDone = !!picked && (!funnyOn || !!funny);
        const waiting = people.filter((p) => !(room.doneKeys || room.votedKeys).includes(p.key)).length;
        const pick = (optionId) => {
            if (picked || optionId === mine) return;
            setMyVote({ round, optionId });
            buzz(20);
            socket.emit('submit_vote', { roomCode, round, optionId });
        };
        const pickFunny = (optionId) => {
            if (!onFunny || (optionId && optionId === mine)) return;
            setMyFunny({ round, optionId });
            buzz(20);
            socket.emit('submit_funny', { roomCode, round, optionId });
        };
        let heading = 'Which one is true?';
        if (onFunny) heading = <><LaughIcon className="fo-inline-icon" /> Which one made you laugh?</>;
        else if (isDone) heading = 'Locked in!';
        return (
            <Frame title={title} right={headerRight}>
                <PhoneQuestion text={room.question?.text} small />
                <p className={`fw-bold ${onFunny ? 'mb-1' : 'mb-2'}`}>{heading}</p>
                {onFunny && <p className="small text-muted mb-2">Vote for the funniest fake: +{FUNNY_POINTS} to its writer if {FUNNY_MIN_VOTES} or more of you pick it.</p>}
                <div className="fo-options">
                    {(room.options || []).map((o, i) => {
                        const isMine = o.id === mine;
                        const isPicked = o.id === picked;
                        const isFunny = !!funny && o.id === funny.optionId;
                        let state = '';
                        if (onFunny) state = isPicked ? 'is-truth-pick' : '';
                        else if (isPicked) state = 'is-picked';
                        else if (isFunny) state = 'is-funny';
                        else if (picked) state = 'is-dim';
                        return (
                            <button
                                key={o.id}
                                type="button"
                                className={`fo-option ${isMine ? 'is-mine' : ''} ${state}`}
                                disabled={isMine || (onFunny ? false : !!picked)}
                                onClick={() => (onFunny ? pickFunny(o.id) : pick(o.id))}
                            >
                                <span className="fo-letter">{letterFor(i)}</span>
                                <span className="fo-option-text">{o.text}</span>
                                {isMine && <span className="fo-option-tag">Your fake</span>}
                                {onFunny && isPicked && <span className="fo-option-tag">Your pick</span>}
                                {!onFunny && isPicked && <CheckIcon className="fo-option-check" />}
                                {isFunny && <LaughIcon className="fo-option-check is-funny" />}
                            </button>
                        );
                    })}
                </div>
                {onFunny && (
                    <Button variant="outline-secondary" size="sm" className="gt-btn-clear fw-bold mt-2" onClick={() => pickFunny(null)}>
                        None of them
                    </Button>
                )}
                {isDone && <p className="small text-muted mt-2 mb-0">{waiting ? `Waiting for ${plural(waiting, 'more player')}...` : 'Everyone has picked!'}</p>}
            </Frame>
        );
    }

    // ===================== 🎭 THE REVEAL =====================
    if (gameState === 'reveal' && room.reveal) {
        return <PhoneReveal room={room} me={me} onPhones={onPhones} isLeader={isLeader} title={title} headerRight={headerRight} />;
    }

    // ===================== FINAL =====================
    if (gameState === 'final') {
        const winners = leadersOf(room);
        const iWon = !!me && winners.some((p) => p.key === me.key);
        const myRank = standings(room).findIndex((p) => p.key === me?.key) + 1;
        const stats = gameStats(room);
        if (onPhones && finale === 'drumroll') return <DrumrollOverlay />;
        const isParty = onPhones && finale === 'reveal';
        return (
            <>
                <Frame title="Game Over">
                    {winners.length > 0 ? <WinnerHero winners={winners} compact isMe={iWon && winners.length === 1} /> : (
                        <>
                            <TrophyIcon className="fo-icon-big mb-1" />
                            <p className="fw-bold fs-5 mb-1">Game over!</p>
                        </>
                    )}
                    {me && !iWon && myRank > 0 && <p className="small text-muted mt-2">You came {ordinal(myRank)} with {me.score} points.</p>}
                    <Standings room={room} meKey={me?.key} />
                    <div className="fo-stats mt-3">
                        {stats.fooled && <div>Best faker: <strong>{namesList(stats.fooled.names)}</strong> (fooled {plural(stats.fooled.count, 'player')})</div>}
                        {stats.found && <div>Truth finder: <strong>{namesList(stats.found.names)}</strong> (found it {plural(stats.found.count, 'time')})</div>}
                        {stats.laughs && <div>Class clown: <strong>{namesList(stats.laughs.names)}</strong> ({plural(stats.laughs.count, 'laugh')})</div>}
                    </div>
                    {onPhones && isLeader ? (
                        <>
                            <Button variant="primary" size="lg" className="gt-btn-glossy w-100 fw-bold mt-3 mb-2 fo-icon-btn" onClick={() => socket.emit('playAgain', { roomCode })}>
                                <AgainIcon /> Play Again
                            </Button>
                            <Button
                                variant="outline-secondary"
                                className="gt-btn-clear w-100 fw-bold fo-icon-btn"
                                onClick={() => {
                                    socket.emit('endGame', { roomCode });
                                    navigate('/home', { state: { toastMessage: 'Thanks for playing!' } });
                                }}
                            >
                                <HomeIcon /> End the game
                            </Button>
                        </>
                    ) : <p className="small text-muted mt-3 mb-0">{onPhones ? `${leaderName} can start another game.` : 'Look at the TV!'}</p>}
                </Frame>
                {isParty && <><FakeOutFireworks durationMs={10000} sound={playsMusic} /><ConfettiBurst pieces={260} from={0.25} /></>}
                {!onPhones && iWon && <ConfettiBurst pieces={200} from={0.25} />}
                {onPhones && finale === 'credits' && <FakeOutCredits room={room} sound={playsMusic} compact onDone={() => setFinale('done')} />}
            </>
        );
    }

    return (
        <Frame title="Fake Out">
            <Spinner animation="border" variant="primary" />
        </Frame>
    );
}

const ordinal = (n) => `${n}${['th', 'st', 'nd', 'rd'][(n % 100 >= 11 && n % 100 <= 13) || n % 10 > 3 ? 0 : n % 10]}`;

/**
 * The reveal on a phone. On a TV game the TV does the big reveal, so the phone waits for it to reach the scores,
 * then shows how you did. On just phones each answer comes up in turn here (whose fake, who fell for it), then the truth.
 */
function PhoneReveal({ room, me, onPhones, isLeader, title, headerRight }) {
    const reveal = room.reveal;
    const elapsed = useRevealClock(reveal, room.isPaused);
    const step = revealStep(reveal, elapsed);
    const timeLeft = useCountdown(room.isPaused ? null : room.endTime);
    const isLast = room.round >= room.rounds;

    if (!onPhones && !step.scores) {
        return (
            <Frame title={title}>
                <PhoneQuestion text={reveal.question} small />
                <SearchIcon className="fo-icon-big my-2" />
                <p className="fw-bold mb-0">Look at the TV!</p>
                <p className="small text-muted">Who fell for what...</p>
            </Frame>
        );
    }

    const shown = step.beats.slice(0, step.index + 1);
    const current = !step.scores && step.index >= 0 ? step.beats[step.index] : null;
    const winners = step.scores ? roundWinnersOf(room) : [];
    const showWinner = step.scores && winners.length > 0 && step.beatMs < WINNER_MS;
    return (
        <Frame title={title} right={headerRight}>
            <PhoneQuestion text={reveal.question} answer={step.scores || shown.some((r) => r.kind === 'truth') ? reveal.truth : null} small />
            {onPhones && current && (
                <div className="fo-phone-scene is-reveal">
                    {current.kind === 'funny'
                        ? <SpyScene key="funny" scene="laugh" params={{ variant: (reveal.round || 0) + (room.lineSeed || 0) }} sound={isLeader} />
                        : <SpyScene key={current.id} scene="reveal" params={revealSceneParams(room, current, step.index)} sound={isLeader} />}
                </div>
            )}
            {onPhones && !step.scores && (
                <div className="fo-reveal-list">
                    {[...shown].reverse().map((r) => <RevealRow key={r.id} room={room} result={r} isNew={r === current} />)}
                </div>
            )}
            {showWinner && <AgentDossier room={room} winners={winners} compact />}
            {step.scores && !showWinner && (
                <>
                    <MyRound room={room} me={me} />
                    <Standings room={room} meKey={me?.key} />
                    {isLeader && onPhones ? (
                        <Button variant="primary" className="gt-btn-glossy w-100 fw-bold mt-3" onClick={() => socket.emit('next_round', { roomCode: room.roomCode })}>
                            {isLast ? 'See who won' : 'Next question'}{timeLeft !== null ? ` (${timeLeft}s)` : ''}
                        </Button>
                    ) : (
                        <p className="small text-muted mt-3 mb-0">{isLast ? 'The winner' : 'Next question'}{timeLeft !== null ? ` in ${timeLeft}s` : ' soon'}</p>
                    )}
                </>
            )}
        </Frame>
    );
}

function RevealRow({ room, result, isNew }) {
    if (result.kind === 'funny') return <FunnyRow room={room} funny={result.funny} isNew={isNew} />;
    const isTruth = result.kind === 'truth';
    const author = result.authorKey ? byKey(room, result.authorKey) : null;
    const voters = result.voterKeys.map((k) => byKey(room, k)).filter(Boolean);
    return (
        <div className={`fo-reveal-row ${isTruth ? 'is-truth' : ''} ${isNew ? 'is-new' : ''}`}>
            <div className="fo-reveal-row-text">{result.text}</div>
            <div className="fo-reveal-row-who">
                {isTruth ? 'The truth!' : result.kind === 'house' ? 'Our fake' : `${author?.name || 'Someone'}'s fake`}
                {result.points > 0 && (!isTruth || voters.length > 0) && <strong> +{result.points}{isTruth && voters.length > 1 ? ' each' : ''}</strong>}
                {isTruth && !voters.length && <span> Nobody found it!</span>}
            </div>
            {voters.length > 0 && (
                <div className="fo-reveal-row-voters">
                    {voters.map((p) => <Avatar key={p.key} id={p.avatar} name={p.name} size={22} />)}
                    <span>{isTruth ? 'found it' : 'fell for it'}</span>
                </div>
            )}
        </div>
    );
}

/** 😂 The funniest fakes, in the list on just phones */
function FunnyRow({ room, funny, isNew }) {
    return (
        <div className={`fo-reveal-row is-funny ${isNew ? 'is-new' : ''}`}>
            <div className="fo-reveal-row-who"><LaughIcon className="fo-inline-icon" /> {funny.length > 1 ? 'The funniest fakes' : 'The funniest fake'}</div>
            {funny.map((f) => {
                const laughers = f.laughKeys.map((k) => byKey(room, k)).filter(Boolean);
                return (
                    <div key={f.id} className="fo-funny-row">
                        <div className="fo-reveal-row-text">{f.text}</div>
                        <div className="fo-reveal-row-who">{byKey(room, f.authorKey)?.name || 'Someone'}'s fake <strong> +{f.points}</strong></div>
                        <div className="fo-reveal-row-voters">
                            {laughers.map((p) => <Avatar key={p.key} id={p.avatar} name={p.name} size={22} />)}
                            <span>laughed</span>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

/** How you did this round: what you picked, who fell for your fake, and who laughed at it */
function MyRound({ room, me }) {
    if (!me) return null;
    const { results } = room.reveal;
    const pickedResult = results.find((r) => r.voterKeys.includes(me.key));
    const mineResult = results.find((r) => r.kind === 'fake' && r.authorKey === me.key);
    const fooledBy = pickedResult && pickedResult.kind !== 'truth' ? (pickedResult.kind === 'house' ? 'our fake' : `${byKey(room, pickedResult.authorKey)?.name || 'someone'}'s fake`) : null;
    const myFunny = (room.reveal.funny || []).find((f) => f.authorKey === me.key);
    const laughs = mineResult?.laughKeys?.length || 0;
    return (
        <div className="fo-my-round">
            <div className={pickedResult?.kind === 'truth' ? 'is-good' : 'is-bad'}>
                {pickedResult?.kind === 'truth' && <>You found the truth! <strong>+{pickedResult.points}</strong></>}
                {fooledBy && <>You fell for {fooledBy}.</>}
                {!pickedResult && <>You didn't pick in time.</>}
            </div>
            <div className={mineResult?.voterKeys.length ? 'is-good' : ''}>
                {mineResult && mineResult.voterKeys.length > 0 && <>Your fake fooled {plural(mineResult.voterKeys.length, 'player')}! <strong>+{mineResult.points}</strong></>}
                {mineResult && !mineResult.voterKeys.length && <>Your fake didn't fool anyone this time.</>}
                {!mineResult && <>You didn't write a fake this round.</>}
            </div>
            {myFunny && <div className="is-good"><LaughIcon className="fo-inline-icon" /> {plural(myFunny.laughKeys.length, 'player')} picked yours as the funniest! <strong>+{myFunny.points}</strong></div>}
            {!myFunny && laughs > 0 && <div><LaughIcon className="fo-inline-icon" /> {plural(laughs, 'player')} picked yours as the funniest ({FUNNY_MIN_VOTES} gets +{FUNNY_POINTS}).</div>}
        </div>
    );
}

function Standings({ room, meKey }) {
    return (
        <div className="fo-standings">
            {standings(room).map((p, i) => (
                <div key={p.key} className={`fo-standing ${p.key === meKey ? 'is-me' : ''}`}>
                    <span className="fo-standing-rank">{i + 1}</span>
                    <Avatar id={p.avatar} name={p.name} size={26} />
                    <span className="fo-standing-name">{p.name}</span>
                    {p.roundPoints > 0 && room.gameState === 'reveal' && <span className="fo-standing-plus">+{p.roundPoints}</span>}
                    <span className="fo-standing-score">{p.score}</span>
                </div>
            ))}
        </div>
    );
}

/** 🎬 The spies' bit for a new round, above the question on just phones; it folds away when it's done */
function PhoneRoundIntro({ room, sound }) {
    const [isOpen, setIsOpen] = useState(true);
    useEffect(() => {
        const timer = setTimeout(() => setIsOpen(false), ROUND_SCENE_MS);
        return () => clearTimeout(timer);
    }, []);
    return (
        <div className={`fo-phone-scene is-round ${isOpen ? '' : 'is-closed'}`}>
            {isOpen && <SpyScene scene="round" params={{ round: room.round, isFinal: room.round >= room.rounds && room.rounds > 1, seed: room.lineSeed || 0 }} sound={sound} />}
        </div>
    );
}

function PhoneQuestion({ text, answer, small = false }) {
    const [before, after] = splitQuestion(text);
    return (
        <div className={`fo-phone-question ${small ? 'is-small' : ''}`}>
            {before}
            <span className={`fo-blank ${answer ? 'is-filled' : ''}`}>{answer || ' '}</span>
            {after}
        </div>
    );
}

function PauseButton({ roomCode }) {
    return (
        <button type="button" className="fo-pause-btn" aria-label="Pause the game" onClick={() => socket.emit('set_paused', { roomCode, paused: true })}>
            <PauseIcon />
        </button>
    );
}

function Frame({ title, right, children }) {
    return (
        <div className="page-container fo-root">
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
