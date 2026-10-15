import React from 'react';

/**
 * 🎨 Game button artwork, drawn in code so it always matches the site's colours:
 * a pink-to-orange glass tile with a white line icon and the game's name.
 *
 *   <GameTile game="couchcast" />        square tile
 *   <GameTile game="join" wide />        wide banner (the Join Room button)
 */

const ICONS = {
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
    // TV with a question mark and cast waves
    triviacast: (
        <>
            <rect x="52" y="38" width="96" height="66" rx="9" />
            <path d="M100 104 V118 M80 118 H120" />
            <path d="M62 84 a10 10 0 0 1 10 10 M62 72 a22 22 0 0 1 22 22" />
            <path d="M98 60 a11 11 0 1 1 17 9 q-5 3.5 -5 9" />
            <circle cx="110" cy="89" r="1.5" />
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
    // Noughts and crosses grid
    tictactoe: (
        <>
            <path d="M86 36 V116 M114 36 V116 M60 62 H140 M60 90 H140" />
            <path d="M65 41 L79 55 M79 41 L65 55" />
            <circle cx="100" cy="76" r="8" />
            <path d="M121 97 L135 111 M135 97 L121 111" />
        </>
    ),
};

const LABELS = {
    couchcast: 'Cast Around Bottom',
    triviacast: 'Trivia Cast',
    trivia: 'Trivia',
    prompt2: 'Prompt 2',
    tictactoe: 'Tic-Tac-Toe',
    join: 'Join Room',
};

// Tiles that break from the usual pink-to-orange
const GRADIENTS = {
    couchcast: ['#ff2e88', '#7a1fd6'],   // hot pink into late-night purple
};
const DEFAULT_GRADIENT = ['#ff4f9a', '#ff8a3d'];

// Names too long for one line on the square tile get split over two
const TILE_LINES = {
    couchcast: ['Cast Around', 'Bottom'],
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
                <text x="100" y="150" textAnchor="middle" fill="#fff" fontSize="23" fontWeight="700" fontFamily={FONT}>
                    {lines.map((line, i) => (
                        <tspan key={line} x="100" dy={i === 0 ? 0 : 26}>{line}</tspan>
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
