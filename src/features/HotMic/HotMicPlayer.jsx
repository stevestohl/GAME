import React, { useState, useEffect, useRef } from 'react';
import { Card, Button, Spinner, Alert } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { ROOM_NOT_FOUND, joinAgain } from '../../hooks/useRoomGone.js';
import { hotMicSocket as socket } from '../../socket.js';
import { useSetBackgroundTheme } from '../Menu/backgroundTheme.js';
import SnakeSnack from '../Mixup/SnakeSnack.jsx';
import TempleWaitingRoom from '../Menu/TempleWaitingRoom.jsx';
import LobbyGameCard from '../Menu/LobbyGameCard.jsx';
import { CouchCastPausedOverlay } from '../CouchCast/CouchCastCasterControls.jsx';
import { PauseIcon, PlayIcon, AgainIcon, HomeIcon } from '../Menu/LineIcons.jsx';
import { Avatar, getMyAvatar } from '../../avatars.jsx';
import { MicIcon, CheckIcon, SkipIcon, BuzzIcon, TrophyIcon } from './HotMicIcons.jsx';
import { startTicking, playBuzzer, playPass, playRegister } from './hotMicSound.js';
import { BuzzResult } from './HotMicTV.jsx';
import {
    TEAM_INFO, otherTeam, holderOf, playersOn, gameStats, useCountdown, plural, namesList, isTeamGame, standingsOf,
    soloScore, winnerNames, signed, POINTS, ordinal, roundsLeftLine,
} from './hotMicShared.js';

/**
 * 📱 Hot Mic on a player's phone. Holding the mic: a "your turn" box, the phrase, Got it! (in the points game, a button
 * for each player: who got it?) and Skip. Everyone else: who has it, and whether to shout or get ready (it's coming
 * to you). On just phones (room.mode 'phones') this is the whole game: the scores, the ticking (from whoever's holding
 * the mic), the register's ka-ching (from the phone that passed it) and the buzzer; the leader runs it.
 */
const buzz = (pattern) => { try { navigator.vibrate?.(pattern); } catch { /* not on this phone */ } };

