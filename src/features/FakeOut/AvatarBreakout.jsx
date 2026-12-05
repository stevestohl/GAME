import React, { memo, useEffect, useRef, useState } from 'react';
import { Avatar } from '../../avatars.jsx';
import '../../styles/breakout.css';

// 🧱 Avatar Breakout: Fake Out's lobby game on the players' phones (the server side is sockets/breakoutGame.js).
// Bounce the ball off your paddle to break the wall at the top. Until someone else joins, the blocks are plain;
// as friends join, the blocks turn into their faces, and breaking one tells them about it.
// The ball and the wall are local to this phone, so the paddle never lags; only whose block broke goes to the server.

const STAGE_HEIGHT = 340;       // px, as in .bo-stage
const COLS = 6;
const ROWS = 4;
const GAP = 4;
const WALL_TOP = 30;
const BRICK_HEIGHT = 32;
const PADDLE_WIDTH = 86;
const PADDLE_Y = STAGE_HEIGHT - 42;   // the paddle's top edge, where the ball bounces
const ME = 26;                  // your avatar, holding the paddle up
const BALL_R = 7;
const START_SPEED = 290;        // px a second
const SPEED_PER_WALL = 25;      // each new wall is a little quicker
const MAX_SPEED = 470;
const MAX_ANGLE = 1.05;         // radians from straight up, off the very end of the paddle (about 60°)
const STEP_PX = 4;              // the ball moves this far at most between checks, so it can't skip through a block
const MISS_MS = 900;
const NEW_WALL_MS = 800;
const AUTO_LAUNCH_MS = 1100;    // after a miss or a new wall, the ball goes by itself if nobody taps
const KEY_SPEED = 460;          // px a second with the arrow keys
const TOAST_MS = 1500;
const ROW_COLORS = ['#ff4f9a', '#ff9f3d', '#ffd23f', '#3ddc84'];

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const buzz = (pattern) => { if (navigator.vibrate) navigator.vibrate(pattern); };

const Face = memo(({ avatar, name, size }) => <Avatar id={avatar} name={name} size={size} />);

let nextId = 1;

const newWall = () => Array.from({ length: COLS * ROWS }, (_, i) => ({ i, col: i % COLS, row: Math.floor(i / COLS), alive: true }));

/** Where block `b` sits on a stage `width` wide */
const brickRect = (b, width) => {
    const w = (width - GAP * (COLS + 1)) / COLS;
    return { x: GAP + b.col * (w + GAP), y: WALL_TOP + b.row * (BRICK_HEIGHT + GAP), w, h: BRICK_HEIGHT };
};

