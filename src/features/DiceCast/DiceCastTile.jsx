import React from 'react';

/**
 * 🎲 Game tile for Dice Cast, drawn in code to match the other tiles: the same blue, two dice in white line art
 * caught mid-throw (one tipped over), with cast waves trailing them, and the name.
 */
const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

export default function DiceCastTile({ className = 'w-100 h-100', style }) {
    return (
        <svg viewBox="0 0 200 200" className={className} style={{ display: 'block', ...style }} role="img" aria-label="Dice Cast">
            <defs>
                <linearGradient id="dcTileBg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#5d7fe8" />
                    <stop offset="1" stopColor="#3550c8" />
                </linearGradient>
            </defs>
            <rect width="200" height="200" fill="url(#dcTileBg)" />
            <g fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
                {/* Cast waves trailing the throw */}
                <path d="M34 66 a12 12 0 0 1 12 -12" />
                <path d="M34 50 a28 28 0 0 1 28 -28" opacity="0.85" />
                {/* The die on the left, sitting flat: five */}
                <rect x="48" y="62" width="54" height="54" rx="11" transform="rotate(-10 75 89)" />
                {/* The die on the right, tipped over mid-roll: three */}
                <rect x="104" y="46" width="50" height="50" rx="10" transform="rotate(24 129 71)" />
            </g>
            <g fill="#fff">
                <g transform="rotate(-10 75 89)">
                    <circle cx="62" cy="76" r="4.6" />
                    <circle cx="88" cy="76" r="4.6" />
                    <circle cx="75" cy="89" r="4.6" />
                    <circle cx="62" cy="102" r="4.6" />
                    <circle cx="88" cy="102" r="4.6" />
                </g>
                <g transform="rotate(24 129 71)">
                    <circle cx="116" cy="58" r="4.4" />
                    <circle cx="129" cy="71" r="4.4" />
                    <circle cx="142" cy="84" r="4.4" />
                </g>
            </g>
            <text x="100" y="160" textAnchor="middle" fill="#fff" fontSize="30" fontWeight="700" fontFamily={FONT}>
                Dice Cast
            </text>
        </svg>
    );
}
