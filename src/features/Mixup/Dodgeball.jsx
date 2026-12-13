import React, { memo, useEffect, useRef, useState } from 'react';
import { Avatar } from '../../avatars.jsx';
import { startCreditsMarch } from '../../celebrationSounds.js';
import { startCreditsSong } from '../../creditsSongs.js';
import { CircusFinale } from './CircusShow.jsx';
import '../../styles/dodgeball.css';

// 🏐 Dodgeball: 3 Ring Circus's lobby game on the players' phones (the server side is sockets/dodgeballGame.js).
// Your friends stand along the far wall of your court. Tap one to throw: your ball flies off your phone and comes
// down theirs, and they have to slide out of its way. Drag anywhere on the court to dodge the balls thrown at you.
// This phone moves your avatar and the balls coming at you, so dodging never lags; it tells the server how each
// ball went, and the server keeps score. Until someone else joins, two robots play with you.

const COURT_HEIGHT = 330;       // px, as in .db-court
const ME = 46;                  // your avatar
const ME_Y = COURT_HEIGHT - ME / 2 - 12;   // the middle of your avatar
const BALL = 24;
const ROW_TOP = 8;
const ROW_MAX = 46;             // your friends along the wall: this big, smaller when there's a crowd
const ROW_MIN = 26;
const RELOAD_MS = 900;          // a new ball in your hand after each throw
const OUT_MS = 360;             // your ball's trip up the court
const MARK_MS = 1300;           // how long 💥 or 💨 stays on a friend
const TOAST_MS = 1500;
const KEY_SPEED = 420;          // px a second with the arrow keys
const HIT_RADIUS = ME / 2 + BALL / 2 - 7;   // a graze doesn't count
const ROBOT_DODGES = 0.35;
const ROBOTS = [{ key: 'robot-1', name: 'Robo', robot: true }, { key: 'robot-2', name: 'Bolt', robot: true }];

// Seconds a ball takes to reach you: the thrower's hits make it quicker
const flightTime = (power) => Math.max(0.7, 1.2 - Math.min(power || 0, 15) * 0.03) * (0.9 + Math.random() * 0.2);
const robotGap = () => 2300 + Math.random() * 1400;
const buzz = (pattern) => { if (navigator.vibrate) navigator.vibrate(pattern); };

const Face = memo(({ avatar, name, size }) => <Avatar id={avatar} name={name} size={size} />);

let nextId = 1;

/** Where everyone stands along the far wall: evenly spaced, smaller when there's a crowd */
const layoutRow = (lineup, width) => {
    const slot = width / Math.max(1, lineup.length);
    const size = Math.round(Math.min(ROW_MAX, Math.max(ROW_MIN, slot - 10), slot - 2));
    return lineup.map((who, i) => ({ ...who, x: slot * (i + 0.5), y: ROW_TOP + size / 2, size, tapWidth: Math.min(size + 8, slot) }));
};

/** Where a ball coming at you is, `now` */
const incomingAt = (b, now) => {
    if (b.done && b.hit) {
        // It bounced off you
        const s = (now - b.doneAt) / 1000;
        return { x: b.ix + b.vx * s, y: b.iy - 260 * s + 700 * s * s, scale: 1, opacity: Math.max(0, 1 - s * 2.2) };
    }
    const t = (now - b.born) / 1000 / b.time;      // 0 at the thrower, 1 at your line, and on past it
    return {
        x: b.x0 + (b.aimX - b.x0) * t,
        y: b.y0 + (ME_Y - b.y0) * t,
        scale: 0.6 + 0.4 * Math.min(1.15, Math.max(0, t)),   // it gets bigger as it gets closer
        opacity: b.done ? Math.max(0, 1 - (now - b.doneAt) / 450) : 1,
    };
};

/** Where your own ball is on its way to a friend */
const outgoingAt = (b, now) => {
    const p = Math.min(1, (now - b.born) / OUT_MS);
    const e = 1 - (1 - p) * (1 - p);
    return { x: b.x0 + (b.x1 - b.x0) * e, y: b.y0 + (b.y1 - b.y0) * e, scale: 1 - 0.45 * e, opacity: p > 0.85 ? (1 - p) / 0.15 : 1 };
};

