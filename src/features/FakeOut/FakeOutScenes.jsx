import React, { useEffect, useRef } from 'react';
import { makeDirector } from '../TriviaCast/QuizScenes.jsx';
import { OUTLINE, edge, fine, pen, useGradients, Down, Across } from '../TriviaCast/QuizCast.jsx';
import { AgentTall, AgentShort, TrenchKids, FallenStache, Dust, wear } from './FakeOutSpies.jsx';
import { playSpySound, startHelicopter, startSqueakyWheels } from './fakeOutSounds.js';

// 🕵️ The lobby's spies (FakeOutSpies.jsx: Agent Tall, Agent Short, and two kids in a trench coat) in the rest of the
// game. One component, <SpyScene scene="..."/>, draws them in a strip and runs one of these:
//   rules:   🚁 a helicopter drops them in on a rope while the rules are read (and flies off with Agent Short still
//            hanging on), round and round till the game starts
//   round:   under the question as each round starts, one of five bits with a "ROUND 3" sign: carried in, lowered on a
//            rope, floated down by parachute, caught in a searchlight, or a newspaper pile-up
//   reveal:  along the bottom of each answer at the reveal: on edge till the verdict, then the fake's busted (a
//            mustache flies off, the coat topples...) or the truth gets a cheer, and someone says the narrator's line
//   winner:  a round's top agent: the coat holds up a TOP AGENT sign, everyone hops, the flashbulbs go
//   cheer:   the game's winner, at the end: the same, with WINNER
//   finale:  the end credits' stage: the kids wheel a painted backdrop on with the agents hiding behind it, they pop
//            out, it falls flat on its face, they prop it back up and bow, and it's wheeled off again
// Like Trivia Cast's round scenes it's a fixed drawing (`width` × `height` units, the floor near the bottom) that
// scales to fit its box, and the cast walks on from the box's real edges. `sound`: this screen makes the noises.

const linear = (t) => t;
const easeIn = (t) => t * t;
const easeOut = (t) => 1 - (1 - t) ** 3;
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const hidden = { display: 'none' };
const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Each one's mouth (beside the face, facing right) and the top of the head, at full size from the feet; and where
// a hand holds a sign
const MOUTH = { tall: [13, -79], short: [16, -61], kids: [14, -123] };
const HEAD = { tall: -106, short: -94, kids: -159 };
const HAND = { tall: [21, -40], short: [24, -34], kids: [30, -58] };

const SCENE_SIZE = {
    rules: { width: 400, height: 150, floor: 146 },
    round: { width: 400, height: 100, floor: 96 },
    reveal: { width: 400, height: 100, floor: 96 },
    winner: { width: 400, height: 100, floor: 96 },
    cheer: { width: 400, height: 100, floor: 96 },
    laugh: { width: 400, height: 100, floor: 96 },
    finale: { width: 400, height: 190, floor: 184 },
};

/** How long a round's opening bit lasts (the phones fold the strip away after it) */
export const ROUND_SCENE_MS = 8000;

// ---------------------------------------------------------------------------------------------
// The props
// ---------------------------------------------------------------------------------------------

/** 🚁 The spy helicopter, nose to the left; (0, 0) is the middle of the cabin floor. The door's at (6, -2). */
function Helicopter({ elRef }) {
    const g = useGradients();
    return (
        <g ref={elRef} className="fo-heli" style={hidden}>
            <defs>
                <Down id={g.id('body')} stops={['#4a5a86', '#28324f', '#151b2e']} />
                <Down id={g.id('glass')} stops={['#c9ecff', '#6fb4dc']} />
            </defs>
            {/* The tail boom, the fin and its little rotor */}
            <path d="M 20 -16 L 80 -24 L 82 -17 L 22 -6 Z" fill="#2c3653" {...fine(1.4)} />
            <path d="M 74 -24 L 84 -41 L 89 -41 L 86 -18 Z" fill="#38456a" {...fine(1.3)} />
            <g transform="translate(86 -30)"><ellipse className="fo-heli-tail" rx={2.2} ry={11} fill="#d9dde6" opacity={0.75} /></g>
            {/* The cabin, a bubble window, the door and a mask on the side */}
            <path d="M -38 -12 Q -42 -34 -18 -38 L 14 -38 Q 28 -36 27 -16 Q 26 -2 8 0 L -26 0 Q -36 -2 -38 -12 Z" fill={g.url('body')} {...edge} />
            <path d="M -36 -14 Q -38 -31 -18 -34 L -6 -34 L -6 -12 Z" fill={g.url('glass')} {...fine(1.2)} />
            <path d="M -30 -27 Q -28 -31 -22 -32" {...pen('#fff', 1.6)} opacity={0.8} />
            <rect x={-1} y={-31} width={15} height={29} rx={2} fill="#1b2238" {...fine(1)} />
            <path d="M 14 -25 q 4 -3 8 0 q -4 3 -8 0 Z M 6 -25 q -4 -3 -8 0" fill="none" />
            <path d="M 15 -26 q 2.5 -3 5 0 q 2.5 -3 5 0 q -1 3 -5 2 q -4 1 -5 -2 Z" fill="#ffc23d" {...fine(0.6)} />
            {/* The skids */}
            <path d="M -24 0 L -27 9 M 12 0 L 14 9" {...pen(OUTLINE, 2.6)} />
            <path d="M -40 9 H 26 Q 30 9 30 6" {...pen(OUTLINE, 2.8)} />
            <path d="M -40 9 H 26 Q 30 9 30 6" {...pen('#7c87a8', 1.2)} />
            {/* The mast and the main rotor, a blur as it spins */}
            <rect x={-3} y={-45} width={6} height={8} fill="#141a2b" {...fine(0.8)} />
            <g transform="translate(0 -46)">
                <g className="fo-heli-rotor">
                    <ellipse rx={68} ry={2.6} fill="#141a2b" opacity={0.45} />
                    <path d="M -68 0 H 68" {...pen('#141a2b', 2)} />
                </g>
            </g>
        </g>
    );
}

/** A sign on a stick: (0, 0) is the bottom of the stick, where the hand is */
function Placard({ elRef, textRef }) {
    return (
        <g ref={elRef} style={hidden}>
            <rect x={-1.6} y={-62} width={3.2} height={64} rx={1} fill="#8a5a2b" {...fine(0.9)} />
            <rect x={-34} y={-90} width={68} height={30} rx={3} fill="#fffaf0" {...fine(1.8)} />
            <rect x={-30} y={-86} width={60} height={22} rx={2} fill="none" stroke="#c8102e" strokeWidth={1.2} />
            <text ref={textRef} x={0} y={-70} textAnchor="middle" fontSize={13} fontWeight={900} fill="#c8102e"
                fontFamily="system-ui, sans-serif" textLength={52} lengthAdjust="spacingAndGlyphs">ROUND 1</text>
        </g>
    );
}

