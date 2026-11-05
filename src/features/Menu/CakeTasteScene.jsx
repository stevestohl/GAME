import React from 'react';

const INK = '#7a2f5a';     // the cake's soft outline
const ink = { stroke: INK, strokeWidth: 1.2, strokeLinejoin: 'round', strokeLinecap: 'round' };
const EDGE = '#3f2212';    // the man has no drawn outline, just this thin darker edge
const edge = { stroke: EDGE, strokeWidth: 0.8, strokeLinejoin: 'round' };
const SHADOW = '#341809';
const LIGHT = '#ffdcae';
const DARK_HAIR = '#1e120c';
const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' };

// One side of the chest, mirrored across the breastbone for the other
const Mirrored = ({ children }) => (
    <>
        {children}
        <g transform="matrix(-1 0 0 1 242 0)">{children}</g>
    </>
);

/**
 * 🎂 The top of the Top Cast page: a big, muscled man can't resist, runs a finger through the
 * frosting and tastes it, then winks and flexes a bicep. It loops, drawn in code so it's crisp on any screen
 * (the moves are in cards.css, under .cake-scene). Shading comes from soft gradients and blurred shapes,
 * with warm, dramatic light from the cake's side.
 */
export default function CakeTasteScene() {
    return (
        <svg viewBox="0 0 320 190" className="cake-scene" role="img" aria-label="A big muscular man sneaks a finger taste of the cake frosting and winks">
            <defs>
                <linearGradient id="cake-scene-bg" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#ffb45e" />
                    <stop offset="0.5" stopColor="#e0529a" />
                    <stop offset="1" stopColor="#5b2a86" />
                </linearGradient>
                <radialGradient id="cake-scene-glow" cx="0.5" cy="0.5" r="0.5">
                    <stop offset="0" stopColor="#fff" stopOpacity="0.5" />
                    <stop offset="1" stopColor="#fff" stopOpacity="0" />
                </radialGradient>
                <clipPath id="cake-scene-card"><rect width="320" height="190" rx="14" /></clipPath>

                {/* The skin, lit from the right */}
                <linearGradient id="cake-skin-body" x1="0" y1="0" x2="1" y2="0.25">
                    <stop offset="0" stopColor="#6e3d20" />
                    <stop offset="0.45" stopColor="#ab6c3a" />
                    <stop offset="1" stopColor="#e09f60" />
                </linearGradient>
                <radialGradient id="cake-skin-face" cx="0.62" cy="0.42" r="0.68">
                    <stop offset="0" stopColor="#e8ab72" />
                    <stop offset="0.65" stopColor="#bb7c49" />
                    <stop offset="1" stopColor="#7d4725" />
                </radialGradient>
                <linearGradient id="cake-skin-arm" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#efb279" />
                    <stop offset="0.55" stopColor="#b9773f" />
                    <stop offset="1" stopColor="#6e3d20" />
                </linearGradient>
                <radialGradient id="cake-muscle-light" cx="0.5" cy="0.45" r="0.5">
                    <stop offset="0" stopColor={LIGHT} stopOpacity="0.9" />
                    <stop offset="1" stopColor={LIGHT} stopOpacity="0" />
                </radialGradient>
                <linearGradient id="cake-tier-bottom" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0" stopColor="#ffd6e8" />
                    <stop offset="1" stopColor="#f09cc4" />
                </linearGradient>
                <linearGradient id="cake-tier-top" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0" stopColor="#ffa8d2" />
                    <stop offset="1" stopColor="#e86aa8" />
                </linearGradient>
                <filter id="cake-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.8" /></filter>
                <filter id="cake-softer" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="0.7" /></filter>
                <clipPath id="cake-torso-clip">
                    <path d="M108 82 C98 88 82 88 68 94 C52 100 46 116 50 130 C53 140 62 146 74 152 C82 158 88 165 90 172 H152 C154 165 160 158 168 152 C178 146 180 136 180 124 C182 110 178 98 166 94 C156 90 144 88 134 82 Z" />
                </clipPath>
                <clipPath id="cake-face-clip">
                    <path d="M104 46 C103 32 112 24 125 24 C138 24 146 33 146 46 C146 56 145 64 142 70 C138 77 130 81 122 81 C114 81 109 75 106 66 C105 60 104 52 104 46 Z" />
                </clipPath>
            </defs>

            <g clipPath="url(#cake-scene-card)">
                <rect width="320" height="190" fill="url(#cake-scene-bg)" />
                <circle className="cake-glow" cx="232" cy="110" r="78" fill="url(#cake-scene-glow)" />
                <path className="cake-sparkle" d="M286 26 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3 z" fill="#fff" />
                <path className="cake-sparkle cake-sparkle-late" d="M196 22 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 z" fill="#ffe08a" />
                <path className="cake-sparkle cake-sparkle-later" d="M26 40 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2 l6 -2 z" fill="#ffe08a" />

                {/* The far arm, in shadow behind the body */}
                <path d="M60 104 C44 112 38 130 40 150 L42 172 H72 L74 148 C74 130 70 114 60 104 Z" fill="#6e3d20" {...edge} />
                <path d="M46 128 C48 142 50 154 50 170" {...line} stroke={SHADOW} strokeWidth="3" opacity="0.4" filter="url(#cake-soft)" />

                {/* The body */}
                <g className="cake-chest">
                    <path d="M108 82 C98 88 82 88 68 94 C52 100 46 116 50 130 C53 140 62 146 74 152 C82 158 88 165 90 172 H152 C154 165 160 158 168 152 C178 146 180 136 180 124 C182 110 178 98 166 94 C156 90 144 88 134 82 Z" fill="url(#cake-skin-body)" {...edge} />
                    <g clipPath="url(#cake-torso-clip)">
                        {/* Soft shadows: under the pecs, down the breastbone and center line, between the abs */}
                        <g filter="url(#cake-soft)" opacity="0.8">
                            <Mirrored>
                                <path d="M80 122 C90 137 110 138 120 127 L120 134 C108 145 88 142 78 130 Z" fill={SHADOW} />
                                <path d="M96 150 C92 156 92 164 94 172 L88 172 C86 160 84 152 82 148 Z" fill={SHADOW} />
                            </Mirrored>
                            <path d="M121 100 V172" {...line} stroke={SHADOW} strokeWidth="3" />
                            <path d="M103 146 Q121 151 139 146 M101 158 Q121 163 141 158" {...line} stroke={SHADOW} strokeWidth="2.4" />
                        </g>
                        <g filter="url(#cake-softer)" opacity="0.65">
                            <Mirrored>
                                {/* Collarbone and the ribs at the side */}
                                <path d="M90 96 Q104 100 117 95" {...line} stroke={SHADOW} strokeWidth="1.4" />
                                <path d="M84 136 l7 3 M86 143 l6 3 M88 150 l5 2" {...line} stroke={SHADOW} strokeWidth="1.3" />
                            </Mirrored>
                        </g>
                        {/* Highlights on top of each muscle */}
                        <Mirrored>
                            <ellipse cx="100" cy="112" rx="20" ry="14" fill="url(#cake-muscle-light)" opacity="0.8" />
                            <ellipse cx="111" cy="140" rx="9" ry="5.5" fill="url(#cake-muscle-light)" opacity="0.75" />
                            <ellipse cx="111" cy="152" rx="9" ry="5" fill="url(#cake-muscle-light)" opacity="0.7" />
                            <ellipse cx="110" cy="165" rx="9" ry="5" fill="url(#cake-muscle-light)" opacity="0.6" />
                        </Mirrored>
                        {/* The left side falls into shadow */}
                        <path d="M44 90 H72 C66 112 72 140 88 176 H44 Z" fill={SHADOW} opacity="0.3" filter="url(#cake-soft)" />
                        {/* The far shoulder, and glints of light on the skin */}
                        <ellipse cx="66" cy="112" rx="15" ry="13" fill="url(#cake-muscle-light)" opacity="0.65" />
                        <path d="M58 122 Q70 132 84 124" {...line} stroke={SHADOW} strokeWidth="1.6" opacity="0.5" filter="url(#cake-softer)" />
                        <ellipse cx="146" cy="106" rx="7" ry="3" fill="#fff" opacity="0.55" filter="url(#cake-softer)" transform="rotate(-12 146 106)" />
                        <ellipse cx="102" cy="106" rx="5" ry="2.2" fill="#fff" opacity="0.32" filter="url(#cake-softer)" transform="rotate(-12 102 106)" />
                        <g fill="#fff" opacity="0.8">
                            <circle cx="132" cy="119" r="0.9" /><circle cx="108" cy="124" r="0.7" /><circle cx="140" cy="133" r="0.7" /><circle cx="116" cy="146" r="0.6" /><circle cx="78" cy="118" r="0.7" />
                        </g>
                    </g>
                </g>

                {/* Neck */}
                <path d="M106 68 C107 80 104 86 94 92 Q121 102 148 92 C138 86 135 80 136 68 Z" fill="url(#cake-skin-body)" {...edge} />
                <path d="M112 74 Q116 84 120 92 M131 74 Q127 84 123 92" {...line} stroke={SHADOW} strokeWidth="1.2" opacity="0.4" filter="url(#cake-softer)" />
                <path d="M108 76 Q124 90 136 76 L134 68 H108 Z" fill={SHADOW} opacity="0.42" filter="url(#cake-soft)" />

                {/* A cord and a small pendant */}
                <path d="M104 86 Q114 110 121 118 Q128 110 138 86" {...line} stroke={DARK_HAIR} strokeWidth="0.9" />
                <path d="M121 117 L125 122 L121 128 L117 122 Z" fill="#ff6aa8" stroke="#7a1244" strokeWidth="0.6" strokeLinejoin="round" />
                <path d="M119.5 121 L121 119" {...line} stroke="#ffd0e4" strokeWidth="0.7" />

                {/* Head, three-quarters toward the cake */}
                <g className="cake-head">
                    <ellipse cx="104.5" cy="51" rx="3.6" ry="6.4" fill="#b87c55" {...edge} />
                    <path d="M104 48 Q106 51 104.5 55" {...line} stroke={SHADOW} strokeWidth="0.9" />
                    <path d="M104 46 C103 32 112 24 125 24 C138 24 146 33 146 46 C146 56 145 64 142 70 C138 77 130 81 122 81 C114 81 109 75 106 66 C105 60 104 52 104 46 Z" fill="url(#cake-skin-face)" {...edge} />
                    <g clipPath="url(#cake-face-clip)">
                        {/* A soft shadow along the far side of the jaw, then close-cropped stubble with a neat cheek line */}
                        <path d="M104 52 C106 62 110 74 118 82 L102 82 Z" fill={SHADOW} opacity="0.3" filter="url(#cake-soft)" />
                        <path d="M105.5 54 C107 66 110 76 122 81.5 C132 82 140 76 143 68 C145 62 145.8 58 146 52 C143 56 141 60 137 62 C130 60 125 60 120 62 C114 62 110 60 105.5 54 Z" fill={DARK_HAIR} opacity="0.34" filter="url(#cake-softer)" />
                        <path d="M118 65.5 Q128 61.5 138.5 63.5 Q128 65.5 118 66 Z" fill={DARK_HAIR} opacity="0.42" filter="url(#cake-softer)" />
                        {/* Under the brows and beside the nose */}
                        <path d="M112 43 Q118 41 124 43 L124 46 Q118 44 112 46 Z M130 43 Q136 41 142 42 L142 45 Q136 44 130 46 Z" fill={SHADOW} opacity="0.34" filter="url(#cake-softer)" />
                        <path d="M125 46 C124 52 122 58 121 60 L125 61 Z" fill={SHADOW} opacity="0.3" filter="url(#cake-softer)" />
                        <ellipse cx="138" cy="56" rx="5" ry="4" fill="#e2807a" opacity="0.2" filter="url(#cake-soft)" />
                    </g>
                    {/* Short, dark and tousled, with a lock falling on the forehead */}
                    <path d="M104 52 C102 40 102 33 105 28 C105 25 106 23 108 23 C109 20 112 18 115 19 C117 15 122 15 125 17 C128 14 133 14 136 17 C140 16 144 19 144 23 C147 25 147 29 146 32 C148 36 148 41 147 46 L145 42 C143 36 138 33 132 33 C128 38 118 37 112 39 C109 42 108 46 107 54 Z" fill={DARK_HAIR} stroke="#0c0704" strokeWidth="0.5" strokeLinejoin="round" />
                    <path d="M126 33 Q119 36 116 43 Q122 39 129 35 Z" fill={DARK_HAIR} />
                    <path d="M111 30 Q113 25 116 22 M118 29 Q120 24 123 19 M126 28 Q128 23 132 18 M133 29 Q136 25 140 21 M140 31 Q142 28 144 25" {...line} stroke="#8a5a34" strokeWidth="1.1" opacity="0.85" />
                    {/* Eyebrows */}
                    <path className="cake-brow" d="M111.5 40.5 Q118 38 125 43.5 Q118 41.5 111.5 43 Z" fill={DARK_HAIR} stroke={DARK_HAIR} strokeWidth="1" strokeLinejoin="round" />
                    <path className="cake-brow" d="M130 43.8 Q136.5 38 143 40 Q137 41.5 130 44.5 Z" fill={DARK_HAIR} stroke={DARK_HAIR} strokeWidth="1" strokeLinejoin="round" />
                    {/* Eyes: white, iris, pupil, a catch of light and a heavy upper lid. One winks. */}
                    <g className="cake-eyes">
                        <path d="M113 47.5 Q118 44 123.5 47.5 Q118 50.5 113 47.5 Z" fill="#f4efe8" />
                        <circle cx="119.5" cy="47.3" r="2.3" fill="#4a3020" />
                        <circle cx="119.7" cy="47.3" r="1.1" fill="#0e0806" />
                        <circle cx="120.6" cy="46.5" r="0.5" fill="#fff" />
                        <path d="M112.5 47.5 Q118 43.4 124 47.6" {...line} stroke={DARK_HAIR} strokeWidth="1.2" />
                        <g className="cake-eye-open">
                            <path d="M130 47 Q135 43.5 140.5 47 Q135 50 130 47 Z" fill="#f4efe8" />
                            <circle cx="136.3" cy="46.8" r="2.3" fill="#4a3020" />
                            <circle cx="136.5" cy="46.8" r="1.1" fill="#0e0806" />
                            <circle cx="137.4" cy="46" r="0.5" fill="#fff" />
                            <path d="M129.5 47.1 Q135 42.9 141 47" {...line} stroke={DARK_HAIR} strokeWidth="1.2" />
                        </g>
                        <path className="cake-eye-wink" d="M129.5 46.5 Q135 50 141 46" {...line} stroke={DARK_HAIR} strokeWidth="1.5" />
                    </g>
                    {/* Nose */}
                    <path d="M127.5 47 C127 52 125.5 57 124.5 59.5 C126 62 130 62.2 132.5 60" {...line} stroke={SHADOW} strokeWidth="1" opacity="0.75" />
                    <path d="M129.5 48 L129 56" {...line} stroke={LIGHT} strokeWidth="1.4" opacity="0.7" filter="url(#cake-softer)" />
                    {/* A smirk */}
                    <path d="M118 67.5 Q124 66 127.5 67 Q131 66 138 65.5 Q128 69.5 118 67.5 Z" fill="#a85d50" />
                    <path d="M120.5 68.4 Q128 73 136 66.4 Q128 69.8 120.5 68.4 Z" fill="#c9786a" />
                    <path d="M118 67.5 Q128 69.5 138 65.5" {...line} stroke="#6e332b" strokeWidth="0.8" />
                    <path className="cake-tongue" d="M124 69 Q129 77 135 68 Q129 70 124 69 Z" fill="#e8667e" stroke="#a83a50" strokeWidth="0.7" strokeLinejoin="round" />
                </g>

                {/* 🎂 The table and the cake */}
                <rect x="0" y="170" width="320" height="20" fill="#3b1a56" />
                <rect x="0" y="170" width="320" height="4" fill="#7a3fa0" />
                <g>
                    <ellipse cx="240" cy="170" rx="56" ry="6" fill="#ffd36e" {...ink} />
                    <rect x="232" y="160" width="16" height="10" fill="#e8b84e" {...ink} />
                    <path d="M196 124 H284 V158 Q240 166 196 158 Z" fill="url(#cake-tier-bottom)" {...ink} />
                    <path d="M196 124 H284 V134 Q276 146 268 134 Q260 148 250 134 Q240 150 230 134 Q220 146 212 134 Q204 144 196 134 Z" fill="#fff4fa" {...ink} />
                    <path d="M210 90 H270 V124 H210 Z" fill="url(#cake-tier-top)" {...ink} />
                    <path d="M210 90 H270 V100 Q262 112 254 100 Q246 114 238 100 Q230 112 222 100 Q216 108 210 100 Z" fill="#fff4fa" {...ink} />
                    {/* The swipe: a finger-wide trail through the frosting */}
                    <path className="cake-swipe" d="M210 95 Q222 92 234 96 Q222 101 210 101 Z" fill="#ff8fc4" {...line} stroke={INK} strokeWidth={1} />
                    <circle cx="240" cy="82" r="8" fill="#e8123f" {...ink} />
                    <path d="M240 75 Q246 66 252 66" {...line} stroke="#3f7a2a" strokeWidth={1.8} />
                    <circle cx="237" cy="79" r="2" fill="#ffc0cb" />
                </g>

                {/* The tasting arm, in front of everything: no edge line, so its joints don't show, and gradients only, since it never stops moving */}
                <g className="cake-upper-arm">
                    <path d="M148 96 C156 86 176 86 188 97 C196 101 202 104 203 110 C203 118 196 122 186 123 C172 125 156 121 149 112 Z" fill="url(#cake-skin-arm)" />
                    <ellipse cx="176" cy="101" rx="18" ry="10" fill="url(#cake-muscle-light)" opacity="0.85" />
                    <path d="M154 104 Q170 116 192 112" {...line} stroke={SHADOW} strokeWidth="1.1" opacity="0.5" />
                    <path d="M158 92 Q162 100 158 110" {...line} stroke={SHADOW} strokeWidth="0.9" opacity="0.4" />
                    <g className="cake-forearm">
                        <path d="M190 102 C204 97 222 99 238 102.5 L238 112 C222 116 206 121 191 119 Z" fill="url(#cake-skin-arm)" />
                        <ellipse cx="208" cy="106" rx="15" ry="6.5" fill="url(#cake-muscle-light)" opacity="0.75" />
                        <path d="M206 113 Q220 111 234 108" {...line} stroke={SHADOW} strokeWidth="0.9" opacity="0.45" />
                        {/* The hand: curled fingers and that one finger out */}
                        <path d="M236 102 C242 99 247 100 250 102 L264 103.5 C267 105 267 108 264 109 L250 109.5 C249 114 240 116.5 236 113 Z" fill="url(#cake-skin-arm)" {...edge} />
                        <path d="M241 109.5 Q246 111 250 109.5 M240 112 Q245 113.5 249 111.5" {...line} stroke={EDGE} strokeWidth="0.8" />
                        <path d="M260.5 104.2 Q263.8 104.2 264.5 106 Q262 106.6 260.5 106 Z" fill="#f3d9c8" stroke={EDGE} strokeWidth="0.4" />
                        <ellipse className="cake-frosting" cx="263.5" cy="104.5" rx="4.6" ry="3.4" fill="#fff4fa" stroke={INK} strokeWidth="0.9" />
                    </g>
                </g>

                {/* 💕 Mmm */}
                <path className="cake-heart" d="M66 58 c-5 -5 -11 0 -7 5 l7 8 l7 -8 c4 -5 -2 -10 -7 -5 z" fill="#ff4f9a" stroke="#fff" strokeWidth="1.5" />
                <path className="cake-heart cake-heart-late" d="M48 38 c-4 -4 -9 0 -6 4 l6 6 l6 -6 c3 -4 -2 -8 -6 -4 z" fill="#fff" />
            </g>
        </svg>
    );
}
