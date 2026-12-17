import React from 'react';

/**
 * 🎨 Game button artwork, drawn in code so it always matches the site's colours:
 * a pink-to-orange glass tile with a white line icon and the game's name.
 *
 *   <GameTile game="couchcast" />        square tile
 *   <GameTile game="join" wide />        wide banner (the Join Room button)
 */

// A shredded torso (shoulders, pecs, six-pack, V-taper), centered on x = 100, for the Throuple Trouble tile
const torso = (fill) => (
    <>
        <path d="M92 27 L92 15 M108 27 L108 15" />
        {/* Traps into round shoulder caps, then a V-taper down to the waist */}
        <path d="M100 27 C110 27 116 21 124 23 C134 25 140 33 138 45 C137 52 132 56 128 58 C126 74 122 89 118 104 L82 104 C78 89 74 74 72 58 C68 56 63 52 62 45 C60 33 66 25 76 23 C84 21 90 27 100 27 Z" fill={fill} />
        {/* Shoulder lines, pecs, the line down the middle and a six-pack */}
        <path d="M68 42 C70 49 74 53 78 56 M132 42 C130 49 126 53 122 56" strokeWidth="3" />
        <path d="M77 45 C83 58 95 58 99 50 M101 50 C105 58 117 58 123 45" />
        <path d="M100 52 L100 100" strokeWidth="3.5" />
        <path d="M88 68 h9 M103 68 h9 M89 80 h8 M103 80 h8 M90 92 h7 M103 92 h7" strokeWidth="3.5" />
    </>
);