/** A striped parachute: (0, 0) is where its strings meet, at the shoulders */
function Parachute({ elRef }) {
    return (
        <g ref={elRef} style={hidden}>
            <path d="M -44 -52 L -6 0 M 44 -52 L 6 0 M -15 -60 L -3 0 M 15 -60 L 3 0" {...pen('#e9e4d8', 0.9)} />
            <path d="M -48 -50 Q -46 -96 0 -98 Q 46 -96 48 -50 Q 36 -58 24 -52 Q 12 -60 0 -54 Q -12 -60 -24 -52 Q -36 -58 -48 -50 Z" fill="#ff4f5e" {...edge} />
            <path d="M -24 -52 Q -26 -88 0 -98 Q -10 -80 -12 -57 Z M 24 -52 Q 26 -88 0 -98 Q 10 -80 12 -57 Z" fill="#fff" opacity={0.92} />
            <path d="M -40 -64 Q -38 -86 -14 -94" {...pen('#fff', 1.6)} opacity={0.5} />
        </g>
    );
}

/** A searchlight beam from the top of the strip: (0, 0) is where it lands */
function Searchlight({ elRef }) {
    return (
        <g ref={elRef} style={hidden} className="fo-searchlight">
            <path d="M -8 -130 L 8 -130 L 40 0 L -40 0 Z" fill="rgba(255, 238, 160, 0.32)" />
            <ellipse cx={0} cy={0} rx={42} ry={6} fill="rgba(255, 238, 160, 0.45)" />
        </g>
    );
}

/**
 * 🎭 The finale's backdrop: a painted night-time city on a wooden flat, on wheels. (0, 0) is the floor at its middle;
 * it's 300 wide and 150 tall.
 */
function Backdrop({ elRef, wheelsRef }) {
    const g = useGradients();
    const windows = [];
    const buildings = [[-140, 62, 30], [-108, 92, 26], [-80, 52, 34], [-44, 108, 24], [-18, 70, 30], [14, 120, 26], [42, 60, 36], [80, 96, 28], [110, 74, 30]];
    buildings.forEach(([x, h, w]) => {
        for (let wy = 0; wy < h - 14; wy += 12) {
            for (let wx = 4; wx < w - 6; wx += 8) {
                if ((x * 7 + wy * 3 + wx * 11) % 5 > 1) windows.push([x + wx, -28 - h + 8 + wy]);
            }
        }
    });
    return (
        <g ref={elRef} style={hidden} className="fo-backdrop">
            <defs>
                <Down id={g.id('sky')} stops={['#0c1030', '#29204f', '#5a2f63']} />
                <Down id={g.id('wood')} stops={['#c8955a', '#8a5a2b']} />
                <Across id={g.id('city')} stops={['#151730', '#1f2142', '#151730']} />
            </defs>
            {/* The wooden frame and the painted canvas */}
            <rect x={-150} y={-158} width={300} height={140} rx={2} fill={g.url('wood')} {...edge} />
            <rect x={-144} y={-152} width={288} height={128} fill={g.url('sky')} />
            {/* Stars, the moon, a searchlight beam */}
            {[[-120, -140], [-90, -128], [-60, -146], [-20, -136], [30, -144], [70, -132], [100, -146], [128, -126], [-136, -118], [60, -120]].map(([x, y]) => (
                <circle key={`${x}${y}`} cx={x} cy={y} r={1.2} fill="#fffbe0" />
            ))}
            <circle cx={96} cy={-126} r={13} fill="#fff6c8" />
            <circle cx={101} cy={-129} r={11} fill="#29204f" opacity={0.35} />
            <path d="M -60 -28 L -112 -152 L -92 -152 Z" fill="rgba(255, 238, 160, 0.16)" />
            {/* The skyline, a lit window here and there, and the HQ's sign */}
            {buildings.map(([x, h, w]) => <rect key={x} x={x} y={-24 - h} width={w} height={h} fill={g.url('city')} stroke="#0a0b1c" strokeWidth={0.8} />)}
            {windows.map(([x, y]) => <rect key={`${x},${y}`} x={x} y={y} width={3.4} height={4.2} fill="#ffd96a" opacity={0.9} />)}
            <rect x={-48} y={-150} width={32} height={10} rx={1.5} fill="#ff4f5e" {...fine(0.8)} />
            <text x={-32} y={-142.6} textAnchor="middle" fontSize={6} fontWeight={900} fill="#fff" fontFamily="system-ui, sans-serif">TOP SECRET</text>
            <path d="M -32 -140 V -132" {...pen('#0a0b1c', 1)} />
            {/* It's only paint: a drip, and a corner peeling off */}
            <path d="M 124 -94 q 1.6 6 0 12 q -1.4 4 1 6" {...pen('#5a2f63', 2)} />
            <path d="M 144 -152 L 128 -152 L 144 -138 Z" fill="#f4ecd8" {...fine(0.8)} />
            {/* The base and its brace, and the wheels */}
            <rect x={-150} y={-20} width={300} height={10} rx={2} fill={g.url('wood')} {...fine(1.4)} />
            <path d="M -150 -20 L -164 -10 M 150 -20 L 164 -10" {...pen('#6e4421', 3)} />
            <g ref={wheelsRef}>
                {[-122, 122].map((x) => (
                    <g key={x} transform={`translate(${x} -6)`}>
                        <g className="fo-wheel">
                            <circle r={6} fill="#2a2a33" {...fine(1.2)} />
                            <path d="M -5 0 H 5 M 0 -5 V 5" {...pen('#9aa0b4', 1.1)} />
                            <circle r={1.6} fill="#9aa0b4" />
                        </g>
                    </g>
                ))}
            </g>
        </g>
    );
}

/** A speech bubble, one or two lines: set up by say() */
function Bubble({ elRef }) {
    return (
        <g ref={elRef} className="crew-bark">
            <rect rx={8} fill="#fff" stroke="#16161d" strokeWidth={2.2} />
            <path fill="#fff" stroke="#16161d" strokeWidth={2.2} strokeLinejoin="round" />
            <path fill="#fff" />
            <text textAnchor="middle" fontSize={12.5} fontWeight={900} fill="#16161d" fontFamily="system-ui, sans-serif">
                <tspan />
                <tspan />
            </text>
        </g>
    );
}

// ---------------------------------------------------------------------------------------------
// The stage: everyone's moves
// ---------------------------------------------------------------------------------------------

