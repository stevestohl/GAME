import React from 'react';

/**
 * 🃏 One card deck (expansion), drawn as a tall glass playing card.
 * Used on the games' setup screens.
 *
 * Pass `selected` (true/false) to use it as a pick-one toggle;
 * leave it undefined for a plain "tap to go" button.
 */

// 🎄 The Holiday deck's wreath: leaves around a ring, each tilted along the circle
const WREATH_LEAVES = Array.from({ length: 22 }, (_, i) => {
    const angle = (i / 22) * 360;
    const radius = i % 2 ? 36 : 28;
    return { angle, radius, fill: ['#0b4a2c', '#7fe3a6', '#1f8f57'][i % 3] };
});

// 🌷 The Full Bloom deck's flowers: petals around a centre, each one drawn pointing up and turned into place.
// `from`/`to` are how far from the centre a petal starts and ends, `width` how fat it is.
const petals = (cx, cy, count, from, to, width, turn = 0) => Array.from({ length: count }, (_, i) => ({
    angle: turn + (i / count) * 360,
    d: `M ${cx} ${cy - from} Q ${cx + width} ${cy - (from + to) / 2} ${cx} ${cy - to} Q ${cx - width} ${cy - (from + to) / 2} ${cx} ${cy - from} Z`,
}));
const SUNFLOWER_BACK = petals(50, 30, 12, 6, 20, 4.2, 15);
const SUNFLOWER_FRONT = petals(50, 30, 12, 6, 18, 4);
const DAISY = petals(78, 47, 10, 3, 14, 3.4);

// 🍩 The Snack Attack deck's donut sprinkles: dotted round the icing, each one tipped a different way
const SPRINKLES = ['#fff', '#ffd23f', '#ff4fd8', '#fff', '#7a4a1f', '#ffd23f', '#ff4fd8', '#fff'].map((color, i) => {
    const angle = (i / 8) * 2 * Math.PI + 0.3;
    return { color, x: 80 + 9 * Math.cos(angle), y: 22 + 9 * Math.sin(angle), turn: i * 67 };
});

