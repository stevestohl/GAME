import React from 'react';

/**
 * 🎭 Game tile for Fake Out, drawn in code to match the other tiles: the same blue, a disguise (round glasses, a big
 * nose and a moustache) in white line art over three answer cards, one of them the real one, and the name.
 */
const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

export default function FakeOutTile({ className = 'w-100 h-100', style }) {
    return (
        <svg viewBox="0 0 200 200" className={className} style={{ display: 'block', ...style }} role="img" aria-label="Fake Out">
            <defs>
                <linearGradient id="foTileBg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#5d7fe8" />
                    <stop offset="1" stopColor="#3550c8" />
                </linearGradient>
            </defs>
            <rect width="200" height="200" fill="url(#foTileBg)" />
            <g fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
                {/* The disguise */}
                <circle cx="76" cy="62" r="18" />
                <circle cx="124" cy="62" r="18" />
                <path d="M94 62 H106 M58 58 L44 50 M142 58 L156 50" />
                <path d="M100 72 Q90 92 100 100 Q110 92 100 72" />
                <path d="M66 116 Q82 100 100 110 Q118 100 134 116 Q118 124 100 117 Q82 124 66 116 Z" />
            </g>
            {/* Three answer cards: two fakes and the truth (ticked) */}
            <g stroke="#fff" strokeWidth="3.5" strokeLinejoin="round">
                <rect x="30" y="132" width="40" height="18" rx="5" fill="none" opacity="0.7" />
                <rect x="80" y="132" width="40" height="18" rx="5" fill="#fff" />
                <rect x="130" y="132" width="40" height="18" rx="5" fill="none" opacity="0.7" />
            </g>
            <path d="M92 141 L97.5 146 L108 136" fill="none" stroke="#3550c8" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            <text x="100" y="182" textAnchor="middle" fill="#fff" fontSize="30" fontWeight="700" fontFamily={FONT}>
                Fake Out
            </text>
        </svg>
    );
}
