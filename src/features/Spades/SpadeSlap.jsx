import React, { memo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Avatar } from '../../avatars.jsx';
import { PlayingCard, SUIT_NAME } from './SpadesTable.jsx';
import '../../styles/spadeslap.css';

// ♠️ Spade Slap: Spades' lobby game on the players' phones (the server side is sockets/spadeSlapGame.js).
// One card at a time flips onto every phone at once. Tap anywhere to slap it if it's a spade (the Ace of Spades is
// worth three); slap anything else and you lose a point. The fastest slap on a spade takes it. This phone times
// your slap from the moment the card showed up here, so a slow connection doesn't slow your hand.
// Until someone else joins, two robots play with you, and that practice round runs on this phone alone.

const CARD_WIDTH = 116;
const FRIEND_MAX = 40;
const FRIEND_MIN = 26;
const MIN_REACTION_MS = 100;    // as on the server: quicker than that, a slap doesn't count
const TOAST_MS = 1600;
const ROBOTS = [{ id: 'robot-1', name: 'Robo', robot: true }, { id: 'robot-2', name: 'Bolt', robot: true }];
// Practice: the same rules, run on this phone
const PRACTICE_WINDOW_MS = 1500;
const PRACTICE_RESULT_MS = 1100;
const PRACTICE_GAP_MS = [500, 1400];
const ROBOT_SPADE_SLAP = 0.85;  // how often a robot goes for a spade...
const ROBOT_SPADE_MS = [360, 820];
const ROBOT_OOPS = 0.08;        // ...and slaps a club by mistake
const ROBOT_OOPS_MS = [380, 700];
const RANKS = 'A23456789TJQK';
const MAX_DRY = 4;              // as on the server: never more than this many cards in a row without a spade

const between = ([lo, hi]) => lo + Math.random() * (hi - lo);
const buzz = (pattern) => { if (navigator.vibrate) navigator.vibrate(pattern); };
const isSpade = (code) => code?.[1] === 'S';
const pointsFor = (code) => (code === 'AS' ? 3 : isSpade(code) ? 1 : 0);
const suitWord = (code) => SUIT_NAME[code[1]].toLowerCase().replace(/s$/, '');

// As on the server: spades more often than their fair share, then clubs (the look-alikes)
const drawCard = (spade) => {
    const roll = Math.random();
    const suit = spade || roll < 0.36 ? 'S' : roll < 0.66 ? 'C' : roll < 0.83 ? 'H' : 'D';
    return `${RANKS[Math.floor(Math.random() * RANKS.length)]}${suit}`;
};

const Face = memo(({ avatar, name, size }) => <Avatar id={avatar} name={name} size={size} />);

let nextId = 1;