// Glass artwork, keyed by the deck's `icon` in cardDecks.js
const ICONS = {
    // 🌷 Full Bloom: a clay pot bursting with a sunflower, a pink tulip and a violet daisy, and a bee doing laps
    spring: (
        <>
            {/* Stems (a white edge under each green line) and leaves */}
            {['M 50 71 V 36', 'M 45 71 Q 31 69 25 60', 'M 55 71 Q 74 68 78 50'].map((d) => (
                <g key={d} fill="none" strokeLinecap="round">
                    <path d={d} stroke="#fff" strokeWidth="5.6" />
                    <path d={d} stroke="#1f8a4c" strokeWidth="3" />
                </g>
            ))}
            <path d="M 50 62 Q 59 51 69 55 Q 60 64 50 62 Z" fill="#3fbf6b" stroke="#fff" strokeWidth="1.2" strokeLinejoin="round" />
            <path d="M 50 66 Q 41 55 31 59 Q 40 68 50 66 Z" fill="#2fa65a" stroke="#fff" strokeWidth="1.2" strokeLinejoin="round" />

            {/* The tulip */}
            <path d="M 16 43 Q 15 60 25 61 Q 35 60 34 43 L 29.5 49 L 25 40 L 20.5 49 Z" fill="#ff5fa2" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M 21 50 Q 25 44 29 50 Q 29 57 25 58.5 Q 21 57 21 50 Z" fill="#ff8fc0" />

            {/* The daisy */}
            {DAISY.map(({ angle, d }, i) => (
                <path key={angle} d={d} transform={`rotate(${angle} 78 47)`} fill={i % 2 ? '#b98cff' : '#9b5de5'} stroke="#fff" strokeWidth="0.9" strokeLinejoin="round" />
            ))}
            <circle cx="78" cy="47" r="4.4" fill="#ffd23f" stroke="#fff" strokeWidth="1" />

            {/* The sunflower */}
            {SUNFLOWER_BACK.map(({ angle, d }) => (
                <path key={angle} d={d} transform={`rotate(${angle} 50 30)`} fill="#f59a23" stroke="#fff" strokeWidth="0.9" strokeLinejoin="round" />
            ))}
            {SUNFLOWER_FRONT.map(({ angle, d }) => (
                <path key={angle} d={d} transform={`rotate(${angle} 50 30)`} fill="#ffd23f" stroke="#fff" strokeWidth="0.9" strokeLinejoin="round" />
            ))}
            <circle cx="50" cy="30" r="7.5" fill="#7a4a1f" stroke="#fff" strokeWidth="1.2" />
            {[[47.5, 28], [52.5, 28], [50, 32.5], [46.5, 32], [53.5, 32]].map(([x, y]) => (
                <circle key={`${x}${y}`} cx={x} cy={y} r="0.9" fill="#c8893f" />
            ))}

            {/* The clay pot */}
            <path d="M 32 77 H 68 L 63 96 H 37 Z" fill="#d8622f" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
            <rect x="29" y="69" width="42" height="9" rx="2.5" fill="#f08a4b" stroke="#fff" strokeWidth="1.4" />
            <path d="M 37 81 L 39.5 92" stroke="rgba(255, 255, 255, 0.55)" strokeWidth="2" strokeLinecap="round" />

            {/* A bee, looping in from the top */}
            <path d="M 60 9 Q 67 1 73 8 Q 77 14 80 15" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="0.5 3.4" />
            <g transform="rotate(-14 86 17)">
                <ellipse cx="84" cy="11.5" rx="3.6" ry="4.6" transform="rotate(-25 84 11.5)" fill="#fff" fillOpacity="0.9" stroke="#1f1f2b" strokeWidth="0.8" />
                <ellipse cx="88.5" cy="11.5" rx="3.2" ry="4.2" transform="rotate(20 88.5 11.5)" fill="#fff" fillOpacity="0.9" stroke="#1f1f2b" strokeWidth="0.8" />
                <ellipse cx="86" cy="17" rx="6.4" ry="4.4" fill="#ffd23f" stroke="#1f1f2b" strokeWidth="1.2" />
                <path d="M 84 13 V 21 M 88 13 V 21" stroke="#1f1f2b" strokeWidth="1.8" />
                <path d="M 92.2 16 L 95 17 L 92.2 18" fill="#1f1f2b" />
                <circle cx="81.4" cy="16" r="0.9" fill="#1f1f2b" />
            </g>

            {/* A couple of loose petals drifting off */}
            <path d="M 9 28 Q 13 23 16 28 Q 13 32 9 28 Z" fill="#ff8fc0" stroke="#fff" strokeWidth="0.8" transform="rotate(-20 12.5 28)" />
            <path d="M 88 74 Q 92 69 95 74 Q 92 78 88 74 Z" fill="#b98cff" stroke="#fff" strokeWidth="0.8" transform="rotate(25 91.5 74)" />
        </>
    ),

    // 🍔 Snack Attack: a cheeseburger with a bite out of it, a carton of fries and a sprinkle donut
    snacks: (
        <>
            {/* Fries, then the striped carton in front of them */}
            {[[12, 22, -12], [17, 15, -6], [22, 19, -1], [27, 13, 5], [32, 19, 11]].map(([x, top, turn]) => (
                <rect key={x} x={x - 2.3} y={top} width="4.6" height={40 - top} rx="1.2" transform={`rotate(${turn} ${x} 40)`} fill="#ffd23f" stroke="#fff" strokeWidth="0.9" />
            ))}
            <path d="M 8 34 Q 23 39 38 34 L 34 72 H 12 Z" fill="#fff6d8" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M 17 37.5 L 18 72 M 23 38.5 V 72 M 29 37.5 L 28 72" stroke="#e5262f" strokeWidth="2.6" />

            {/* The donut: dough, then teal icing and sprinkles */}
            <circle cx="80" cy="22" r="9" fill="none" stroke="#f2a541" strokeWidth="10" />
            <circle cx="80" cy="22" r="9" fill="none" stroke="#5ce1e6" strokeWidth="7.2" />
            <circle cx="80" cy="22" r="14" fill="none" stroke="#fff" strokeWidth="1.2" />
            <circle cx="80" cy="22" r="4" fill="none" stroke="#fff" strokeWidth="1.2" />
            {SPRINKLES.map(({ color, x, y, turn }) => (
                <path key={turn} d="M -1.5 0 H 1.5" transform={`translate(${x} ${y}) rotate(${turn})`} stroke={color} strokeWidth="1.5" strokeLinecap="round" />
            ))}

            {/* The burger, from the bottom up */}
            <path d="M 18 80 H 82 V 83 Q 82 91 73 91 H 27 Q 18 91 18 83 Z" fill="#e8913a" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
            <rect x="15" y="72" width="70" height="9.5" rx="4.75" fill="#6b3a1f" stroke="#fff" strokeWidth="1.4" />
            <path d="M 18 67.5 H 82 V 72 H 75 L 71 78 L 67 72 H 39 L 35 77 L 31 72 H 18 Z" fill="#ffd23f" stroke="#fff" strokeWidth="1" strokeLinejoin="round" />
            <path d="M 15 65 H 85 V 68 q -3.5 4 -7 0 t -7 0 t -7 0 t -7 0 t -7 0 t -7 0 t -7 0 t -7 0 t -7 0 t -7 0 Z" fill="#5fd068" stroke="#fff" strokeWidth="1" strokeLinejoin="round" />
            {/* The top bun, with three tooth marks out of its right shoulder */}
            <path d="M 18 66 C 18 51 32 45 50 45 C 61 45 68 46 73 48.5 A 3.6 3.6 0 0 0 75.5 54.5 A 3.6 3.6 0 0 0 80 58 A 3.2 3.2 0 0 0 82.6 62.5 L 82 66 Z" fill="#f2a541" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M 25 58 Q 28 51 36 48.5" fill="none" stroke="rgba(255, 255, 255, 0.6)" strokeWidth="2" strokeLinecap="round" />
            {[[34, 54, -30], [42, 50, -10], [51, 49.5, 10], [60, 51, 25], [46, 56, 0], [56, 56.5, 15], [38, 59, -20]].map(([x, y, turn]) => (
                <ellipse key={`${x}${y}`} cx={x} cy={y} rx="1.9" ry="1.05" transform={`rotate(${turn} ${x} ${y})`} fill="#fff6d8" />
            ))}
            {/* Crumbs flying off the bite */}
            {[[87, 50, 10], [91.5, 56, 50], [88, 61.5, -20]].map(([x, y, turn]) => (
                <path key={`${x}${y}`} d="M -1.5 -1 L 1.4 -1.4 L 1.6 1.2 L -1.2 1.5 Z" transform={`translate(${x} ${y}) rotate(${turn})`} fill="#f2a541" stroke="#fff" strokeWidth="0.7" strokeLinejoin="round" />
            ))}
        </>
    ),

    holiday: (
        <>
            <circle cx="50" cy="48" r="32" fill="none" stroke="#0a3f26" strokeWidth="17" />
            {WREATH_LEAVES.map(({ angle, radius, fill }) => (
                <path key={angle} transform={`rotate(${angle} 50 48) translate(50 ${48 - radius}) rotate(58)`} d="M -9 0 Q 0 -6.5 9 0 Q 0 6.5 -9 0 Z" fill={fill} stroke="#07331e" strokeWidth="0.8" />
            ))}
            {[[50, 12], [79, 28], [84, 60], [64, 80], [21, 66], [17, 33], [33, 19], [68, 17]].map(([x, y]) => (
                <circle key={`${x}${y}`} cx={x} cy={y} r="3.1" fill="#e5262f" stroke="#fff" strokeWidth="0.9" />
            ))}
            {/* The bow */}
            <path d="M 50 80 L 38 96 L 44 96 L 50 86 Z M 50 80 L 62 96 L 56 96 L 50 86 Z" fill="#b91c26" stroke="#fff" strokeWidth="1" strokeLinejoin="round" />
            <path d="M 50 80 Q 34 66 28 74 Q 26 84 50 80 Z M 50 80 Q 66 66 72 74 Q 74 84 50 80 Z" fill="#e5262f" stroke="#fff" strokeWidth="1.2" strokeLinejoin="round" />
            <circle cx="50" cy="79" r="4.2" fill="#ffd23f" stroke="#fff" strokeWidth="1" />
        </>
    ),
    // 🕺 Jeffinitely: the '70s rainbow, an '80s neon grid and a '90s squiggle, around a mixtape
    jeffinitely: (
        <>
            {/* '70s: a big rainbow sun */}
            <circle cx="50" cy="42" r="40" fill="#e8532b" />
            <circle cx="50" cy="42" r="33" fill="#f59a23" />
            <circle cx="50" cy="42" r="26" fill="#ffd23f" />
            <circle cx="50" cy="42" r="19" fill="#2ec4b6" />
            {/* '80s: a neon grid floor */}
            <rect x="3" y="58" width="94" height="35" rx="3" fill="#1a1147" />
            <path d="M 3 66 H 97 M 3 75 H 97 M 3 86 H 97 M 50 58 V 93 M 34 58 L 20 93 M 66 58 L 80 93 M 18 58 L -8 93 M 82 58 L 108 93" fill="none" stroke="#ff4fd8" strokeWidth="1.3" />
            {/* A mixtape */}
            <g transform="rotate(-6 50 56)">
                <rect x="20" y="37" width="60" height="38" rx="4" fill="#1f1f2b" stroke="#fff" strokeWidth="2" />
                <rect x="25" y="41" width="50" height="19" rx="2" fill="#fff6d8" />
                <path d="M 25 45 H 75" stroke="#ff4f9a" strokeWidth="2.6" />
                <path d="M 25 48.5 H 75" stroke="#2ec4b6" strokeWidth="2.6" />
                <circle cx="38" cy="55" r="4" fill="#1f1f2b" />
                <circle cx="62" cy="55" r="4" fill="#1f1f2b" />
                <path d="M 42 55 H 58" stroke="#1f1f2b" strokeWidth="3" />
                <path d="M 29 75 L 32 66 H 68 L 71 75" fill="#3a3a4d" stroke="#fff" strokeWidth="1.2" />
            </g>
            {/* '90s: a squiggle and some loud shapes */}
            <path d="M 6 16 q 5 -8 10 0 t 10 0 t 10 0" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M 84 8 L 96 22 L 78 24 Z" fill="#7ee081" stroke="#1f1f2b" strokeWidth="1.5" strokeLinejoin="round" />
            <circle cx="90" cy="52" r="5" fill="#ff4fd8" stroke="#1f1f2b" strokeWidth="1.5" />
            <rect x="3" y="44" width="10" height="10" fill="#18b6c9" stroke="#1f1f2b" strokeWidth="1.5" transform="rotate(20 8 49)" />
        </>
    ),
    // Two fanned cards with a sparkle
    core: (
        <>
            <g transform="rotate(14 50 82)">
                <rect x="28" y="16" width="44" height="62" rx="8" className="deck-glass" />
            </g>
            <g transform="rotate(-9 50 82)">
                <rect x="28" y="16" width="44" height="62" rx="8" className="deck-glass" />
                <path d="M35 34 V27 a4 4 0 0 1 4 -4 H47" className="deck-shine" />
                <path d="M50 31 Q52 45 66 47 Q52 49 50 63 Q48 49 34 47 Q48 45 50 31 Z" className="deck-solid" />
            </g>
        </>
    ),
    // Jack-o'-lantern
    halloween: (
        <>
            <path d="M46 27 q1 -13 12 -16 l4 6 q-7 3 -7 10 z" className="deck-glass" />
            <ellipse cx="33" cy="58" rx="21" ry="27" className="deck-glass" />
            <ellipse cx="67" cy="58" rx="21" ry="27" className="deck-glass" />
            <ellipse cx="50" cy="58" rx="19" ry="30" className="deck-glass" />
            <path d="M19 48 q4 -13 13 -16" className="deck-shine" />
            <path d="M30 52 l9 -11 l6 12 z" className="deck-solid" />
            <path d="M70 52 l-9 -11 l-6 12 z" className="deck-solid" />
            <path d="M50 55 l-4 7 h8 z" className="deck-solid" />
            <path d="M29 66 l7 4 l5 -5 l9 6 l9 -6 l5 5 l7 -4 q-5 16 -21 16 q-16 0 -21 -16 z" className="deck-solid" />
        </>
    ),
    // Speech bubble with a question mark
    trivia: (
        <>
            <path d="M16 14 H84 a10 10 0 0 1 10 10 V62 a10 10 0 0 1 -10 10 H50 L30 90 V72 H16 a10 10 0 0 1 -10 -10 V24 a10 10 0 0 1 10 -10 z" className="deck-glass" />
            <path d="M16 30 V26 a4 4 0 0 1 4 -4 H30" className="deck-shine" />
            <path d="M39 36 a11 11 0 1 1 16 9.5 q-5 3 -5 9" className="deck-line" />
            <circle cx="50" cy="63" r="3.5" className="deck-solid" />
        </>
    ),
    // A list with one answer crossed out
    list: (
        <>
            <rect x="22" y="10" width="56" height="80" rx="9" className="deck-glass" />
            <path d="M29 22 V18 a4 4 0 0 1 4 -4 H43" className="deck-shine" />
            <path d="M34 34 H66 M34 50 H66 M34 66 H56" className="deck-line" />
            <path d="M28 50 H72" className="deck-line" style={{ stroke: '#ffcf4a' }} />
        </>
    ),
    // Paw print
    animals: (
        <>
            <ellipse cx="24" cy="46" rx="9" ry="12" transform="rotate(-18 24 46)" className="deck-glass" />
            <ellipse cx="41" cy="27" rx="9" ry="12" transform="rotate(-6 41 27)" className="deck-glass" />
            <ellipse cx="60" cy="27" rx="9" ry="12" transform="rotate(6 60 27)" className="deck-glass" />
            <ellipse cx="77" cy="46" rx="9" ry="12" transform="rotate(18 77 46)" className="deck-glass" />
            <path d="M50 48 c-14 0 -25 13 -25 25 c0 9 7 14 14 14 c5 0 7 -3 11 -3 c4 0 6 3 11 3 c7 0 14 -5 14 -14 c0 -12 -11 -25 -25 -25 z" className="deck-solid" />
        </>
    ),
};

export default function DeckCard({ deck, index = 0, selected, disabled, onClick, ariaLabel, compact }) {
    const isToggle = selected !== undefined;

    return (
        <button
            type="button"
            className={`glass-btn cc-deck-card ${selected ? 'selected' : ''} ${compact ? 'compact' : ''}`}
            disabled={disabled}
            onClick={onClick}
            aria-label={ariaLabel || `${deck.title} deck`}
            aria-pressed={isToggle ? selected : undefined}
            style={{
                '--deck-from': deck.colors[0],
                '--deck-to': deck.colors[1],
                ...(deck.background ? { background: deck.background } : {}),
                '--shimmer-delay': `${index * 0.4}s`,
            }}
        >
            <span className="cc-deck-tag">{selected ? '✓ Selected' : deck.tag}</span>
            {deck.hidden && <span className="gt-hidden-badge cc-deck-hidden">Hidden</span>}
            <svg viewBox="0 0 100 100" className="cc-deck-icon" aria-hidden="true">
                {ICONS[deck.icon] || ICONS.core}
            </svg>
            <span className="cc-deck-title">{deck.title}</span>
            <span className="cc-deck-desc">{deck.description}</span>
        </button>
    );
}