export default function AvatarBreakout({ socket, roomCode, room }) {
    const players = Object.values(room.players).filter((p) => !p.isCaster && p.isConnected !== false);
    const me = room.players[socket.id];
    const scores = room.breakout?.scores || {};
    const leaders = Object.values(scores).filter((s) => s.broken > 0).sort((a, b) => b.broken - a.broken).slice(0, 3);

    const friends = players
        .filter((p) => p.id !== socket.id)
        .sort((a, b) => (a.joinOrder ?? 0) - (b.joinOrder ?? 0))
        .map((p) => ({ id: p.id, name: p.name, avatar: p.avatar }));
    const isPractice = friends.length === 0;

    const stageRef = useRef(null);
    const [, setFrame] = useState(0);

    // The game lives in here, not in React state: it changes 60 times a second
    const g = useRef({
        width: 300, x: null, dragId: null, dragX: 0, keys: 0, hasTouched: false,
        ball: null, stuck: true, autoLaunchAt: 0, missUntil: 0, wallAt: 0, walls: 0, practice: 0,
        bricks: newWall(), shards: [], toast: null, friends: [],
    }).current;
    g.friends = friends;

    // Whose face block `b` wears right now (nobody's in practice). The faces move round each time the wall's rebuilt.
    const ownerOf = (b) => (g.friends.length ? g.friends[(b.i + b.row + g.walls) % g.friends.length] : null);

    const toast = (text, kind = 'hit') => { g.toast = { text, kind, until: performance.now() + TOAST_MS, id: nextId++ }; };
    const speed = () => Math.min(MAX_SPEED, START_SPEED + g.walls * SPEED_PER_WALL);

    // The ball back on the paddle
    const serve = (autoAt = 0) => {
        g.stuck = true;
        g.autoLaunchAt = autoAt;
        g.ball = { x: g.x, y: PADDLE_Y - BALL_R - 1, vx: 0, vy: 0 };
    };

    const launch = () => {
        if (!g.stuck || g.missUntil || g.wallAt || !g.ball) return;
        g.stuck = false;
        g.autoLaunchAt = 0;
        const angle = (Math.random() - 0.5) * 0.8;
        g.ball.vx = speed() * Math.sin(angle);
        g.ball.vy = -speed() * Math.cos(angle);
    };

    const breakBrick = (b, now, width) => {
        b.alive = false;
        const owner = ownerOf(b);
        g.shards.push({ id: nextId++, ...brickRect(b, width), row: b.row, owner, born: now });
        if (owner) socket.emit('breakout_break', { roomCode, targetId: owner.id });
        else g.practice += 1;
        buzz(8);
        if (!g.bricks.some((x) => x.alive)) {
            g.wallAt = now + NEW_WALL_MS;
            toast('🧱 Wall cleared! Here comes another.', 'good');
        }
    };

    // The ball's trip since the last frame, in small steps
    const moveBall = (dt, now, width) => {
        const b = g.ball;
        if (g.stuck) {
            b.x = g.x;
            b.y = PADDLE_Y - BALL_R - 1;
            return;
        }
        const steps = Math.max(1, Math.ceil((Math.hypot(b.vx, b.vy) * dt) / STEP_PX));
        const sdt = dt / steps;
        for (let s = 0; s < steps; s++) {
            const px = b.x;
            const py = b.y;
            b.x += b.vx * sdt;
            b.y += b.vy * sdt;

            // The side walls and the ceiling
            if (b.x < BALL_R) { b.x = BALL_R; b.vx = Math.abs(b.vx); }
            else if (b.x > width - BALL_R) { b.x = width - BALL_R; b.vx = -Math.abs(b.vx); }
            if (b.y < BALL_R) { b.y = BALL_R; b.vy = Math.abs(b.vy); }

            // The paddle: where the ball lands on it decides where it goes
            if (b.vy > 0 && b.y + BALL_R >= PADDLE_Y && py + BALL_R <= PADDLE_Y + 3 && Math.abs(b.x - g.x) <= PADDLE_WIDTH / 2 + BALL_R) {
                const angle = clamp((b.x - g.x) / (PADDLE_WIDTH / 2), -1, 1) * MAX_ANGLE;
                b.vx = speed() * Math.sin(angle);
                b.vy = -speed() * Math.cos(angle);
                b.y = PADDLE_Y - BALL_R;
            }

            // A block: the ball bounces off the side it came at
            const hit = g.bricks.find((br) => {
                if (!br.alive) return false;
                const r = brickRect(br, width);
                const cx = clamp(b.x, r.x, r.x + r.w);
                const cy = clamp(b.y, r.y, r.y + r.h);
                return (b.x - cx) ** 2 + (b.y - cy) ** 2 < BALL_R * BALL_R;
            });
            if (hit) {
                const r = brickRect(hit, width);
                if (px < r.x || px > r.x + r.w) b.vx = -b.vx;
                else b.vy = -b.vy;
                b.x = px;
                b.y = py;
                breakBrick(hit, now, width);
                if (g.wallAt) return;
            }

            // Missed it
            if (b.y - BALL_R > STAGE_HEIGHT) {
                g.missUntil = now + MISS_MS;
                toast('😬 Missed! Here it comes again.', 'meh');
                buzz(60);
                return;
            }
        }
    };

    useEffect(() => {
        let frame;
        let last = performance.now();
        const tick = (now) => {
            const width = stageRef.current?.clientWidth || 300;
            const dt = Math.min(0.033, (now - last) / 1000);
            last = now;
            g.width = width;
            if (g.x === null) {
                g.x = width / 2;
                serve();
            }
            if (g.keys) g.x += g.keys * KEY_SPEED * dt;
            g.x = clamp(g.x, PADDLE_WIDTH / 2, width - PADDLE_WIDTH / 2);

            if (g.missUntil && now >= g.missUntil) {
                g.missUntil = 0;
                serve(now + AUTO_LAUNCH_MS);
            }
            if (g.wallAt && now >= g.wallAt) {
                g.wallAt = 0;
                g.walls += 1;
                g.bricks = newWall();
                serve(now + AUTO_LAUNCH_MS);
            }
            if (g.stuck && g.autoLaunchAt && now >= g.autoLaunchAt) launch();
            if (!g.missUntil && !g.wallAt) moveBall(dt, now, width);
            g.shards = g.shards.filter((s) => now - s.born < 450);

            setFrame(now);
            frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [roomCode]);

    // Someone broke a block with your face on it, on their screen
    useEffect(() => {
        const handleGotcha = ({ name } = {}) => toast(`💥 ${name || 'Someone'} broke your block!`);
        socket.on('breakout_gotcha', handleGotcha);
        return () => socket.off('breakout_gotcha', handleGotcha);
    }, []);

    // On a computer: the arrow keys move the paddle, and the space bar or the up arrow launches the ball
    useEffect(() => {
        const down = (e) => {
            if (e.key === 'ArrowLeft') g.keys = -1;
            else if (e.key === 'ArrowRight') g.keys = 1;
            else if (e.key === ' ' || e.key === 'ArrowUp') launch();
            else return;
            g.hasTouched = true;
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

    // Touch anywhere: that launches the ball, and dragging slides the paddle with your finger
    const startDrag = (e) => {
        g.hasTouched = true;
        launch();
        if (g.dragId !== null) return;
        g.dragId = e.pointerId;
        g.dragX = e.clientX;
        try { e.currentTarget.setPointerCapture?.(e.pointerId); } catch { /* the finger's already gone */ }
    };
    const drag = (e) => {
        if (e.pointerId !== g.dragId) return;
        g.x += e.clientX - g.dragX;
        g.dragX = e.clientX;
    };
    const endDrag = (e) => { if (e.pointerId === g.dragId) g.dragId = null; };

    const now = performance.now();
    const { width } = g;
    const faceSize = Math.round(Math.min(BRICK_HEIGHT - 6, (width - GAP * (COLS + 1)) / COLS - 10));
    const myBroken = isPractice ? g.practice : scores[me?.name]?.broken || 0;
    const showToast = g.toast && now < g.toast.until;

    return (
        <div className="aa-card">
            <div className="aa-header">
                <span className="aa-title">🧱 Avatar Breakout</span>
                <span className="aa-score">{myBroken} {myBroken === 1 ? 'block' : 'blocks'}</span>
            </div>

            <div
                className="bo-stage"
                ref={stageRef}
                onPointerDown={startDrag}
                onPointerMove={drag}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                onContextMenu={(e) => e.preventDefault()}
            >
                {g.bricks.map((b) => {
                    if (!b.alive) return null;
                    const r = brickRect(b, width);
                    const owner = ownerOf(b);
                    return (
                        <div
                            key={`${g.walls}-${b.i}`}
                            className={`bo-brick ${owner ? 'has-face' : ''}`}
                            style={{ left: r.x, top: r.y, width: r.w, height: r.h, '--bo-color': ROW_COLORS[b.row] }}
                        >
                            {owner && <Face avatar={owner.avatar} name={owner.name} size={faceSize} />}
                        </div>
                    );
                })}
                {g.shards.map((s) => (
                    <div key={s.id} className="bo-brick bo-shard" style={{ left: s.x, top: s.y, width: s.w, height: s.h, '--bo-color': ROW_COLORS[s.row] }}>
                        {s.owner && <Face avatar={s.owner.avatar} name={s.owner.name} size={faceSize} />}
                    </div>
                ))}

                {g.ball && !g.missUntil && (
                    <div className="bo-ball" style={{ transform: `translate(${g.ball.x - BALL_R}px, ${g.ball.y - BALL_R}px)` }} />
                )}
                {g.x !== null && (
                    <div className="bo-paddle" style={{ width: PADDLE_WIDTH, transform: `translate(${g.x - PADDLE_WIDTH / 2}px, ${PADDLE_Y}px)` }}>
                        <span className="bo-rider"><Face avatar={me?.avatar} name={me?.name} size={ME} /></span>
                    </div>
                )}

                {showToast && <div key={g.toast.id} className={`bo-toast is-${g.toast.kind}`}>{g.toast.text}</div>}
                {!g.hasTouched && <div className="bo-hint">Drag to move your paddle. Tap to launch the ball!</div>}
                {g.hasTouched && isPractice && g.walls === 0 && <div className="bo-hint">Practice round! When friends join, the blocks turn into their faces.</div>}
            </div>

            {leaders.length > 0 && (
                <div className="aa-leaders">
                    {leaders.map((s, i) => (
                        <div key={s.name} className={`aa-leader ${s.name === me?.name ? 'is-me' : ''}`}>
                            <span>{['🥇', '🥈', '🥉'][i]}</span>
                            <Face avatar={s.avatar} name={s.name} size={24} />
                            <span className="aa-leader-name">{s.name}</span>
                            <strong>{s.broken}</strong>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