const makeStage = (svg, d, { width, height, floor }, cast, sound, cleanups) => {
    const box = svg.getBoundingClientRect();
    const s = Math.min(box.width / width, box.height / height) || 1;
    const extra = box.width ? Math.max(0, (box.width / s - width) / 2) : 0;
    const left = -extra;
    const right = width + extra;
    const top = box.height ? -Math.max(0, box.height / s - height) : 0;
    const offLeft = left - 50;
    const offRight = right + 50;

    const place = (a) => a.el.setAttribute('transform',
        `translate(${a.x} ${a.y - a.lift}) rotate(${a.rot}) scale(${(a.still ? 1 : a.flip) * a.size} ${a.size})`);
    const actors = Object.values(cast).filter((a) => a.name);
    actors.forEach((a) => {
        Object.assign(a, { x: offLeft, y: floor, rot: 0, lift: 0, flip: 1, still: false, on: false });
        place(a);
    });

    const look = (a, where) => a.el.setAttribute('data-look', where);
    const face = (a, dir) => { a.flip = dir; place(a); };
    const at = (a, x, flip = a.flip) => { a.x = x; a.y = floor; a.flip = flip; a.on = true; place(a); };
    const sfx = (name, options) => { if (sound) playSpySound(name, options); };
    const panOf = (x) => Math.max(-1, Math.min(1, (x - width / 2) / (width / 2)));

    // Walk to x. `backwards`: facing where they've come from
    const walk = async (a, x, { speed = 70, gait = 'crew-walking', backwards = false } = {}) => {
        const from = a.x;
        if (Math.abs(x - from) < 1) return;
        a.on = true;
        const dir = x < from ? -1 : 1;
        a.flip = backwards ? -dir : dir;
        look(a, 'right');
        a.el.classList.add(gait);
        await d.tween((Math.abs(x - from) / speed) * 1000, linear, (t) => { a.x = from + (x - from) * t; place(a); });
        a.el.classList.remove(gait);
        look(a, 'front');
    };
    const hop = (a, height = 10, ms = 360) => d.tween(ms, linear, (t) => { a.lift = Math.sin(Math.PI * t) * height; place(a); });
    const hops = async (a, times = 2, height = 9) => {
        for (let i = 0; i < times && !d.isDead(); i++) await hop(a, height, 320);
    };

    // A bubble beside the face: the side they face if it fits, else the other side, else over their head
    const BUBBLE_FONT = 12.5;
    const say = async (a, text, ms = 1500, { bubble = 0, over = false } = {}) => {
        const el = cast.bubbles[bubble];
        if (!el || d.isDead()) return;
        // Long lines go on two
        let lines = [text];
        if (text.length > 24 && text.includes(' ')) {
            const mid = text.length / 2;
            let cut = -1;
            for (let i = 0; i < text.length; i++) if (text[i] === ' ' && (cut < 0 || Math.abs(i - mid) < Math.abs(cut - mid))) cut = i;
            lines = [text.slice(0, cut), text.slice(cut + 1)];
        }
        const k = Math.max(0.75, Math.min(1.25, 0.7 / Math.max(0.3, a.size) * 0.75 + 0.3));
        const w = Math.round(Math.max(...lines.map((l) => l.length)) * BUBBLE_FONT * 0.6 + 18);
        const h = lines.length > 1 ? 40 : 25;
        const [mx, my] = MOUTH[a.name];
        const facing = a.still ? 1 : a.flip;
        const mouthY = a.y - a.lift + my * a.size;
        const span = (dir) => {
            const ax = a.x + mx * dir * a.size;
            return dir > 0 ? [ax, ax + (w + 12) * k] : [ax - (w + 12) * k, ax];
        };
        const fits = (dir) => {
            const [lo, hi] = span(dir);
            return lo >= left + 4 && hi <= right - 4 && mouthY - (h / 2) * k >= top;
        };
        const dir = over ? 0 : [facing, -facing].find(fits) ?? 0;
        const rect = el.querySelector('rect');
        const [tail, gap] = el.querySelectorAll('path');
        const x0 = dir > 0 ? 11 : dir < 0 ? -11 - w : -w / 2;
        rect.setAttribute('x', x0);
        rect.setAttribute('y', -h / 2);
        rect.setAttribute('width', w);
        rect.setAttribute('height', h);
        const tailPath = dir > 0 ? 'M 0 1 L 12.5 -5 L 12.5 6 Z' : dir < 0 ? 'M 0 1 L -12.5 -5 L -12.5 6 Z' : `M -6 ${h / 2 - 1} L 0 ${h / 2 + 10} L 6 ${h / 2 - 1} Z`;
        tail.setAttribute('d', tailPath);
        // Cover the tail's join with the bubble
        gap.setAttribute('d', dir > 0 ? 'M 11.8 -4 H 14 V 5 H 11.8 Z' : dir < 0 ? 'M -14 -4 H -11.8 V 5 H -14 Z' : `M -5 ${h / 2 - 2.4} H 5 V ${h / 2} H -5 Z`);
        const label = el.querySelector('text');
        const spans = label.querySelectorAll('tspan');
        spans.forEach((t, i) => {
            t.textContent = lines[i] || '';
            t.setAttribute('x', x0 + w / 2);
            t.setAttribute('y', lines.length > 1 ? (i ? 12.5 : -2.5) : 4.4);
        });
        let bx;
        let by;
        if (dir === 0) {
            const headY = a.y - a.lift + HEAD[a.name] * a.size;
            bx = Math.max(left + (w / 2) * k + 4, Math.min(right - (w / 2) * k - 4, a.x));
            by = Math.max(top + (h / 2) * k + 2, headY - (h / 2 + 12) * k);
        } else {
            bx = a.x + mx * dir * a.size;
            by = Math.max(top + (h / 2) * k + 2, mouthY);
        }
        el.setAttribute('transform', `translate(${bx} ${by}) scale(${k})`);
        el.classList.add('is-on');
        await d.wait(ms);
        el.classList.remove('is-on');
    };

    // A prop that follows a hand: `hand` is where on the actor (at full size, facing right)
    const hold = (prop, a, hand = HAND[a.name], { lift = 0 } = {}) => {
        prop.style.display = '';
        const dir = a.still ? 1 : a.flip;
        prop.setAttribute('transform', `translate(${a.x + hand[0] * dir * a.size} ${a.y - a.lift + hand[1] * a.size - lift}) scale(${a.size})`);
    };

    // 🥸 Agent Short's mustache flies off and lands at his feet
    const dropStache = (a) => {
        const el = cast.stache;
        const x = a.x + 4 * a.flip * a.size;
        const y0 = a.y + MOUTH.short[1] * a.size;
        wear(a.el, ['gasp']);
        el.style.display = '';
        sfx('boing', { pan: panOf(a.x) });
        return d.tween(560, easeIn, (t) => {
            el.setAttribute('transform', `translate(${x + a.flip * 16 * a.size * t} ${y0 + (floor - 2 * a.size - y0) * t - Math.sin(Math.PI * t) * 14 * a.size}) rotate(${a.flip * 200 * t}) scale(${a.size})`);
        });
    };
    const pickUpStache = async (a) => {
        await d.tween(260, easeOut, (t) => { a.rot = -a.flip * 22 * t; place(a); });
        cast.stache.style.display = 'none';
        await d.tween(260, easeOut, (t) => { a.rot = -a.flip * 22 * (1 - t); place(a); });
        wear(a.el, ['upside']);
    };
    const puff = (x, size = 1) => {
        const el = cast.dust;
        el.style.display = '';
        el.setAttribute('transform', `translate(${x} ${floor}) scale(${size})`);
        el.classList.remove('is-on');
        void el.getBoundingClientRect();   // so the animation starts again
        el.classList.add('is-on');
        d.wait(750).then(() => { el.style.display = 'none'; el.classList.remove('is-on'); });
    };
    // The coat wobbles, tips over, lies there a moment and springs back up
    const topple = async (a, dir = 1) => {
        face(a, dir);
        await d.tween(700, linear, (t) => { a.rot = Math.sin(t * Math.PI * 4) * 9 * (1 - t * 0.4); place(a); });
        await d.tween(320, easeIn, (t) => { a.rot = dir * 86 * t; place(a); });
        sfx('thud', { pan: panOf(a.x) });
        puff(a.x + dir * 100 * a.size, a.size);
        wear(a.el, ['gasp']);
        await d.wait(700);
        await d.tween(420, easeOut, (t) => { a.rot = dir * 86 * (1 - t); place(a); });
        wear(a.el, []);
    };

    const onStop = (fn) => cleanups.push(fn);

    return { width, height, floor, left, right, top, offLeft, offRight, onStop, place, look, face, at, walk, hop, hops, say, hold, sfx, panOf, dropStache, pickUpStache, puff, topple, wait: d.wait, tween: d.tween, dead: d.isDead };
};

