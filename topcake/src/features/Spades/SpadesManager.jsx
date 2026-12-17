import React, { useState, useEffect, useRef } from 'react';
import { Card, Button, Spinner, Alert } from 'react-bootstrap';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { spadesSocket as socket } from '../../socket.js';
import { playChime } from '../../chime.js';
import { getMyAvatar } from '../../avatars.jsx';
import useWakeLock from '../../hooks/useWakeLock.js';
import {
    PlayingCard, SeatFace, TEAMS, teamOf, partnerOf, seatName, teamNames, bidLabel, cardLabel, cardWords, teamResultLines, useCountdown,
} from './spadesCards.jsx';
import '../../styles/spades.css';

const IN_HAND = ['bidding', 'playing'];
// Where each seat sits on this phone's table: this phone's seat at the bottom, then clockwise
const POSITIONS = ['bottom', 'left', 'top', 'right'];

/**
 * ♠️ Spades on a phone. There's no TV, so every phone shows the whole table (who bid what, the trick in the
 * middle, the scores) with its own cards underneath. The server (sockets/spades_handler.js) runs the game.
 */
export default function SpadesManager() {
    useWakeLock();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const roomCode = (searchParams.get('room') || '').trim().toUpperCase();
    const playerName = (searchParams.get('name') || localStorage.getItem('templePlayerName') || 'Anonymous').trim();

    const [room, setRoom] = useState(null);
    const [mine, setMine] = useState({ seat: null, cards: [], legal: [], suggestion: null });
    const [error, setError] = useState('');
    const [picked, setPicked] = useState(null);       // the bid or card tapped, waiting for "Bid"/"Play"
    const [sending, setSending] = useState(false);    // a move on its way to the server
    const lastTurn = useRef(null);

    // --- Join, and stay joined through refreshes and network blips ---
    useEffect(() => {
        if (!roomCode) return undefined;
        let playerId = localStorage.getItem('templePlayerId');
        if (!playerId) {
            playerId = 'player_' + Math.random().toString(36).substr(2, 9);
            localStorage.setItem('templePlayerId', playerId);
        }
        const joinMyRoom = () => socket.emit('joinRoom', { roomCode, playerName, playerId, avatar: getMyAvatar() });
        const handleRoom = (update) => { if (update?.roomCode === roomCode) { setRoom(update); setError(''); } };
        const handleMine = (update) => { setMine(update); setSending(false); };
        const handleJoinError = (msg) => { setRoom(null); setError(msg); };
        const handleSpadesError = (msg) => {
            setError(msg);
            setSending(false);
            setPicked(null);
            setTimeout(() => setError(''), 4000);
        };
        const handleClosed = ({ message } = {}) => navigate('/home', { state: { toastMessage: message || 'That game has ended.' } });

        socket.on('room_updated', handleRoom);
        socket.on('my_hand', handleMine);
        socket.on('joinError', handleJoinError);
        socket.on('spades_error', handleSpadesError);
        socket.on('room_closed', handleClosed);
        socket.on('connect', joinMyRoom);
        if (socket.connected) joinMyRoom();
        else socket.connect();

        return () => {
            socket.off('room_updated', handleRoom);
            socket.off('my_hand', handleMine);
            socket.off('joinError', handleJoinError);
            socket.off('spades_error', handleSpadesError);
            socket.off('room_closed', handleClosed);
            socket.off('connect', joinMyRoom);
        };
    }, [roomCode, playerName, navigate]);

    // 🔔 My turn starts (to bid or to play a card): clear the last pick, and ding (with a buzz on phones that can).
    // Once per turn: coming back to the page on a turn that already dinged (a refresh, a dropped connection) stays quiet.
    const hand = room?.hand;
    const mySeat = mine.seat;
    const isMyTurn = !!hand && mySeat !== null && hand.turn === mySeat && IN_HAND.includes(room?.gameState);
    const turnKey = isMyTurn ? `${room.handNumber}-${room.gameState}-${hand.cardsLeft[mySeat]}` : null;
    useEffect(() => {
        if (turnKey === lastTurn.current) return;
        lastTurn.current = turnKey;
        setPicked(null);
        setSending(false);
        if (turnKey && firstDingFor(roomCode, turnKey)) playChime();
    }, [turnKey, roomCode]);

    const myClock = useCountdown(isMyTurn ? room.endTime : null);

    const leave = () => {
        if (!window.confirm('Leave this game? A bot will play your cards.')) return;
        socket.emit('leaveRoom', { roomCode });
        navigate('/home');
    };

    if (!roomCode) {
        return (
            <Frame title="Spades">
                <Alert variant="danger">That link is missing its room code.</Alert>
                <Button variant="primary" className="w-100" onClick={() => navigate('/join')}>Join a Room</Button>
            </Frame>
        );
    }
    if (error && !room) {
        return (
            <Frame title="Spades">
                <Alert variant="danger">{error}</Alert>
                <Button variant="primary" className="w-100" onClick={() => navigate(`/join?room=${roomCode}`)}>Back to Join</Button>
            </Frame>
        );
    }
    if (!room) {
        return (
            <Frame title="Spades">
                <Spinner animation="border" variant="primary" />
                <p className="text-muted mt-2 mb-0">Joining room {roomCode}...</p>
            </Frame>
        );
    }

    const isLeader = room.hostId === socket.id;
    const leader = Object.values(room.players).find((p) => p.id === room.hostId);
    const errorBox = error && <Alert variant="warning" className="py-2 small">{error}</Alert>;
    const myTeam = mySeat === null ? null : teamOf(mySeat);
    const viewSeat = mySeat ?? 0;
    const leaveButton = (
        <Button variant="link" size="sm" className="text-muted mt-2" onClick={leave}>Leave game</Button>
    );

    // ===================== LOBBY =====================
    if (room.gameState === 'lobby') {
        const joinUrl = `${window.location.origin}/join?room=${roomCode}`;
        const people = room.seats.filter((s) => !s.isBot).length;
        const botSeats = 4 - people;
        return (
            <Frame title="Spades Lobby">
                {errorBox}
                <div className="bg-light p-3 rounded mb-3 border">
                    <span className="text-secondary d-block small fw-bold text-uppercase mb-1">Room Code</span>
                    <span className="fs-1 fw-bold text-dark d-block mb-2" style={{ letterSpacing: '0.2em' }}>{roomCode}</span>
                    <Card className="d-inline-block shadow-sm border-0 p-2 mb-1">
                        <QRCodeSVG value={joinUrl} size={120} level="H" />
                    </Card>
                    <div className="text-muted small fw-semibold">Friends scan to join · first team to {room.target} wins</div>
                </div>

                {mySeat === null && (
                    <div className="p-2 border rounded bg-light small mb-2">The table's full, so you're watching. You'll get a seat if one comes free.</div>
                )}
                <LobbySeats room={room} mySeat={mySeat} />
                {isLeader && people > 1 && (
                    <Button variant="outline-secondary" size="sm" className="mb-2" onClick={() => socket.emit('shuffle_seats', { roomCode })}>🔀 Mix up the teams</Button>
                )}

                {isLeader ? (
                    <div className="p-3 border border-warning rounded bg-white shadow-sm mb-2">
                        <p className="fw-bold text-dark mb-2">👑 You are the Room Leader</p>
                        <Button variant="success" size="lg" className="w-100 fw-bold py-3" onClick={() => { setError(''); socket.emit('startGame', { roomCode }); }}>
                            {botSeats ? `Deal! (bots take ${botSeats} ${botSeats === 1 ? 'seat' : 'seats'})` : 'Deal!'}
                        </Button>
                    </div>
                ) : (
                    <div className="p-3 border rounded bg-light text-muted mb-2">
                        Waiting for <strong>{leader?.name || 'the room leader'}</strong> to deal...
                    </div>
                )}

                <details className="text-start mt-2">
                    <summary className="fw-bold small">How to play</summary>
                    <Rules room={room} mySeat={mySeat} />
                </details>
                {leaveButton}
            </Frame>
        );
    }

    const scores = <Scores room={room} myTeam={myTeam} />;

    // ===================== FINAL =====================
    if (room.gameState === 'final') {
        const won = myTeam !== null && room.winner === myTeam;
        const winners = room.winner ?? 0;
        return (
            <Frame title="Game Over">
                {scores}
                <div className="sp-big">{myTeam === null ? '🏆' : won ? '🏆' : '🤝'}</div>
                <p className="fw-bold fs-5 mb-1">
                    {myTeam === null ? `Team ${TEAMS[winners].name} wins!` : won ? 'Your team wins!' : `Team ${TEAMS[winners].name} wins this one.`}
                </p>
                <p className="small text-muted mb-2">{teamNames(room, winners)}</p>
                <History room={room} />
                {isLeader ? (
                    <div className="d-flex gap-2 mt-3">
                        <Button variant="success" className="w-50 fw-bold" onClick={() => socket.emit('playAgain', { roomCode })}>🔁 Play again</Button>
                        <Button variant="outline-secondary" className="w-50 fw-bold" onClick={() => socket.emit('endGame', { roomCode })}>🏠 End game</Button>
                    </div>
                ) : (
                    <>
                        <p className="small text-muted mt-3 mb-1">{leader?.name || 'The room leader'} can start another game.</p>
                        <Button variant="outline-secondary" size="sm" onClick={() => { socket.emit('leaveRoom', { roomCode }); navigate('/home'); }}>🏠 Leave</Button>
                    </>
                )}
            </Frame>
        );
    }

    // ===================== THE HAND'S SCORE =====================
    if (room.gameState === 'hand_results' && hand?.results) {
        return (
            <Frame title={`Hand ${room.handNumber}`} right={<NextIn room={room} />}>
                {scores}
                {[myTeam ?? 0, 1 - (myTeam ?? 0)].map((team) => {
                    const result = hand.results[team];
                    return (
                        <div key={team} className={`sp-result ${team === myTeam ? 'is-mine' : ''}`} style={{ '--team': TEAMS[team].color }}>
                            <div className="fw-bold mb-1" style={{ color: TEAMS[team].ink }}>
                                Team {TEAMS[team].name}{team === myTeam ? ' (you)' : ''} <span className="fw-normal small text-muted">{teamNames(room, team)}</span>
                            </div>
                            {teamResultLines(room, result).map((line) => (
                                <div key={line.label} className="d-flex justify-content-between small">
                                    <span>{line.label}</span>
                                    <span className={line.good ? 'text-success fw-bold' : 'text-danger fw-bold'}>{line.value}</span>
                                </div>
                            ))}
                            <div className="d-flex justify-content-between fw-bold border-top mt-1 pt-1">
                                <span>This hand</span><span>{result.points > 0 ? `+${result.points}` : result.points}</span>
                            </div>
                        </div>
                    );
                })}
                <p className="small text-muted mt-2 mb-2">
                    {room.isGameOver ? 'That wins it!' : `First to ${room.target} wins.`}
                </p>
                {isLeader && !room.isGameOver && (
                    <Button variant="primary" className="w-100 fw-bold" onClick={() => socket.emit('next_hand', { roomCode })}>Deal the next hand</Button>
                )}
                {leaveButton}
            </Frame>
        );
    }

    if (!hand) return <Frame title="Spades"><Spinner animation="border" variant="primary" /></Frame>;

    const clock = myClock !== null && <span className={`sp-clock ${myClock <= 5 ? 'is-low' : ''}`}>⏱ {myClock}s</span>;
    const table = <Table room={room} viewSeat={viewSeat} mySeat={mySeat} />;

    // ===================== WATCHING =====================
    if (mySeat === null) {
        return (
            <Frame title={`Spades · Hand ${room.handNumber}`}>
                {scores}
                {table}
                <p className="fw-bold mb-1">👀 You're watching this game.</p>
                <p className="small text-muted mb-0">If a seat comes free, you'll get it in the next game.</p>
                {leaveButton}
            </Frame>
        );
    }

    // ===================== BIDDING =====================
    if (room.gameState === 'bidding') {
        const dealing = hand.turn === null && hand.bids.every((b) => b === null);
        const myBid = hand.bids[mySeat];
        const partnerBid = hand.bids[partnerOf(mySeat)];
        const sendBid = () => {
            if (picked === null || sending) return;
            setSending(true);
            socket.emit('bid', { roomCode, bid: picked });
        };
        return (
            <Frame title={isMyTurn ? 'Your bid' : `Hand ${room.handNumber}: bidding`} right={clock}>
                {scores}
                {table}
                {errorBox}
                {!dealing && myBid !== null && <p className="sp-turn">You bid {bidLabel(myBid)}{myBid === 1 ? ' trick' : myBid === 0 ? '' : ' tricks'}.</p>}
                {!dealing && myBid === null && !isMyTurn && <p className="sp-turn">Waiting for {seatName(room, hand.turn)} to bid…</p>}
                {isMyTurn && myBid === null && (
                    <>
                        <p className="sp-turn is-mine mb-1">How many tricks will you take?</p>
                        <div className="sp-bid-hint">
                            {partnerBid !== null ? <>Your partner bid <strong>{bidLabel(partnerBid)}</strong>. </> : null}
                            {mine.suggestion !== null && <>A good guess for this hand: <strong>{bidLabel(mine.suggestion)}</strong>.</>}
                        </div>
                        <div className="sp-bids" role="group" aria-label="Your bid">
                            {Array.from({ length: 14 }, (_, n) => (
                                <button
                                    key={n}
                                    type="button"
                                    className={`sp-bid ${n === 0 ? 'is-nil' : ''} ${mine.suggestion === n ? 'is-suggested' : ''} ${picked === n ? 'is-picked' : ''}`}
                                    aria-pressed={picked === n}
                                    onClick={() => setPicked(n)}
                                >
                                    {n === 0 ? 'Nil' : n}
                                </button>
                            ))}
                        </div>
                        <Button variant="success" size="lg" className="w-100 fw-bold mb-2" disabled={picked === null || sending} onClick={sendBid}>
                            {picked === null ? 'Pick a number' : picked === 0 ? 'Bid Nil (no tricks!)' : `Bid ${picked}`}
                        </Button>
                    </>
                )}
                <Hand cards={mine.cards} />
                {leaveButton}
            </Frame>
        );
    }

    // ===================== PLAYING =====================
    const legal = new Set(mine.legal);
    const canPlay = isMyTurn && hand.trickWinner === null;
    const sendCard = () => {
        if (!picked || sending || !legal.has(picked)) return;
        setSending(true);
        socket.emit('play_card', { roomCode, card: picked });
    };
    const turnText = hand.trickWinner !== null
        ? `${hand.trickWinner === mySeat ? 'You take' : `${seatName(room, hand.trickWinner)} takes`} the trick!`
        : canPlay ? (hand.trick.length ? 'Your turn: follow suit if you can.' : 'Your lead!') : hand.turn !== null ? `Waiting for ${seatName(room, hand.turn)}…` : '';
    return (
        <Frame title={canPlay ? 'Your turn' : `Spades · Hand ${room.handNumber}`} right={clock}>
            {scores}
            {table}
            {errorBox}
            <p className={`sp-turn ${canPlay ? 'is-mine' : ''}`}>{turnText}</p>
            <Hand
                cards={mine.cards}
                playable={canPlay ? legal : null}
                picked={picked}
                onPick={(card) => setPicked((prev) => (prev === card ? null : card))}
            />
            {canPlay && (
                <Button variant="success" size="lg" className="w-100 fw-bold mt-1" disabled={!picked || sending} onClick={sendCard}>
                    {picked ? `Play ${cardLabel(picked)}` : 'Tap a card'}
                </Button>
            )}
            <p className="sp-note">{hand.spadesBroken ? '♠︎ Spades are broken: they can be led now.' : "♠︎ Spades can't be led until one's been played."}</p>
            {leaveButton}
        </Frame>
    );
}