export default function SpadeSlap({ socket, roomCode, room }) {
    const players = Object.values(room.players).filter((p) => !p.isCaster && p.isConnected !== false);
    const me = room.players[socket.id];
    const myId = socket.id;
    const slap = room.slap || {};
    const scores = slap.scores || {};
    const leaders = Object.values(scores).filter((s) => s.points > 0).sort((a, b) => b.points - a.points).slice(0, 3);

    const friends = players
        .filter((p) => p.id !== myId)
        .sort((a, b) => (a.joinOrder ?? 0) - (b.joinOrder ?? 0))
        .map((p) => ({ id: p.id, name: p.name, avatar: p.avatar }));
    const isPractice = friends.length === 0;

    const [, setFrame] = useState(0);

    // The game lives in here, not in React state
    const g = useRef({
        shownKey: null, shownAt: 0, mine: null, toast: null, hasSlapped: false, seenResult: null,
        // practice
        p: { card: null, cardId: 0, dealtAt: 0, resolveAt: 0, nextAt: 0, result: null, plan: [], points: 0, sinceSpade: 0 },
    }).current;
    g.isPractice = isPractice;

    const toast = (text, kind) => { g.toast = { text, kind, until: performance.now() + TOAST_MS, id: nextId++ }; };

    // 🤖 The practice round: deal, let the robots slap (or not), settle, and deal again
    const settlePractice = (now) => {
        const p = g.p;
        const { code, id } = p.card;
        const mine = g.mine?.id === id && g.mine.ms >= MIN_REACTION_MS ? g.mine : null;
        const slappers = [...p.plan.map((r) => ({ name: r.name, robot: true, ms: r.ms })), ...(mine ? [{ name: me?.name, me: true, ms: mine.ms }] : [])];
        const result = { id, code, winner: null, points: 0, oops: [] };
        if (isSpade(code)) {
            const best = slappers.reduce((b, s) => (!b || s.ms < b.ms ? s : b), null);
            if (best) {
                result.winner = { name: best.name, ms: best.ms, robot: !!best.robot };
                result.points = pointsFor(code);
                if (best.me) p.points += result.points;
            }
        } else {
            slappers.forEach((s) => {
                result.oops.push(s.name);
                if (s.me) p.points = Math.max(0, p.points - 1);
            });
        }
        p.result = result;
        p.nextAt = now + PRACTICE_RESULT_MS + between(PRACTICE_GAP_MS);
    };

    const practiceTick = (now) => {
        const p = g.p;
        if (p.card && !p.result) {
            const mine = g.mine?.id === p.card.id;
            const robotsDone = p.plan.every((r) => now - p.dealtAt >= r.ms);
            if (now >= p.resolveAt || (mine && robotsDone)) settlePractice(now);
            return;
        }
        if (!p.nextAt) p.nextAt = now + 1200;
        if (now < p.nextAt) return;
        const code = drawCard(p.sinceSpade >= MAX_DRY);
        p.sinceSpade = isSpade(code) ? 0 : p.sinceSpade + 1;
        p.cardId += 1;
        p.card = { id: p.cardId, code };
        p.result = null;
        p.dealtAt = now;
        p.resolveAt = now + PRACTICE_WINDOW_MS;
        p.plan = ROBOTS.flatMap((r) => {
            if (isSpade(code) && Math.random() < ROBOT_SPADE_SLAP) return [{ name: r.name, ms: Math.round(between(ROBOT_SPADE_MS)) }];
            if (code[1] === 'C' && Math.random() < ROBOT_OOPS) return [{ name: r.name, ms: Math.round(between(ROBOT_OOPS_MS)) }];
            return [];
        });
    };

    useEffect(() => {
        let frame;
        const tick = (now) => {
            if (g.isPractice) practiceTick(now);
            setFrame(now);
            frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [roomCode]);

    const card = isPractice ? g.p.card : slap.card || null;
    const result = isPractice ? g.p.result : slap.result || null;
    const isSettled = !!card && !!result && result.id === card.id;
    const cardKey = card ? `${isPractice ? 'p' : 's'}-${card.id}` : null;

    // A new card on this screen: the clock for your slap starts now
    useLayoutEffect(() => {
        if (!cardKey) return;
        g.shownKey = cardKey;
        g.shownAt = performance.now();
        g.mine = null;
    }, [cardKey]);

    // How the card went, said once
    const resultKey = isSettled ? `${cardKey}-done` : null;
    useEffect(() => {
        if (!resultKey || g.seenResult === resultKey) return;
        g.seenResult = resultKey;
        const iSlapped = g.mine?.id === card.id;
        if (result.winner?.name === me?.name && !result.winner.robot) {
            toast(`♠️ Yours! +${result.points}`, 'good');
            buzz([20, 30, 20]);
        } else if (result.oops.includes(me?.name)) {
            toast(`🙈 That's a ${suitWord(card.code)}! −1`, 'bad');
            buzz([80, 40, 80]);
        } else if (result.winner) {
            toast(`${result.winner.name} got it${iSlapped && g.mine.ms ? ` (you: ${g.mine.ms} ms)` : ''}`, 'meh');
        } else if (isSpade(card.code)) {
            toast('Too slow! Nobody slapped it.', 'meh');
        } else if (result.oops.length) {
            toast(`${result.oops.join(' & ')} slapped a ${suitWord(card.code)}! −1`, 'good');
        }
    }, [resultKey]);

    // Tap anywhere on the table: slap!
    const doSlap = () => {
        const now = performance.now();
        if (!card || isSettled || g.mine?.id === card.id || g.shownKey !== cardKey) return;
        const ms = Math.max(1, Math.round(now - g.shownAt));
        const mine = { id: card.id, ms, ok: g.isPractice ? ms >= MIN_REACTION_MS : null };
        g.mine = mine;
        g.hasSlapped = true;
        buzz(12);
        if (g.isPractice) return;
        if (ms < MIN_REACTION_MS) { mine.ok = false; return; }
        socket.emit('slap_hit', { roomCode, cardId: card.id, ms }, (answer) => { mine.ok = !!answer?.ok; });
    };

    // On a computer, the space bar
    useEffect(() => {
        const onKey = (e) => {
            if (e.key !== ' ' || e.target?.closest?.('input, textarea, button')) return;
            e.preventDefault();
            g.slapNow?.();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);
    g.slapNow = doSlap;

    const now = performance.now();
    const mine = card && g.mine?.id === card.id ? g.mine : null;
    const myPoints = isPractice ? g.p.points : scores[me?.name]?.points || 0;
    const showToast = g.toast && now < g.toast.until;
    const people = isPractice ? ROBOTS : friends;
    const faceSize = Math.round(Math.max(FRIEND_MIN, Math.min(FRIEND_MAX, 300 / Math.max(1, people.length) - 10)));
    const winnerName = isSettled ? result.winner?.name : null;
    const iWon = isSettled && winnerName === me?.name && !result.winner?.robot;

    let myNote = null;
    if (mine && mine.ok === false) myNote = mine.ms < MIN_REACTION_MS ? 'Too quick to count!' : 'Too late!';
    else if (mine) myNote = `⚡ ${mine.ms} ms`;

    return (
        <div className="aa-card">
            <div className="aa-header">
                <span className="aa-title">♠️ Spade Slap</span>
                <span className="aa-score">{myPoints} {myPoints === 1 ? 'point' : 'points'}</span>
            </div>

            <div
                className={`ss-stage ${card && !isSettled ? 'is-live' : ''}`}
                role="button"
                tabIndex={0}
                aria-label={card && !isSettled ? 'Slap the card' : 'Waiting for the next card'}
                onPointerDown={(e) => { e.preventDefault(); doSlap(); }}
                onContextMenu={(e) => e.preventDefault()}
            >
                <div className="ss-friends">
                    {people.map((f) => {
                        const isWinner = isSettled && winnerName === f.name;
                        const isOops = isSettled && result.oops.includes(f.name);
                        return (
                            <div key={f.id} className={`ss-friend ${isWinner ? 'is-winner' : ''} ${isOops ? 'is-oops' : ''}`} style={{ width: faceSize + 14 }}>
                                <span className="ss-face" style={{ width: faceSize, height: faceSize }}>
                                    {f.robot
                                        ? <span className="ss-robot" style={{ fontSize: faceSize * 0.82, lineHeight: `${faceSize}px` }}>🤖</span>
                                        : <Face avatar={f.avatar} name={f.name} size={faceSize} />}
                                    {isWinner && <span className="ss-badge is-good">+{result.points}</span>}
                                    {isOops && <span className="ss-badge is-bad">−1</span>}
                                </span>
                                <span className="ss-name">{f.name}</span>
                            </div>
                        );
                    })}
                </div>

                <div className="ss-table">
                    {card ? (
                        <div key={cardKey} className={`ss-card ${isSettled && !iWon ? 'is-done' : ''} ${iWon ? 'is-won' : ''}`} style={{ width: CARD_WIDTH }}>
                            <PlayingCard card={card.code} style={{ width: CARD_WIDTH }} />
                            {mine && <span className="ss-hand" aria-hidden="true">🖐️</span>}
                            {isSettled && result.winner && !iWon && (
                                <span className="ss-taker" aria-hidden="true">
                                    {result.winner.robot
                                        ? <span className="ss-robot" style={{ fontSize: 30, lineHeight: '36px' }}>🤖</span>
                                        : <Face avatar={result.winner.avatar} name={result.winner.name} size={36} />}
                                    <span>{result.winner.ms} ms</span>
                                </span>
                            )}
                        </div>
                    ) : (
                        <div className="ss-card is-waiting" style={{ width: CARD_WIDTH }}>
                            <PlayingCard card={null} style={{ width: CARD_WIDTH }} />
                        </div>
                    )}
                    {myNote && <div className={`ss-mine ${mine.ok === false ? 'is-bad' : ''}`}>{myNote}</div>}
                </div>

                {showToast && <div key={g.toast.id} className={`ss-toast is-${g.toast.kind}`}>{g.toast.text}</div>}
                {!showToast && !g.hasSlapped && (
                    <div className="ss-hint">
                        {card ? 'Spade? Tap anywhere to slap it! Anything else, hands off.' : isPractice ? 'Practice round with the robots! Slap the spades, leave the rest.' : 'Get ready: slap the spades, leave the rest!'}
                    </div>
                )}
            </div>

            {!isPractice && leaders.length > 0 && (
                <div className="aa-leaders">
                    {leaders.map((s, i) => (
                        <div key={s.name} className={`aa-leader ${s.name === me?.name ? 'is-me' : ''}`}>
                            <span>{['🥇', '🥈', '🥉'][i]}</span>
                            <Face avatar={s.avatar} name={s.name} size={24} />
                            <span className="aa-leader-name">{s.name}</span>
                            <strong>{s.points}</strong>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