// ---------------------------------------------------------------------------------------------
// The scenes
// ---------------------------------------------------------------------------------------------

// 🚁 The rules: dropped in by helicopter, over and over while the narrator reads
const rulesScene = async (k, c, { sound }) => {
    const { tall, short, kids, heli, rope } = c;
    const H = { el: heli, x: k.offRight + 90, y: 52, size: 0.95, flip: 1, rot: 0, rider: null };
    const drawHeli = () => heli.setAttribute('transform', `translate(${H.x} ${H.y}) rotate(${H.rot}) scale(${H.flip * H.size} ${H.size})`);
    const door = () => [H.x + 6 * H.flip * H.size, H.y - 2 * H.size];
    // The rope hangs from the door to `end` (a y), or to whoever's on it
    let ropeEnd = null;
    const drawRope = () => {
        if (ropeEnd === null) { rope.style.display = 'none'; return; }
        const [x, y] = door();
        rope.style.display = '';
        rope.setAttribute('d', `M ${x} ${y} L ${x} ${ropeEnd}`);
    };
    let engine = null;
    k.onStop(() => engine?.stop());
    // Fly to (x, y), nose first, tilted forward on the way; whoever's on the rope (H.rider) comes along
    const flyTo = (x, y, ms, ease = easeInOut) => {
        const fromX = H.x;
        const fromY = H.y;
        const dir = x < fromX ? -1 : 1;
        H.flip = -dir;
        return k.tween(ms, ease, (t) => {
            H.x = fromX + (x - fromX) * t;
            H.y = fromY + (y - fromY) * t + Math.sin(t * Math.PI * 3) * 1.5;
            H.rot = Math.sin(Math.PI * t) * 9 * dir;
            drawHeli();
            const rider = H.rider;
            if (rider) {
                const [rx, ry] = door();
                rider.x = rx;
                rider.y = ry + rider.hang;
                k.place(rider);
                ropeEnd = rider.y + 4;
            }
            drawRope();
            engine?.move(k.panOf(H.x), Math.max(0, 1 - Math.abs(H.x - k.width / 2) / (k.width * 0.9)));
        });
    };

    // Slide down the rope from the door to the floor (or climb up it)
    const slide = async (a, toY, ms) => {
        const [x] = door();
        const fromY = a.y;
        a.x = x;
        a.on = true;
        await k.tween(ms, easeIn, (t) => {
            a.y = fromY + (toY - fromY) * t;
            a.el.style.opacity = String(Math.min(1, t * 6));
            k.place(a);
        });
        a.el.style.opacity = '';
    };

    while (!k.dead()) {
        heli.style.display = '';
        if (sound) engine = startHelicopter();
        // In from the right and into a hover over the middle
        H.x = k.offRight + 90;
        drawHeli();
        await flyTo(250, 52, 2600, easeOut);
        // Down goes the rope...
        const [, dy] = door();
        await k.tween(450, easeOut, (t) => { ropeEnd = dy + (k.floor - 4 - dy) * t; drawRope(); });
        // ...and down slides Agent Tall: thump, and a pose
        wear(tall.el, []);
        tall.y = dy + 106 * tall.size;
        tall.flip = -1;
        await slide(tall, k.floor, 900);
        k.sfx('thud', { pan: k.panOf(tall.x) });
        await k.hop(tall, 5, 200);
        k.walk(tall, tall.x - 70, { speed: 90 }).then(() => k.face(tall, 1));
        await k.say(tall, 'Agent Tall, reporting.', 1700);
        // Agent Short's turn. He gets halfway...
        wear(short.el, ['stache']);
        short.hang = 66 * short.size + 40;
        short.y = dy + 94 * short.size;
        short.flip = -1;
        await slide(short, dy + short.hang, 700);
        await k.say(short, 'Uh...', 900, { bubble: 1 });
        // ...and the helicopter leaves with him still on
        k.look(tall, 'left');
        H.rider = short;
        const off = flyTo(k.offLeft - 120, 40, 2800, easeIn);
        await k.wait(300);
        await k.say(short, 'WAIT!', 1100, { bubble: 1 });
        await off;
        H.rider = null;
        heli.style.display = 'none';
        engine?.stop();
        engine = null;
        ropeEnd = null;
        drawRope();
        short.on = false;
        k.look(tall, 'front');
        await k.say(tall, "He'll be fine.", 1500);
        // The coat waddles in, and gets the magnifying glass
        kids.flip = -1;
        kids.x = k.offRight;
        await k.walk(kids, 300, { speed: 50 });
        k.face(kids, -1);
        wear(tall.el, ['glass']);
        tall.el.classList.add('fo-scanning');
        await k.say(tall, 'Hmm...', 1500);
        tall.el.classList.remove('fo-scanning');
        await k.say(kids, 'Good evening, fellow adult.', 2000, { bubble: 1 });
        wear(tall.el, []);
        // The helicopter's back, the other way, and Agent Short drops off: right between them
        heli.style.display = '';
        if (sound) engine = startHelicopter();
        H.x = k.offLeft - 120;
        short.hang = 66 * short.size + 40;
        H.rider = short;
        const backFrom = H.x;
        const backTo = k.offRight + 120;
        const back = flyTo(backTo, 44, 3200, linear);
        // Over the gap between Agent Tall and the coat: let go!
        await k.wait(Math.max(300, ((tall.x + kids.x) / 2 - 6 - backFrom) / (backTo - backFrom) * 3200));
        if (k.dead()) return;
        // Let go!
        H.rider = null;
        ropeEnd = null;
        const dropX = short.x;
        const fromY = short.y;
        k.sfx('whoosh', { pan: k.panOf(dropX) });
        await k.tween(450, easeIn, (t) => { short.y = fromY + (k.floor - fromY) * t; k.place(short); });
        k.sfx('thud', { pan: k.panOf(dropX) });
        k.puff(dropX, short.size);
        k.face(short, 1);
        await Promise.all([k.dropStache(short), k.hop(tall, 8), k.hop(kids, 6)]);
        await back;
        heli.style.display = 'none';
        engine?.stop();
        engine = null;
        await k.say(short, "I'm OK!", 1200, { bubble: 1 });
        await k.pickUpStache(short);
        await k.say(tall, 'Shh! Listen to the rules.', 2000);
        wear(tall.el, ['shh']);
        wear(short.el, ['upside']);
        await k.wait(900);
        wear(tall.el, []);
        // Off they tiptoe
        await Promise.all([
            k.walk(tall, k.offLeft, { gait: 'fo-tiptoe', speed: 40 }),
            k.walk(short, k.offLeft - 40, { gait: 'fo-tiptoe', speed: 40 }),
            k.walk(kids, k.offRight, { speed: 46 }),
        ]);
        wear(short.el, ['stache']);
        await k.wait(1500);
    }
};

