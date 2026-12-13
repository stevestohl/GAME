import React from 'react';

/**
 * 👵 Granny in her rocking chair, knitting away under the player list while a round's clock runs (Word Weave on the
 * TV). She rocks, her needles click, the ball of yarn on the rug unwinds, and her scarf grows longer as the round goes
 * on (`progress`, 0 at the start of the round to 1 at the end). In the last seconds she hurries everyone along.
 * Drawn in SVG, side on, facing the player list.
 */
const STRIPES = ['#ff6b3d', '#ffd166', '#7b5cff', '#2ec4b6'];

export default function KnittingGranny({ progress = 0, hurry = false }) {
    const done = Math.max(0, Math.min(1, progress));
    // The scarf hangs from the needles: longer and longer, a stripe at a time
    const scarfTop = 98;
    const scarfLength = 14 + Math.round(done * 62);
    const stripeHeight = 7;
    const stripes = Math.ceil(scarfLength / stripeHeight);
    return (
        <div className="ww-granny" aria-label="Granny knitting in her rocking chair">
            <svg viewBox="0 0 260 210" role="img" aria-hidden="true">
                {/* The rug and the ball of yarn (they stay put while she rocks) */}
                <ellipse cx="128" cy="194" rx="112" ry="10" fill="rgba(255,255,255,0.1)" />
                <ellipse cx="128" cy="194" rx="96" ry="7" fill="none" stroke="rgba(255,209,102,0.35)" strokeWidth="2" strokeDasharray="5 5" />
                <path className="ww-granny-strand" d="M 160 84 C 196 92, 186 150, 214 176" fill="none" stroke="#ff6b3d" strokeWidth="1.8" />
                <g className="ww-granny-ball">
                    <circle cx="216" cy="180" r="13" fill="#ff6b3d" />
                    <path d="M 205 173 Q 216 168 227 176 M 204 182 Q 216 176 229 184 M 208 190 Q 218 184 228 190" stroke="#c2410c" strokeWidth="1.6" fill="none" />
                    <path d="M 210 170 Q 222 180 214 193" stroke="#ffa27f" strokeWidth="1.4" fill="none" />
                </g>

                {/* Everything that rocks, about the point where the rockers touch the rug */}
                <g className="ww-granny-rock">
                    {/* The chair */}
                    <g stroke="#7a4a22" strokeLinecap="round" fill="none">
                        <path d="M 26 178 Q 112 204 206 178" strokeWidth="7" />
                        <path d="M 64 188 L 72 134" strokeWidth="6" />
                        <path d="M 142 186 L 134 134" strokeWidth="6" />
                        <path d="M 64 184 L 44 30" strokeWidth="7" />
                        <path d="M 52 92 Q 100 84 146 96" strokeWidth="6" />
                        <path d="M 140 96 L 136 128" strokeWidth="5" />
                        <path d="M 50 56 L 60 132 M 56 48 L 66 130" strokeWidth="2.5" stroke="#9c6633" />
                    </g>
                    <circle cx="43" cy="27" r="6" fill="#7a4a22" />
                    <path d="M 56 125 L 146 125 L 145 135 L 60 135 Z" fill="#9c6633" />
                    {/* A cushion */}
                    <path d="M 64 118 Q 100 110 140 118 L 140 126 L 64 126 Z" fill="#e86a92" />

                    {/* Granny: her legs, her lap, the dress, the shawl */}
                    <path d="M 146 122 L 156 176" stroke="#5b4a7a" strokeWidth="11" strokeLinecap="round" />
                    <path d="M 150 180 Q 152 172 166 174 Q 178 176 176 183 Q 162 186 150 184 Z" fill="#3b2a55" />
                    <path d="M 70 102 Q 70 126 86 128 L 150 128 Q 162 124 156 108 L 100 100 Z" fill="#9b7fd1" />
                    <path d="M 66 120 Q 58 86 76 62 Q 96 52 112 64 Q 118 90 106 118 Z" fill="#9b7fd1" />
                    <path d="M 70 64 Q 92 54 114 66 L 120 92 Q 96 100 76 88 Z" fill="#ff6b3d" />
                    <path d="M 74 70 Q 94 62 114 72 M 76 78 Q 96 70 116 80 M 78 86 Q 96 80 118 88" stroke="#ffd166" strokeWidth="1.5" fill="none" strokeDasharray="3 3" />

                    {/* Her head: grey hair in a bun, glasses, rosy cheeks, nodding along */}
                    <g className="ww-granny-head">
                        <circle cx="100" cy="42" r="16" fill="#f6d2b8" />
                        <path d="M 84 42 Q 82 24 100 24 Q 114 24 116 36 Q 104 30 92 36 Q 88 40 88 48 Z" fill="#dcdce6" />
                        <circle cx="84" cy="30" r="8" fill="#dcdce6" />
                        <circle cx="84" cy="30" r="8" fill="none" stroke="#b8b8c8" strokeWidth="1.2" />
                        <circle cx="108" cy="42" r="4.6" fill="rgba(255,255,255,0.35)" stroke="#3b2a55" strokeWidth="1.6" />
                        <path d="M 103 41 L 92 40" stroke="#3b2a55" strokeWidth="1.4" />
                        <circle cx="106" cy="50" r="3" fill="#f4a0a8" opacity="0.8" />
                        <path d="M 108 53 Q 112 55 115 52" stroke="#8a4b3a" strokeWidth="1.4" fill="none" strokeLinecap="round" />
                        <circle cx="116" cy="44" r="1.8" fill="#f0bfa2" />
                    </g>

                    {/* Her arms, and the needles clicking */}
                    <path d="M 100 70 Q 108 92 124 94 L 136 92" stroke="#9b7fd1" strokeWidth="9" strokeLinecap="round" fill="none" />
                    <g className="ww-granny-needle is-left">
                        <path d="M 128 100 L 166 78" stroke="#c9ced6" strokeWidth="2.6" strokeLinecap="round" />
                        <circle cx="127" cy="101" r="2.6" fill="#ffd166" />
                    </g>
                    <g className="ww-granny-needle is-right">
                        <path d="M 134 82 L 166 100" stroke="#c9ced6" strokeWidth="2.6" strokeLinecap="round" />
                        <circle cx="133" cy="81" r="2.6" fill="#7b5cff" />
                    </g>
                    <circle cx="134" cy="92" r="5" fill="#f6d2b8" />
                    <circle cx="140" cy="94" r="4.5" fill="#f6d2b8" />

                    {/* The scarf, hanging over her knees: longer as the round goes on */}
                    <g className="ww-granny-scarf">
                        <clipPath id="ww-granny-scarf-clip">
                            <rect x="140" y={scarfTop} width="20" height={scarfLength} rx="3" />
                        </clipPath>
                        <g clipPath="url(#ww-granny-scarf-clip)">
                            {Array.from({ length: stripes }, (_, i) => (
                                <rect key={i} x="140" y={scarfTop + i * stripeHeight} width="20" height={stripeHeight} fill={STRIPES[i % STRIPES.length]} />
                            ))}
                            <path d={`M 144 ${scarfTop} V ${scarfTop + scarfLength} M 150 ${scarfTop} V ${scarfTop + scarfLength} M 156 ${scarfTop} V ${scarfTop + scarfLength}`} stroke="rgba(0,0,0,0.15)" strokeWidth="1" strokeDasharray="2 2" />
                        </g>
                        <path d={`M 142 ${scarfTop + scarfLength} v 5 M 147 ${scarfTop + scarfLength} v 6 M 152 ${scarfTop + scarfLength} v 5 M 157 ${scarfTop + scarfLength} v 6`} stroke={STRIPES[(stripes - 1) % STRIPES.length]} strokeWidth="1.6" strokeLinecap="round" />
                    </g>
                </g>

                {/* The last seconds: she looks up from her knitting */}
                {hurry && (
                    <g className="ww-granny-bubble">
                        <path d="M 128 4 H 250 Q 256 4 256 10 V 24 Q 256 30 250 30 H 136 L 120 38 L 126 30 Q 122 28 122 24 V 10 Q 122 4 128 4 Z" fill="#fff" />
                        <text x="189" y="21.5" textAnchor="middle" fontSize="12.5" fontWeight="900" fill="#2b1745">Hurry up, dearies!</text>
                    </g>
                )}
            </svg>
        </div>
    );
}
