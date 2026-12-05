import React from 'react';

/**
 * 🌷 The Full Bloom deck's background (AnimatedBackground, theme 'spring').
 * Same look as the deck card: a spring sky running down to fresh grass, rolling hills along the bottom with
 * flowers growing out of them, and full-colour flowers, butterflies, a bee, a ladybug, a watering can and a
 * rain cloud drifting around the edges. All of it sits inside the background layer, so it's always behind
 * the cards, the QR code and the text. Its colours and motion are in styles/springdeck.css.
 */

const INK = '#26314a';
const GREEN = '#3fbf6b';
const LEAF = '#2a9a55';
const PINK = '#ff5fa2';
const PINK_LIGHT = '#ff9cc8';
const YELLOW = '#ffd23f';
const ORANGE = '#ff7a3d';
const VIOLET = '#9b5de5';
const VIOLET_LIGHT = '#c39bff';
const WHITE = '#fffaf0';
const SKY = '#5ab8ff';

// Petals around a centre, each one drawn pointing up and turned into place (as on the deck card)
const petals = (cx, cy, count, from, to, width, turn = 0) => Array.from({ length: count }, (_, i) => ({
    angle: turn + (i / count) * 360,
    d: `M ${cx} ${cy - from} Q ${cx + width} ${cy - (from + to) / 2} ${cx} ${cy - to} Q ${cx - width} ${cy - (from + to) / 2} ${cx} ${cy - from} Z`,
}));

function Petals({ cx, cy, list, fill, alt }) {
    return list.map(({ angle, d }, i) => (
        <path key={angle} d={d} transform={`rotate(${angle} ${cx} ${cy})`} fill={alt && i % 2 ? alt : fill} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
    ));
}

const STEM = (
    <>
        <path d="M50 100 V60" stroke={INK} strokeWidth="7" strokeLinecap="round" />
        <path d="M50 100 V60" stroke={LEAF} strokeWidth="3.6" strokeLinecap="round" />
        <path d="M50 86 Q64 72 76 78 Q64 90 50 86 Z" fill={GREEN} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
    </>
);

const SUNFLOWER_BACK = petals(50, 36, 14, 10, 32, 6.5, 13);
const SUNFLOWER_FRONT = petals(50, 36, 14, 10, 29, 6);
const DAISY = petals(50, 50, 12, 8, 36, 7.5);

