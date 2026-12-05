import React, { memo, useEffect, useRef, useState } from 'react';
import { Avatar } from '../../avatars.jsx';
import '../../styles/hotpotato.css';

// 🎤 Hot Potato Mic: Hot Mic's lobby game on the players' phones (the server side is sockets/hotPotatoGame.js).
// Everyone stands in a circle, you at the bottom. When the buzzing mic is yours, tap a friend to toss it to them.
// It squeals at a moment nobody knows: whoever's holding it is caught, and everyone else scores a point.
// The server decides who has the mic, so every phone agrees. Until someone else joins, two robots play with
// you, and that practice round runs on this phone alone.

const STAGE_HEIGHT = 330;       // px, as in .hp-stage
const ME_SIZE = 54;
const FRIEND_MAX = 46;
const FRIEND_MIN = 30;
const FLY_MS = 280;             // the mic's trip from one player to the next
const PENDING_MS = 1500;        // how long a toss waits for the server before it's given up on
const BURST_MS = 1400;          // the squeal over whoever got caught
const TOAST_MS = 1800;
const ROBOTS = [{ id: 'robot-1', name: 'Robo', robot: true }, { id: 'robot-2', name: 'Bolt', robot: true }];
// Practice: the same rules, run on this phone
const PRACTICE_FUSE_MS = [6000, 12000];
const ROBOT_HOLD_MS = [700, 1600];
const PRACTICE_REST_MS = 2500;
const ROBOT_PICKS_YOU = 0.65;

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const between = ([lo, hi]) => lo + Math.random() * (hi - lo);
const buzz = (pattern) => { if (navigator.vibrate) navigator.vibrate(pattern); };

const Face = memo(({ avatar, name, size }) => <Avatar id={avatar} name={name} size={size} />);

let nextId = 1;

/** Where everyone stands: your friends round the top of a circle, you at the bottom middle */
const layout = (friends, meId, width) => {
    const n = friends.length;
    const size = Math.round(clamp(560 / (n + 1), FRIEND_MIN, FRIEND_MAX));
    const rx = width / 2 - size / 2 - 8;
    const ry = 150;
    const spread = Math.min(0.42, 0.17 + n * 0.04);   // a few friends stay near the top; a crowd fills the arc
    const spots = friends.map((f, k) => {
        const angle = n === 1 ? Math.PI / 2 : Math.PI * (0.5 + spread - (2 * spread * k) / (n - 1));
        return { ...f, size, x: width / 2 + rx * Math.cos(angle), y: 200 - ry * Math.sin(angle) };
    });
    spots.push({ id: meId, isMe: true, size: ME_SIZE, x: width / 2, y: STAGE_HEIGHT - ME_SIZE / 2 - 22 });
    return spots;
};

/** Where the mic sits next to someone */
const micSpot = (spot) => ({ x: spot.x + spot.size * 0.42, y: spot.y - spot.size * 0.42 });

