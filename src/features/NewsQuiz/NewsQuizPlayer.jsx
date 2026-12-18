import React, { useState, useEffect, useRef } from 'react';
import { Card, Button, Spinner, Alert, Form } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { newsQuizSocket as socket } from '../../socket.js';
import { ROOM_NOT_FOUND, joinAgain } from '../../hooks/useRoomGone.js';
import { useSetBackgroundTheme } from '../Menu/backgroundTheme.js';
import LobbyGameCard from '../Menu/LobbyGameCard.jsx';
import { botsOf } from '../Menu/BotControls.jsx';
import { CouchCastPausedOverlay } from '../CouchCast/CouchCastCasterControls.jsx';
import { ClockIcon } from '../Menu/LineIcons.jsx';
import { CheckIcon, SendIcon } from '../FakeOut/FakeOutIcons.jsx';
import { Avatar, getMyAvatar } from '../../avatars.jsx';
import { playChime } from '../../chime.js';
import MoonAnchor from './MoonAnchor.jsx';
import { Question } from './NewsQuizTV.jsx';
import {
    GAME_NAME, LIMITS, POINTS, SEGMENTS, VOTE_LINE, WRITE_LINE, byKey, leadersOf, letterFor, namesList, playersOf, plural, standings,
    useCountdown, useRevealClock, weekLabel,
} from './newsQuizShared.js';

/** 📱 The news quiz on a player's phone: pick an answer, or write a fake one and then pick, and see how you did. */
const buzz = (pattern) => { try { navigator.vibrate?.(pattern); } catch { /* not on this phone */ } };
const ordinal = (n) => `${n}${['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th'}`;
const NOTHING = { number: 0, fake: null, ownId: null, pickId: null };