// 🎬 Each round's opening bit, with its "ROUND 3" sign
const ROUND_BITS = ['carry', 'rope', 'parachute', 'searchlight', 'papers'];

const roundScene = async (k, c, { round, isFinal, seed = 0 }) => {
    const { tall, short, kids, sign, signText, chute, beam, rope } = c;
    signText.textContent = isFinal ? 'FINAL ROUND' : `ROUND ${round}`;
    const bit = ROUND_BITS[(Math.max(1, round) - 1 + seed) % ROUND_BITS.length];
    const mid = k.width / 2;

    if (bit === 'carry') {
        // Agent Short marches the sign in; Agent Tall gives it the magnifying glass
        wear(short.el, ['stache']);
        short.x = k.offLeft;
        const follow = () => k.hold(sign, short);
        const marching = k.walk(short, mid - 20, { speed: 95 });
        const stick = (async () => { while (!k.dead() && short.el.classList.contains('crew-walking')) { follow(); await k.wait(16); } })();
        await k.wait(30);
        await marching;
        await stick;
        k.face(short, 1);
        follow();
        k.sfx('pop', { pan: k.panOf(short.x) });
        await k.tween(240, easeOut, (t) => k.hold(sign, short, HAND.short, { lift: 8 * t }));
        wear(tall.el, ['glass']);
        tall.x = k.offRight;
        await k.walk(tall, mid + 70, { gait: 'fo-tiptoe', speed: 70 });
        k.face(tall, -1);
        tall.el.classList.add('fo-scanning');
        await k.say(tall, 'Hmm... looks real.', 1500);
        tall.el.classList.remove('fo-scanning');
        wear(tall.el, []);
        await k.say(short, isFinal ? 'Last chance to fool them!' : 'Write a good fake!', 1700, { bubble: 1 });
        sign.style.display = 'none';
        await Promise.all([k.walk(short, k.offLeft, { speed: 90 }), k.walk(tall, k.offRight, { gait: 'fo-tiptoe', speed: 60 })]);
    } else if (bit === 'rope') {
        // Agent Tall comes down on a rope, upside down, with the sign; Agent Short wanders in underneath
        wear(tall.el, []);
        tall.x = mid + 30;
        tall.flip = 1;
        tall.rot = 180;
        tall.on = true;
        const topY = k.top - 10;
        const showRope = () => { rope.style.display = ''; rope.setAttribute('d', `M ${tall.x} ${topY - 40} L ${tall.x} ${tall.y}`); };
        const holdSign = () => k.hold(sign, { ...tall, rot: 0, y: tall.y + 106 * tall.size, flip: 1 }, [46, -8]);
        k.sfx('whoosh', { pan: k.panOf(tall.x) });
        const hangY = k.floor - 112 * tall.size;
        await k.tween(900, easeOut, (t) => { tall.y = topY + (hangY - topY) * t; k.place(tall); showRope(); holdSign(); });
        short.x = k.offLeft;
        await k.walk(short, mid - 60, { speed: 80 });
        k.face(short, 1);
        k.look(short, 'right');
        wear(short.el, ['stache', 'gasp']);
        k.sfx('gasp', { pan: k.panOf(short.x) });
        await k.say(tall, isFinal ? 'Psst. Final round.' : `Psst. Round ${round}.`, 1500);
        wear(short.el, ['stache']);
        await k.say(tall, 'Make it sound real.', 1500);
        // Yank!
        k.sfx('slideUp', { pan: k.panOf(tall.x) });
        await k.tween(380, easeIn, (t) => { tall.y = hangY - (hangY - topY + 120) * t; k.place(tall); showRope(); holdSign(); });
        rope.style.display = 'none';
        sign.style.display = 'none';
        tall.rot = 0;
        tall.on = false;
        await k.say(short, 'Who was that?', 1400, { bubble: 1 });
        await k.walk(short, k.offRight, { speed: 80 });
    } else if (bit === 'parachute') {
        // Agent Short floats down with the sign, and lands in a heap
        wear(short.el, ['stache']);
        short.x = mid - 10;
        short.flip = 1;
        short.on = true;
        const shoulders = () => [short.x, short.y - 62 * short.size];
        const drawChute = (sway) => {
            const [x, y] = shoulders();
            chute.style.display = '';
            chute.setAttribute('transform', `translate(${x} ${y}) rotate(${sway}) scale(${short.size})`);
        };
        const fromY = k.top - 20;
        await k.tween(2600, linear, (t) => {
            const sway = Math.sin(t * Math.PI * 3) * 8;
            short.y = fromY + (k.floor - fromY) * t;
            short.x = mid - 10 + Math.sin(t * Math.PI * 3) * 14;
            short.rot = sway * 0.6;
            k.place(short);
            drawChute(sway);
            k.hold(sign, short);
        });
        short.rot = 0;
        k.place(short);
        k.sfx('thud', { pan: k.panOf(short.x) });
        k.puff(short.x, short.size);
        // The canopy settles down behind him
        await k.tween(400, easeIn, (t) => {
            const [x, y] = shoulders();
            chute.setAttribute('transform', `translate(${x + 30 * t} ${y + 40 * short.size * t}) rotate(${70 * t}) scale(${short.size})`);
        });
        chute.style.display = 'none';
        k.hold(sign, short, HAND.short, { lift: 6 });
        await k.say(short, isFinal ? 'The final round!' : `Round ${round}!`, 1500, { bubble: 1 });
        tall.x = k.offRight;
        await k.walk(tall, short.x + 80, { speed: 90 });
        k.face(tall, -1);
        await k.say(tall, 'Smooth landing.', 1400);
        sign.style.display = 'none';
        await Promise.all([k.walk(short, k.offLeft, { speed: 80 }), k.walk(tall, k.offLeft - 30, { speed: 80 })]);
    } else if (bit === 'searchlight') {
        // A searchlight sweeps the floor; the agents freeze in it; the coat's caught holding the sign
        const sweep = (x0, x1, ms) => k.tween(ms, easeInOut, (t) => {
            beam.style.display = '';
            beam.setAttribute('transform', `translate(${x0 + (x1 - x0) * t} ${k.floor}) scale(1 ${(k.floor - k.top + 30) / 130})`);
        });
        wear(short.el, ['stache']);
        tall.x = k.offLeft - 30;
        short.x = k.offLeft;
        await sweep(k.right - 40, k.right - 40, 10);
        const sneak = Promise.all([k.walk(tall, mid - 90, { gait: 'fo-tiptoe', speed: 55 }), k.walk(short, mid - 40, { gait: 'fo-tiptoe', speed: 55 })]);
        await sweep(k.right - 40, mid - 20, 1700);
        await sneak;
        // Caught! Freeze...
        wear(tall.el, ['gasp']);
        wear(short.el, ['stache', 'gasp']);
        k.sfx('gasp');
        await k.wait(700);
        wear(tall.el, []);
        wear(short.el, ['stache']);
        await sweep(mid - 20, mid + 110, 900);
        // ...and there's the coat, with the sign
        kids.x = mid + 110;
        kids.flip = -1;
        kids.on = true;
        k.place(kids);
        k.hold(sign, kids, HAND.kids, { lift: 4 });
        k.sfx('pop', { pan: k.panOf(kids.x) });
        await k.say(kids, isFinal ? 'Final round. Nothing to see.' : 'Nothing to see here.', 1700, { bubble: 1 });
        beam.style.display = 'none';
        sign.style.display = 'none';
        await Promise.all([k.walk(kids, k.offRight, { speed: 55 }), k.walk(tall, k.offLeft, { gait: 'fo-tiptoe', speed: 60 }), k.walk(short, k.offLeft - 30, { gait: 'fo-tiptoe', speed: 60 })]);
    } else {
        // 📰 Two agents reading the paper walk straight into each other; the coat strolls past with the sign
        wear(tall.el, ['paper']);
        wear(short.el, ['paper']);
        tall.still = true;
        short.still = true;
        tall.x = k.offLeft;
        short.x = k.offRight;
        await Promise.all([k.walk(tall, mid - 22, { speed: 60 }), k.walk(short, mid + 22, { speed: 60 })]);
        k.sfx('thud');
        tall.still = false;
        short.still = false;
        wear(tall.el, ['gasp']);
        wear(short.el, ['stache', 'gasp']);
        k.face(tall, 1);
        k.face(short, -1);
        await Promise.all([k.hop(tall, 10), k.hop(short, 12)]);
        wear(tall.el, []);
        wear(short.el, ['stache']);
        kids.x = k.offRight;
        kids.flip = -1;
        const stroll = k.walk(kids, mid + 120, { speed: 70 });
        const stick = (async () => { while (!k.dead() && kids.el.classList.contains('crew-walking')) { k.hold(sign, kids); await k.wait(16); } })();
        await k.wait(30);
        await stroll;
        await stick;
        k.face(kids, -1);
        k.hold(sign, kids, HAND.kids, { lift: 4 });
        await k.say(kids, isFinal ? 'Ahem. Final round.' : `Ahem. Round ${round}.`, 1500, { bubble: 1 });
        await k.say(tall, 'Nobody saw that.', 1400);
        sign.style.display = 'none';
        await Promise.all([k.walk(tall, k.offLeft, { speed: 80 }), k.walk(short, k.offRight, { speed: 80 }), k.walk(kids, k.offRight + 40, { speed: 60 })]);
    }
};

