import React, { useState, useEffect, useRef } from 'react';
import { Card, Button, Spinner, Alert } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { ROOM_NOT_FOUND, joinAgain } from '../../hooks/useRoomGone.js';
import { diceCastSocket as socket } from '../../socket.js';
import { useSetBackgroundTheme } from '../Menu/backgroundTheme.js';
import { playChime } from '../../chime.js';
import SnakeSnack from '../Mixup/SnakeSnack.jsx';
import TempleWaitingRoom from '../Menu/TempleWaitingRoom.jsx';
import { Avatar, getMyAvatar } from '../../avatars.jsx';
import Die from './Die.jsx';
import DiceCastCard from './DiceCastCard.jsx';
import { CouchCastPausedOverlay } from '../CouchCast/CouchCastCasterControls.jsx';
import { RollIcon, PauseIcon, PlayIcon, AgainIcon, HomeIcon, TrophyIcon } from './DiceCastIcons.jsx';
import { playDiceRattle, playFullCastFanfare } from './diceSound.js';
import {
    useCountdown, clockText, turnClockLabel, boxName, plural, placeText, turnPlayerOf, scoredLine, autoLine,
    ROUNDS, ROLLS_PER_TURN, TOP_BONUS, TOP_BONUS_AT,
} from './diceCastShared.js';

/**
 * 📱 Dice Cast on a player's phone: your card, and on your turn the dice to roll, hold and score.
 * On a TV game the TV shows the dice big and everyone's cards; on just phones (room.mode 'phones') every phone
 * shows the dice as they're rolled, and the room leader's phone runs the game (start, pause, Play Again).
 */
const buzz = (pattern) => { try { navigator.vibrate?.(pattern); } catch { /* not on this phone */ } };
const TUMBLE_MS = 1050;   // how long a roll tumbles before its points show on the card