export default function NewsQuizPlayer({ roomCode, playerName }) {
    const navigate = useNavigate();
    const [room, setRoom] = useState(null);
    const [mine, setMine] = useState(NOTHING);      // what I've sent in for this question (the server's word for it)
    const [draft, setDraft] = useState('');
    const [notice, setNotice] = useState('');       // why the last fake was sent back
    const [isSending, setIsSending] = useState(false);
    const [error, setError] = useState('');
    useSetBackgroundTheme('newsquiz');

    useEffect(() => {
        let playerId = localStorage.getItem('templePlayerId');
        if (!playerId) {
            playerId = 'player_' + Math.random().toString(36).slice(2, 11);
            localStorage.setItem('templePlayerId', playerId);
        }
        const join = () => socket.emit('joinRoom', { roomCode, playerName, playerId, avatar: getMyAvatar() });
        const handlers = {
            connect: join,
            room_updated: (update) => { if (update?.roomCode === roomCode) setRoom(update); },
            yours: setMine,
            fake_result: (result) => {
                setIsSending(false);
                setNotice(result.ok ? '' : result.message);
                if (!result.ok) buzz([60, 40, 60]);
            },
            joinError: (msg) => { if (msg === ROOM_NOT_FOUND) navigate(...joinAgain(roomCode)); else setError(msg); },
            room_closed: ({ message } = {}) => navigate('/home', { state: { toastMessage: message || 'That game has ended.' } }),
        };
        Object.entries(handlers).forEach(([event, handler]) => socket.on(event, handler));
        if (socket.connected) join();
        else socket.connect();
        return () => Object.entries(handlers).forEach(([event, handler]) => socket.off(event, handler));
    }, [roomCode, playerName]);

    const { gameState, number } = room || {};
    const isAnswering = ['question', 'write', 'vote'].includes(gameState);
    const countdown = useCountdown(isAnswering && !room?.isPaused ? room.endTime : null);
    const elapsed = useRevealClock(gameState === 'reveal' ? room.reveal : null, !!room?.isPaused);

    // 🔔 Your turn (but not when the page is opened part way through)
    const seen = useRef(null);
    useEffect(() => {
        if (!room) return;
        if (seen.current !== null && seen.current !== room.step && isAnswering) playChime();
        seen.current = room.step;
    }, [room?.step]);
    useEffect(() => { setDraft(''); setNotice(''); setIsSending(false); }, [number]);

    const back = <Button variant="primary" className="gt-btn-glossy w-100" onClick={() => navigate('/join')}>Back to Join</Button>;
    if (!room) {
        return (
            <Frame title={GAME_NAME}>
                {error ? <><Alert variant="danger">{error}</Alert>{back}</> : <><Spinner animation="border" variant="dark" /><p className="text-muted mt-2 mb-0">Joining room {roomCode}...</p></>}
            </Frame>
        );
    }
    if (room.isPaused) return <CouchCastPausedOverlay />;

    const me = room.players[socket.id];
    const isLeader = room.hostId === socket.id;
    const leaderName = room.players[room.hostId]?.name || 'the leader';
    const people = playersOf(room);
    const my = mine.number === number ? mine : NOTHING;
    const errorBox = error && <Alert variant="warning" className="py-2 small mt-2 mb-0" onClose={() => setError('')} dismissible>{error}</Alert>;

    if (gameState === 'lobby') {
        return (
            <LobbyGameCard
                isLeader={isLeader}
                bots={botsOf(room.players)}
                onAddBot={() => socket.emit('add_bot', { roomCode })}
                onRemoveBot={(botId) => socket.emit('remove_bot', { roomCode, botId })}
                canAddBot={people.length < room.maxPlayers}
                onStart={() => { setError(''); socket.emit('startGame', { roomCode }); }}
                canStart={room.canStart}
                startDisabledLabel={`Need ${room.minPlayers} players`}
                waitingFor={leaderName}
                game={(
                    <div className="nq-phone-lobby">
                        <MoonAnchor mood="asleep" />
                        <p className="nq-phone-title">{GAME_NAME}</p>
                        <p className="small text-muted mb-0">The week ending {weekLabel(room.week)}. He'll wake up when you start.</p>
                    </div>
                )}
            >
                {errorBox}
            </LobbyGameCard>
        );
    }

    const title = room.number ? `${number} of ${room.total}` : GAME_NAME;
    const clock = countdown !== null && <span className={`nq-chip ${countdown <= 5 ? 'is-low' : ''}`} aria-label={`${countdown} seconds left`}><ClockIcon />{countdown}</span>;
    const waiting = people.filter((p) => !room.doneKeys.includes(p.key)).length;
    const waitingLine = <p className="small text-muted mt-2 mb-0">{waiting ? `Waiting for ${plural(waiting, 'more player')}...` : "Everyone's in!"}</p>;
    const skip = isLeader && <Button variant="outline-secondary" size="sm" className="gt-btn-clear fw-bold mt-3" onClick={() => socket.emit('skip', { roomCode, step: room.step })}>Skip ahead</Button>;

    // ---------- ✍️ Write a fake ----------
    if (gameState === 'write') {
        if (my.fake) {
            return (
                <Frame title={title} right={clock}>
                    <Question text={room.question.text} className="is-phone" />
                    <div className="nq-my-fake"><span>Your fake</span>{my.fake}</div>
                    {waitingLine}
                    {waiting > 0 && <Button variant="outline-secondary" size="sm" className="gt-btn-clear fw-bold mt-2" onClick={() => { setDraft(my.fake); socket.emit('change_fake', { roomCode, number }); }}>Change it</Button>}
                </Frame>
            );
        }
        const send = (event) => {
            event.preventDefault();
            if (!draft.trim() || isSending) return;
            setIsSending(true);
            socket.emit('submit_fake', { roomCode, number, text: draft });
            setTimeout(() => setIsSending(false), 4000);   // the server didn't answer: let them try again
        };
        return (
            <Frame title={title} right={clock}>
                <Question text={room.question.text} className="is-phone" />
                <Form onSubmit={send}>
                    <Form.Control className="nq-input" value={draft} maxLength={LIMITS.fake} placeholder={WRITE_LINE.split('.')[0]} autoComplete="off" enterKeyHint="send" aria-label="Your fake answer"
                        onChange={(e) => { setDraft(e.target.value); setNotice(''); }} />
                    <div className="nq-count">{draft.length}/{LIMITS.fake}</div>
                    {notice && <div className="nq-notice" role="alert">{notice}</div>}
                    <Button type="submit" variant="primary" size="lg" className="gt-btn-glossy w-100 fw-bold mt-2 fo-icon-btn" disabled={!draft.trim() || isSending}><SendIcon /> Send my fake</Button>
                </Form>
            </Frame>
        );
    }

    // ---------- Pick an answer ----------
    if (gameState === 'question' || gameState === 'vote') {
        const isTrueFalse = room.question.type === 'truefalse';
        const pick = (optionId) => {
            if (my.pickId || optionId === my.ownId) return;
            setMine({ ...my, number, pickId: optionId });
            buzz(20);
            socket.emit('submit_pick', { roomCode, number, optionId });
        };
        return (
            <Frame title={title} right={clock}>
                <Question text={room.question.text} className="is-phone" />
                <p className="fw-bold mb-2">{my.pickId ? 'Locked in.' : gameState === 'vote' ? VOTE_LINE : isTrueFalse ? 'True or false?' : 'Pick one.'}</p>
                <div className={`nq-picks ${isTrueFalse ? 'is-two' : ''}`}>
                    {(room.options || []).map((o, i) => {
                        const isMine = o.id === my.ownId;
                        const isPicked = o.id === my.pickId;
                        return (
                            <button key={o.id} type="button" disabled={isMine || !!my.pickId} onClick={() => pick(o.id)}
                                className={`nq-pick ${isPicked ? 'is-picked' : my.pickId ? 'is-dim' : ''} ${isMine ? 'is-mine' : ''}`}>
                                {!isTrueFalse && <span className="nq-letter">{letterFor(i)}</span>}
                                <span className="nq-pick-text">{o.text}</span>
                                {isMine && <span className="nq-pick-tag">Yours</span>}
                                {isPicked && <CheckIcon />}
                            </button>
                        );
                    })}
                </div>
                {my.pickId && waitingLine}
            </Frame>
        );
    }

    // ---------- The answer ----------
    if (gameState === 'reveal' && elapsed >= room.reveal.truthAt) {
        const { reveal, question } = room;
        const isRight = reveal.right.includes(me?.key);
        const fooled = reveal.results.find((r) => r.authorKey && r.authorKey === me?.key)?.voterKeys || [];
        const picked = reveal.results.find((r) => r.voterKeys.includes(me?.key));
        const foolName = picked?.authorKey && byKey(room, picked.authorKey)?.name;
        return (
            <Frame title={title}>
                <div className={`nq-outcome ${isRight ? 'is-right' : 'is-wrong'}`}>
                    <div className="nq-outcome-title">{isRight ? 'Correct.' : picked ? 'Wrong.' : 'No answer.'}</div>
                    <div>{question.type === 'truefalse' ? `It's ${reveal.answer.toLowerCase()}.` : <>The answer: <strong>{reveal.answer}</strong></>}</div>
                </div>
                {foolName && <p className="mb-1">You fell for <strong>{foolName}</strong>'s fake.</p>}
                {fooled.length > 0 && <p className="mb-1">You fooled <strong>{namesList(fooled.map((key) => byKey(room, key)?.name).filter(Boolean))}</strong>! +{fooled.length * POINTS.fooled}</p>}
                <MyScore me={me} plus={me?.roundPoints} />
                {skip}
            </Frame>
        );
    }

    // ---------- The end ----------
    if (gameState === 'final') {
        const list = standings(room);
        const rank = list.findIndex((p) => p.score === me?.score) + 1;
        const iWon = !!me && leadersOf(room).some((p) => p.key === me.key);
        return (
            <Frame title={GAME_NAME}>
                <p className="nq-phone-title">{iWon ? 'You made the front page.' : rank ? `You came ${ordinal(rank)}.` : "That's the news."}</p>
                <div className="nq-phone-board">
                    {list.map((p) => (
                        <div key={p.key} className={`nq-phone-row ${p.key === me?.key ? 'is-me' : ''}`}>
                            <Avatar id={p.avatar} name={p.name} size={30} />
                            <span className="nq-board-name">{p.name}</span>
                            <strong>{p.score}</strong>
                        </div>
                    ))}
                </div>
                <p className="small text-muted mt-3 mb-0">Look at the TV for the late edition.</p>
            </Frame>
        );
    }

    // ---------- The host has the floor: the rules, a new part, a bumper, the scores, or waiting for the answer ----------
    const heading = { rules: 'How to play', segment: SEGMENTS[room.segment]?.name, scores: 'The standings', reveal: 'And the answer is...' }[gameState] || 'Look at the TV';
    return (
        <Frame title={title}>
            <MoonAnchor className="nq-phone-moon" />
            <p className="nq-phone-title">{heading}</p>
            {gameState === 'rules'
                ? (
                    <p className="small mb-0">
                        Multiple choice: <strong>{POINTS.choice}</strong>. True or false: <strong>{POINTS.truefalse}</strong>. Find the real answer among the fakes:{' '}
                        <strong>{POINTS.fakeout}</strong>, and <strong>+{POINTS.fooled}</strong> for everyone who falls for yours.
                    </p>
                )
                : gameState !== 'reveal' && <MyScore me={me} />}
            {gameState !== 'reveal' && skip}
        </Frame>
    );
}

function MyScore({ me, plus = 0 }) {
    if (!me) return null;
    return <div className="nq-my-score">{plus > 0 && <span className="nq-plus">+{plus}</span>}<strong>{me.score}</strong> {me.score === 1 ? 'point' : 'points'}</div>;
}

function Frame({ title, right, children }) {
    return (
        <div className="page-container">
            <Card className="main-card nq-card">
                <Card.Header className="main-card-header nq-card-header"><span>{title}</span>{right}</Card.Header>
                <Card.Body className="p-3">{children}</Card.Body>
            </Card>
        </div>
    );
}