function Sunflower() {
    return (
        <>
            {STEM}
            <Petals cx={50} cy={36} list={SUNFLOWER_BACK} fill="#f59a23" />
            <Petals cx={50} cy={36} list={SUNFLOWER_FRONT} fill={YELLOW} />
            <circle cx="50" cy="36" r="12" fill="#7a4a1f" stroke={INK} strokeWidth="2.4" />
            {[[46, 32], [54, 32], [50, 39], [44.5, 38], [55.5, 38], [50, 30]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.4" fill="#c8893f" />)}
            <path d="M44 42 Q50 46 56 42" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        </>
    );
}

function Tulip({ color, light }) {
    return (
        <>
            {STEM}
            <path d="M50 80 Q36 70 32 58 Q44 62 50 72 Z" fill={LEAF} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M30 26 Q28 60 50 62 Q72 60 70 26 L60 38 L50 18 L40 38 Z" fill={color} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
            <path d="M40 40 Q50 30 60 40 Q60 56 50 58 Q40 56 40 40 Z" fill={light} />
        </>
    );
}

function Daisy({ petal, alt, center }) {
    return (
        <>
            <Petals cx={50} cy={50} list={DAISY} fill={petal} alt={alt} />
            <circle cx="50" cy="50" r="11" fill={center} stroke={INK} strokeWidth="2.4" />
            <circle cx="46" cy="46" r="3" fill="rgba(255, 255, 255, 0.55)" />
        </>
    );
}

// A daisy on a stem, for the hills (its head shrunk to sit on top)
function TallDaisy(props) {
    return (
        <>
            {STEM}
            <g transform="translate(20 8) scale(0.6)"><Daisy {...props} /></g>
        </>
    );
}

function Butterfly({ wing, inner }) {
    return (
        <>
            <g className="gt-garden-wings">
                <path d="M48 46 Q30 14 12 24 Q4 40 22 52 Q34 56 48 50 Z" fill={wing} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
                <path d="M52 46 Q70 14 88 24 Q96 40 78 52 Q66 56 52 50 Z" fill={wing} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
                <path d="M48 54 Q30 58 24 72 Q30 86 42 76 Q48 68 48 56 Z" fill={inner} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
                <path d="M52 54 Q70 58 76 72 Q70 86 58 76 Q52 68 52 56 Z" fill={inner} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
                <circle cx="26" cy="34" r="4.5" fill={WHITE} stroke={INK} strokeWidth="1.6" />
                <circle cx="74" cy="34" r="4.5" fill={WHITE} stroke={INK} strokeWidth="1.6" />
            </g>
            <ellipse cx="50" cy="54" rx="4" ry="18" fill={INK} />
            <circle cx="50" cy="34" r="5" fill={INK} />
            <path d="M48 30 Q42 18 36 16 M52 30 Q58 18 64 16" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
            <circle cx="36" cy="16" r="2.4" fill={INK} />
            <circle cx="64" cy="16" r="2.4" fill={INK} />
        </>
    );
}

function Bee() {
    return (
        <>
            <path d="M4 70 Q14 54 26 66 Q34 74 30 58" fill="none" stroke={WHITE} strokeWidth="3" strokeLinecap="round" strokeDasharray="1 7" />
            <g className="gt-garden-wings">
                <ellipse cx="48" cy="30" rx="12" ry="17" transform="rotate(-24 48 30)" fill="rgba(255, 255, 255, 0.92)" stroke={INK} strokeWidth="2.2" />
                <ellipse cx="62" cy="30" rx="11" ry="15" transform="rotate(20 62 30)" fill="rgba(255, 255, 255, 0.92)" stroke={INK} strokeWidth="2.2" />
            </g>
            <ellipse cx="56" cy="56" rx="26" ry="18" fill={YELLOW} stroke={INK} strokeWidth="3" />
            <path d="M50 39 Q46 56 50 73 M62 39 Q66 56 62 73" fill="none" stroke={INK} strokeWidth="6" />
            <path d="M82 52 L94 56 L82 60" fill={INK} />
            <circle cx="38" cy="52" r="3.2" fill={INK} />
            <circle cx="37" cy="51" r="1" fill={WHITE} />
            <path d="M34 60 Q38 64 42 61" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
            <path d="M38 40 Q32 28 26 26 M44 38 Q42 26 38 22" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        </>
    );
}

function Ladybug() {
    return (
        <>
            <path d="M28 40 L16 30 M28 56 L12 58 M30 70 L18 82 M72 40 L84 30 M72 56 L88 58 M70 70 L82 82" stroke={INK} strokeWidth="3" strokeLinecap="round" />
            <path d="M50 22 Q24 22 22 32 L78 32 Q76 22 50 22 Z" fill={INK} />
            <circle cx="40" cy="22" r="3" fill={WHITE} />
            <circle cx="60" cy="22" r="3" fill={WHITE} />
            <path d="M22 34 Q20 84 50 86 Q80 84 78 34 Z" fill="#e8332b" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            <path d="M50 34 V86" stroke={INK} strokeWidth="2.6" />
            {[[36, 48, 6], [64, 48, 6], [34, 68, 5], [66, 68, 5]].map(([x, y, r]) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill={INK} />)}
            <path d="M30 40 Q34 36 40 36" fill="none" stroke="rgba(255, 255, 255, 0.6)" strokeWidth="3" strokeLinecap="round" />
        </>
    );
}

function WateringCan() {
    return (
        <>
            <g className="gt-garden-drops">
                {[[10, 70], [16, 82], [6, 88], [22, 94]].map(([x, y]) => <path key={`${x}${y}`} d={`M${x} ${y - 6} Q${x + 3.5} ${y} ${x} ${y + 2} Q${x - 3.5} ${y} ${x} ${y - 6} Z`} fill={SKY} stroke={INK} strokeWidth="1.4" />)}
            </g>
            <path d="M34 50 L10 30 L6 38 L30 58 Z" fill="#2fa4a8" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
            <ellipse cx="7" cy="33" rx="3.5" ry="6" transform="rotate(-40 7 33)" fill="#a6e6e8" stroke={INK} strokeWidth="2" />
            <path d="M64 42 Q90 40 90 60 Q90 76 74 78" fill="none" stroke={INK} strokeWidth="8" strokeLinecap="round" />
            <path d="M64 42 Q90 40 90 60 Q90 76 74 78" fill="none" stroke="#2fa4a8" strokeWidth="4" strokeLinecap="round" />
            <path d="M28 44 H76 L72 88 H32 Z" fill="#38c3c7" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            <rect x="24" y="38" width="56" height="9" rx="4" fill="#2fa4a8" stroke={INK} strokeWidth="2.6" />
            <path d="M44 58 l3 6 l6 1 l-4.5 4 l1 6 l-5.5 -3 l-5.5 3 l1 -6 l-4.5 -4 l6 -1 Z" fill={YELLOW} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M36 52 V80" stroke="rgba(255, 255, 255, 0.5)" strokeWidth="3" strokeLinecap="round" />
        </>
    );
}

function RainCloud() {
    return (
        <>
            <g className="gt-garden-drops">
                {[[30, 76], [46, 86], [62, 76], [76, 88], [38, 96]].map(([x, y]) => <path key={`${x}${y}`} d={`M${x} ${y - 7} Q${x + 4} ${y} ${x} ${y + 2} Q${x - 4} ${y} ${x} ${y - 7} Z`} fill={SKY} stroke={INK} strokeWidth="1.6" />)}
            </g>
            <path d="M20 64 Q6 64 8 50 Q10 38 24 40 Q26 22 44 22 Q58 20 64 34 Q76 28 86 38 Q96 48 88 60 Q84 66 74 64 Z" fill={WHITE} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            <circle cx="40" cy="48" r="2.6" fill={INK} />
            <circle cx="60" cy="48" r="2.6" fill={INK} />
            <path d="M44 56 Q50 60 56 56" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
            <ellipse cx="34" cy="55" rx="4" ry="2.4" fill={PINK_LIGHT} />
            <ellipse cx="66" cy="55" rx="4" ry="2.4" fill={PINK_LIGHT} />
        </>
    );
}

const Petal = ({ color }) => <path d="M20 60 Q40 20 80 30 Q70 70 20 60 Z" fill={color} stroke={INK} strokeWidth="3" strokeLinejoin="round" />;

const ART = {
    sunflower: <Sunflower />,
    tulipPink: <Tulip color={PINK} light={PINK_LIGHT} />,
    tulipOrange: <Tulip color={ORANGE} light="#ffb07a" />,
    tulipViolet: <Tulip color={VIOLET} light={VIOLET_LIGHT} />,
    daisyWhite: <Daisy petal={WHITE} center={YELLOW} />,
    daisyViolet: <Daisy petal={VIOLET} alt={VIOLET_LIGHT} center={YELLOW} />,
    daisyPink: <Daisy petal={PINK} alt={PINK_LIGHT} center="#ffe9a8" />,
    tallWhite: <TallDaisy petal={WHITE} center={YELLOW} />,
    tallViolet: <TallDaisy petal={VIOLET} alt={VIOLET_LIGHT} center={YELLOW} />,
    tallPink: <TallDaisy petal={PINK} alt={PINK_LIGHT} center="#ffe9a8" />,
    butterflyPink: <Butterfly wing={PINK} inner={YELLOW} />,
    butterflyBlue: <Butterfly wing="#3aa0ff" inner={VIOLET_LIGHT} />,
    bee: <Bee />,
    ladybug: <Ladybug />,
    wateringCan: <WateringCan />,
    rainCloud: <RainCloud />,
    petalPink: <Petal color={PINK_LIGHT} />,
    petalViolet: <Petal color={VIOLET_LIGHT} />,
};

// Where each piece drifts. Sizes are in vmin (with a floor in px, so a phone still gets a readable flower),
// and everything hugs the edges, where the cards in the middle don't sit.
const PIECES = [
    // (none in the top middle, where the TV's headings and the prompt sit)
    { art: 'sunflower',     top: '3%',  left: '1.5%', size: 17, dur: 36, delay: 0,   rot: -8 },
    { art: 'rainCloud',     top: '23%', left: '0.5%', size: 11, dur: 44, delay: -4,  rot: -4 },
    { art: 'tulipPink',     top: '38%', left: '-1%',  size: 16, dur: 46, delay: -6,  rot: 6 },
    { art: 'daisyWhite',    top: '62%', left: '10%',  size: 10, dur: 38, delay: -12, rot: 16 },
    { art: 'butterflyBlue', top: '50%', left: '20%',  size: 8,  dur: 32, delay: -14, rot: -12 },
    { art: 'butterflyPink', top: '12%', left: '90%',  size: 11, dur: 30, delay: -9,  rot: 14 },
    { art: 'daisyViolet',   top: '31%', left: '91%',  size: 10, dur: 38, delay: -17, rot: 10 },
    { art: 'bee',           top: '39%', left: '81%',  size: 8,  dur: 26, delay: -3,  rot: 6 },
    { art: 'daisyPink',     top: '47%', left: '91%',  size: 9,  dur: 35, delay: -19, rot: -4 },
    { art: 'wateringCan',   top: '58%', left: '85%',  size: 13, dur: 42, delay: -21, rot: -10 },
    { art: 'ladybug',       top: '73%', left: '78%',  size: 5,  dur: 41, delay: -28, rot: -18 },
    { art: 'tulipOrange',   top: '72%', left: '93%',  size: 10, dur: 40, delay: -25, rot: -6 },
    { art: 'petalPink',     top: '34%', left: '4%',   size: 3,  dur: 26, delay: -2,  rot: 12 },
    { art: 'petalViolet',   top: '44%', left: '76%',  size: 4,  dur: 31, delay: -11, rot: 40 },
    { art: 'petalPink',     top: '60%', left: '28%',  size: 3,  dur: 29, delay: -16, rot: -30 },
];

// Flowers growing on the hills: which, where (left, in %), how tall (vmin), and where its foot is (from the
// top of the hills' strip, in %: always on the grass, never in the sky above it)
const MEADOW = [
    ['tulipPink', 3, 7, 62], ['tallWhite', 9, 6, 48], ['tulipOrange', 15, 6, 56], ['tallViolet', 22, 6, 44],
    ['tulipViolet', 30, 6, 62], ['tallWhite', 37, 5, 52], ['tulipPink', 44, 6, 70], ['tallPink', 52, 6, 56],
    ['tulipOrange', 59, 6, 66], ['tallWhite', 66, 5, 40], ['tulipViolet', 73, 6, 58], ['tallViolet', 80, 5, 34],
    ['tulipPink', 87, 7, 60], ['tallWhite', 94, 6, 46],
];

export default function GardenBackdrop() {
    return (
        <>
            <div className="gt-garden-sun" />

            {PIECES.map((p, i) => (
                <div
                    key={i}
                    className="gt-floater gt-garden-piece"
                    style={{
                        top: p.top,
                        left: p.left,
                        '--size': p.size,
                        '--dur': `${p.dur}s`,
                        '--delay': `${p.delay}s`,
                        '--rot': `${p.rot}deg`,
                    }}
                >
                    <svg viewBox="0 0 100 100" className="gt-garden-svg">{ART[p.art]}</svg>
                </div>
            ))}

            {/* The hills along the bottom, with flowers growing out of them */}
            <div className="gt-garden-meadow">
                <svg className="gt-garden-hills" viewBox="0 0 100 40" preserveAspectRatio="none">
                    <path d="M0 18 Q14 4 30 14 Q46 24 62 10 Q80 -2 100 14 V40 H0 Z" fill="#7fd77a" />
                    <path d="M0 26 Q20 14 40 24 Q58 33 76 20 Q90 12 100 22 V40 H0 Z" fill="#43b85c" />
                </svg>
                {MEADOW.map(([art, left, size, down], i) => (
                    <div key={i} className="gt-garden-sprout" style={{ left: `${left}%`, '--size': size, '--down': `${down}%`, '--sway-delay': `${-i * 0.7}s` }}>
                        <svg viewBox="0 0 100 100" className="gt-garden-svg">{ART[art]}</svg>
                    </div>
                ))}
            </div>
        </>
    );
}
