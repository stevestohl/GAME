import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';

// 🦞 A lobster chases a runaway salad across the middle of the screen, right to left. The home page shows it
// once, a while after the button burglar's run. It is fixed to the window (put on <body>, so no moving parent
// can carry it off), so it crosses wherever the page is scrolled. All SVG and CSS; the styles are .lc-* in cards.css.

const OUTLINE = '#16161d';
const SHELL = '#e5432d';
const SHELL_DARK = '#b52a1a';

// A walking leg, drawn from the hip (0, 0) down to the ground, bent at the knee
const LEG = 'M0 0 L-7 14 L-3 27';
// The arm from the body out to the claw's hinge
const NEAR_ARM = 'M80 74 Q64 96 44 90';
const FAR_ARM = 'M74 64 Q58 70 46 60';

// Speed lines, outlined so they show on the blue page and on the white card alike
function Speed({ d }) {
    return (
        <g className="lc-speed">
            <path d={d} stroke={OUTLINE} strokeWidth={4.5} strokeLinecap="round" />
            <path d={d} stroke="#fff" strokeWidth={2} strokeLinecap="round" />
        </g>
    );
}

function Leg({ x, y, color, delay }) {
    return (
        <g transform={`translate(${x} ${y})`}>
            <g className="lc-leg" style={{ animationDelay: delay }}>
                <path d={LEG} stroke={OUTLINE} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                <path d={LEG} stroke={color} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </g>
        </g>
    );
}

// A big pincer, its hinge at (0, 0), opening to the left. The lower finger snaps.
function Claw({ x, y, size, color, delay }) {
    return (
        <g transform={`translate(${x} ${y}) scale(${size})`}>
            <g className="lc-snap" style={{ animationDelay: delay }}>
                <path d="M-14 2 C -26 12, -40 12, -50 4 C -40 2, -28 0, -16 -3 Z" fill={color} stroke={OUTLINE} strokeWidth={2.5} strokeLinejoin="round" />
            </g>
            <ellipse cx={-4} cy={0} rx={15} ry={12} fill={color} stroke={OUTLINE} strokeWidth={2.5} />
            <path d="M-12 -7 C -26 -18, -44 -16, -52 -4 C -42 -6, -30 -4, -16 1 Z" fill={color} stroke={OUTLINE} strokeWidth={2.5} strokeLinejoin="round" />
            <ellipse cx={-6} cy={-5} rx={6} ry={3} fill="#fff" opacity={0.35} />
        </g>
    );
}