const ballStyle = ({ x, y, scale, opacity }) => ({ transform: `translate(${x - BALL / 2}px, ${y - BALL / 2}px) scale(${scale})`, opacity });

export default function Dodgeball({ socket, roomCode, room }) {
    const players = Object.values(room.players).filter((p) => !p.isCaster && p.isConnected !== false);
    const me = room.players[socket.id];
    const scores = room.dodge?.scores || {};
    const leaders = Object.values(scores).filter((s) => s.hits > 0).sort((a, b) => b.hits - a.hits).slice(0, 3);

    const friends = players
        .filter((p) => p.id !== socket.id)
        .sort((a, b) => (a.joinOrder ?? 0) - (b.joinOrder ?? 0))
        .map((p) => ({ key: p.id, name: p.name, avatar: p.avatar }));
    const isPractice = friends.length === 0;

    const courtRef = useRef(null);
    const [, setFrame] = useState(0);

    // The game lives in here, not in React state: it changes 60 times a second
    const g = useRef({
        x: null, width: 300, dragId: null, dragX: 0, keys: 0, hasDragged: false, readyAt: 0, hitUntil: 0, nextRobot: 0, practice: 0,
        row: [], incoming: [], outgoing: [], puffs: [], marks: {}, windups: {}, toast: null,
    }).current;
    const row = layoutRow(isPractice ? ROBOTS : friends, g.width);
    g.row = row;

    const toast = (text, kind = 'hit') => { g.toast = { text, kind, until: performance.now() + TOAST_MS, id: nextId++ }; };
    const mark = (key, kind, now, ms = MARK_MS) => { g.marks[key] = { kind, until: now + ms, id: nextId++ }; };

    // A ball comes at you from `from` (a friend's throw the server passed on, or a practice robot's)
    const launch = ({ throwId, fromKey, fromName, power, practice }, now) => {
        const from = g.row.find((r) => r.key === fromKey) || g.row.find((r) => r.name === fromName);
        const x0 = from ? from.x : g.width / 2;
        const y0 = from ? from.y + from.size / 2 : ROW_TOP + ROW_MAX / 2;
        g.incoming.push({ id: nextId++, throwId, fromName, practice, x0, y0, aimX: g.x ?? g.width / 2, time: flightTime(power) * (practice ? 1.15 : 1), born: now });
        if (from) g.windups[from.key] = now + 450;
    };

    // A ball reached your line: it hit you, or you got out of the way
    const settle = (b, hit, now, at) => {
        b.done = true;
        b.hit = hit;
        b.doneAt = now;
        if (hit) {
            b.ix = at.x;
            b.iy = at.y;
            b.vx = (at.x < g.x ? -1 : 1) * 110;
            g.hitUntil = now + 500;
            toast(`💥 ${b.fromName} got you!`);
            buzz([30, 40, 30]);
        } else {
            g.puffs.push({ id: nextId++, x: g.x, born: now });
        }
        if (!b.practice) socket.emit('dodge_result', { roomCode, throwId: b.throwId, hit });
    };

    useEffect(() => {
        let frame;
        let last = performance.now();
        const tick = (now) => {
            const width = courtRef.current?.clientWidth || 300;
            const dt = Math.min(0.05, (now - last) / 1000);
            last = now;
            g.width = width;
            if (g.x === null) g.x = width / 2;
            if (g.keys) g.x += g.keys * KEY_SPEED * dt;
            g.x = Math.max(ME / 2 + 4, Math.min(width - ME / 2 - 4, g.x));

            // Practice: the robots throw at you now and then
            if (g.row[0]?.robot) {
                if (!g.nextRobot) g.nextRobot = now + 1500;
                if (now >= g.nextRobot) {
                    const robot = g.row[Math.floor(Math.random() * g.row.length)];
                    launch({ fromKey: robot.key, fromName: robot.name, power: 0, practice: true }, now);
                    g.nextRobot = now + robotGap();
                }
            } else {
                g.nextRobot = 0;
            }

            // Balls coming at you
            g.incoming.forEach((b) => {
                if (b.done) return;
                const at = incomingAt(b, now);
                if (Math.hypot(at.x - g.x, at.y - ME_Y) < HIT_RADIUS) settle(b, true, now, at);
                else if (at.y > ME_Y + ME / 2 + BALL / 2) settle(b, false, now, at);
            });
            g.incoming = g.incoming.filter((b) => !b.done || now - b.doneAt < 450);

            // Your throws at the robots: they dodge some
            g.outgoing.forEach((b) => {
                if (!b.robot || b.resolved || now - b.born < OUT_MS) return;
                b.resolved = true;
                const dodged = Math.random() < ROBOT_DODGES;
                mark(b.key, dodged ? 'dodged' : 'hit', now);
                if (!dodged) g.practice += 1;
            });
            g.outgoing = g.outgoing.filter((b) => now - b.born < OUT_MS + 60);
            g.puffs = g.puffs.filter((p) => now - p.born < 700);

            setFrame(now);
            frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [roomCode]);

    // What the server passes along: balls thrown at you, how your throws went, and a friend with their hands full
    useEffect(() => {
        const handleIncoming = ({ throwId, fromId, fromName, power } = {}) => {
            if (typeof throwId !== 'string') return;
            launch({ throwId, fromKey: fromId, fromName: fromName || 'Someone', power }, performance.now());
        };
        const handleOutcome = ({ targetId, name, hit } = {}) => {
            const now = performance.now();
            const key = g.row.find((r) => r.key === targetId || r.name === name)?.key || targetId;
            mark(key, hit ? 'hit' : 'dodged', now);
            toast(hit ? `🎯 You got ${name}!` : `💨 ${name} dodged it!`, hit ? 'good' : 'meh');
            if (hit) buzz(15);
        };
        const handleBusy = ({ targetId, name } = {}) => {
            const now = performance.now();
            g.readyAt = now;      // that one didn't count: throw again straight away
            mark(targetId, 'busy', now, 1100);
            toast(`✋ ${name} has their hands full! Try someone else.`, 'meh');
        };
        socket.on('dodge_incoming', handleIncoming);
        socket.on('dodge_outcome', handleOutcome);
        socket.on('dodge_busy', handleBusy);
        return () => {
            socket.off('dodge_incoming', handleIncoming);
            socket.off('dodge_outcome', handleOutcome);
            socket.off('dodge_busy', handleBusy);
        };
    }, [roomCode]);

    // The arrow keys work too, on a computer
    useEffect(() => {
        const down = (e) => {
            if (e.key === 'ArrowLeft') g.keys = -1;
            else if (e.key === 'ArrowRight') g.keys = 1;
            else return;
            g.hasDragged = true;
            e.preventDefault();
        };
        const up = (e) => {
            if ((e.key === 'ArrowLeft' && g.keys < 0) || (e.key === 'ArrowRight' && g.keys > 0)) g.keys = 0;
        };
        window.addEventListener('keydown', down);
        window.addEventListener('keyup', up);
        return () => {
            window.removeEventListener('keydown', down);
            window.removeEventListener('keyup', up);
        };
    }, []);

    // Tap a friend: throw at them
    const throwAt = (who) => {
        const now = performance.now();
        if (now < g.readyAt) return;
        g.readyAt = now + RELOAD_MS;
        g.outgoing.push({ id: nextId++, key: who.key, robot: !!who.robot, x0: g.x, y0: ME_Y - ME / 2, x1: who.x, y1: who.y, born: now });
        buzz(10);
        if (!who.robot) {
            socket.emit('dodge_throw', { roomCode, targetId: who.key });
            g.marks[who.key] = { kind: 'waiting', from: now + OUT_MS, until: now + 4000, id: nextId++ };
        }
    };

    // Drag anywhere on the court: your avatar slides with your finger
    const startDrag = (e) => {
        if (g.dragId !== null) return;
        g.dragId = e.pointerId;
        g.dragX = e.clientX;
        g.hasDragged = true;
        try { e.currentTarget.setPointerCapture?.(e.pointerId); } catch { /* the finger's already gone */ }
    };
    const drag = (e) => {
        if (e.pointerId !== g.dragId) return;
        g.x += e.clientX - g.dragX;
        g.dragX = e.clientX;
    };
    const endDrag = (e) => { if (e.pointerId === g.dragId) g.dragId = null; };

    const now = performance.now();
    const isReady = now >= g.readyAt;
    const myHits = isPractice ? g.practice : scores[me?.name]?.hits || 0;
    const showToast = g.toast && now < g.toast.until;

    return (
        <div className="aa-card">
            <div className="aa-header">
                <span className="aa-title">🏐 Dodgeball</span>
                <span className="aa-score">{myHits} {myHits === 1 ? 'hit' : 'hits'}</span>
            </div>

            <div
                className="db-court"
                ref={courtRef}
                onPointerDown={startDrag}
                onPointerMove={drag}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                onContextMenu={(e) => e.preventDefault()}
            >
                {row.map((who) => {
                    const m = g.marks[who.key];
                    const kind = m && now < m.until && now >= (m.from || 0) ? m.kind : null;
                    const isWindup = (g.windups[who.key] || 0) > now;
                    return (
                        <button
                            key={who.key}
                            type="button"
                            className={`db-friend ${kind ? `is-${kind}` : ''} ${isWindup ? 'is-windup' : ''} ${isReady ? '' : 'is-reloading'}`}
                            style={{ left: who.x - who.tapWidth / 2, top: ROW_TOP, width: who.tapWidth }}
                            aria-label={`Throw at ${who.name}`}
                            onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); throwAt(who); }}
                        >
                            <span key={m?.id} className="db-friend-face" style={{ width: who.size, height: who.size }}>
                                {who.robot
                                    ? <span className="db-robot" style={{ fontSize: who.size * 0.82, lineHeight: `${who.size}px` }}>🤖</span>
                                    : <Face avatar={who.avatar} name={who.name} size={who.size} />}
                                {kind === 'hit' && <span className="db-badge">💥</span>}
                                {kind === 'dodged' && <span className="db-badge">💨</span>}
                                {kind === 'busy' && <span className="db-badge">✋</span>}
                                {kind === 'waiting' && <span className="db-badge is-waiting" />}
                            </span>
                            <span className="db-friend-name">{who.name}</span>
                        </button>
                    );
                })}

                {g.outgoing.map((b) => <div key={b.id} className="db-ball is-mine" style={ballStyle(outgoingAt(b, now))} />)}
                {g.incoming.map((b) => <div key={b.id} className="db-ball" style={ballStyle(incomingAt(b, now))} />)}

                {g.x !== null && (
                    <div className="db-me" style={{ transform: `translate(${g.x - ME / 2}px, ${ME_Y - ME / 2}px)` }}>
                        <div className={`db-me-body ${now < g.hitUntil ? 'is-hit' : ''}`}>
                            <Face avatar={me?.avatar} name={me?.name} size={ME} />
                            {isReady && <span className="db-held" />}
                        </div>
                    </div>
                )}
                {g.puffs.map((p) => <span key={p.id} className="db-puff" style={{ left: p.x + ME / 2 - 6, top: ME_Y - ME / 2 - 6 }}>💨</span>)}

                {showToast && <div key={g.toast.id} className={`db-toast is-${g.toast.kind}`}>{g.toast.text}</div>}
                {!g.hasDragged && <div className="db-hint">Drag anywhere to dodge. Tap someone at the top to throw!</div>}
                {g.hasDragged && isPractice && <div className="db-hint">Practice round! When friends join, they line up along the top.</div>}
            </div>

            {leaders.length > 0 && (
                <div className="aa-leaders">
                    {leaders.map((s, i) => (
                        <div key={s.name} className={`aa-leader ${s.name === me?.name ? 'is-me' : ''}`}>
                            <span>{['🥇', '🥈', '🥉'][i]}</span>
                            <Face avatar={s.avatar} name={s.name} size={24} />
                            <span className="aa-leader-name">{s.name}</span>
                            <strong>{s.hits}</strong>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

/** 🎬 After the final scores are read: the lobby game's results roll up the TV while the clowns put on their big finish, to
 *  our own circus band ("Human Cannonball", creditsSongs.js), which ends on its next bar line once both are done
 *  (the browser-made march stands in if it hasn't downloaded yet) */
export function DodgeballCredits({ dodge, onDone }) {
    const players = Object.values(dodge?.scores || {})
        .filter((s) => s.hits > 0 || s.dodges > 0 || s.timesHit > 0)
        .sort((a, b) => b.hits - a.hits || b.dodges - a.dodges || a.timesHit - b.timesHit);
    const hasPlayers = players.length > 0;

    const music = useRef(null);
    useEffect(() => {
        const song = startCreditsSong('circus');
        if (!song) return startCreditsMarch();
        music.current = song;
        // Gone (the credits finished, or Play Again): it fades, but lets its last hit land first
        return () => {
            song.stop();
            music.current = null;
        };
    }, []);

    // They finish when the credits have rolled and the clowns have taken their bow, whichever's last
    const [rollDone, setRollDone] = useState(false);
    const [finaleDone, setFinaleDone] = useState(false);
    useEffect(() => {
        if (!rollDone || !finaleDone) return;
        music.current?.finish();
        onDone?.();
    }, [rollDone, finaleDone]);

    const dodger = hasPlayers ? players.reduce((best, s) => (s.dodges > best.dodges ? s : best), players[0]) : null;
    return (
        <div className="tp-credits tp-chase-circus" aria-live="polite">
            <div className="tp-chase-floor" />
            <div className="tp-credits-roll" style={{ animationDuration: `${16 + players.length * 2}s` }} onAnimationEnd={() => setRollDone(true)}>
                {hasPlayers && (
                    <>
                        <div className="tp-credits-kicker">And in the lobby...</div>
                        <h2>🏐 Dodgeball</h2>
                        {/* Everyone tied on the most hits gets the title */}
                        {players[0].hits > 0 && <div className="tp-credits-best">Best arm: <strong>{players.filter((s) => s.hits === players[0].hits).map((s) => s.name).join(' & ')}</strong></div>}
                        {dodger.dodges > 0 && <div className="tp-credits-sub">Slipperiest: {dodger.name}, {dodger.dodges} {dodger.dodges === 1 ? 'dodge' : 'dodges'}</div>}
                        <div className="tp-credits-heading">Final scores</div>
                        {players.map((s) => (
                            <div key={s.name} className="tp-credits-line">
                                <Avatar id={s.avatar} name={s.name} size={44} />
                                <span className="tp-credits-name">{s.name}</span>
                                <span className="tp-credits-role">
                                    {s.hits} {s.hits === 1 ? 'hit' : 'hits'}{s.dodges ? ` · dodged ${s.dodges}` : ''}{s.timesHit ? ` · got hit ${s.timesHit}` : ''}
                                </span>
                            </div>
                        ))}
                    </>
                )}
                <div className="tp-credits-heading">Featuring</div>
                <div className="tp-credits-line"><span className="tp-credits-name">Oopsy</span><span className="tp-credits-role">as the Clown</span></div>
                <div className="tp-credits-line"><span className="tp-credits-name">Daisy</span><span className="tp-credits-role">as the Other Clown</span></div>
                <div className="tp-credits-line"><span className="tp-credits-name">The Ringmaster</span><span className="tp-credits-role">as the Only Grown-Up</span></div>
                <div className="tp-credits-line"><span className="tp-credits-name">The Lion</span><span className="tp-credits-role">as a Big Softie</span></div>
                <div className="tp-credits-end">Thanks for playing!</div>
            </div>
            <div className="cc-round-scene"><CircusFinale onDone={() => setFinaleDone(true)} /></div>
        </div>
    );
}