// 🔎 One answer at the reveal: on edge till the verdict, then busted, or a cheer for the truth
const FAKE_QUIPS = ['FAKE!', 'Busted!', 'Nice try!', 'Classic fake.', 'Fooled ya!', 'Called it.'];
const HOUSE_QUIPS = ['That one was ours!', 'Our fake, gotcha!', 'We made that up!'];

const revealScene = async (k, c, { kind, verdictMs, line, outcome, variant = 0, voters = 0 }) => {
    const { tall, short, kids } = c;
    const isTruth = kind === 'truth';
    // Everyone in place, on edge
    wear(tall.el, ['glass']);
    wear(short.el, ['stache', 'radio']);
    wear(kids.el, ['peek']);
    k.at(tall, 70, 1);
    k.at(short, 205, 1);
    k.at(kids, 335, -1);
    tall.el.classList.add('fo-scanning');
    k.look(kids, 'left');
    await k.wait(Math.max(0, verdictMs - 300));
    tall.el.classList.remove('fo-scanning');
    if (k.dead()) return;

    if (isTruth) {
        // 🎉 The truth: everyone jumps for joy (or not, when nobody found it)
        wear(tall.el, []);
        wear(short.el, ['stache']);
        wear(kids.el, []);
        k.face(short, -1);
        await k.wait(300);
        k.sfx('sparkle');
        if (outcome === 'nobody') {
            wear(tall.el, ['gasp']);
            k.sfx('slide', { delay: 0.2 });
            k.topple(kids, -1);
            await k.wait(500);
            wear(tall.el, []);
            await k.say(short, line || 'Nobody found it!', 3600, { bubble: 1 });
        } else {
            Promise.all([k.hops(tall, 3, 10), k.hops(short, 3, 12), k.hops(kids, 2, 7)]);
            if (outcome === 'everyone') k.sfx('horn', { delay: 0.3 });
            await k.say(outcome === 'everyone' ? tall : kids, line || (outcome === 'everyone' ? 'Everybody got it!' : 'The truth!'), outcome === 'everyone' ? 3400 : 2200, { bubble: 0 });
        }
        return;
    }

    // 🎺 A fake: busted, one of four ways
    const quip = kind === 'house' ? HOUSE_QUIPS[variant % HOUSE_QUIPS.length] : FAKE_QUIPS[variant % FAKE_QUIPS.length];
    wear(kids.el, []);
    switch (variant % 4) {
        case 0: {
            // Agent Short's mustache flies off; Agent Tall calls it
            wear(tall.el, []);
            k.face(short, -1);
            await k.wait(300);
            await Promise.all([k.dropStache(short), k.hop(short, 10), k.say(tall, quip, 1700)]);
            await k.pickUpStache(short);
            break;
        }
        case 1: {
            // The coat falls over in shock
            wear(tall.el, []);
            wear(short.el, ['stache']);
            await k.wait(400);
            k.say(tall, quip, 1700);
            await k.topple(kids, -1);
            break;
        }
        case 2: {
            // Agent Short gets the news on his radio
            wear(tall.el, []);
            k.sfx('gasp', { pan: k.panOf(short.x) });
            await k.say(short, voters > 1 ? `It fooled ${voters}!` : voters === 1 ? 'It fooled one!' : 'A fake!', 1300, { bubble: 1 });
            wear(short.el, ['stache']);
            k.face(tall, 1);
            await Promise.all([k.hop(tall, 9), k.say(tall, quip, 1500)]);
            break;
        }
        default: {
            // The lollipop's out of the coat... and slapped back in
            wear(tall.el, []);
            wear(short.el, ['stache']);
            wear(kids.el, ['peek', 'lolly']);
            await k.say(kids, quip, 1200, { bubble: 1 });
            kids.el.classList.add('fo-slap');
            k.sfx('pop', { pan: k.panOf(kids.x) });
            await k.wait(140);
            wear(kids.el, ['peek']);
            await k.wait(160);
            kids.el.classList.remove('fo-slap');
            await k.say(kids, 'SHH!', 900, { bubble: 1 });
            wear(kids.el, []);
        }
    }
};