export default function HotMicPlayer({ roomCode, playerName }) {
    const navigate = useNavigate();
    const [room, setRoom] = useState(null);
    const [word, setWord] = useState(null);       // { passId, word, category }: only while it's yours
    const [error, setError] = useState('');
    const [isSending, setIsSending] = useState(false);
    useSetBackgroundTheme('hotmic');

    useEffect(() => {
        let playerId = localStorage.getItem('templePlayerId');
        if (!playerId) {
            playerId = 'player_' + Math.random().toString(36).substr(2, 9);
            localStorage.setItem('templePlayerId', playerId);
        }
        const joinMyRoom = () => socket.emit('joinRoom', { roomCode, playerName, playerId, avatar: getMyAvatar() });
        const handleRoom = (update) => { if (update?.roomCode === roomCode) setRoom(update); };
        const handleWord = (update) => setWord(update);
        const handleJoinError = (msg) => {
            if (msg === ROOM_NOT_FOUND) {
                navigate(...joinAgain(roomCode));
                return;
            }
            setError(msg);
        };
        const handleClosed = ({ message } = {}) => navigate('/home', { state: { toastMessage: message || 'That game has ended.' } });
        socket.on('room_updated', handleRoom);
        socket.on('your_word', handleWord);
        socket.on('joinError', handleJoinError);
        socket.on('room_closed', handleClosed);
        socket.on('connect', joinMyRoom);
        if (socket.connected) joinMyRoom();
        else socket.connect();
        return () => {
            socket.off('room_updated', handleRoom);
            socket.off('your_word', handleWord);
            socket.off('joinError', handleJoinError);
            socket.off('room_closed', handleClosed);
            socket.off('connect', joinMyRoom);
        };
    }, [roomCode, playerName]);

    const gameState = room?.gameState;
    const onPhones = room?.mode === 'phones';
    const me = room?.players[socket.id];
    const isLeader = !!room && room.hostId === socket.id;
    const isHolding = gameState === 'live' && !!me && room.holderKey === me.key;
    const myWord = isHolding && word?.passId === room.passId ? word : null;
    const passId = room?.passId;

    // A new pass: the buttons wake up again
    useEffect(() => { setIsSending(false); }, [passId, gameState]);

    // 🎤 The mic comes to you: a buzz in the hand
    const wasHolding = useRef(false);
    useEffect(() => {
        if (isHolding && !wasHolding.current) buzz([40, 30, 80]);
        wasHolding.current = isHolding;
    }, [isHolding]);

    // ⏱️ On just phones, the ticking comes from whoever has the mic
    const tempo = room?.tempo;
    const ticking = useRef(null);
    const shouldTick = onPhones && isHolding && !room?.isPaused;
    useEffect(() => {
        if (!shouldTick) return undefined;
        ticking.current = startTicking(tempo || 1);
        return () => { ticking.current?.stop(); ticking.current = null; };
    }, [shouldTick]);
    useEffect(() => { ticking.current?.setTempo(tempo || 1); }, [tempo]);

    // 📢 It went live: the buzzer on every phone on just phones (the TV has it on a TV game), and a long buzz in the
    // hand of whoever got caught
    const buzzRound = gameState === 'buzz' ? room.lastBuzz?.round : null;
    useEffect(() => {
        if (!buzzRound) return;
        if (onPhones) playBuzzer();
        if (room.lastBuzz?.holderKey === me?.key) buzz([300, 80, 300]);
    }, [buzzRound]);

    const countdown = useCountdown(['intro', 'buzz', 'rules'].includes(gameState) && !room?.isPaused ? room.endTime : null);

    if (error && !room) {
        return (
            <Frame title="Hot Mic">
                <Alert variant="danger">{error}</Alert>
                <Button variant="primary" className="w-100" onClick={() => navigate('/join')}>Back to Join</Button>
            </Frame>
        );
    }
    if (!room) {
        return (
            <Frame title="Hot Mic">
                <Spinner animation="border" variant="primary" />
                <p className="text-muted mt-2 mb-0">Joining room {roomCode}...</p>
            </Frame>
        );
    }

    const teams = isTeamGame(room);
    const isPoints = room.gameType === 'points';
    const myTeam = teams ? me?.team : null;
    const team = myTeam ? TEAM_INFO[myTeam] : null;
    const leaderName = room.players[room.hostId]?.name || 'the leader';
    const errorBox = error && <Alert variant="warning" className="py-2 small mt-2 mb-0" onClose={() => setError('')} dismissible>{error}</Alert>;
    const people = Object.values(room.players).filter((p) => !p.isCaster && p.isConnected).sort((a, b) => a.joinOrder - b.joinOrder);

    // ⏸️ Paused: on just phones the leader has the play button
    if (room.isPaused) {
        if (onPhones && isLeader) {
            return (
                <Frame title="Paused">
                    <PauseIcon className="hm-icon-big mb-2" />
                    <p className="fw-bold">The game is paused for everyone.</p>
                    <Button variant="primary" size="lg" className="gt-btn-glossy w-100 fw-bold hm-icon-btn" onClick={() => socket.emit('set_paused', { roomCode, paused: false })}>
                        <PlayIcon /> Carry on
                    </Button>
                </Frame>
            );
        }
        return <CouchCastPausedOverlay />;
    }

    const myTeamLine = team && (
        <div className="hm-myteam" style={{ '--hm-team': team.color, '--hm-team-soft': team.soft }}>
            You're on <strong>{team.name}</strong>
        </div>
    );

    // ===================== LOBBY =====================
    if (gameState === 'lobby') {
        const start = () => { setError(''); socket.emit('startGame', { roomCode }); };
        const needLabel = teams ? 'Need 2 on each team' : 'Need 3 players';
        const soloTools = (
            <div className="mt-3">
                <div className="hm-myteam">{isPoints ? 'Points game: no teams' : 'No teams: everyone for themselves'}</div>
                <p className="small text-muted mt-2 mb-0">
                    {isPoints
                        ? `Guess it: ${signed(POINTS.guess)}. Describe it: ${signed(POINTS.describe)}. Caught with the mic: ${signed(POINTS.caught)}. ${plural(room.target, 'round')}.`
                        : `Don't get caught holding the mic. Fewest catches after ${plural(room.target, 'round')} wins.`}
                </p>
                {errorBox}
            </div>
        );
        const teamTools = !teams ? soloTools : (
            <div className="mt-3">
                {myTeamLine}
                <div className="d-flex justify-content-center gap-2 mt-2">
                    <Button variant="outline-secondary" size="sm" className="fw-bold" onClick={() => socket.emit('switch_team', { roomCode })}>
                        Switch to {TEAM_INFO[otherTeam(myTeam || 'coral')].name}
                    </Button>
                    {isLeader && people.length > 2 && (
                        <Button variant="outline-secondary" size="sm" className="fw-bold" onClick={() => socket.emit('shuffle_teams', { roomCode })}>Mix up the teams</Button>
                    )}
                </div>
                <TeamLists room={room} meKey={me?.key} />
                {errorBox}
            </div>
        );
        if (onPhones) {
            return (
                <TempleWaitingRoom
                    game="hotmic"
                    title="Hot Mic"
                    roomCode={roomCode}
                    players={people}
                    meId={socket.id}
                    leaderId={room.hostId}
                    onStart={isLeader ? start : undefined}
                    canStart={room.canStart}
                    startLabel="All in!"
                    startDisabledLabel={needLabel}
                    status={teams
                        ? (team ? `You're on ${team.name}. ${isLeader ? 'Start when everyone is in.' : `Waiting for ${leaderName} to start...`}` : null)
                        : (isLeader ? 'Start when everyone is in.' : `Waiting for ${leaderName} to start...`)}
                >
                    {teamTools}
                </TempleWaitingRoom>
            );
        }
        return (
            <LobbyGameCard
                isLeader={isLeader}
                onStart={start}
                canStart={room.canStart}
                startDisabledLabel={needLabel}
                waitingFor={leaderName}
                game={<SnakeSnack socket={socket} roomCode={roomCode} room={room} />}
            >
                {teamTools}
            </LobbyGameCard>
        );
    }

    // ===================== RULES =====================
    if (gameState === 'rules') {
        return (
            <Frame title="How to Play">
                {myTeamLine}
                <div className="hm-rules-phone mt-3">
                    {teams && (
                        <>
                            <p><strong>Got the mic?</strong> A phrase shows on your phone. Get your team to say it, without saying any part of it.</p>
                            <p><strong>They got it?</strong> Tap <strong>Got it!</strong> and the mic goes to the other team.</p>
                            <p className="mb-1"><strong>It's ticking.</strong> When the mic goes live, whoever's holding it gets caught, and the other team scores. First to {room.target} wins.</p>
                        </>
                    )}
                    {room.gameType === 'solo' && (
                        <>
                            <p><strong>No teams.</strong> Got the mic? A phrase shows on your phone. Get anyone to say it, without saying any part of it.</p>
                            <p><strong>Somebody got it?</strong> Tap <strong>Got it!</strong> and the mic goes to the next player.</p>
                            <p className="mb-1"><strong>It's ticking.</strong> When the mic goes live, whoever's holding it gets caught. Fewest catches after {plural(room.target, 'round')} wins.</p>
                        </>
                    )}
                    {isPoints && (
                        <>
                            <p><strong>No teams.</strong> Got the mic? A phrase shows on your phone. Get anyone to say it, without saying any part of it.</p>
                            <p><strong>Somebody got it?</strong> Tap their name: they get <strong>{POINTS.guess}</strong>, you get <strong>{POINTS.describe}</strong>, and the mic goes to the next player.</p>
                            <p className="mb-1"><strong>It's ticking.</strong> Holding the mic when it goes live? You lose <strong>{Math.abs(POINTS.caught)}</strong>. Most points after {plural(room.target, 'round')} wins.</p>
                        </>
                    )}
                </div>
                {onPhones && isLeader
                    ? <Button variant="primary" size="lg" className="gt-btn-glossy w-100 fw-bold mt-3 hm-icon-btn" onClick={() => socket.emit('startRounds', { roomCode })}><MicIcon /> Let's go!</Button>
                    : <p className="text-muted small mt-3 mb-0">{onPhones ? `${leaderName} will start the first round${countdown ? ` (or it starts in ${countdown}s)` : ''}.` : 'Listen to the TV!'}</p>}
            </Frame>
        );
    }

    const holder = holderOf(room);
    const holderTeam = holder && teams ? TEAM_INFO[holder.team] : null;
    const scores = teams ? <Scores room={room} /> : <Standings room={room} meKey={me?.key} />;

    // ===================== ROUND N, 3-2-1 =====================
    if (gameState === 'intro') {
        const mineFirst = holder?.key === me?.key;
        return (
            <Frame title={teams ? `Round ${room.round}` : `Round ${room.round} of ${room.target}`}>
                {scores}
                <p className="fw-bold mt-3 mb-1">{mineFirst ? 'You start with the mic!' : `${holder?.name || 'Someone'} starts with the mic`}</p>
                {countdown !== null && <div key={countdown} className="hm-countdown">{countdown > 0 ? countdown : 'Go!'}</div>}
                {myTeamLine}
            </Frame>
        );
    }

    // ===================== THE MIC IS ON =====================
    if (gameState === 'live') {
        if (isHolding) {
            const send = (event, guesserKey) => {
                if (!myWord || isSending) return;
                setIsSending(true);
                // 💰 On just phones this phone rings the register (the TV does on a TV game)
                if (event === 'got_it') {
                    if (onPhones) playRegister(); else playPass();
                    buzz(25);
                }
                socket.emit(event, { roomCode, passId: room.passId, guesserKey });
                // If the server turned it down (say the guesser had just dropped out), the buttons wake up again
                setTimeout(() => setIsSending(false), 2500);
            };
            const others = people.filter((p) => p.key !== me?.key);
            return (
                <div className="page-container hm-root">
                    <Card className="main-card hm-holding" style={{ '--hm-team': holderTeam?.color }}>
                        <Card.Header className="main-card-header d-flex justify-content-between align-items-center">
                            <span>You have the mic!</span>
                            {onPhones && isLeader && <PauseButton roomCode={roomCode} />}
                        </Card.Header>
                        <Card.Body className="text-center p-3">
                            {/* Whose turn it is, as words in a glossy box (a mic picture here looked like "talk into the phone") */}
                            <div className={`hm-turn-box is-${room.tempo}`} role="status">
                                <span className="hm-turn-box-title">Your turn!</span>
                                <span className="hm-turn-box-text">
                                    Describe the phrase to {teams ? (team?.name || 'your team') : 'everyone'}
                                </span>
                            </div>
                            <div className="hm-word-card" aria-live="polite">
                                <div className="hm-word-category">{myWord?.category || room.categoryName}</div>
                                <div className="hm-word">{myWord ? myWord.word : '...'}</div>
                            </div>
                            <p className="small text-muted mb-3">Don't say any part of it!</p>
                            {isPoints ? (
                                <div className="hm-who">
                                    <div className="hm-who-title">Who got it? <span>{signed(POINTS.guess)} them · {signed(POINTS.describe)} you</span></div>
                                    <div className={`hm-who-grid ${others.length > 6 ? 'is-many' : ''}`}>
                                        {others.map((p) => (
                                            <Button key={p.key} variant="primary" className="gt-btn-glossy fw-bold hm-who-btn" disabled={!myWord || isSending} onClick={() => send('got_it', p.key)}>
                                                <Avatar id={p.avatar} name={p.name} size={26} />
                                                <span>{p.name}</span>
                                            </Button>
                                        ))}
                                    </div>
                                </div>
                            ) : (
                                <Button variant="primary" size="lg" className="gt-btn-glossy w-100 fw-bold hm-gotit hm-icon-btn" disabled={!myWord || isSending} onClick={() => send('got_it')}>
                                    <CheckIcon /> Got it!
                                </Button>
                            )}
                            <Button variant="outline-secondary" className="gt-btn-clear w-100 fw-bold mt-2 hm-icon-btn" disabled={!myWord || isSending} onClick={() => send('skip')}>
                                <SkipIcon /> Skip this one
                            </Button>
                        </Card.Body>
                    </Card>
                </div>
            );
        }
        const isMyTeam = holder?.team === myTeam;
        const isNext = !teams && room.nextKey && room.nextKey === me?.key;
        const pass = room.lastPass?.kind === 'got' ? room.lastPass : null;
        let callout;
        if (teams) callout = isMyTeam ? 'Your team! Shout out your guesses!' : 'Their turn. Get ready: it comes to your team next!';
        else if (isPoints) callout = `Shout it out! Get it right for ${signed(POINTS.guess)}.${isNext ? ' Careful: the mic comes to you next!' : ''}`;
        else callout = isNext ? 'Shout out your guesses! Careful: the mic comes to you next.' : 'Shout out your guesses!';
        return (
            <Frame title={teams ? `Round ${room.round}` : `Round ${room.round} of ${room.target}`} right={onPhones && isLeader && <PauseButton roomCode={roomCode} />}>
                <div className="hm-holder" style={{ '--hm-team': holderTeam?.color, '--hm-team-soft': holderTeam?.soft }}>
                    <Avatar id={holder?.avatar} name={holder?.name} size={44} />
                    <div className="text-start">
                        <div className="hm-holder-name">{holder?.name || 'Someone'} has the mic</div>
                        {holderTeam && <div className="hm-holder-team">{holderTeam.name}</div>}
                    </div>
                    <span className={`hm-tempo is-${room.tempo} is-small`} aria-hidden="true"><MicIcon /></span>
                </div>
                {/* 💰 You just guessed it (the points game) */}
                {isPoints && pass?.guesserKey && pass.guesserKey === me?.key && (
                    <div className="hm-gain" key={pass.id}>You got it! {signed(POINTS.guess)}</div>
                )}
                <div className={`hm-callout ${teams ? (isMyTeam ? 'is-guess' : 'is-wait') : (isNext ? 'is-next' : 'is-guess')}`}>
                    {callout}
                </div>
                {scores}
                {room.passes > 0 && <p className="small text-muted mt-2 mb-0">{plural(room.passes, 'pass', 'passes')} this round</p>}
            </Frame>
        );
    }

    // ===================== 📢 THE MIC WENT LIVE =====================
    if (gameState === 'buzz' && room.lastBuzz) {
        const lb = room.lastBuzz;
        const wasMe = lb.holderKey === me?.key;
        const scored = !!lb.scorer && lb.scorer === myTeam;
        let overLine = null;
        if (room.isOver) {
            overLine = room.winner ? `${TEAM_INFO[room.winner].name} has ${room.target}!` : 'That was the last round!';
        }
        return (
            <Frame title="Buzz!">
                <BuzzIcon className="hm-icon-big hm-buzz-icon mb-1" />
                <p className="fw-bold fs-5 mb-1">{wasMe ? 'You got caught holding the mic!' : `${lb.holderName} got caught holding the mic!`}</p>
                <p className="mb-2">The phrase was <strong>{lb.word}</strong></p>
                <BuzzResult room={room} className="hm-point" mine={scored} />
                {scores}
                {!teams && !room.isOver && <p className="small text-muted mt-2 mb-0">{roundsLeftLine(room)}</p>}
                {room.isOver ? (
                    <p className="small text-muted mt-3 mb-0">{overLine} {countdown ? `The winners in ${countdown}s.` : ''}</p>
                ) : isLeader ? (
                    <Button variant="primary" className="gt-btn-glossy w-100 fw-bold mt-3" onClick={() => socket.emit('next_round', { roomCode })}>
                        Next round{countdown !== null ? ` (${countdown}s)` : ''}
                    </Button>
                ) : (
                    <p className="small text-muted mt-3 mb-0">Next round{countdown !== null ? ` in ${countdown}s` : ' soon'}{onPhones ? '' : '. Look at the TV!'}</p>
                )}
            </Frame>
        );
    }

    // ===================== FINAL =====================
    if (gameState === 'final') {
        const stats = gameStats(room);
        const names = winnerNames(room);
        const myPlace = standingsOf(room).find((row) => row.player.key === me?.key)?.place;
        let won;
        let headline;
        let subline = null;
        if (teams) {
            won = !!room.winner && room.winner === myTeam;
            headline = room.winner ? `${TEAM_INFO[room.winner].name} wins!` : 'Game over!';
            if (myTeam) subline = won ? 'That\'s your team!' : 'Better luck next time.';
        } else {
            won = (room.winners || []).includes(me?.key);
            headline = names.length > 1 ? "It's a tie!" : names.length ? `${names[0]} wins!` : 'Game over!';
            if (names.length > 1) subline = `${namesList(names)} share the win${won ? ', and that includes you!' : '.'}`;
            else if (won) subline = 'That\'s you!';
            else if (myPlace) subline = `You came ${ordinal(myPlace)}.`;
        }
        return (
            <Frame title="Game Over">
                <TrophyIcon className={`hm-icon-big mb-1 ${won ? 'is-gold' : ''}`} />
                <p className="fw-bold fs-5 mb-1">{headline}</p>
                {subline && <p className="small text-muted">{subline}</p>}
                {teams ? <Scores room={room} /> : <Standings room={room} meKey={me?.key} all />}
                {room.gameType === 'solo' && <p className="small text-muted mt-2 mb-0">Level on catches? More phrases described goes higher.</p>}
                <div className="hm-stats mt-3">
                    {stats.guessed && <div>Best guesser: <strong>{namesList(stats.guessed.names)}</strong> ({stats.guessed.count})</div>}
                    {stats.described && <div>Most described: <strong>{namesList(stats.described.names)}</strong> ({stats.described.count})</div>}
                    {stats.caught && <div>Caught most: <strong>{namesList(stats.caught.names)}</strong> ({stats.caught.count})</div>}
                </div>
                {onPhones && isLeader ? (
                    <>
                        <Button variant="primary" size="lg" className="gt-btn-glossy w-100 fw-bold mt-3 mb-2 hm-icon-btn" onClick={() => socket.emit('playAgain', { roomCode })}>
                            <AgainIcon /> Play Again
                        </Button>
                        <Button
                            variant="outline-secondary"
                            className="gt-btn-clear w-100 fw-bold hm-icon-btn"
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
        );
    }

    return (
        <Frame title="Hot Mic">
            <Spinner animation="border" variant="primary" />
        </Frame>
    );
}

function PauseButton({ roomCode }) {
    return (
        <button type="button" className="hm-pause-btn" aria-label="Pause the game" onClick={() => socket.emit('set_paused', { roomCode, paused: true })}>
            <PauseIcon />
        </button>
    );
}

/** The two teams' scores, side by side */
function Scores({ room }) {
    return (
        <div className="hm-scores">
            {['coral', 'teal'].map((t) => (
                <div key={t} className={`hm-score ${room.winner === t ? 'is-winner' : ''}`} style={{ '--hm-team': TEAM_INFO[t].color, '--hm-team-soft': TEAM_INFO[t].soft }}>
                    <span className="hm-score-name">{TEAM_INFO[t].short}</span>
                    <span className="hm-score-points">{room.scores?.[t] || 0}</span>
                </div>
            ))}
        </div>
    );
}

/**
 * Without teams: everyone's place and score (points, or catches). Mid-game it's cut to the top few, plus you if
 * you're further down; at the end (`all`) it's everyone.
 */
const SHORT_LIST = 5;
function Standings({ room, meKey, all = false }) {
    const rows = standingsOf(room);
    const showPlace = rows.some((row) => row.place > 1);   // not while everyone's level
    const mine = rows.findIndex((row) => row.player.key === meKey);
    const shown = all || rows.length <= SHORT_LIST + 1 ? rows : [...rows.slice(0, SHORT_LIST), ...(mine >= SHORT_LIST ? [rows[mine]] : [])];
    return (
        <div className="hm-standings">
            {shown.map(({ player: p, place }) => (
                <div key={p.key} className={`hm-standing ${p.key === meKey ? 'is-me' : ''} ${room.gameState === 'final' && (room.winners || []).includes(p.key) ? 'is-winner' : ''}`}>
                    {showPlace && <span className="hm-standing-place">{place}</span>}
                    <Avatar id={p.avatar} name={p.name} size={22} />
                    <span className="hm-standing-name">{p.name}</span>
                    {p.key === room.holderKey && <span className="hm-standing-tag">has the mic</span>}
                    <span className="hm-standing-score">{soloScore(room, p, all)}</span>
                </div>
            ))}
        </div>
    );
}

/** Who's on which team, in the lobby */
function TeamLists({ room, meKey }) {
    return (
        <div className="hm-team-lists">
            {['coral', 'teal'].map((t) => (
                <div key={t} className="hm-team-list" style={{ '--hm-team': TEAM_INFO[t].color, '--hm-team-soft': TEAM_INFO[t].soft }}>
                    <div className="hm-team-list-name">{TEAM_INFO[t].short}</div>
                    {playersOn(room, t).filter((p) => p.isConnected).map((p) => (
                        <div key={p.key} className={`hm-team-member ${p.key === meKey ? 'is-me' : ''}`}>
                            <Avatar id={p.avatar} name={p.name} size={22} /> <span>{p.name}</span>
                        </div>
                    ))}
                </div>
            ))}
        </div>
    );
}

function Frame({ title, right, children }) {
    return (
        <div className="page-container hm-root">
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