/** Has this turn not dinged on this phone yet? (Remembered for the browser tab, so a reload doesn't ding it again.) */
function firstDingFor(roomCode, turnKey) {
    const key = `spadesTurnDing:${roomCode}`;
    try {
        if (sessionStorage.getItem(key) === turnKey) return false;
        sessionStorage.setItem(key, turnKey);
    } catch {
        // Private browsing etc.: ding every time
    }
    return true;
}

/** Both teams' scores along the top: in a hand, what they bid and have taken so far */
function Scores({ room, myTeam }) {
    const hand = room.hand;
    const biddingDone = !!hand && hand.bids.every((b) => b !== null) && IN_HAND.includes(room.gameState);
    return (
        <div className="sp-scores">
            {[0, 1].map((team) => {
                const seats = [team, team + 2];
                const bid = seats.reduce((sum, s) => sum + (hand?.bids[s] || 0), 0);
                const took = seats.reduce((sum, s) => sum + (hand?.tricksWon[s] || 0), 0);
                const bags = room.bagPiles[team];
                return (
                    <div key={team} className={`sp-score ${team === myTeam ? 'is-mine' : ''}`} style={{ '--team': TEAMS[team].color, '--team-ink': TEAMS[team].ink }}>
                        <div className="sp-score-top">
                            <span className="sp-score-name">{TEAMS[team].name}{team === myTeam ? ' (you)' : ''}</span>
                            <span className="sp-score-points">{room.scores[team]}</span>
                        </div>
                        <div className="sp-score-meta">{biddingDone ? `Bid ${bid} · took ${took}` : teamNames(room, team)}</div>
                        <div className="sp-score-meta">{bags} {bags === 1 ? 'bag' : 'bags'}</div>
                    </div>
                );
            })}
        </div>
    );
}