// 😂 The funniest fakes: the agents crack up, bent double, Agent Short laughs his mustache off and the coat falls over
const LAUGHS = [['HA HA HA!', 'Good one!'], ['BWA-HA-HA!', 'Stop, stop!'], ['HEE HEE HEE!', "I can't breathe!"], ['HO HO HO!', 'Classic!']];
const laughScene = async (k, c, { variant = 0 }) => {
    const { tall, short, kids } = c;
    const [laugh, quip] = LAUGHS[variant % LAUGHS.length];
    wear(tall.el, []);
    wear(short.el, ['stache']);
    wear(kids.el, ['peek']);
    k.at(tall, 95, 1);
    k.at(short, 215, -1);
    k.at(kids, 330, -1);
    await k.wait(500);
    if (k.dead()) return;
    // Doubled over, shaking
    [tall, short].forEach((a) => a.el.classList.add('quiz-bowing'));
    await Promise.all([k.hops(tall, 4, 4), k.hops(short, 4, 5), k.say(tall, laugh, 1700)]);
    [tall, short].forEach((a) => a.el.classList.remove('quiz-bowing'));
    if (k.dead()) return;
    k.face(short, 1);
    await Promise.all([k.dropStache(short), k.say(short, quip, 1300, { bubble: 1 })]);
    if (k.dead()) return;
    wear(kids.el, []);
    await Promise.all([k.topple(kids, -1), k.pickUpStache(short)]);
};

// 🏆 A round's top agent (or the game's winner): the coat holds up the sign, everyone hops, flashbulbs go off
const cheerScene = async (k, c, { label = 'TOP AGENT', flashes = true, loop = false }) => {
    const { tall, short, kids, sign, signText } = c;
    signText.textContent = label;
    wear(short.el, ['stache']);
    k.at(kids, k.width / 2, 1);
    k.hold(sign, kids, HAND.kids, { lift: 4 });
    tall.x = k.offLeft;
    short.x = k.offRight;
    await Promise.all([k.walk(tall, k.width / 2 - 95, { speed: 160, gait: 'crew-running' }), k.walk(short, k.width / 2 + 95, { speed: 160, gait: 'crew-running' })]);
    k.face(tall, 1);
    k.face(short, -1);
    do {
        if (flashes) k.sfx('flash');
        await Promise.all([k.hops(tall, 2, 10), k.hops(short, 2, 12), (async () => {
            for (let i = 0; i < 2 && !k.dead(); i++) {
                await k.tween(320, linear, (t) => { kids.lift = Math.sin(Math.PI * t) * 6; k.place(kids); k.hold(sign, kids, HAND.kids, { lift: 4 }); });
            }
        })()]);
        await k.say(tall, 'Bravo!', 1000);
        if (flashes) k.sfx('flash', { delay: 0.1 });
        await k.say(short, 'Smooth.', 1000, { bubble: 1 });
        if (loop) await k.wait(1400);
    } while (loop && !k.dead());
};

// 🎭 The credits' stage: the backdrop's wheeled on and off again around the agents' bits. `seconds`: how long it has.
const finaleScene = async (k, c, { seconds = 30, sound }) => {
    const { tall, short, kids, backdrop, wheels } = c;
    const started = performance.now();
    const left = () => seconds * 1000 - (performance.now() - started);
    const B = { x: k.offLeft - 170, rot: 0, fall: 0 };
    const mid = k.width / 2;
    const drawBackdrop = () => {
        backdrop.style.display = '';
        // Falling flat on its face: it tips forward from the bottom edge and squashes down
        backdrop.setAttribute('transform', `translate(${B.x} ${k.floor}) scale(1 ${Math.max(0.06, Math.cos(B.fall * Math.PI / 2))})`);
    };
    const roll = async (toX, ms) => {
        const fromX = B.x;
        wheels.classList.add('is-rolling');
        const stopWheels = sound ? startSqueakyWheels() : () => {};
        k.onStop(stopWheels);
        // The kids push from behind (on the side it's coming from), the agents hide behind it
        const dir = toX > fromX ? 1 : -1;
        kids.flip = dir;
        kids.el.classList.add('crew-walking');
        await k.tween(ms, easeInOut, (t) => {
            B.x = fromX + (toX - fromX) * t;
            drawBackdrop();
            kids.x = B.x - dir * 180;
            kids.on = true;
            k.place(kids);
            [tall, short].forEach((a, i) => {
                if (a.hiding) { a.x = B.x + (i ? 50 : -50); k.place(a); }
            });
        });
        kids.el.classList.remove('crew-walking');
        wheels.classList.remove('is-rolling');
        stopWheels();
    };

    // Behind it to start with (drawn behind the backdrop), along for the ride
    wear(short.el, ['stache']);
    [tall, short].forEach((a) => { a.hiding = true; a.y = k.floor; a.on = true; });
    tall.flip = 1;
    short.flip = -1;
    await roll(mid, 3200);
    // The kids step aside to make room for Agent Tall (on a narrow screen, right off the edge: they're heard, not seen)
    const kidsSpot = mid - 262 >= k.left + 22 ? mid - 262 : k.offLeft;
    await k.walk(kids, kidsSpot, { speed: 150 });
    k.face(kids, 1);
    // Ta-da! Out they pop from either side
    tall.hiding = false;
    short.hiding = false;
    k.sfx('slideUp');
    await Promise.all([k.walk(tall, mid - 175, { speed: 230, gait: 'crew-running' }), k.walk(short, mid + 175, { speed: 230, gait: 'crew-running' })]);
    k.face(tall, 1);
    k.face(short, -1);
    k.sfx('horn');
    await Promise.all([k.hop(tall, 14), k.hop(short, 16)]);
    await k.say(tall, 'Our secret headquarters.', 1800);
    await k.say(short, 'Very convincing.', 1500, { bubble: 1 });
    // It wobbles... and falls flat on its face
    await k.tween(900, linear, (t) => { B.x = mid + Math.sin(t * Math.PI * 6) * 2.5 * (1 - t * 0.3); drawBackdrop(); });
    B.x = mid;
    await k.tween(420, easeIn, (t) => { B.fall = t; drawBackdrop(); });
    k.sfx('thud');
    k.puff(mid - 120, 1.3);
    k.puff(mid + 120, 1.3);
    wear(tall.el, ['gasp']);
    wear(short.el, ['stache', 'gasp']);
    await k.wait(500);
    await k.say(kids, 'Oops.', 1100, { bubble: 1 });
    wear(tall.el, []);
    wear(short.el, ['stache']);
    await k.say(tall, 'Pick it up. PICK IT UP.', 1600);
    await k.tween(600, easeOut, (t) => { B.fall = 1 - t; drawBackdrop(); });
    B.fall = 0;
    drawBackdrop();
    k.face(kids, -1);
    await k.say(short, 'Nailed it.', 1200, { bubble: 1 });
    // Bows (and the mustache) while the credits roll on
    let turn = 0;
    while (!k.dead() && left() > 7600) {
        if (turn % 3 === 2) {
            await k.dropStache(short);
            await k.say(tall, 'Smooth.', 1000);
            await k.pickUpStache(short);
            await k.wait(400);
            wear(short.el, ['stache']);
        } else {
            [tall, short].forEach((a) => a.el.classList.add('quiz-bowing'));
            k.sfx('cheer');
            await k.wait(1700);
            [tall, short].forEach((a) => a.el.classList.remove('quiz-bowing'));
            await k.say(turn % 3 ? short : tall, turn % 3 ? 'Thank you, thank you.' : 'You were great!', 1500, { bubble: turn % 3 });
        }
        turn += 1;
        await k.wait(600);
    }
    if (k.dead()) return;
    // Back behind it, and off it goes
    await Promise.all([k.walk(tall, mid - 50, { speed: 200, gait: 'crew-running' }), k.walk(short, mid + 50, { speed: 200, gait: 'crew-running' })]);
    tall.hiding = true;
    short.hiding = true;
    // The kids come back round to push it off
    await k.walk(kids, mid - 180, { speed: 150 });
    k.face(kids, 1);
    await k.say(kids, 'Goodnight!', 1000, { bubble: 1 });
    await roll(k.offRight + 190, 3400);
};

