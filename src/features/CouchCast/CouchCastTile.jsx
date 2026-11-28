import React from 'react';

/**
 * 🛋️ The Couch Cast button artwork, drawn in code to match the other game tiles (same blue, same white lines):
 * two friends on a couch in front of the TV, with the cast symbol above it, and the name.
 * The couch and the people are filled with the tile's own blue, so they hide the lines behind them.
 */
export default function CouchCastTile({ className = 'w-100 h-100', style }) {
    return (
        <svg viewBox="0 0 200 200" className={className} style={{ display: 'block', ...style }} role="img" aria-label="Couch Cast">
            <defs>
                <linearGradient id="ccTileBg" x1="0" y1="0" x2="0" y2="200" gradientUnits="userSpaceOnUse">
                    <stop offset="0" stopColor="#5d7fe8" />
                    <stop offset="1" stopColor="#3550c8" />
                </linearGradient>
            </defs>
            <rect width="200" height="200" fill="url(#ccTileBg)" />
            <g fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
                {/* The cast symbol above the TV: a closed square, with a wave and a dot in its corner */}
                <rect x="92" y="16" width="28" height="24" rx="5" />
                <path d="M98 25 a8 8 0 0 1 8 8" strokeWidth="4" />
                {/* The TV, with a glint */}
                <rect x="68" y="47" width="64" height="36" rx="6" />
                <path d="M101 60 L108 53 M112 54 L114 52" strokeWidth="4" />
                {/* Two friends: a round head and a tall one */}
                <path d="M71 90 q0 -10 14 -10 q14 0 14 10" fill="url(#ccTileBg)" />
                <circle cx="85" cy="70" r="8" fill="url(#ccTileBg)" />
                <path d="M103 90 q0 -10 12 -10 q12 0 12 10" fill="url(#ccTileBg)" />
                <path d="M108 80 V72 a7 7 0 0 1 14 0 V80" fill="url(#ccTileBg)" />
                {/* The couch: its back, the arms, the seat and the legs */}
                <path d="M64 112 V94 a7 7 0 0 1 7 -7 H129 a7 7 0 0 1 7 7 V112" fill="url(#ccTileBg)" />
                <rect x="52" y="96" width="14" height="24" rx="6" fill="url(#ccTileBg)" />
                <rect x="134" y="96" width="14" height="24" rx="6" fill="url(#ccTileBg)" />
                <path d="M66 110 H134 M66 120 H134" />
                <path d="M68 121 L64 129 M132 121 L136 129" />
            </g>
            <circle cx="98.5" cy="33" r="2.4" fill="#fff" />
            <text x="100" y="160" textAnchor="middle" fill="#fff" fontSize="25" fontWeight="700" fontFamily="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif">
                Couch Cast
            </text>
        </svg>
    );
}