/** The table, seen from `viewSeat`: four seats round the trick in the middle */
function Table({ room, viewSeat, mySeat }) {
    const hand = room.hand;
    const timeLeft = useCountdown(room.endTime);
    const posOf = (seat) => POSITIONS[(seat - viewSeat + 4) % 4];
    const bidding = room.gameState === 'bidding';
    const dealing = bidding && hand.turn === null && hand.bids.every((b) => b === null);

    let message = null;
    if (dealing) {
        message = (
            <>
                <div className="sp-deal"><PlayingCard /><PlayingCard /><PlayingCard /><PlayingCard /></div>
                <strong>Dealing…</strong>
            </>
        );
    } else if (bidding && hand.turn !== null) {
        message = <><strong>Bidding</strong><span>{hand.turn === mySeat ? 'Your turn' : `${seatName(room, hand.turn)} is thinking`}</span></>;
    } else if (!bidding && hand.trick.length === 0 && hand.turn !== null) {
        message = <span>{hand.turn === mySeat ? 'Your lead' : `${seatName(room, hand.turn)} leads`}</span>;
    }

    return (
        <div className={`sp-table ${bidding ? 'is-bidding' : ''}`}>
            {[0, 1, 2, 3].map((seat) => (
                <Seat key={seat} room={room} seat={seat} pos={posOf(seat)} isMe={seat === mySeat} timeLeft={hand.turn === seat ? timeLeft : null} />
            ))}
            <div className="sp-middle">
                {hand.trick.map((play) => {
                    const result = hand.trickWinner === null ? '' : hand.trickWinner === play.seat ? 'is-winner' : 'is-loser';
                    return (
                        <div key={play.card} className={`sp-slot sp-slot-${posOf(play.seat)} ${result}`}>
                            <PlayingCard card={play.card} />
                        </div>
                    );
                })}
                {message && <div className="sp-middle-message">{message}</div>}
            </div>
        </div>
    );
}

