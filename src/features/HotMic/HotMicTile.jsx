import React from 'react';

/**
 * 🎤 Game tile for Hot Mic, drawn in code to match the other tiles: the same blue, a handheld mic in white line art
 * with sound waves going out either side (one team each way), and the name.
 */
const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

export default function HotMicTile({ className = 'w-100 h-100', style }) {
    return (
        <svg viewBox="0 0 200 200" className={className} style={{ display: 'block', ...style }} role="img" aria-label="Hot Mic">
            <defs>
                <linearGradient id="hmTileBg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#5d7fe8" />
                    <stop offset="1" stopColor="#3550c8" />
                </linearGradient>
            </defs>
            <rect width="200" height="200" fill="url(#hmTileBg)" />
            <g fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
                {/* The mic, tipped a little, as if it's being handed over */}
                <g transform="rotate(-14 100 80)">
                    <rect x="84" y="26" width="32" height="50" rx="16" />
                    <path d="M84 46 H116 M84 58 H116" />
                    <path d="M72 64 a28 28 0 0 0 56 0" />
                    <path d="M100 92 V116 M86 116 H114" />
                </g>
                {/* Sound waves, both ways */}
                <path d="M54 52 a22 22 0 0 0 0 32" />
                <path d="M40 42 a36 36 0 0 0 0 52" opacity="0.85" />
                <path d="M146 52 a22 22 0 0 1 0 32" />
                <path d="M160 42 a36 36 0 0 1 0 52" opacity="0.85" />
            </g>
            <text x="100" y="164" textAnchor="middle" fill="#fff" fontSize="30" fontWeight="700" fontFamily={FONT}>
                Hot Mic
            </text>
        </svg>
    );
}