const ICONS = {
    // 💪💪💪 Throuple Trouble: three shredded torsos, the middle one in front
    throuple: (
        <>
            <g transform="translate(50 26) scale(0.72) translate(-100 0)">{torso('#c02a88')}</g>
            <g transform="translate(150 26) scale(0.72) translate(-100 0)">{torso('#9223b8')}</g>
            <g transform="translate(0 2)">{torso('#ab27a3')}</g>
        </>
    ),
    // A cheeky peach (two round cheeks), with cast waves and a sparkle
    couchcast: (
        <>
            <path d="M100 64 C90 44 50 46 52 82 C54 108 82 120 100 106 C118 120 146 108 148 82 C150 46 110 44 100 64 Z" />
            <path d="M100 66 Q95 86 100 104" />
            <path d="M96 46 Q80 30 68 40 Q82 52 96 46 Z" />
            <path d="M100 50 Q116 34 130 42 Q116 56 100 50 Z" />
            <path d="M150 46 a10 10 0 0 1 10 10 M150 36 a20 20 0 0 1 20 20" />
            <path d="M40 96 q2 8 9 9 q-7 1 -9 9 q-2 -8 -9 -9 q7 -1 9 -9 z" strokeWidth="3" />
        </>
    ),
    // The same cheeky peach, flipped upside down, between two curved "flip" arrows
    reflipped: (
        <>
            <g transform="translate(100 66) scale(0.82) rotate(180) translate(-100 -80)">
                <path d="M100 64 C90 44 50 46 52 82 C54 108 82 120 100 106 C118 120 146 108 148 82 C150 46 110 44 100 64 Z" />
                <path d="M100 66 Q95 86 100 104" />
                <path d="M96 46 Q80 30 68 40 Q82 52 96 46 Z" />
                <path d="M100 50 Q116 34 130 42 Q116 56 100 50 Z" />
            </g>
            <path d="M42 40 Q26 68 42 96" strokeWidth="4" />
            <path d="M34 90 L42 96 L48 87" strokeWidth="4" />
            <path d="M158 96 Q174 68 158 40" strokeWidth="4" />
            <path d="M166 46 L158 40 L152 49" strokeWidth="4" />
        </>
    ),
    // A slim young thing with a swoopy quiff, crop top and short shorts: hand on hip,
    // the other wrist flopped just so... and a question
    triviacast: (
        <>
            {/* Head with a swoop of hair over the forehead */}
            <circle cx="88" cy="40" r="10" />
            <path d="M77 37 q1 -15 17 -15 q9 0 12 8 q-9 -4 -17 2 q-5 4 -12 5 z" />
            {/* Neck, crop top, bare midriff, short shorts */}
            <path d="M88 50 V55" />
            <path d="M77 58 Q88 54 99 58 L96 76 Q88 79 80 76 Z" />
            <path d="M81 84 Q88 82 95 84 L98 98 L89 98 L88 92 L87 98 L78 98 Z" />
            {/* Hand on hip */}
            <path d="M77 61 L63 76 L80 87" />
            {/* The limp wrist: elbow out, forearm up, hand flopped right over */}
            <path d="M99 61 L111 75 L114 53" />
            <path d="M114 53 C121 50 126 55 123 63" />
            {/* Legs: one straight, one popped at the knee */}
            <path d="M82 98 L80 128 M94 98 L105 112 L99 128" />
            <path d="M80 128 H73 M99 128 H107" />
            {/* The question */}
            <path d="M134 40 a13 13 0 1 1 20 11 q-6 3.5 -6 11" />
            <circle cx="148" cy="76" r="1.5" />
        </>
    ),
    // Big question mark in a speech bubble
    trivia: (
        <>
            <path d="M58 36 H142 a10 10 0 0 1 10 10 V90 a10 10 0 0 1 -10 10 H104 L82 118 V100 H58 a10 10 0 0 1 -10 -10 V46 a10 10 0 0 1 10 -10 z" />
            <path d="M88 60 a12 12 0 1 1 18 10.5 q-6 3.5 -6 10" />
            <circle cx="100" cy="90" r="1.5" />
        </>
    ),
    // Two fanned cards
    prompt2: (
        <>
            <g transform="rotate(12 100 112)">
                <rect x="76" y="34" width="50" height="72" rx="8" />
            </g>
            <g transform="rotate(-10 100 112)">
                <rect x="76" y="34" width="50" height="72" rx="8" />
                <path d="M101 52 q2 14 16 16 q-14 2 -16 16 q-2 -14 -16 -16 q14 -2 16 -16 z" />
            </g>
        </>
    ),
    // ♠️ Spades: two fanned cards with a spade on the front one
    spades: (
        <>
            <g transform="rotate(-12 100 116)">
                <rect x="64" y="36" width="52" height="74" rx="8" />
            </g>
            <g transform="rotate(10 100 116)">
                {/* Filled with the tile's own colors, so the card behind doesn't show through */}
                <rect x="84" y="36" width="52" height="74" rx="8" fill="url(#tileBg-spades)" />
                <path d="M110 54 C104 64 94 70 94 80 C94 87 102 90 107 85 C106 91 104 95 101 97 H119 C116 95 114 91 113 85 C118 90 126 87 126 80 C126 70 116 64 110 54 Z" fill="#fff" />
            </g>
        </>
    ),
    // Noughts and crosses grid
    tictactoe: (
        <>
            <path d="M86 36 V116 M114 36 V116 M60 62 H140 M60 90 H140" />
            <path d="M65 41 L79 55 M79 41 L65 55" />
            <circle cx="100" cy="76" r="8" />
            <path d="M121 97 L135 111 M135 97 L121 111" />
        </>
    ),
    // The Gay Agenda Cast: the agenda on a clipboard (checked, crossed off, retold) with cast waves
    listcast: (
        <>
            {/* Clipboard */}
            <rect x="60" y="36" width="66" height="84" rx="8" />
            <rect x="81" y="29" width="24" height="12" rx="4" />
            {/* Checked */}
            <path d="M70 59 l5 5 l9 -10" />
            <path d="M92 59 H116" />
            {/* Crossed off */}
            <path d="M72 81 H90 M96 81 H116" />
            <path d="M68 85 L120 77" />
            {/* Retold: a little speech bubble */}
            <path d="M72 101 H88" />
            <path d="M104 96 H128 a4 4 0 0 1 4 4 V110 a4 4 0 0 1 -4 4 H116 L110 120 V114 H104 a4 4 0 0 1 -4 -4 V100 a4 4 0 0 1 4 -4 Z" />
            <path d="M138 38 a10 10 0 0 1 10 10 M138 26 a22 22 0 0 1 22 22" />
        </>
    ),
    // The Gay Agenda: the same clipboard, with a little heart
    listopia: (
        <>
            {/* Clipboard */}
            <rect x="60" y="36" width="66" height="84" rx="8" />
            <rect x="81" y="29" width="24" height="12" rx="4" />
            {/* Checked */}
            <path d="M70 59 l5 5 l9 -10" />
            <path d="M92 59 H116" />
            {/* Crossed off */}
            <path d="M72 81 H90 M96 81 H116" />
            <path d="M68 85 L120 77" />
            {/* Retold: a little speech bubble */}
            <path d="M72 101 H88" />
            <path d="M104 96 H128 a4 4 0 0 1 4 4 V110 a4 4 0 0 1 -4 4 H116 L110 120 V114 H104 a4 4 0 0 1 -4 -4 V100 a4 4 0 0 1 4 -4 Z" />
            <path d="M146 44 c-5 -5 -13 0 -8 6 l8 8 l8 -8 c5 -6 -3 -11 -8 -6 z" />
        </>
    ),
};