function Seat({ room, seat, pos, isMe, timeLeft }) {
    const info = room.seats[seat];
    const hand = room.hand;
    const bid = hand.bids[seat];
    const isTurn = hand.turn === seat;
    const biddingDone = hand.bids.every((b) => b !== null);
    const took = hand.tricksWon[seat];
    const team = TEAMS[teamOf(seat)];

    let bidChip;
    if (bid === null) {
        bidChip = isTurn
            ? <span className="sp-chip is-thinking">Bid…</span>
            : <span className="sp-chip is-empty">Bid –</span>;
    } else {
        bidChip = <span className={`sp-chip ${bid === 0 ? 'is-nil' : ''}`}>{bid === 0 ? 'Nil' : `Bid ${bid}`}</span>;
    }
    const made = bid > 0 ? took >= bid : false;

    return (
        <div
            className={`sp-seat sp-pos-${pos} ${isTurn ? 'is-turn' : ''} ${hand.trickWinner === seat ? 'is-taking' : ''} ${info.isAway ? 'is-away' : ''}`}
            style={{ '--team': team.color }}
            aria-label={`${isMe ? 'You' : info.name || 'Bot'}, team ${team.name}`}
        >
            <span className="sp-seat-face">
                <SeatFace seat={info} size={30} />
                {room.dealer === seat && <span className="sp-dealer" title="Dealer">D</span>}
            </span>
            <span className="sp-seat-name">
                {isMe ? 'You' : info.name || 'Bot'}
                {info.isAway && <small> (away)</small>}
            </span>
            <span className="sp-chips">
                {bidChip}
                {biddingDone && <span className={`sp-chip is-took ${made ? 'is-made' : ''}`}>Took {took}</span>}
            </span>
            {timeLeft !== null && <span className={`sp-seat-clock ${timeLeft <= 5 ? 'is-low' : ''}`}>{timeLeft}s</span>}
        </div>
    );
}

