import React from 'react';

/**
 * 🎂 Animated TopCake hero mark.
 * A two-tier cake with dripping icing and a cherry on top, on a pink-to-orange tile.
 * Sparkles twinkle and confetti drifts up. Pure SVG + CSS, so it stays crisp at any size.
 */
export default function HeroLogo({ size = 260, className = '' }) {
    return (
        <div className={`gt-hero ${className}`} style={{ width: size, maxWidth: '100%' }}>
            <svg viewBox="0 0 260 170" role="img" aria-label="TopCake">
                <defs>
                    <linearGradient id="gtHeroBg" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0" className="gt-stop-top" />
                        <stop offset="1" className="gt-stop-bottom" />
                    </linearGradient>
                    <linearGradient id="gtHeroGloss" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" className="gt-stop-gloss" />
                        <stop offset="1" className="gt-stop-clear" />
                    </linearGradient>
                    <clipPath id="gtHeroClip">
                        <rect x="0" y="0" width="260" height="170" rx="22" />
                    </clipPath>
                </defs>

                <g clipPath="url(#gtHeroClip)">
                    {/* Tile + soft gloss + moving shine */}
                    <rect className="gt-hero-bg" x="0" y="0" width="260" height="170" />
                    <rect className="gt-hero-gloss" x="0" y="0" width="260" height="78" />
                    <rect className="gt-hero-sweep" x="-120" y="-40" width="46" height="260" />

                    {/* Confetti drifting up */}
                    <rect className="gt-confetti" x="34" y="150" width="7" height="7" rx="1.5" />
                    <rect className="gt-confetti c2" x="78" y="156" width="6" height="6" rx="1.5" />
                    <rect className="gt-confetti c3" x="186" y="152" width="7" height="7" rx="1.5" />
                    <rect className="gt-confetti c4" x="222" y="158" width="6" height="6" rx="1.5" />

                    {/* The cake */}
                    <g className="gt-pawn">
                        {/* Plate */}
                        <path className="gt-line" d="M62 124 H198" />

                        {/* Bottom tier */}
                        <rect className="gt-fill-white" x="76" y="88" width="108" height="36" rx="7" />
                        {/* Top tier */}
                        <rect className="gt-fill-white" x="98" y="56" width="64" height="34" rx="7" />

                        {/* Icing drips */}
                        <path className="gt-icing" d="M98 62 a7 7 0 0 1 7 -7 h50 a7 7 0 0 1 7 7 v6 q-4 7 -8 0 q-4 9 -9 0 q-5 8 -10 0 q-4 9 -9 0 q-4 7 -8 0 q-3 6 -7 0 q-3 6 -6 0 z" />
                        <path className="gt-icing o" d="M76 95 a7 7 0 0 1 7 -7 h94 a7 7 0 0 1 7 7 v5 q-5 9 -10 0 q-5 10 -11 0 q-5 8 -10 0 q-6 10 -12 0 q-5 8 -10 0 q-6 10 -12 0 q-5 8 -10 0 q-5 9 -10 0 q-4 7 -9 0 z" />

                        {/* Cherry on top */}
                        <path className="gt-line thin" d="M130 44 q2 -10 12 -14" />
                        <circle className="gt-cherry" cx="130" cy="48" r="8.5" />
                        <circle className="gt-cherry-shine" cx="127" cy="45" r="2.2" />
                    </g>

                    {/* Sparkles */}
                    <path className="gt-sparkle" d="M44 44 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3 z" />
                    <path className="gt-sparkle k2" d="M214 38 l2.5 6.5 6.5 2.5 -6.5 2.5 -2.5 6.5 -2.5 -6.5 -6.5 -2.5 6.5 -2.5 z" />
                    <path className="gt-sparkle k3" d="M206 104 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2 z" />
                    <path className="gt-sparkle k4" d="M52 100 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2 z" />
                </g>

                {/* Wordmark */}
                <text x="130" y="154" textAnchor="middle" className="gt-wordmark">TopCake</text>
            </svg>
        </div>
    );
}
