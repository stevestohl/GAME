import React, { memo, useEffect, useRef, useState } from 'react';
import { Avatar } from '../../avatars.jsx';
import '../../styles/copycat.css';

// 🎲 Copycat: Dice Cast's lobby game on the players' phones (the server side is sockets/copycatGame.js).
// Four dice to tap. Make a pattern of three taps and send it to a friend; they watch it, copy it, add one more tap
// and send it on. Copy a chain right and you score a point for every tap in it; one wrong tap and it breaks.
// The server holds the chains, so everyone agrees who has which. Until someone else joins, two robots play with
// you, and that practice round runs on this phone alone.

const START_LENGTH = 3;
const INBOX_MAX = 3;
const PAD_COLORS = ['red', 'blue', 'green', 'gold'];
const PIPS = { 1: ['c'], 2: ['tl', 'br'], 3: ['tl', 'c', 'br'], 4: ['tl', 'tr', 'bl', 'br'] };
const WATCH_DELAY_MS = 750;     // a moment to look up before the pattern plays
const TAP_FLASH_MS = 200;
const FLASH_MS = 1500;
const TOAST_MS = 2000;
const FRIEND_MAX = 40;
const FRIEND_MIN = 26;
const ROBOTS = [{ id: 'robot-1', name: 'Robo', robot: true }, { id: 'robot-2', name: 'Bolt', robot: true }];
// Practice: robots think a little longer for a longer chain, and slip up more often
const robotThinkMs = (n) => 1300 + n * 380;
const robotGetsIt = (n) => Math.random() < Math.max(0.3, 1 - 0.06 * (n - START_LENGTH));
const ROBOT_SENDS_YOU = 0.75;

// The pattern plays a little faster as the chain gets longer
const stepMs = (n) => Math.max(340, 650 - n * 12);
const buzz = (pattern) => { if (navigator.vibrate) navigator.vibrate(pattern); };
const randomPad = () => Math.floor(Math.random() * 4);

const Face = memo(({ avatar, name, size }) => <Avatar id={avatar} name={name} size={size} />);

let nextId = 1;