function Lobster() {
    return (
        <svg className="lc-lobster" viewBox="-14 0 214 116" aria-hidden="true">
            <ellipse className="lc-shadow" cx={104} cy={110} rx={84} ry={5} />
            <g className="lc-scuttle">
                {/* The far side, a shade darker */}
                <Leg x={90} y={80} color={SHELL_DARK} delay="-0.12s" />
                <Leg x={104} y={80} color={SHELL_DARK} delay="-0.36s" />
                <Leg x={118} y={78} color={SHELL_DARK} delay="-0.6s" />
                <g className="lc-reach lc-reach-far">
                    <path d={FAR_ARM} stroke={OUTLINE} strokeWidth={9} fill="none" strokeLinecap="round" />
                    <path d={FAR_ARM} stroke={SHELL_DARK} strokeWidth={5} fill="none" strokeLinecap="round" />
                    <Claw x={44} y={58} size={0.8} color={SHELL_DARK} delay="-0.2s" />
                </g>

                {/* Feelers, waving back over the shell */}
                <g className="lc-feelers">
                    <path d="M56 40 C 40 6, 120 -4, 194 20" stroke={OUTLINE} strokeWidth={4} fill="none" strokeLinecap="round" />
                    <path d="M56 40 C 40 6, 120 -4, 194 20" stroke={SHELL_DARK} strokeWidth={2} fill="none" strokeLinecap="round" />
                    <path d="M62 38 C 56 16, 112 10, 176 36" stroke={OUTLINE} strokeWidth={4} fill="none" strokeLinecap="round" />
                    <path d="M62 38 C 56 16, 112 10, 176 36" stroke={SHELL_DARK} strokeWidth={2} fill="none" strokeLinecap="round" />
                </g>

                {/* The tail: fan first, then the segments, each tucked under the one in front */}
                <path d="M174 72 C 182 54, 194 52, 198 58 C 191 65, 191 79, 198 86 C 194 92, 182 90, 174 72 Z" fill={SHELL} stroke={OUTLINE} strokeWidth={2.5} strokeLinejoin="round" />
                <path d="M180 72 L 194 62 M180 72 L 194 82" stroke={OUTLINE} strokeWidth={1.5} />
                <ellipse cx={172} cy={72} rx={7} ry={10} fill={SHELL} stroke={OUTLINE} strokeWidth={2.5} />
                <ellipse cx={160} cy={70} rx={9} ry={13} fill={SHELL} stroke={OUTLINE} strokeWidth={2.5} />
                <ellipse cx={146} cy={67} rx={11} ry={16} fill={SHELL} stroke={OUTLINE} strokeWidth={2.5} />
                <ellipse cx={130} cy={64} rx={13} ry={19} fill={SHELL} stroke={OUTLINE} strokeWidth={2.5} />

                {/* Head and shell, with a pointy nose */}
                <path
                    d="M38 54 C 48 40, 70 34, 96 36 C 118 37, 128 48, 128 60 C 128 74, 116 84, 96 84 C 76 84, 58 80, 50 72 C 44 66, 41 60, 38 54 Z"
                    fill={SHELL}
                    stroke={OUTLINE}
                    strokeWidth={3}
                    strokeLinejoin="round"
                />
                <path d="M74 39 C 80 54, 80 70, 74 82" stroke={OUTLINE} strokeWidth={2} fill="none" strokeLinecap="round" />
                <ellipse cx={98} cy={47} rx={16} ry={6} fill="#fff" opacity={0.3} />

                {/* A hungry grin */}
                <path d="M42 60 Q 48 74, 62 66 Z" fill="#5c0d08" stroke={OUTLINE} strokeWidth={2} strokeLinejoin="round" />
                <path d="M47 66 Q 53 73, 59 67.5 Z" fill="#ff8fa3" />
                <path className="lc-drool" d="M56 69 q 2 6, 0 8 q -2 -2, 0 -8 Z" fill="#bfe6ff" stroke={OUTLINE} strokeWidth={1} />

                {/* Eyes on stalks, locked on the salad */}
                <path d="M56 44 L 52 26 M64 42 L 66 24" stroke={OUTLINE} strokeWidth={4} strokeLinecap="round" />
                <circle cx={51} cy={22} r={8} fill="#fff" stroke={OUTLINE} strokeWidth={2.5} />
                <circle cx={67} cy={20} r={8} fill="#fff" stroke={OUTLINE} strokeWidth={2.5} />
                <circle cx={47} cy={23} r={3.5} fill={OUTLINE} />
                <circle cx={63} cy={21} r={3.5} fill={OUTLINE} />
                <path d="M42 11 L 57 15 M60 10 L 74 12" stroke={OUTLINE} strokeWidth={3} strokeLinecap="round" />

                {/* The near side */}
                <Leg x={96} y={82} color={SHELL} delay="0s" />
                <Leg x={110} y={80} color={SHELL} delay="-0.24s" />
                <Leg x={124} y={77} color={SHELL} delay="-0.48s" />
                <g className="lc-reach">
                    <path d={NEAR_ARM} stroke={OUTLINE} strokeWidth={10} fill="none" strokeLinecap="round" />
                    <path d={NEAR_ARM} stroke={SHELL} strokeWidth={6} fill="none" strokeLinecap="round" />
                    <Claw x={42} y={90} size={1} color={SHELL} delay="0s" />
                </g>
            </g>

            {/* Speed lines */}
            <Speed d="M176 96 H 198 M168 104 H 192" />
        </svg>
    );
}

