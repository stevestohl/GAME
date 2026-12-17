import React from 'react';

/**
 * 🍔 The Snack Attack deck's background (AnimatedBackground, theme 'snacks'): a drive-thru's parking lot at closing
 * time. A dusk sky going to night with twinkling stars and a moon, the town's skyline with its windows lit, and
 * the lot along the bottom: lamp posts with pools of light, parking stripes and a dashed lane line. The lobby's
 * burger couch sits on that lot. It's all in the background layer, so it's always behind the cards, the QR code
 * and the text. Its colours and motion are in styles/snackdeck.css.
 */

// Stars: [x, y, radius] in the 1600 x 900 picture
const STARS = [
    [60, 70, 2], [210, 160, 1.4], [330, 60, 2.2], [470, 220, 1.6], [560, 110, 1.4], [700, 40, 2], [760, 250, 1.2],
    [880, 150, 1.8], [990, 70, 1.4], [1080, 230, 2], [1180, 110, 1.6], [1290, 40, 2.2], [1380, 190, 1.4],
    [1470, 90, 1.8], [1560, 230, 1.4], [150, 300, 1.2], [640, 330, 1.2], [1240, 320, 1.4],
];

// The skyline: one silhouette, and the windows still lit
const CITY = 'M 0 640 V 560 H 46 V 532 H 96 V 574 H 140 V 506 H 184 V 552 H 236 V 520 H 284 V 640 Z ' +
    'M 300 640 V 584 H 352 V 556 H 398 V 596 H 446 V 640 Z ' +
    'M 1080 640 V 576 H 1118 V 532 H 1160 V 566 H 1214 V 512 H 1262 V 560 H 1310 V 640 Z ' +
    'M 1330 640 V 548 H 1376 V 506 H 1424 V 546 H 1470 V 572 H 1520 V 530 H 1600 V 640 Z';
const WINDOWS = [
    [60, 546], [110, 560], [150, 524], [160, 540], [196, 566], [250, 534], [366, 570], [412, 606], [1130, 548],
    [1176, 580], [1226, 528], [1236, 546], [1276, 576], [1390, 522], [1402, 540], [1436, 560], [1540, 546], [1560, 566],
];

function LampPost({ x, flip = 1 }) {
    // A tall parking-lot lamp, its head leaning over the lot, and the pool of light under it
    return (
        <g>
            <ellipse cx={x + flip * 70} cy={760} rx={190} ry={44} fill="url(#gt-snack-pool)" />
            <path d={`M ${x} 742 V 470 Q ${x} 448 ${x + flip * 22} 448 H ${x + flip * 66}`} fill="none" stroke="#151122" strokeWidth={9} strokeLinecap="round" />
            <path d={`M ${x + flip * 52} 442 h ${flip * 34} l ${flip * 6} 12 h ${flip * -46} Z`} fill="#151122" />
            <ellipse className="gt-snack-lamp" cx={x + flip * 69} cy={456} rx={20} ry={5} fill="#ffe7a3" />
        </g>
    );
}

export default function SnackBackdrop() {
    return (
        <svg className="gt-snack-scene" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
            <defs>
                <linearGradient id="gt-snack-sky" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#120d30" />
                    <stop offset="0.42" stopColor="#2e1c58" />
                    <stop offset="0.6" stopColor="#7a3474" />
                    <stop offset="0.71" stopColor="#ff8a5c" />
                </linearGradient>
                <linearGradient id="gt-snack-lot" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#4a4157" />
                    <stop offset="1" stopColor="#1d1925" />
                </linearGradient>
                <radialGradient id="gt-snack-pool">
                    <stop offset="0" stopColor="#ffd27a" stopOpacity="0.42" />
                    <stop offset="1" stopColor="#ffd27a" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="gt-snack-moon-glow">
                    <stop offset="0" stopColor="#fff4d6" stopOpacity="0.45" />
                    <stop offset="1" stopColor="#fff4d6" stopOpacity="0" />
                </radialGradient>
            </defs>

            {/* The sky, the stars and a moon */}
            <rect width="1600" height="640" fill="url(#gt-snack-sky)" />
            {STARS.map(([x, y, r], i) => (
                <circle key={i} className="gt-snack-star" cx={x} cy={y} r={r} fill="#fff" style={{ animationDelay: `${(-i * 0.7).toFixed(1)}s` }} />
            ))}
            <circle cx={1440} cy={150} r={80} fill="url(#gt-snack-moon-glow)" />
            <path d="M 1430 108 A 44 44 0 1 0 1478 168 A 34 34 0 1 1 1430 108 Z" fill="#fff4d6" />

            {/* The town, still up */}
            <path d={CITY} fill="#2a1d48" />
            {WINDOWS.map(([x, y], i) => <rect key={i} x={x} y={y} width={7} height={9} fill="#ffd27a" opacity={0.7} />)}

            {/* The lot: a curb, then asphalt with stripes and the drive-thru lane */}
            <rect y="640" width="1600" height="260" fill="url(#gt-snack-lot)" />
            <rect y="636" width="1600" height="10" fill="#8e8798" />
            <path d="M 120 900 L 200 700 M 330 900 L 380 700 M 1240 900 L 1210 700 M 1450 900 L 1400 700" stroke="#f3eedf" strokeWidth={5} opacity={0.3} />
            <path d="M 0 790 H 1600" stroke="#ffd23f" strokeWidth={6} strokeDasharray="46 32" opacity={0.45} />
            <LampPost x={70} />
            <LampPost x={1530} flip={-1} />
        </svg>
    );
}