export default function DiceCastPlayer({ roomCode, playerName }) {
    const navigate = useNavigate();
    const [room, setRoom] = useState(null);
    const [error, setError] = useState('');
    const [held, setHeld] = useState([false, false, false, false, false]);
    const [selected, setSelected] = useState(null);
    const [isRolling, setIsRolling] = useState(false);      // sent a roll, waiting for the dice
    const [isSettling, setIsSettling] = useState(false);    // the dice are still tumbling
    const [view, setView] = useState('card');               // 'card' or 'scores'

    useSetBackgroundTheme('dicecast');

    // --- Join, and stay joined through refreshes and network blips ---
    useEffect(() => {
        let playerId = localStorage.getItem('templePlayerId');
        if (!playerId) {
            playerId = 'player_' + Math.random().toString(36).substr(2, 9);
            localStorage.setItem('templePlayerId', playerId);
        }
        const joinMyRoom = () => socket.emit('joinRoom', { roomCode, playerName, playerId, avatar: getMyAvatar() });
        const handleRoom = (update) => { if (update?.roomCode === roomCode) setRoom(update); };
        const handleJoinError = (msg) => {
            if (msg === ROOM_NOT_FOUND) {
                navigate(...joinAgain(roomCode));
                return;
            }
            setError(msg);
        };
        const handleClosed = ({ message } = {}) => navigate('/home', { state: { toastMessage: message || 'That game has ended.' } });

        socket.on('room_updated', handleRoom);
        socket.on('joinError', handleJoinError);
        socket.on('room_closed', handleClosed);
        socket.on('connect', joinMyRoom);
        if (socket.connected) joinMyRoom();
        else socket.connect();

        return () => {
            socket.off('room_updated', handleRoom);
            socket.off('joinError', handleJoinError);
            socket.off('room_closed', handleClosed);
            socket.off('connect', joinMyRoom);
        };
    }, [roomCode, playerName]);

    const gameState = room?.gameState;
    const onPhones = room?.mode === 'phones';
    const isLeader = !!room && room.hostId === socket.id;
    const me = room?.players[socket.id];
    const turn = room?.gameState === 'playing' ? room.turn : null;
    const isMyTurn = !!turn && !!me && turn.key === me.key;
    const rollKey = turn ? `${turn.id}-${turn.rollId}` : 'none';

    // A new turn: nothing held, nothing picked
    const turnId = turn?.id;
    useEffect(() => {
        setHeld([false, false, false, false, false]);
        setSelected(null);
        setIsRolling(false);
        setView('card');
    }, [turnId]);

    // 🔔 Your turn: a buzz and a chime
    useEffect(() => {
        if (!isMyTurn || turn?.phase !== 'rolling') return;
        buzz([60, 60, 120]);
        try { playChime(); } catch { /* no sound here */ }
    }, [isMyTurn && turnId]);

    // 🎲 Each roll: the dice tumble for a moment before their points show; the held ones are the server's now
    const rollId = turn?.rollId;
    useEffect(() => {
        if (!turn || !rollId) return undefined;
        setIsRolling(false);
        setSelected(null);
        setHeld(turn.held || [false, false, false, false, false]);
        setIsSettling(true);
        if (turn.isFullCast) {
            buzz([80, 40, 80, 40, 200]);
            if (onPhones || isMyTurn) playFullCastFanfare();
        }
        // On just phones every phone hears the dice; on a TV game the TV rattles them
        if (onPhones && !isMyTurn) playDiceRattle(turn.held.filter((h) => !h).length || 5);
        const timer = setTimeout(() => setIsSettling(false), TUMBLE_MS);
        return () => clearTimeout(timer);
    }, [rollKey]);

    const countdown = useCountdown(gameState === 'playing' && !room?.isPaused ? room.endTime : null);
    const rulesLeft = useCountdown(gameState === 'rules' && onPhones ? room.endTime : null);

    if (error && !room) {
        return (
            <Frame title="Dice Cast">
                <Alert variant="danger">{error}</Alert>
                <Button variant="primary" className="w-100" onClick={() => navigate('/join')}>Back to Join</Button>
            </Frame>
        );
    }
    if (!room) {
        return (
            <Frame title="Dice Cast">
                <Spinner animation="border" variant="primary" />
                <p className="text-muted mt-2 mb-0">Joining room {roomCode}...</p>
            </Frame>
        );
    }

    const myKey = me?.key;
    const people = Object.values(room.players).filter((p) => !p.isCaster && p.isConnected).sort((a, b) => a.joinOrder - b.joinOrder);
    const leaderName = room.players[room.hostId]?.name || 'the leader';
    const settings = `${ROUNDS} rounds · turn clock ${turnClockLabel(room.turnSeconds).toLowerCase()}`;
    const errorBox = error && <Alert variant="warning" className="py-2 small" onClose={() => setError('')} dismissible>{error}</Alert>;

    // ⏸️ Paused: on just phones the leader has the play button
    if (room.isPaused) {
        if (onPhones && isLeader) {
            return (
                <Frame title="Paused">
                    <PauseIcon className="dc-icon dc-icon-big mb-2" />
                    <p className="fw-bold">The game is paused for everyone.</p>
                    <Button variant="primary" size="lg" className="gt-btn-glossy w-100 fw-bold dc-icon-btn" onClick={() => socket.emit('set_paused', { roomCode, paused: false })}>
                        <PlayIcon /> Carry on
                    </Button>
                </Frame>
            );
        }
        return <CouchCastPausedOverlay />;
    }

    // ===================== LOBBY =====================
    if (gameState === 'lobby') {
        const start = () => { setError(''); socket.emit('startGame', { roomCode }); };
        if (onPhones) {
            return (
                <>
                    {errorBox && <div className="page-container pb-0">{errorBox}</div>}
                    <TempleWaitingRoom
                        game="dicecast"
                        title="Dice Cast"
                        roomCode={roomCode}
                        players={people}
                        meId={socket.id}
                        leaderId={room.hostId}
                        onStart={isLeader ? start : undefined}
                        startLabel={people.length > 1 ? `Start (${people.length} players)` : 'Start (just me for now)'}
                        status={isLeader ? `${settings}. Start when everyone's in.` : `Waiting for ${leaderName} to start...`}
                    />
                </>
            );
        }
        return (
            <Frame title="You're In!">
                {errorBox}
                <p className="small text-muted mb-2">{settings}</p>
                <div className="tw-players justify-content-center mb-2">
                    {people.map((p) => (
                        <div key={p.id} className={`tw-player ${p.id === socket.id ? 'is-me' : ''}`}>
                            <Avatar id={p.avatar} name={p.name} size={28} />
                            <span className="tw-player-name">{p.name}{p.id === socket.id ? ' (you)' : ''}</span>
                        </div>
                    ))}
                </div>
                {isLeader ? (
                    <Button variant="primary" size="lg" className="gt-btn-glossy w-100 fw-bold mb-2" onClick={start}>
                        Start Dice Cast ({plural(people.length, 'player')})
                    </Button>
                ) : (
                    <div className="p-2 border rounded bg-light text-muted small mb-2">
                        Waiting for <strong>{leaderName}</strong> to start...
                    </div>
                )}
                <SnakeSnack socket={socket} roomCode={roomCode} room={room} />
            </Frame>
        );
    }

    // ===================== RULES =====================
    if (gameState === 'rules') {
        return (
            <Frame title="How to Play" right={rulesLeft !== null && <span className="dc-clock">{rulesLeft}s</span>}>
                <div className="dc-rules-phone">
                    <p><strong>Roll</strong> five dice up to three times on your turn.</p>
                    <p><strong>Hold</strong> the dice you like by tapping them, then roll the rest.</p>
                    <p><strong>Fill one box</strong> on your card each turn: tap it, then tap Score. If nothing fits, you take a zero somewhere.</p>
                    <p className="mb-1"><strong>Go big:</strong> {TOP_BONUS_AT} or more in the numbers is worth {TOP_BONUS} more, and five alike is a <strong>Full Cast</strong>: 50!</p>
                </div>
                {onPhones && isLeader
                    ? <Button variant="primary" size="lg" className="gt-btn-glossy w-100 fw-bold dc-icon-btn" onClick={() => socket.emit('startRounds', { roomCode })}><RollIcon /> Let's roll!</Button>
                    : <p className="text-muted small mb-0">{onPhones ? `${leaderName} will start the first turn.` : 'Listen to the TV!'}</p>}
            </Frame>
        );
    }

    // ===================== A TURN =====================
    if (gameState === 'playing' && turn) {
        const turnPlayer = turnPlayerOf(room);
        const isScored = turn.phase === 'scored';
        const hasRolled = turn.rolls > 0;
        const canRoll = isMyTurn && !isScored && !turn.auto && turn.rollsLeft > 0 && !isRolling && !isSettling && !(hasRolled && held.every(Boolean));
        const canHold = isMyTurn && !isScored && !turn.auto && hasRolled && turn.rollsLeft > 0 && !isSettling;
        const showOptions = isMyTurn && hasRolled && !isScored && !turn.auto && !isSettling;
        const dice = turn.dice || [null, null, null, null, null];
        const shownHeld = isMyTurn ? held : turn.held;

        const roll = () => {
            if (!canRoll) return;
            setIsRolling(true);
            setSelected(null);
            playDiceRattle(held.filter((h) => !h).length || 5);
            buzz(30);
            socket.emit('roll', { roomCode, turnId: turn.id, held });
        };
        const toggleHold = (i) => {
            if (!canHold) return;
            const next = held.map((h, j) => (j === i ? !h : h));
            setHeld(next);
            buzz(15);
            socket.emit('hold', { roomCode, turnId: turn.id, index: i, held: next[i] });
        };
        const pick = (box) => {
            setSelected(box);
            socket.emit('eye', { roomCode, turnId: turn.id, box });
        };
        const score = () => {
            if (!selected || !showOptions) return;
            socket.emit('score', { roomCode, turnId: turn.id, box: selected });
            setSelected(null);
        };

        const clock = (
            <span className="d-flex align-items-center gap-2">
                {onPhones && isLeader && (
                    <button type="button" className="dc-pause-btn" aria-label="Pause the game" onClick={() => socket.emit('set_paused', { roomCode, paused: true })}><PauseIcon /></button>
                )}
                {countdown !== null && <span className={`dc-clock ${countdown <= 10 ? 'is-low' : ''}`} role="timer">{clockText(countdown)}</span>}
            </span>
        );

        let status;
        if (isScored) status = <span className="dc-status-scored">{turn.auto ? autoLine(room) : scoredLine(room)}</span>;
        else if (turn.auto) status = autoLine(room) || 'Rolling...';
        else if (isMyTurn) {
            if (!hasRolled) status = 'Your turn! Roll the dice.';
            else if (isSettling) status = 'Rolling...';
            else if (selected) status = turn.rollsLeft > 0 ? 'Tap Score to fill it, or tap the box again to keep rolling.' : 'Tap Score to fill it, or pick another box.';
            else if (turn.rollsLeft > 0) status = `Tap dice to hold them, then roll again (${turn.rollsLeft} left), or pick a box.`;
            else status = 'No rolls left: pick a box on your card.';
        } else if (turn.isAway) {
            status = `${turnPlayer?.name || 'They'} dropped out${countdown !== null ? `: their turn plays itself in ${countdown}s` : '. Waiting for them...'}`;
        } else if (turn.eyeing && !isSettling) {
            status = `${turnPlayer?.name} is looking at ${boxName(turn.eyeing)} (${turn.options?.[turn.eyeing] ?? 0})`;
        } else {
            status = hasRolled ? `${turnPlayer?.name} has rolled ${plural(turn.rolls, 'time')}` : `Waiting for ${turnPlayer?.name} to roll`;
        }

        const myTotals = me?.totals;
        const myStanding = room.standings.find((s) => s.key === myKey);
        return (
            <Frame title={`Round ${room.round} of ${ROUNDS}`} right={clock} className="dc-phone">
                <div className={`dc-turn-head ${isMyTurn ? 'is-mine' : ''}`}>
                    <Avatar id={turnPlayer?.avatar} name={turnPlayer?.name} size={30} />
                    <span className="dc-turn-name">{isMyTurn ? 'Your turn' : `${turnPlayer?.name || 'Someone'}'s turn`}</span>
                    <span className="dc-roll-pips" aria-label={`${turn.rolls} of ${ROLLS_PER_TURN} rolls used`}>
                        {Array.from({ length: ROLLS_PER_TURN }, (_, i) => <span key={i} className={i < turn.rolls ? 'is-used' : ''} />)}
                    </span>
                </div>

                {(isMyTurn || onPhones || hasRolled) && (
                    <div className={`dc-tray is-phone ${turn.isFullCast && !isSettling ? 'is-full-cast' : ''}`}>
                        {dice.map((value, i) => (
                            <Die
                                key={i}
                                value={value}
                                held={!!shownHeld?.[i] && hasRolled}
                                rollKey={rollKey}
                                size="min(12.5vw, 58px)"
                                onClick={isMyTurn ? () => toggleHold(i) : undefined}
                                disabled={!canHold}
                            />
                        ))}
                    </div>
                )}
                {turn.isFullCast && !isSettling && <div className="dc-full-cast-tag"><TrophyIcon /> Full Cast!</div>}
                <div className={`dc-status ${isScored ? 'is-scored' : ''}`} aria-live="polite">{status}</div>

                {isMyTurn && !isScored && !turn.auto && (
                    selected && showOptions ? (
                        <Button variant="primary" size="lg" className="gt-btn-glossy w-100 fw-bold mb-2" onClick={score}>
                            {turn.options?.[selected] ? `Score ${turn.options[selected]} in ${boxName(selected)}` : `Take a zero in ${boxName(selected)}`}
                        </Button>
                    ) : (
                        <Button variant="primary" size="lg" className="gt-btn-glossy w-100 fw-bold mb-2 dc-icon-btn" disabled={!canRoll} onClick={roll}>
                            <RollIcon />
                            {isRolling ? 'Rolling...' : !hasRolled ? 'Roll' : turn.rollsLeft > 0 ? `Roll again (${turn.rollsLeft} left)` : 'No rolls left'}
                        </Button>
                    )
                )}
                {!isMyTurn && !onPhones && <p className="small text-muted mb-2">Watch the TV! Your card is below.</p>}

                <div className="dc-view-switch" role="tablist">
                    <button type="button" role="tab" aria-selected={view === 'card'} className={view === 'card' ? 'is-on' : ''} onClick={() => setView('card')}>
                        My card{myTotals ? ` · ${myTotals.total}` : ''}
                    </button>
                    <button type="button" role="tab" aria-selected={view === 'scores'} className={view === 'scores' ? 'is-on' : ''} onClick={() => setView('scores')}>
                        Everyone{myStanding ? ` · ${placeText(myStanding.place)}` : ''}
                    </button>
                </div>
                {view === 'card' ? (
                    <DiceCastCard
                        card={me?.card}
                        options={showOptions ? turn.options : null}
                        selected={showOptions ? selected : null}
                        onSelect={showOptions ? pick : undefined}
                        justFilled={isScored && isMyTurn ? turn.scored?.box : null}
                    />
                ) : <Standings room={room} myKey={myKey} />}
            </Frame>
        );
    }

    // ===================== FINAL =====================
    if (gameState === 'final') {
        const myStanding = room.standings.find((s) => s.key === myKey);
        const won = myStanding?.place === 1 && myStanding.total > 0;
        return (
            <Frame title="Game Over">
                <TrophyIcon className={`dc-icon dc-icon-big mb-1 ${won ? 'is-gold' : ''}`} />
                <p className="fw-bold fs-5 mb-1">{won ? 'You win!' : myStanding ? `You came ${placeText(myStanding.place)}` : 'Thanks for watching!'}</p>
                {myStanding && <p className="small text-muted">{myStanding.total} points{myStanding.fullCasts ? ` · ${plural(myStanding.fullCasts, 'Full Cast')}` : ''}</p>}
                <Standings room={room} myKey={myKey} />
                {me?.card && Object.keys(me.card).length > 0 && <DiceCastCard card={me.card} compact />}
                {onPhones && isLeader ? (
                    <>
                        <Button variant="primary" size="lg" className="gt-btn-glossy w-100 fw-bold mt-3 mb-2 dc-icon-btn" onClick={() => socket.emit('playAgain', { roomCode })}>
                            <AgainIcon /> Play Again
                        </Button>
                        <Button
                            variant="outline-secondary"
                            className="gt-btn-clear w-100 fw-bold dc-icon-btn"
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
        <Frame title="Dice Cast">
            <Spinner animation="border" variant="primary" />
        </Frame>
    );
}

/** Everyone's totals, best first */
function Standings({ room, myKey }) {
    const turnKey = room.gameState === 'playing' ? room.turn?.key : null;
    return (
        <ol className="dc-standings">
            {room.standings.map((s) => (
                <li key={s.key} className={`${s.key === myKey ? 'is-me' : ''} ${s.key === turnKey ? 'is-turn' : ''} ${s.isConnected ? '' : 'is-away'}`}>
                    <span className="dc-place">{placeText(s.place)}</span>
                    <Avatar id={s.avatar} name={s.name} size={28} />
                    <span className="dc-name">{s.name}{s.key === myKey ? ' (you)' : ''}</span>
                    <span className="dc-filled">{s.filled}/{ROUNDS}{s.bonus ? ' · bonus' : ''}</span>
                    <span className="dc-total">{s.total}</span>
                </li>
            ))}
        </ol>
    );
}

function Frame({ title, right, children, className = '' }) {
    return (
        <div className={`page-container dc-root ${className}`}>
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