const LABELS = {
    couchcast: 'Cast Around Bottom',
    throuple: 'Throuple Trouble',
    reflipped: 'Cast Around Bottom Re-Flipped',
    triviacast: 'Questioning Cast',
    listcast: 'The Gay Agenda Cast',
    listopia: 'The Gay Agenda',
    trivia: 'Trivia',
    prompt2: 'Prompt 2',
    tictactoe: 'Tic-Tac-Toe',
    spades: 'Spades',
    join: 'Join Room',
};

// Tiles that break from the usual pink-to-orange
const GRADIENTS = {
    couchcast: ['#ff2e88', '#7a1fd6'],   // hot pink into late-night purple
    reflipped: ['#ff2e88', '#7a1fd6'],
    throuple: ['#ff2e88', '#7a1fd6'],
    triviacast: ['#ff2e88', '#7a1fd6'],  // the TV games all share it
    listcast: ['#ff2e88', '#7a1fd6'],
};
const DEFAULT_GRADIENT = ['#ff4f9a', '#ff8a3d'];

// Names too long for one line on the square tile get split over two
const TILE_LINES = {
    couchcast: ['Cast Around', 'Bottom'],
    reflipped: ['Cast Around', 'Bottom', 'Re-Flipped'],
    throuple: ['Throuple', 'Trouble'],
    triviacast: ['Questioning', 'Cast'],
    listcast: ['The Gay Agenda', 'Cast'],
    listopia: ['The Gay', 'Agenda'],
};

const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

export default function GameTile({ game, wide = false, className = 'w-100 h-100', style }) {
    const label = LABELS[game] || game;
    const gradientId = `tileBg-${game}`;
    const [colorFrom, colorTo] = GRADIENTS[game] || DEFAULT_GRADIENT;
    const lines = TILE_LINES[game];

    if (wide) {
        return (
            <svg viewBox="0 0 480 100" className={className} style={{ display: 'block', ...style }} role="img" aria-label={label} preserveAspectRatio="xMidYMid slice">
                <defs>
                    <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0" stopColor={colorFrom} />
                        <stop offset="1" stopColor={colorTo} />
                    </linearGradient>
                </defs>
                <rect width="480" height="100" fill={`url(#${gradientId})`} />
                {/* People walking through a door */}
                <g fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="112" cy="36" r="8" />
                    <path d="M96 72 a16 16 0 0 1 32 0" />
                    <circle cx="142" cy="40" r="6.5" />
                    <path d="M132 72 a12 12 0 0 1 22 -6" />
                    <path d="M172 24 H200 V78 H172 Z" />
                    <path d="M156 52 H186 M178 44 L186 52 L178 60" />
                </g>
                <text x="232" y="64" fill="#fff" fontSize="40" fontWeight="800" fontFamily={FONT}>
                    {label}
                </text>
            </svg>
        );
    }

    return (
        <svg viewBox="0 0 200 200" className={className} style={{ display: 'block', ...style }} role="img" aria-label={label}>
            <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor={colorFrom} />
                    <stop offset="1" stopColor={colorTo} />
                </linearGradient>
            </defs>
            <rect width="200" height="200" fill={`url(#${gradientId})`} />
            <g fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
                {ICONS[game]}
            </g>
            {lines ? (
                // Three lines sit a little higher and smaller so they still fit
                <text x="100" y={lines.length > 2 ? 140 : 150} textAnchor="middle" fill="#fff" fontSize={lines.length > 2 ? 20 : 23} fontWeight="700" fontFamily={FONT}>
                    {lines.map((line, i) => (
                        <tspan key={line} x="100" dy={i === 0 ? 0 : lines.length > 2 ? 22 : 26}>{line}</tspan>
                    ))}
                </text>
            ) : (
                <text x="100" y="160" textAnchor="middle" fill="#fff" fontSize="25" fontWeight="700" fontFamily={FONT}>
                    {label}
                </text>
            )}
        </svg>
    );
}