export default function HotPotatoMic({ socket, roomCode, room }) {
    const players = Object.values(room.players).filter((p) => !p.isCaster && p.isConnected !== false);
    const me = room.players[socket.id];
    const myId = socket.id;
    const potato = room.potato || {};
    const scores = potato.scores || {};
    const leaders = Object.values(scores).filter((s) => s.safe > 0).sort((a, b) => b.safe - a.safe).slice(0, 3);

    const friends = players
        .filter((p) => p.id !== myId)
        .sort((a, b) => (a.joinOrder ?? 0) - (b.joinOrder ?? 0))
        .map((p) => ({ id: p.id, name: p.name, avatar: p.avatar }));
    const isPractice = friends.length === 0;

    const stageRef = useRef(null);
    const [, setFrame] = useState(0);

    // The game lives in here, not in React state: the mic flies 60 times a second
    const g = useRef({
        width: 300, spots: [], lastHolder: null, flight: null, pending: null, burst: null, toast: null, hasTossed: false,
        // practice
        p: { holder: null, fuseAt: 0, restUntil: 0, robotPassAt: 0, safe: 0, caught: 0, lastCaught: null },
    }).current;
    g.isPractice = isPractice;
    g.serverHolder = potato.holderId || null;

    const toast = (text, kind = 'hit') => { g.toast = { text, kind, until: performance.now() + TOAST_MS, id: nextId++ }; };

    // Who has the mic on this screen: a toss waiting on the server shows as already made
    const holderNow = (now) => {
        if (g.isPractice) return g.p.holder;
        if (g.pending) {
            if (g.serverHolder !== myId || now - g.pending.at > PENDING_MS) g.pending = null;
            else return g.pending.to;
        }
        return g.serverHolder;
    };

    const caught = (who, now) => {
        g.burst = { id: who.id, until: now + BURST_MS, key: nextId++ };
        if (who.id === myId) {
            toast('📢 SQUEEEAL! You got caught with the mic!');
            buzz([80, 40, 80]);
        } else {
            toast(`📢 SQUEEEAL! ${who.name} got caught. +1 for you!`, 'good');
            buzz(15);
        }
    };

    // 🤖 The practice round: the robots toss the mic about, and it squeals on someone now and then
    const practiceTick = (now) => {
        const p = g.p;
        if (!p.holder) {
            if (!p.restUntil) p.restUntil = now + 1200;
            if (now < p.restUntil) return;
            p.holder = p.lastCaught || myId;
            p.fuseAt = now + between(PRACTICE_FUSE_MS);
            p.robotPassAt = now + between(ROBOT_HOLD_MS);
            return;
        }
        if (now >= p.fuseAt) {
            const robot = ROBOTS.find((r) => r.id === p.holder);
            if (robot) p.safe += 1;
            else p.caught += 1;
            caught(robot || { id: myId, name: me?.name }, now);
            p.lastCaught = p.holder;
            p.holder = null;
            p.restUntil = now + PRACTICE_REST_MS;
            return;
        }
        if (p.holder !== myId && now >= p.robotPassAt) {
            const other = ROBOTS.find((r) => r.id !== p.holder);
            p.holder = Math.random() < ROBOT_PICKS_YOU ? myId : other.id;
            p.robotPassAt = now + between(ROBOT_HOLD_MS);
        }
    };

    useEffect(() => {
        let frame;
        const tick = (now) => {
            g.width = stageRef.current?.clientWidth || 300;
            if (g.isPractice) practiceTick(now);
            // The mic moved: it flies from the last holder to the new one
            const holder = holderNow(now);
            if (holder !== g.lastHolder) {
                if (holder && g.lastHolder) g.flight = { from: g.lastHolder, to: holder, born: now };
                else g.flight = null;
                g.lastHolder = holder;
            }
            setFrame(now);
            frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [roomCode]);

    // The server says the mic squealed on someone
    useEffect(() => {
        const handlePop = ({ id, name } = {}) => {
            if (g.isPractice) return;
            g.pending = null;
            caught({ id, name: name || 'Someone' }, performance.now());
        };
        socket.on('potato_pop', handlePop);
        return () => socket.off('potato_pop', handlePop);
    }, []);

    // Tap a friend while the mic's yours: toss it to them
    const toss = (friend) => {
        const now = performance.now();
        if (holderNow(now) !== myId) return;
        g.hasTossed = true;
        buzz(10);
        if (g.isPractice) {
            g.p.holder = friend.id;
            g.p.robotPassAt = now + between(ROBOT_HOLD_MS);
            return;
        }
        g.pending = { to: friend.id, at: now };
        socket.emit('potato_pass', { roomCode, toId: friend.id, potatoId: potato.potatoId }, (answer) => {
            if (answer?.ok) return;
            if (g.pending?.to === friend.id) g.pending = null;
            if (g.serverHolder === myId) toast('✋ Not so fast! It’s still yours.', 'meh');
        });
    };

    const now = performance.now();
    const spots = layout(isPractice ? ROBOTS : friends, myId, g.width);
    g.spots = spots;
    const spotOf = (id) => spots.find((s) => s.id === id);
    const holder = holderNow(now);
    const isMine = holder === myId;
    const holderSpot = spotOf(holder);

    // Where the mic is drawn: on its way, or next to whoever has it
    let mic = null;
    if (holderSpot) {
        const to = micSpot(holderSpot);
        const flight = g.flight && now - g.flight.born < FLY_MS ? g.flight : null;
        const fromSpot = flight && spotOf(flight.from);
        if (fromSpot) {
            const from = micSpot(fromSpot);
            const t = (now - flight.born) / FLY_MS;
            const e = 1 - (1 - t) * (1 - t);
            mic = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e - Math.sin(Math.PI * t) * 40, flying: true };
        } else {
            mic = { ...to, flying: false };
        }
    }

    const holderName = isPractice ? ROBOTS.find((r) => r.id === holder)?.name : players.find((p) => p.id === holder)?.name;
    const isResting = isPractice ? !g.p.holder : !potato.holderId;
    const myPoints = isPractice ? g.p.safe : scores[me?.name]?.safe || 0;
    const showToast = g.toast && now < g.toast.until;
    const burst = g.burst && now < g.burst.until ? g.burst : null;
    const burstSpot = burst && spotOf(burst.id);

    let status;
    if (isMine) status = '🎤 It’s yours! Tap a friend to pass it!';
    else if (holder) status = `${holderName || 'Someone'} has the mic...`;
    else status = 'Next mic in a moment...';

    return (
        <div className="aa-card">
            <div className="aa-header">
                <span className="aa-title">🎤 Hot Potato Mic</span>
                <span className="aa-score">{myPoints} {myPoints === 1 ? 'point' : 'points'}</span>
            </div>

            <div className={`hp-stage ${isMine ? 'is-mine' : ''}`} ref={stageRef} onContextMenu={(e) => e.preventDefault()}>
                <div className={`hp-status ${isMine ? 'is-mine' : ''} ${isResting ? 'is-resting' : ''}`}>{status}</div>

                {spots.map((s) => {
                    const isHolder = s.id === holder;
                    const canTap = isMine && !s.isMe;
                    const style = { left: s.x - s.size / 2 - 6, top: s.y - s.size / 2, width: s.size + 12 };
                    const face = s.robot
                        ? <span className="hp-robot" style={{ fontSize: s.size * 0.82, lineHeight: `${s.size}px` }}>🤖</span>
                        : <Face avatar={s.isMe ? me?.avatar : s.avatar} name={s.isMe ? me?.name : s.name} size={s.size} />;
                    const label = s.isMe ? 'You' : s.name;
                    if (s.isMe) {
                        return (
                            <div key={s.id} className={`hp-spot is-me ${isHolder ? 'has-mic' : ''}`} style={style}>
                                <span className="hp-face" style={{ width: s.size, height: s.size }}>{face}</span>
                                <span className="hp-name">{label}</span>
                            </div>
                        );
                    }
                    return (
                        <button
                            key={s.id}
                            type="button"
                            className={`hp-spot ${isHolder ? 'has-mic' : ''} ${canTap ? 'can-tap' : ''}`}
                            style={style}
                            disabled={!canTap}
                            aria-label={canTap ? `Pass the mic to ${s.name}` : s.name}
                            onPointerDown={(e) => { e.preventDefault(); if (canTap) toss(s); }}
                        >
                            <span className="hp-face" style={{ width: s.size, height: s.size }}>{face}</span>
                            <span className="hp-name">{label}</span>
                        </button>
                    );
                })}

                {mic && (
                    <span
                        className={`hp-mic ${isMine ? 'is-mine' : ''} ${mic.flying ? 'is-flying' : ''}`}
                        style={{ transform: `translate(${mic.x - 16}px, ${mic.y - 16}px)` }}
                        aria-hidden="true"
                    >
                        <span className="hp-mic-shake">🎤</span>
                    </span>
                )}
                {burstSpot && (
                    <span key={burst.key} className="hp-burst" style={{ left: burstSpot.x - 40, top: burstSpot.y - burstSpot.size / 2 - 36 }} aria-hidden="true">
                        📢 SQUEAL!
                    </span>
                )}

                {showToast && <div key={g.toast.id} className={`hp-toast is-${g.toast.kind}`}>{g.toast.text}</div>}
                {isPractice && !g.hasTossed && <div className="hp-hint">Practice round with the robots! When friends join, they stand round the top.</div>}
            </div>

            {leaders.length > 0 && (
                <div className="aa-leaders">
                    {leaders.map((s, i) => (
                        <div key={s.name} className={`aa-leader ${s.name === me?.name ? 'is-me' : ''}`}>
                            <span>{['🥇', '🥈', '🥉'][i]}</span>
                            <Face avatar={s.avatar} name={s.name} size={24} />
                            <span className="aa-leader-name">{s.name}</span>
                            <strong>{s.safe}</strong>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
