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
import { startTicking, playBuzzer, playPass } from './hotMicSound.js';
import { TEAM_INFO, otherTeam, holderOf, playersOn, gameStats, useCountdown, plural, namesList } from './hotMicShared.js';

/**
 * 📱 Hot Mic on a player's phone. Holding the mic: the phrase, Got it! and Skip. Everyone else: who has it, and whether
 * to shout (it's your team) or get ready (it's coming to you). On just phones (room.mode 'phones') this is the whole
 * game: the scores, the ticking (from whoever's holding the mic) and the buzzer; the leader runs it.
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

    const myTeam = me?.team;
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
        const teamTools = (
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
                    startDisabledLabel="Need 2 on each team"
                    status={team ? `You're on ${team.name}. ${isLeader ? 'Start when everyone is in.' : `Waiting for ${leaderName} to start...`}` : null}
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
                startDisabledLabel="Need 2 on each team"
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
                    <p><strong>Got the mic?</strong> A phrase shows on your phone. Get your team to say it, without saying any part of it.</p>
                    <p><strong>They got it?</strong> Tap <strong>Got it!</strong> and the mic goes to the other team.</p>
                    <p className="mb-1"><strong>It's ticking.</strong> When the mic goes live, whoever's holding it gets caught, and the other team scores. First to {room.target} wins.</p>
                </div>
                {onPhones && isLeader
                    ? <Button variant="primary" size="lg" className="gt-btn-glossy w-100 fw-bold mt-3 hm-icon-btn" onClick={() => socket.emit('startRounds', { roomCode })}><MicIcon /> Let's go!</Button>
                    : <p className="text-muted small mt-3 mb-0">{onPhones ? `${leaderName} will start the first round${countdown ? ` (or it starts in ${countdown}s)` : ''}.` : 'Listen to the TV!'}</p>}
            </Frame>
        );
    }

    const holder = holderOf(room);
    const holderTeam = holder ? TEAM_INFO[holder.team] : null;

    // ===================== ROUND N, 3-2-1 =====================
    if (gameState === 'intro') {
        const mineFirst = holder?.key === me?.key;
        return (
            <Frame title={`Round ${room.round}`}>
                <Scores room={room} />
                <p className="fw-bold mt-3 mb-1">{mineFirst ? 'You start with the mic!' : `${holder?.name || 'Someone'} starts with the mic`}</p>
                {countdown !== null && <div key={countdown} className="hm-countdown">{countdown > 0 ? countdown : 'Go!'}</div>}
                {myTeamLine}
            </Frame>
        );
    }

    // ===================== THE MIC IS ON =====================
    if (gameState === 'live') {
        if (isHolding) {
            const send = (event) => {
                if (!myWord || isSending) return;
                setIsSending(true);
                if (event === 'got_it') { playPass(); buzz(25); }
                socket.emit(event, { roomCode, passId: room.passId });
            };
            return (
                <div className="page-container hm-root">
                    <Card className="main-card hm-holding" style={{ '--hm-team': holderTeam?.color }}>
                        <Card.Header className="main-card-header d-flex justify-content-between align-items-center">
                            <span>You have the mic!</span>
                            {onPhones && isLeader && <PauseButton roomCode={roomCode} />}
                        </Card.Header>
                        <Card.Body className="text-center p-3">
                            <div className={`hm-tempo is-${room.tempo}`} aria-hidden="true"><MicIcon /></div>
                            <div className="hm-word-card" aria-live="polite">
                                <div className="hm-word-category">{myWord?.category || room.categoryName}</div>
                                <div className="hm-word">{myWord ? myWord.word : '...'}</div>
                            </div>
                            <p className="small text-muted mb-3">Get {team?.name || 'your team'} to say it. Don't say any part of it!</p>
                            <Button variant="primary" size="lg" className="gt-btn-glossy w-100 fw-bold hm-gotit hm-icon-btn" disabled={!myWord || isSending} onClick={() => send('got_it')}>
                                <CheckIcon /> Got it!
                            </Button>
                            <Button variant="outline-secondary" className="gt-btn-clear w-100 fw-bold mt-2 hm-icon-btn" disabled={!myWord || isSending} onClick={() => send('skip')}>
                                <SkipIcon /> Skip this one
                            </Button>
                        </Card.Body>
                    </Card>
                </div>
            );
        }
        const isMyTeam = holder?.team === myTeam;
        return (
            <Frame title={`Round ${room.round}`} right={onPhones && isLeader && <PauseButton roomCode={roomCode} />}>
                <div className="hm-holder" style={{ '--hm-team': holderTeam?.color, '--hm-team-soft': holderTeam?.soft }}>
                    <Avatar id={holder?.avatar} name={holder?.name} size={44} />
                    <div className="text-start">
                        <div className="hm-holder-name">{holder?.name || 'Someone'} has the mic</div>
                        <div className="hm-holder-team">{holderTeam?.name}</div>
                    </div>
                    <span className={`hm-tempo is-${room.tempo} is-small`} aria-hidden="true"><MicIcon /></span>
                </div>
                <div className={`hm-callout ${isMyTeam ? 'is-guess' : 'is-wait'}`}>
                    {isMyTeam ? 'Your team! Shout out your guesses!' : 'Their turn. Get ready: it comes to your team next!'}
                </div>
                <Scores room={room} />
                {room.passes > 0 && <p className="small text-muted mt-2 mb-0">{plural(room.passes, 'pass', 'passes')} this round</p>}
            </Frame>
        );
    }

    // ===================== 📢 THE MIC WENT LIVE =====================
    if (gameState === 'buzz' && room.lastBuzz) {
        const lb = room.lastBuzz;
        const wasMe = lb.holderKey === me?.key;
        const scored = lb.scorer === myTeam;
        return (
            <Frame title="Buzz!">
                <BuzzIcon className="hm-icon-big hm-buzz-icon mb-1" />
                <p className="fw-bold fs-5 mb-1">{wasMe ? 'You got caught holding the mic!' : `${lb.holderName} got caught holding the mic!`}</p>
                <p className="mb-2">The phrase was <strong>{lb.word}</strong></p>
                <div className="hm-point" style={{ '--hm-team': TEAM_INFO[lb.scorer].color }}>
                    +1 {TEAM_INFO[lb.scorer].name}{scored ? ' (your team!)' : ''}
                </div>
                <Scores room={room} />
                {room.winner ? (
                    <p className="small text-muted mt-3 mb-0">{TEAM_INFO[room.winner].name} has {room.target}! {countdown ? `The winners in ${countdown}s.` : ''}</p>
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
        const won = room.winner === myTeam;
        const stats = gameStats(room);
        return (
            <Frame title="Game Over">
                <TrophyIcon className={`hm-icon-big mb-1 ${won ? 'is-gold' : ''}`} />
                <p className="fw-bold fs-5 mb-1">{room.winner ? `${TEAM_INFO[room.winner].name} wins!` : 'Game over!'}</p>
                {myTeam && <p className="small text-muted">{won ? 'That\'s your team!' : 'Better luck next time.'}</p>}
                <Scores room={room} />
                <div className="hm-stats mt-3">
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