const SCRIPTS = { rules: rulesScene, round: roundScene, reveal: revealScene, winner: cheerScene, cheer: cheerScene, laugh: laughScene, finale: finaleScene };

// ---------------------------------------------------------------------------------------------

/**
 * The spies in a strip. `scene`: one of SCRIPTS. `params`: what that scene needs (see each). `sound`: this screen
 * makes the noises (the TV, or on just phones the leader's phone). Give it a `key` to start it again.
 */
export default function SpyScene({ scene, params = {}, sound = false, className = '' }) {
    const svgRef = useRef(null);
    const tallRef = useRef(null);
    const shortRef = useRef(null);
    const kidsRef = useRef(null);
    const stacheRef = useRef(null);
    const dustRef = useRef(null);
    const heliRef = useRef(null);
    const ropeRef = useRef(null);
    const signRef = useRef(null);
    const signTextRef = useRef(null);
    const chuteRef = useRef(null);
    const beamRef = useRef(null);
    const backdropRef = useRef(null);
    const wheelsRef = useRef(null);
    const behindRef = useRef(null);
    const frontRef = useRef(null);
    const bubbleRefs = [useRef(null), useRef(null)];
    const size = SCENE_SIZE[scene] || SCENE_SIZE.round;
    const paramsRef = useRef(params);
    paramsRef.current = params;

    useEffect(() => {
        const svg = svgRef.current;
        if (!svg) return undefined;
        const d = makeDirector();
        // Sizes: the agents and the coat fill the strip, minus room for a bubble
        const agentSize = { rules: 0.72, finale: 0.95 }[scene] || 0.56;
        const kidsSize = { rules: 0.66, finale: 0.95 }[scene] || 0.5;
        const cast = {
            tall: { name: 'tall', el: tallRef.current, size: agentSize },
            short: { name: 'short', el: shortRef.current, size: agentSize },
            kids: { name: 'kids', el: kidsRef.current, size: kidsSize },
            stache: stacheRef.current,
            dust: dustRef.current,
            heli: heliRef.current,
            rope: ropeRef.current,
            sign: signRef.current,
            signText: signTextRef.current,
            chute: chuteRef.current,
            beam: beamRef.current,
            backdrop: backdropRef.current,
            wheels: wheelsRef.current,
            behind: behindRef.current,
            bubbles: bubbleRefs.map((r) => r.current),
        };
        const cleanups = [];
        const k = makeStage(svg, d, size, cast, sound, cleanups);
        wear(cast.tall.el, []);
        wear(cast.short.el, ['stache']);
        wear(cast.kids.el, []);
        svg.classList.add('is-ready');
        if (reduceMotion()) {
            // Just standing there
            k.at(cast.tall, size.width * 0.25, 1);
            k.at(cast.short, size.width * 0.5, -1);
            k.at(cast.kids, size.width * 0.75, -1);
            return () => d.stop();
        }
        // In the finale the agents start out behind the backdrop
        if (scene === 'finale') {
            cast.behind.appendChild(cast.tall.el);
            cast.behind.appendChild(cast.short.el);
            cast.behind.appendChild(cast.kids.el);
        }
        const run = SCRIPTS[scene];
        run?.(k, cast, { ...paramsRef.current, sound });
        return () => {
            d.stop();
            cleanups.forEach((fn) => fn());
        };
    }, []);

    return (
        <svg ref={svgRef} className={`cc-crew fo-scene fo-scene-${scene} ${className}`} viewBox={`0 0 ${size.width} ${size.height}`}
            preserveAspectRatio="xMidYMax meet" aria-hidden="true">
            <g className="crew-world">
                <g ref={behindRef} />
                <Backdrop elRef={backdropRef} wheelsRef={wheelsRef} />
                <g ref={frontRef}>
                    <Searchlight elRef={beamRef} />
                    <path ref={ropeRef} style={hidden} {...pen('#8a5a2b', 1.8)} />
                    <TrenchKids elRef={kidsRef} />
                    <AgentTall elRef={tallRef} />
                    <AgentShort elRef={shortRef} />
                    <Parachute elRef={chuteRef} />
                    <Placard elRef={signRef} textRef={signTextRef} />
                    <Helicopter elRef={heliRef} />
                    <FallenStache elRef={stacheRef} />
                    <Dust elRef={dustRef} />
                </g>
            </g>
            <Bubble elRef={bubbleRefs[0]} />
            <Bubble elRef={bubbleRefs[1]} />
        </svg>
    );
}