/** My cards: tap one to pick it (only the playable ones, on my turn) */
function Hand({ cards, playable = null, picked = null, onPick }) {
    return (
        <div className="sp-hand">
            {cards.map((card) => {
                const canTap = !!playable && playable.has(card);
                const dim = !!playable && !canTap;
                return (
                    <button
                        key={card}
                        type="button"
                        className={`sp-hand-card ${dim ? 'is-dim' : ''} ${picked === card ? 'is-selected' : ''}`}
                        disabled={!canTap}
                        aria-pressed={picked === card}
                        aria-label={cardWords(card) + (dim ? " (can't play this now)" : '')}
                        onClick={() => onPick?.(card)}
                    >
                        <PlayingCard card={card} label={false} />
                    </button>
                );
            })}
        </div>
    );
}

/** The two teams in the lobby: who sits where (an empty seat gets a bot when the cards are dealt) */
function LobbySeats({ room, mySeat }) {
    return (
        <div className="mb-2">
            {[0, 1].map((team) => (
                <div key={team}>
                    <div className="sp-lobby-team" style={{ '--team-ink': TEAMS[team].ink }}>Team {TEAMS[team].name}</div>
                    <div className="sp-lobby-seats mt-1">
                        {[team, team + 2].map((seat) => {
                            const info = room.seats[seat];
                            return (
                                <div key={seat} className={`sp-lobby-seat ${seat === mySeat ? 'is-me' : ''}`} style={{ '--team': TEAMS[team].color }}>
                                    <SeatFace seat={info} size={28} />
                                    <span>{info.isBot ? <span className="text-muted">Open (a bot)</span> : info.name}{seat === mySeat ? ' (you)' : ''}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            ))}
        </div>
    );
}

function Rules({ room, mySeat }) {
    return (
        <div className="sp-rules mt-2">
            <p><strong>🤝 Teams:</strong> your partner sits across from you. {mySeat !== null && <>You're with <strong>{room.seats[partnerOf(mySeat)].isBot ? 'a bot, for now' : seatName(room, partnerOf(mySeat))}</strong>.</>}</p>
            <p><strong>🔢 Bid:</strong> how many tricks you'll take. Your bid and your partner's add up to your team's. Nil means none at all: +100 if you pull it off, −100 if you don't.</p>
            <p><strong>🃏 Play:</strong> follow the suit that was led if you can. The highest card of that suit wins the trick.</p>
            <p><strong>♠️ Spades</strong> beat every other suit. Nobody can lead one until a spade has been played.</p>
            <p className="mb-0"><strong>🏆 Score:</strong> make your team's bid for 10 points a trick (miss it and lose that many). Extra tricks are bags, a point each, but every 10 bags cost 100. First team to {room.target} wins.</p>
        </div>
    );
}

/** Each hand's points, for the final screen */
function History({ room }) {
    if (!room.history?.length) return null;
    return (
        <table className="sp-history">
            <thead>
                <tr>
                    <th>Hand</th>
                    <th style={{ color: TEAMS[0].ink }}>{TEAMS[0].name}</th>
                    <th style={{ color: TEAMS[1].ink }}>{TEAMS[1].name}</th>
                </tr>
            </thead>
            <tbody>
                {room.history.map((row) => (
                    <tr key={row.hand}>
                        <td>{row.hand}</td>
                        {row.points.map((points, team) => (
                            <td key={team}>{points > 0 ? `+${points}` : points} <span className="text-muted">({row.scores[team]})</span></td>
                        ))}
                    </tr>
                ))}
            </tbody>
        </table>
    );
}

function NextIn({ room }) {
    const timeLeft = useCountdown(room.endTime);
    if (timeLeft === null) return null;
    return <span className="sp-clock small">{room.isGameOver ? 'Final score' : 'Next deal'} in {timeLeft}s</span>;
}

function Frame({ title, right, children }) {
    return (
        <div className="page-container">
            <Card className="main-card">
                <Card.Header className="main-card-header d-flex justify-content-between align-items-center gap-2">
                    <span>{title}</span>
                    {/* The header writes in capitals; "27s" shouldn't turn into "27S" */}
                    {right && <span style={{ textTransform: 'none', letterSpacing: 'normal' }}>{right}</span>}
                </Card.Header>
                <Card.Body className="text-center p-2 p-sm-3">{children}</Card.Body>
            </Card>
        </div>
    );
}