export default function Copycat({ socket, roomCode, room }) {
    const players = Object.values(room.players).filter((p) => !p.isCaster && p.isConnected !== false);
    const me = room.players[socket.id];
    const myId = socket.id;
    const copycat = room.copycat || {};
    const scores = copycat.scores || {};
    const leaders = Object.values(scores).filter((s) => s.points > 0).sort((a, b) => b.points - a.points).slice(0, 3);

    const friends = players
        .filter((p) => p.id !== myId)
        .sort((a, b) => (a.joinOrder ?? 0) - (b.joinOrder ?? 0))
        .map((p) => ({ id: p.id, name: p.name, avatar: p.avatar }));
    const isPractice = friends.length === 0;

    const [, setFrame] = useState(0);

    // The game lives in here, not in React state
    const g = useRef({
        // What this phone is doing with the chain in front of it
        chainKey: null,       // which chain (and which stage of it) `local` is about
        watchFrom: 0,         // when the pattern starts playing
        taps: [],             // your copy so far, or the pattern you're making
        added: null,          // the tap you added to a copied chain
        busy: false,          // waiting on the server
        lit: null,            // a die you just tapped: { pad, until }
        flash: null,          // "+5!" or "Broke!": { text, kind, until }
        toast: null,
        seenNews: undefined,  // the last chain-broke news shown (set when the game first draws)
        queueSize: 0,
        // practice
        p: { queue: [], robots: [], points: 0, chainId: 0 },
    }).current;
    g.isPractice = isPractice;

    const toast = (text, kind = 'meh') => { g.toast = { text, kind, until: performance.now() + TOAST_MS, id: nextId++ }; };
    const flash = (text, kind) => { g.flash = { text, kind, until: performance.now() + FLASH_MS }; };

    // 🤖 The practice round: the robots copy what you send them and send it back (or to each other)
    const robotTake = (steps, robot, now) => g.p.robots.push({ steps, robot, doneAt: now + robotThinkMs(steps.length) });
    const practiceTick = (now) => {
        const p = g.p;
        const passed = [];   // chains one robot hands the other: added once the list's been gone through
        p.robots = p.robots.filter((hold) => {
            if (now < hold.doneAt) return true;
            if (!robotGetsIt(hold.steps.length)) {
                toast(`💥 ${hold.robot.name} broke the chain at ${hold.steps.length}!`, 'good');
                return false;
            }
            const steps = [...hold.steps, randomPad()];
            const other = ROBOTS.find((r) => r.id !== hold.robot.id);
            if (Math.random() < ROBOT_SENDS_YOU) {
                p.chainId += 1;
                p.queue.push({ id: p.chainId, steps, fromName: hold.robot.name, status: 'watch' });
            } else {
                passed.push({ steps, robot: other, doneAt: now + robotThinkMs(steps.length) });
            }
            return false;
        });
        p.robots.push(...passed);
    };

    // The same three moves, to the server or to the practice robots
    const api = {
        start: (steps, toId, done) => {
            if (g.isPractice) {
                robotTake(steps, ROBOTS.find((r) => r.id === toId), performance.now());
                return done({ ok: true });
            }
            return socket.emit('copycat_start', { roomCode, steps, toId }, done);
        },
        copy: (chain, taps, done) => {
            if (g.isPractice) {
                const wrong = taps.some((t, i) => t !== chain.steps[i]);
                if (wrong) {
                    g.p.queue = g.p.queue.filter((c) => c.id !== chain.id);
                    return done({ ok: false, broken: true });
                }
                g.p.points += chain.steps.length;
                chain.status = 'add';
                return done({ ok: true, points: chain.steps.length });
            }
            return socket.emit('copycat_copy', { roomCode, chainId: chain.id, taps }, done);
        },
        send: (chain, step, toId, done) => {
            if (g.isPractice) {
                g.p.queue = g.p.queue.filter((c) => c.id !== chain.id);
                robotTake([...chain.steps, step], ROBOTS.find((r) => r.id === toId), performance.now());
                return done({ ok: true });
            }
            return socket.emit('copycat_send', { roomCode, chainId: chain.id, step, toId }, done);
        },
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

    // ---------- Where things stand ----------
    const chains = isPractice ? [] : copycat.chains || [];
    const myQueue = isPractice
        ? g.p.queue
        : chains.filter((c) => c.holderId === myId).sort((a, b) => a.queuedAt - b.queuedAt || a.id - b.id);
    const front = myQueue[0] || null;
    const people = isPractice ? ROBOTS : friends;
    const waitingFor = (id) => (isPractice ? g.p.robots.filter((h) => h.robot.id === id).length : chains.filter((c) => c.holderId === id).length);

    // A new chain, or the same chain at a new stage: start this phone's part of it afresh
    const now = performance.now();
    const chainKey = front ? `${isPractice ? 'p' : 's'}-${front.id}-${front.status}` : 'make';
    if (chainKey !== g.chainKey) {
        const isNewChain = front && !g.chainKey?.startsWith(`${isPractice ? 'p' : 's'}-${front.id}-`);
        g.chainKey = chainKey;
        g.taps = [];
        g.added = null;
        g.busy = false;
        if (front?.status === 'watch') g.watchFrom = now + WATCH_DELAY_MS;
        if (isNewChain && front.status === 'watch') buzz(20);
    }

    // Something new for you, and chains breaking elsewhere
    useEffect(() => {
        if (myQueue.length > g.queueSize && myQueue.length > 1) {
            const last = myQueue[myQueue.length - 1];
            toast(`📨 ${last.fromName} sent you a chain of ${last.steps.length}. It’s next!`);
        }
        g.queueSize = myQueue.length;
    });
    const news = isPractice ? null : copycat.news;
    useEffect(() => {
        if (g.seenNews === undefined) {
            g.seenNews = news?.id ?? 0;   // anything already there is old news
            return;
        }
        if (!news || g.seenNews === news.id) return;
        g.seenNews = news.id;
        if (news.name === me?.name) return;   // your own: you saw it happen
        toast(news.kind === 'broke' ? `💥 ${news.name} broke a chain of ${news.length}!` : `⌛ A chain of ${news.length} fizzled out on ${news.name}.`, 'good');
    }, [news?.id]);

    // What this phone's doing: watch the pattern, copy it, add a tap, pick a friend, or make a new one
    let phase;
    let litPad = null;
    if (front?.status === 'watch') {
        const n = front.steps.length;
        const into = now - g.watchFrom;
        if (into < n * stepMs(n)) {
            phase = 'watch';
            const k = Math.floor(into / stepMs(n));
            if (into >= 0 && into - k * stepMs(n) < stepMs(n) * 0.62) litPad = front.steps[k];
        } else {
            phase = 'copy';
        }
    } else if (front?.status === 'add') {
        phase = g.added === null ? 'add' : 'send';
    } else {
        phase = g.taps.length < START_LENGTH ? 'make' : 'send';
    }
    if (g.lit && now < g.lit.until) litPad = g.lit.pad;

    // ---------- Taps ----------
    const tapPad = (pad) => {
        if (g.busy || phase === 'watch') return;
        g.lit = { pad, until: performance.now() + TAP_FLASH_MS };
        buzz(8);
        if (phase === 'copy') {
            const chain = front;
            const taps = [...g.taps, pad];
            const wrong = pad !== chain.steps[taps.length - 1];
            g.taps = taps;
            if (!wrong && taps.length < chain.steps.length) return;
            g.busy = true;
            // Right or wrong, this phone stays busy until the chain moves on (the room update resets it)
            api.copy(chain, taps, (answer = {}) => {
                if (answer.ok) {
                    flash(`+${answer.points} 🎉 Now add one more!`, 'good');
                    buzz([15, 30, 15]);
                } else if (answer.broken) {
                    flash(`💥 Wrong! The chain broke at ${chain.steps.length}.`, 'bad');
                    buzz([80, 40, 80]);
                } else {
                    g.busy = false;
                    g.taps = [];
                    toast('Hmm, that didn’t go through. Try again!');
                }
            });
            return;
        }
        if (phase === 'add' || (phase === 'send' && front)) {
            g.added = pad;   // tap another die to change your mind
            return;
        }
        if (phase === 'make') g.taps = [...g.taps, pad];
    };

    const sendTo = (friend) => {
        if (phase !== 'send' || g.busy || waitingFor(friend.id) >= INBOX_MAX) return;
        g.busy = true;
        const done = (answer = {}) => {
            if (answer.ok) {
                flash(`✈️ Sent to ${friend.name}!`, 'good');
                buzz(12);
                if (front) return;   // busy until the chain leaves your queue
                g.taps = [];
            }
            g.busy = false;
            if (answer.ok) return;
            if (answer.reason === 'full') {
                toast(`${friend.name} has too many waiting. Pick someone else!`);
            } else if (answer.reason === 'busy') {
                toast('One’s on its way to you: copy it first!');
                g.taps = [];
            }
        };
        if (front) api.send(front, g.added, friend.id, done);
        else api.start(g.taps, friend.id, done);
    };

    // ---------- Drawing it ----------
    const myPoints = isPractice ? g.p.points : scores[me?.name]?.points || 0;
    const showFlash = g.flash && now < g.flash.until;
    const showToast = g.toast && now < g.toast.until;
    const faceSize = Math.round(Math.max(FRIEND_MIN, Math.min(FRIEND_MAX, 300 / Math.max(1, people.length) - 12)));

    let status;
    if (phase === 'watch') status = <>👀 <strong>{front.fromName}</strong> sent you {front.steps.length} taps. Watch!</>;
    else if (phase === 'copy') status = <>Your turn: copy it! <span className="cc-count">{g.taps.length}/{front.steps.length}</span></>;
    else if (phase === 'add') status = <>Now add <strong>one more</strong> tap to the end</>;
    else if (phase === 'send' && front) status = <>Who gets it? <strong>Tap a friend</strong></>;
    else if (phase === 'send') {
        status = (
            <><strong>Tap a friend</strong> to send it
                <button type="button" className="cc-redo" onClick={() => { if (!g.busy) g.taps = []; }}>↺ Redo</button>
            </>
        );
    }
    else status = <>Make a pattern: tap <strong>3 dice</strong> <span className="cc-count">{g.taps.length}/{START_LENGTH}</span></>;

    // The dots under the status: how far through the copy (or the pattern you're making) you are
    let dots = null;
    if (phase === 'copy') dots = front.steps.map((_, i) => (i < g.taps.length ? 'is-done' : ''));
    else if (phase === 'make') dots = Array.from({ length: START_LENGTH }, (_, i) => (i < g.taps.length ? 'is-done' : ''));
    else if (phase === 'send' && front) dots = [...front.steps.map(() => 'is-done'), 'is-new'];
    else if (phase === 'send') dots = g.taps.map(() => 'is-done');

    return (
        <div className="aa-card">
            <div className="aa-header">
                <span className="aa-title">🎲 Copycat</span>
                <span className="aa-score">{myPoints} {myPoints === 1 ? 'point' : 'points'}</span>
            </div>

            <div className={`cc-stage is-${phase}`} onContextMenu={(e) => e.preventDefault()}>
                <div className="cc-status">{status}</div>
                <div className="cc-dots">{(dots || []).map((d, i) => <span key={i} className={`cc-dot ${d}`} />)}</div>

                <div className="cc-pads">
                    {PAD_COLORS.map((color, pad) => {
                        const canTap = !g.busy && phase !== 'watch' && !(phase === 'send' && !front);
                        const isChosen = front?.status === 'add' && g.added === pad;
                        return (
                            <button
                                key={color}
                                type="button"
                                className={`cc-pad is-${color} ${litPad === pad ? 'is-lit' : ''} ${isChosen ? 'is-chosen' : ''}`}
                                disabled={!canTap}
                                aria-label={`Die ${pad + 1}`}
                                onPointerDown={(e) => { e.preventDefault(); if (canTap) tapPad(pad); }}
                            >
                                {PIPS[pad + 1].map((spot) => <span key={spot} className={`cc-pip is-${spot}`} />)}
                            </button>
                        );
                    })}
                </div>

                <div className="cc-friends">
                    {people.map((f) => {
                        const waiting = waitingFor(f.id);
                        const isFull = waiting >= INBOX_MAX;
                        const canSend = phase === 'send' && !g.busy && !isFull;
                        return (
                            <button
                                key={f.id}
                                type="button"
                                className={`cc-friend ${canSend ? 'can-tap' : ''} ${isFull ? 'is-full' : ''}`}
                                style={{ width: faceSize + 14 }}
                                disabled={!canSend}
                                aria-label={canSend ? `Send it to ${f.name}` : f.name}
                                onPointerDown={(e) => { e.preventDefault(); if (canSend) sendTo(f); }}
                            >
                                <span className="cc-face" style={{ width: faceSize, height: faceSize }}>
                                    {f.robot
                                        ? <span className="cc-robot" style={{ fontSize: faceSize * 0.82, lineHeight: `${faceSize}px` }}>🤖</span>
                                        : <Face avatar={f.avatar} name={f.name} size={faceSize} />}
                                    {waiting > 0 && <span className="cc-waiting" title={`${waiting} waiting`}>{waiting}</span>}
                                </span>
                                <span className="cc-name">{f.name}</span>
                            </button>
                        );
                    })}
                </div>

                {showFlash && <div key={g.flash.until} className={`cc-flash is-${g.flash.kind}`}>{g.flash.text}</div>}
                {!showFlash && showToast && <div key={g.toast.id} className={`cc-toast is-${g.toast.kind}`}>{g.toast.text}</div>}
                {!showFlash && !showToast && isPractice && phase === 'make' && !g.taps.length && (
                    <div className="cc-toast is-hint">Practice with the robots! Copy a chain right: a point per tap.</div>
                )}
                {myQueue.length > 1 && <div className="cc-queue">+{myQueue.length - 1} more waiting</div>}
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
