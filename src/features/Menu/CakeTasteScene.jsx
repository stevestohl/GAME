import React from 'react';

const INK = '#2a1433';
const ink = { stroke: INK, strokeWidth: 2.2, strokeLinejoin: 'round', strokeLinecap: 'round' };
const SKIN = '#e0a57a';
const SKIN_DARK = '#c98a60';
const line = { fill: 'none', stroke: INK, strokeLinecap: 'round', strokeLinejoin: 'round' };

/**
 * 🎂 The top of the Top Cast page: a muscled baker in a bow tie can't resist, runs a finger through the
 * frosting and tastes it, then winks and flexes a bicep. It loops, drawn in code so it's crisp on any screen
 * (the moves are in cards.css, under .cake-scene).
 */
export default function CakeTasteScene() {
    return (
        <svg viewBox="0 0 320 190" className="cake-scene" role="img" aria-label="A muscly baker sneaks a finger taste of the cake frosting and winks">
            <defs>
                <linearGradient id="cake-scene-bg" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#ff7ab8" />
                    <stop offset="0.55" stopColor="#c04cb0" />
                    <stop offset="1" stopColor="#5b2a86" />
                </linearGradient>
                <radialGradient id="cake-scene-glow" cx="0.5" cy="0.5" r="0.5">
                    <stop offset="0" stopColor="#fff" stopOpacity="0.5" />
                    <stop offset="1" stopColor="#fff" stopOpacity="0" />
                </radialGradient>
                <clipPath id="cake-scene-card"><rect width="320" height="190" rx="14" /></clipPath>
            </defs>

            <g clipPath="url(#cake-scene-card)">
                <rect width="320" height="190" fill="url(#cake-scene-bg)" />
                <circle className="cake-glow" cx="232" cy="110" r="78" fill="url(#cake-scene-glow)" />
                <path className="cake-sparkle" d="M286 26 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3 z" fill="#fff" />
                <path className="cake-sparkle cake-sparkle-late" d="M196 22 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 z" fill="#ffe08a" />
                <path className="cake-sparkle cake-sparkle-later" d="M26 40 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2 l6 -2 z" fill="#ffe08a" />

                {/* 🧔 The baker */}
                {/* Far arm, resting behind the table */}
                <path d="M84 104 Q62 118 62 150 L62 170 H82 L84 142 Z" fill={SKIN_DARK} {...ink} />

                {/* Torso: wide shoulders, narrow waist */}
                <g className="cake-chest">
                    <path d="M92 90 Q70 92 66 112 Q68 134 88 150 L92 172 H150 L154 150 Q174 134 176 112 Q172 92 150 90 Z" fill={SKIN} {...ink} />
                    {/* Pecs */}
                    <path d="M121 104 Q100 98 84 106 Q78 122 92 130 Q110 134 121 122 Z" fill="#e8b08a" {...line} strokeWidth={1.8} />
                    <path d="M121 104 Q142 98 158 106 Q164 122 150 130 Q132 134 121 122 Z" fill="#e8b08a" {...line} strokeWidth={1.8} />
                    {/* Abs */}
                    <path d="M121 124 V172 M104 138 Q121 143 138 138 M101 152 Q121 157 141 152 M100 165 Q121 170 142 165" {...line} strokeWidth={1.5} opacity="0.75" />
                </g>

                {/* Neck, bow tie */}
                <path d="M110 74 V92 Q121 100 132 92 V74 Z" fill={SKIN_DARK} {...ink} />
                <path d="M121 95 L104 87 V103 Z M121 95 L138 87 V103 Z" fill="#ff4f9a" {...ink} />
                <circle cx="121" cy="95" r="3.6" fill="#ffd36e" {...ink} strokeWidth={1.6} />

                {/* Head, turned toward the cake */}
                <g className="cake-head">
                    <path d="M98 44 Q96 22 122 20 Q148 22 148 48 Q148 74 126 80 Q104 78 98 44 Z" fill={SKIN} {...ink} />
                    {/* Stubble along the jaw */}
                    <path d="M101 58 Q106 76 126 80 Q144 74 148 54 Q140 64 130 62 Q116 64 101 58 Z" fill="#7a4f33" opacity="0.32" />
                    <circle cx="100" cy="50" r="5" fill={SKIN} {...ink} />
                    {/* Hair, and a baker's hat at a cheeky angle */}
                    <path d="M98 42 Q100 24 122 22 Q144 22 148 40 Q132 32 118 36 Q106 36 98 42 Z" fill="#3a2418" {...ink} />
                    <g transform="rotate(-8 124 24)">
                        <path d="M102 26 C90 12 104 -2 114 6 C118 -6 136 -6 138 6 C150 -2 160 14 146 26 Z" fill="#fff" {...ink} />
                        <rect x="102" y="22" width="44" height="9" rx="3" fill="#fff" {...ink} />
                    </g>
                    {/* Eyebrows */}
                    <path className="cake-brow" d="M112 41 Q118 37 124 41" {...line} strokeWidth={3} />
                    <path className="cake-brow" d="M131 41 Q137 37 143 42" {...line} strokeWidth={3} />
                    {/* Eyes: one winks */}
                    <g className="cake-eyes">
                        <circle cx="119" cy="48" r="3" fill={INK} />
                        <g className="cake-eye-open"><circle cx="137" cy="48" r="3" fill={INK} /></g>
                        <path className="cake-eye-wink" d="M131 49 Q137 44 143 49" {...line} strokeWidth={2.6} />
                    </g>
                    <path d="M128 52 L126 60 H131" {...line} strokeWidth={1.8} />
                    {/* Smirk, then the tongue comes out for the frosting */}
                    <path d="M117 67 Q127 73 139 64" {...line} strokeWidth={2.4} />
                    <path className="cake-tongue" d="M130 69 Q136 78 142 68 Q136 70 130 69 Z" fill="#ff7a93" {...ink} strokeWidth={1.4} />
                </g>

                {/* 🎂 The table and the cake */}
                <rect x="0" y="170" width="320" height="20" fill="#3b1a56" />
                <rect x="0" y="170" width="320" height="4" fill="#7a3fa0" />
                <g>
                    <ellipse cx="240" cy="170" rx="56" ry="6" fill="#ffd36e" {...ink} />
                    <rect x="232" y="160" width="16" height="10" fill="#ffd36e" {...ink} />
                    <path d="M196 124 H284 V158 Q240 166 196 158 Z" fill="#ffc0dc" {...ink} />
                    <path d="M196 124 H284 V134 Q276 146 268 134 Q260 148 250 134 Q240 150 230 134 Q220 146 212 134 Q204 144 196 134 Z" fill="#fff4fa" {...ink} />
                    <path d="M210 90 H270 V124 H210 Z" fill="#ff8fc4" {...ink} />
                    <path d="M210 90 H270 V100 Q262 112 254 100 Q246 114 238 100 Q230 112 222 100 Q216 108 210 100 Z" fill="#fff4fa" {...ink} />
                    {/* The swipe: a finger-wide trail through the frosting */}
                    <path className="cake-swipe" d="M210 95 Q222 92 234 96 Q222 101 210 101 Z" fill="#ff8fc4" {...line} strokeWidth={1.4} />
                    <path d="M240 76 Q240 64 240 64" {...line} strokeWidth={1.6} />
                    <circle cx="240" cy="82" r="8" fill="#e8123f" {...ink} />
                    <path d="M240 75 Q246 66 252 66" {...line} strokeWidth={2} />
                    <circle cx="237" cy="79" r="2" fill="#ffc0cb" />
                </g>

                {/* The tasting arm, in front of everything */}
                <g className="cake-upper-arm">
                    <path d="M154 94 Q176 88 196 100 Q204 108 198 116 Q176 124 152 112 Z" fill={SKIN} {...ink} />
                    {/* Bicep curve */}
                    <path d="M166 106 Q178 110 190 106" {...line} strokeWidth={1.5} opacity="0.7" />
                    <g className="cake-forearm">
                        <path d="M192 100 Q214 96 236 102 L236 112 Q214 118 192 116 Z" fill={SKIN} {...ink} />
                        {/* The hand and that one finger */}
                        <path d="M234 100 Q244 98 248 102 L262 104 Q266 107 262 110 L248 110 Q246 116 236 114 Z" fill={SKIN} {...ink} />
                        <path d="M240 110 Q246 112 248 110" {...line} strokeWidth={1.2} />
                        <ellipse className="cake-frosting" cx="263" cy="104" rx="6" ry="4.4" fill="#fff4fa" {...ink} strokeWidth={1.4} />
                    </g>
                </g>

                {/* 💕 Mmm */}
                <path className="cake-heart" d="M66 58 c-5 -5 -11 0 -7 5 l7 8 l7 -8 c4 -5 -2 -10 -7 -5 z" fill="#ff4f9a" stroke="#fff" strokeWidth="1.5" />
                <path className="cake-heart cake-heart-late" d="M48 38 c-4 -4 -9 0 -6 4 l6 6 l6 -6 c3 -4 -2 -8 -6 -4 z" fill="#fff" />
            </g>
        </svg>
    );
}