function Salad() {
    return (
        <svg className="lc-salad" viewBox="0 0 110 110" aria-hidden="true">
            <ellipse className="lc-shadow" cx={55} cy={106} rx={34} ry={4} />
            <g className="lc-hop">
                {/* Little running legs */}
                <g transform="translate(48 88)">
                    <g className="lc-stride">
                        <path d="M0 0 L 0 13" stroke={OUTLINE} strokeWidth={3.5} strokeLinecap="round" />
                        <ellipse cx={-3} cy={14} rx={6} ry={3.5} fill="#fff" stroke={OUTLINE} strokeWidth={2} />
                    </g>
                </g>
                <g transform="translate(64 88)">
                    <g className="lc-stride lc-stride-2">
                        <path d="M0 0 L 0 13" stroke={OUTLINE} strokeWidth={3.5} strokeLinecap="round" />
                        <ellipse cx={-3} cy={14} rx={6} ry={3.5} fill="#fff" stroke={OUTLINE} strokeWidth={2} />
                    </g>
                </g>

                {/* Lettuce, heaped up, with tomatoes, cucumber and a crouton */}
                <circle cx={24} cy={54} r={12} fill="#4caf50" stroke={OUTLINE} strokeWidth={2.5} />
                <circle cx={88} cy={52} r={12} fill="#7cc96a" stroke={OUTLINE} strokeWidth={2.5} />
                <circle cx={40} cy={42} r={15} fill="#66bb6a" stroke={OUTLINE} strokeWidth={2.5} />
                <circle cx={74} cy={40} r={15} fill="#4caf50" stroke={OUTLINE} strokeWidth={2.5} />
                <circle cx={57} cy={34} r={15} fill="#7cc96a" stroke={OUTLINE} strokeWidth={2.5} />
                <path d="M34 42 Q 40 36, 46 40 M68 38 Q 74 32, 80 36 M52 30 Q 57 26, 62 29" stroke="#2e7d32" strokeWidth={2} fill="none" strokeLinecap="round" />
                <circle cx={30} cy={50} r={6} fill="#e53935" stroke={OUTLINE} strokeWidth={2} />
                <circle cx={78} cy={30} r={6} fill="#e53935" stroke={OUTLINE} strokeWidth={2} />
                <circle cx={55} cy={48} r={7} fill="#d4efb5" stroke="#2e7d32" strokeWidth={2.5} />
                <circle cx={55} cy={48} r={2} fill="#2e7d32" />
                <circle cx={92} cy={50} r={6} fill="#d4efb5" stroke="#2e7d32" strokeWidth={2.5} />
                <rect x={40} y={24} width={9} height={8} rx={2} fill="#e0b060" stroke={OUTLINE} strokeWidth={2} transform="rotate(-15 44 28)" />

                {/* The bowl, looking back over its shoulder */}
                <path d="M10 58 L 100 58 C 98 80, 82 92, 55 92 C 28 92, 12 80, 10 58 Z" fill="#4f62c9" stroke={OUTLINE} strokeWidth={3} strokeLinejoin="round" />
                <path d="M14 61 H 96" stroke="#c9d3ff" strokeWidth={3} strokeLinecap="round" />
                <ellipse cx={60} cy={72} rx={6} ry={7} fill="#fff" stroke={OUTLINE} strokeWidth={2} />
                <ellipse cx={76} cy={72} rx={6} ry={7} fill="#fff" stroke={OUTLINE} strokeWidth={2} />
                <circle cx={63} cy={73} r={2.6} fill={OUTLINE} />
                <circle cx={79} cy={73} r={2.6} fill={OUTLINE} />
                <path d="M54 63 L 64 61 M72 61 L 82 64" stroke="#fff" strokeWidth={2.5} strokeLinecap="round" />
                <ellipse cx={70} cy={84} rx={4} ry={4.5} fill="#16161d" />
                <path className="lc-sweat" d="M92 66 q 5 6, 0 9 q -5 -3, 0 -9 Z" fill="#bfe6ff" stroke={OUTLINE} strokeWidth={1.2} />
            </g>

            {/* Bits of lettuce flying off behind it */}
            <path className="lc-bit" d="M80 30 q 6 -6, 10 0 q -5 5, -10 0 Z" fill="#66bb6a" stroke={OUTLINE} strokeWidth={1.2} />
            <path className="lc-bit lc-bit-2" d="M70 26 q 6 -6, 10 0 q -5 5, -10 0 Z" fill="#7cc96a" stroke={OUTLINE} strokeWidth={1.2} />
            <path className="lc-bit lc-bit-3" d="M86 40 q 6 -6, 10 0 q -5 5, -10 0 Z" fill="#4caf50" stroke={OUTLINE} strokeWidth={1.2} />
            <Speed d="M98 80 H 110 M96 90 H 108" />
        </svg>
    );
}

/** Runs the chase once, `delay` ms after it mounts. */
export default function LobsterChase({ delay }) {
    const [running, setRunning] = useState(false);
    const [time, setTime] = useState(5);

    useEffect(() => {
        const timer = setTimeout(() => {
            // About the same speed on any screen, but never a blur on a phone or a crawl on a wide desktop
            const width = window.innerWidth || 400;
            setTime(Math.min(8, Math.max(4, (width + 300) / 280)));
            setRunning(true);
        }, delay);
        return () => clearTimeout(timer);
    }, [delay]);

    if (!running) return null;
    return createPortal(
        <div className="lc-band" aria-hidden="true">
            <div
                className="lc-chase"
                style={{ animationDuration: `${time}s` }}
                onAnimationEnd={(e) => { if (e.target === e.currentTarget) setRunning(false); }}
            >
                <Salad />
                <Lobster />
            </div>
        </div>,
        document.body,
    );
}
