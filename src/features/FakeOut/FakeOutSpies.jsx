import React from 'react';
import { OUTLINE, edge, fine, pen, useGradients, Across, Down, Glow, Eyes } from '../TriviaCast/QuizCast.jsx';

// 🕵️ The drawings for Fake Out's lobby show (FakeOutSpyShow.jsx): two very bad spies, and two kids in a trench coat
// who are definitely one grown-up. Like the Couch Cast crew, each is drawn with its feet at (0, 0), facing out, ~100
// units tall (the trench coat is taller: that's the point), shaded and lit from the upper left like Trivia Cast's.
// Props and poses are `gear`: parts switched on with wear(). A part marked data-without="paper shh" hides while
// any of those is worn (the arms that the newspaper or a finger to the lips replace).

/** Put on this gear, and take off everything else */
export const wear = (el, gear = []) => {
    el.querySelectorAll('[data-gear]').forEach((g) => { g.style.display = gear.includes(g.dataset.gear) ? '' : 'none'; });
    el.querySelectorAll('[data-without]').forEach((g) => {
        g.style.display = g.dataset.without.split(' ').some((name) => gear.includes(name)) ? 'none' : '';
    });
};

const hidden = { display: 'none' };

/** The newspaper, held up with an eye-hole cut in it: "THE DAILY FAKE". `y` is the middle of the eye-holes. */
function Newspaper({ y, skin, wide = 30 }) {
    const top = y - 18;
    return (
        <g data-gear="paper" style={hidden}>
            <path d={`M ${-wide} ${top} H ${wide} L ${wide - 1} ${top + 48} H ${-wide + 1} Z`} fill="#f4f1e6" {...fine(1.5)} />
            <path d={`M 0 ${top} V ${top + 48}`} {...pen('#b3ae9f', 1)} />
            <path d={`M ${-wide} ${top} H ${wide} V ${top + 3} H ${-wide} Z`} fill="#000" opacity={0.06} />
            <text x={0} y={top + 7.4} textAnchor="middle" fontSize={5.4} fontWeight={900} fill={OUTLINE} fontFamily="Georgia, serif" textLength={wide * 2 - 10} lengthAdjust="spacingAndGlyphs">THE DAILY FAKE</text>
            <path d={`M ${-wide + 4} ${top + 10} H ${wide - 4}`} {...pen(OUTLINE, 0.7)} />
            <text x={-wide / 2} y={top + 31} textAnchor="middle" fontSize={4} fontWeight={800} fill="#3a3a44" fontFamily="Georgia, serif">SPIES?</text>
            <text x={wide / 2} y={top + 31} textAnchor="middle" fontSize={4} fontWeight={800} fill="#3a3a44" fontFamily="Georgia, serif">NOPE</text>
            {[34, 37.5, 41, 44.5].map((dy) => (
                <path key={dy} d={`M ${-wide + 4} ${top + dy} H -4 M 4 ${top + dy} H ${wide - 4}`} {...pen('#9a968a', 1)} />
            ))}
            <path d={`M ${-wide + 2} ${top + 46} L ${wide - 2} ${top + 46}`} {...pen('#000', 1.2)} opacity={0.12} />
            {/* The eye-holes, and the eyes behind them */}
            <ellipse cx={-6} cy={y} rx={4} ry={3.2} fill="#17151c" />
            <ellipse cx={6} cy={y} rx={4} ry={3.2} fill="#17151c" />
            <circle cx={-6} cy={y} r={1.9} fill="#fff" />
            <circle cx={6} cy={y} r={1.9} fill="#fff" />
            <g className="crew-pupils fo-paper-pupils">
                <circle cx={-6} cy={y} r={0.95} fill={OUTLINE} />
                <circle cx={6} cy={y} r={0.95} fill={OUTLINE} />
            </g>
            <circle cx={-wide - 0.5} cy={top + 30} r={3.7} fill={skin} {...fine(1.2)} />
            <circle cx={wide + 0.5} cy={top + 30} r={3.7} fill={skin} {...fine(1.2)} />
        </g>
    );
}

// ---------------------------------------------------------------------------------------------
// 🕶️ Agent Tall: a thin agent in a black suit, sunglasses and an earpiece. Slicked hair with one hair that won't
// stay down, a crooked tie and an untied shoelace. Gear: 'paper', 'glass' (a magnifying glass), 'shh', 'gasp'.
// ---------------------------------------------------------------------------------------------
export function AgentTall({ elRef }) {
    const g = useGradients();
    const skin = g.url('skin');
    const hand = g.url('hand');
    return (
        <g ref={elRef} className="crew-actor fo-agent fo-agent-tall" data-look="front">
            <defs>
                <Across id={g.id('suit')} stops={['#545867', '#2b2e38', '#15161c']} />
                <Across id={g.id('sleeve')} stops={['#474a58', '#1b1c23']} />
                <Across id={g.id('legs')} stops={['#4a4e5c', '#24262e']} />
                <Glow id={g.id('skin')} stops={['#f4d4b4', '#dcaa86', '#b88260']} />
                <Glow id={g.id('hand')} stops={['#f4d4b4', '#c69170']} />
                <Down id={g.id('hair')} stops={['#3a3029', '#14110f']} />
                <Across id={g.id('shirt')} stops={['#ffffff', '#d9d4c8']} />
                <Down id={g.id('lens')} stops={['#2b3446', '#07080b']} />
            </defs>
            <g className="crew-fig">
                {[-1, 1].map((side) => (
                    <g key={side} className={`crew-leg crew-leg-${side < 0 ? 'l' : 'r'}`}>
                        <path d={`M ${side * 10.5} -36 H ${side * 2.5} V -5 H ${side * 9.5} Z`} fill={g.url('legs')} {...fine(1.5)} />
                        <path d={`M ${side * 6.5} -33 V -7`} stroke="#000" strokeOpacity={0.3} strokeWidth={0.7} />
                        <path d={`M ${side * 2.5} 0 H ${side * 19.5} Q ${side * 20.5} -5.5 ${side * 11} -6.8 H ${side * 2.5} Z`} fill="#101015" {...fine(1.3)} />
                        <ellipse cx={side * 12.5} cy={-4.4} rx={3} ry={0.9} fill="#fff" opacity={0.3} />
                        {/* The untied lace, trailing */}
                        {side > 0 && <path d="M 9 -6 q 3 3 7 2.5 q 3 -0.5 5 1.8 M 10 -6 q -1 3 2.5 4.6" {...pen('#e9e4d8', 0.8)} />}
                    </g>
                ))}
                {/* The jacket, split at the back */}
                <path d="M -15 -68 L -17.5 -32 Q -8 -30 -1 -32 L 0 -44 L 1 -32 Q 8 -30 17.5 -32 L 15 -68 Q 0 -73 -15 -68 Z" fill={g.url('suit')} {...edge} />
                <path d="M -13.5 -65 L -15.6 -35" {...pen('#fff', 1.4)} opacity={0.13} />
                <path d="M -6.5 -69 L 0 -48 L 6.5 -69 Z" fill={g.url('shirt')} {...fine(0.9)} />
                {/* The tie, knocked crooked */}
                <path d="M 0 -66.5 L -1.6 -62.5 L 1.6 -50 L 3 -47.5 L 3.8 -50.5 L 1.6 -62.5 Z" fill="#0e0e12" {...fine(0.6)} />
                <path d="M -1.6 -66.8 H 1.6 L 1.2 -63.5 H -1.2 Z" fill="#0e0e12" />
                <path d="M -7 -69.5 L -12.5 -66 L -9 -61 L -10.6 -58.5 L -0.8 -46 Z" fill="#3c3f4c" {...fine(0.9)} />
                <path d="M 7 -69.5 L 12.5 -66 L 9 -61 L 10.6 -58.5 L 0.8 -46 Z" fill="#23252e" {...fine(0.9)} />
                <circle cx={-2.6} cy={-40} r={0.9} fill="#6d7080" />
                <circle cx={-2.6} cy={-35} r={0.9} fill="#6d7080" />
                {/* Arms (the newspaper or a finger to the lips takes them) */}
                <g data-without="paper">
                    <rect x={-22.5} y={-66} width={7.5} height={27} rx={3} fill={g.url('sleeve')} {...fine(1.4)} />
                    <rect x={-22} y={-41.6} width={6.5} height={2.2} rx={0.8} fill="#efece4" />
                    <circle cx={-18.7} cy={-37.2} r={3.7} fill={hand} {...fine(1.2)} />
                </g>
                <g className="crew-arm-bump" data-without="paper glass shh">
                    <rect x={15} y={-66} width={7.5} height={27} rx={3} fill={g.url('sleeve')} {...fine(1.4)} />
                    <rect x={15.5} y={-41.6} width={6.5} height={2.2} rx={0.8} fill="#efece4" />
                    <circle cx={18.7} cy={-37.2} r={3.7} fill={hand} {...fine(1.2)} />
                </g>
                {/* The magnifying glass, held out to the side; .fo-scanning sweeps it up and down */}
                <g data-gear="glass" style={hidden}>
                    <g className="fo-glass-arm">
                        <path d="M 16 -64 L 32 -58" stroke={OUTLINE} strokeWidth={8.6} strokeLinecap="round" />
                        <path d="M 16 -64 L 32 -58" stroke="#30333e" strokeWidth={6.2} strokeLinecap="round" />
                        <circle cx={34} cy={-57.5} r={3.6} fill={hand} {...fine(1.1)} />
                        <path d="M 35 -59 L 41 -71" stroke="#5a3b22" strokeWidth={3} strokeLinecap="round" />
                        <circle cx={44.5} cy={-78} r={8.2} fill="#bfe3f2" fillOpacity={0.45} stroke="#c9a23a" strokeWidth={2.4} />
                        <path d="M 39.5 -80 Q 41 -84.5 45.5 -85" {...pen('#fff', 1.4)} opacity={0.9} />
                    </g>
                </g>
                {/* Shh! A finger to the lips */}
                <g data-gear="shh" style={hidden}>
                    <path d="M 17 -64 L 22 -50 L 6.5 -60" fill="none" stroke={OUTLINE} strokeWidth={8.6} strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M 17 -64 L 22 -50 L 6.5 -60" fill="none" stroke="#30333e" strokeWidth={6.2} strokeLinecap="round" strokeLinejoin="round" />
                    <circle cx={4.6} cy={-62} r={3.4} fill={hand} {...fine(1.1)} />
                    <rect x={3.4} y={-78} width={2.4} height={14} rx={1.2} fill={hand} {...fine(0.9)} />
                </g>
                <rect x={-3.5} y={-76} width={7} height={8} fill="#c69170" {...fine(1.2)} />
                {/* The head: long face, sunglasses, the earpiece and its curly wire */}
                <ellipse cx={-11.6} cy={-86} rx={2.4} ry={3.4} fill={hand} {...fine(1)} />
                <ellipse cx={11.6} cy={-86} rx={2.4} ry={3.4} fill="#c69170" {...fine(1)} />
                <path d="M -11 -96 V -83 Q -11 -73 0 -72 Q 11 -73 11 -83 V -96 Q 0 -101 -11 -96 Z" fill={skin} {...edge} />
                <path d="M 6 -95 Q 11 -92 10.6 -82 Q 10 -75 4 -73 Q 8.6 -80 8 -88 Z" fill="#9c6444" opacity={0.26} />
                <circle cx={12.4} cy={-85.5} r={1.5} fill="#2a2b30" />
                <path d="M 12.6 -84 q 2.4 1.4 0.4 3 q -2.4 1.4 -0.2 3 q 2.4 1.4 0.2 3 q -2.2 1.4 -0.6 3.4 L 10.5 -69" {...pen('#3a3c44', 0.75)} />
                <path d="M -8.5 -93.5 Q -5.5 -95.4 -2 -93.8 M 8.5 -93.5 Q 5.5 -95.4 2 -93.8" {...pen('#1d1714', 1.5)} className="fo-brows" />
                {/* The sunglasses, with a glint */}
                <path d="M -10.6 -90.2 H 10.6" {...pen('#0b0b0e', 1.4)} />
                <path d="M -10 -90.4 Q -10.4 -84.6 -6 -84.4 Q -1.6 -84.6 -1.4 -90.4 Z M 10 -90.4 Q 10.4 -84.6 6 -84.4 Q 1.6 -84.6 1.4 -90.4 Z" fill={g.url('lens')} {...fine(0.9)} />
                <path d="M -8.4 -89 L -6 -86 M 3.2 -89 L 5.6 -86" {...pen('#9fc6ff', 0.9)} opacity={0.75} />
                <path d="M 0.3 -84 Q -1.4 -80.2 -1.9 -78.8 Q -0.8 -77.6 1.6 -78.3" {...pen('#7a4a30', 1)} />
                <ellipse cx={-6.8} cy={-79.4} rx={2.3} ry={1.3} fill="#e3897a" opacity={0.28} />
                <path d="M -3.6 -75.4 Q 0 -74.6 3.8 -75.8" {...pen('#5a3424', 1.2)} data-without="gasp" />
                <ellipse cx={0} cy={-75.4} rx={2.2} ry={2.6} fill="#3a1d16" data-gear="gasp" style={hidden} />
                {/* Slicked hair, and the one hair that won't lie down */}
                <path d="M -11.6 -91 Q -13.4 -104.6 0 -104.6 Q 13.4 -104.6 11.6 -91 Q 9.6 -97.6 3 -98.6 Q -5 -98 -11.6 -91 Z" fill={g.url('hair')} {...fine(1.1)} />
                <path d="M -8 -100.5 Q -2 -103.4 5 -101.6" {...pen('#fff', 0.9)} opacity={0.2} />
                <path d="M 1.5 -104.3 q -0.6 -5.6 4.2 -7.4" {...pen('#1d1714', 0.9)} className="fo-cowlick" />
                <Newspaper y={-87} skin={hand} />
            </g>
        </g>
    );
}

// ---------------------------------------------------------------------------------------------
// 🥸 Agent Short: round, in a rumpled grey suit and a fedora, with a fake mustache that won't stay on.
// Gear: 'paper', 'radio' (a walkie-talkie), 'stache' (the mustache, on), 'upside' (stuck back on upside down), 'gasp'.
// ---------------------------------------------------------------------------------------------
export function AgentShort({ elRef }) {
    const g = useGradients();
    const skin = g.url('skin');
    const hand = g.url('hand');
    const stache = 'M -11 1.5 Q -12.5 -3 -8.5 -2.6 Q -4 -4.6 0 -2 Q 4 -4.6 8.5 -2.6 Q 12.5 -3 11 1.5 Q 13.5 0.6 14 -2.4 Q 15.5 3.6 9.5 3.4 Q 4 4.6 0 2.4 Q -4 4.6 -9.5 3.4 Q -15.5 3.6 -14 -2.4 Q -13.5 0.6 -11 1.5 Z';
    return (
        <g ref={elRef} className="crew-actor fo-agent fo-agent-short" data-look="front">
            <defs>
                <Across id={g.id('suit')} stops={['#9096a6', '#646a79', '#3d414c']} />
                <Across id={g.id('sleeve')} stops={['#858b9b', '#4b505c']} />
                <Glow id={g.id('skin')} stops={['#f6d6b6', '#e2ae8a', '#c08664']} />
                <Glow id={g.id('hand')} stops={['#f6d6b6', '#cd9572']} />
                <Down id={g.id('hat')} stops={['#6b4a2e', '#3b2716']} />
                <Down id={g.id('stache')} stops={['#2c2420', '#0c0a09']} />
            </defs>
            <g className="crew-fig">
                {[-1, 1].map((side) => (
                    <g key={side} className={`crew-leg crew-leg-${side < 0 ? 'l' : 'r'}`}>
                        <path d={`M ${side * 11} -26 H ${side * 3} V -5 H ${side * 10.5} Z`} fill="#4b505c" {...fine(1.5)} />
                        <path d={`M ${side * 3} 0 H ${side * 18} Q ${side * 18.6} -6 ${side * 11} -6.6 H ${side * 3} Z`} fill="#4a2e1a" {...fine(1.3)} />
                        <ellipse cx={side * 12} cy={-4.4} rx={2.8} ry={0.85} fill="#fff" opacity={0.28} />
                    </g>
                ))}
                {/* A round tummy in a jacket that's lost the fight with it */}
                <path d="M -18 -56 Q -24.5 -40 -19 -24 Q 0 -19 19 -24 Q 24.5 -40 18 -56 Q 0 -62 -18 -56 Z" fill={g.url('suit')} {...edge} />
                <path d="M -16.5 -52 Q -21 -40 -17 -27" {...pen('#fff', 1.6)} opacity={0.16} />
                <path d="M -6.5 -58 L 0 -40 L 6.5 -58 Z" fill="#f6f3ea" {...fine(0.9)} />
                <path d="M -2.2 -56 H 2.2 L 3.2 -45 L 0 -42.5 L -3.2 -45 Z" fill="#e0a526" {...fine(0.8)} />
                <path d="M -1.2 -52 L 1.8 -49.5 M -2 -48 L 2.2 -45.6" {...pen('#9b6d10', 0.8)} />
                <path d="M -7 -59 L -12 -55 L -1 -38 Z" fill="#7c8292" {...fine(0.8)} />
                <path d="M 7 -59 L 12 -55 L 1 -38 Z" fill="#5a5f6c" {...fine(0.8)} />
                <circle cx={-1.8} cy={-34} r={1.2} fill="#2e3139" />
                <circle cx={-1.8} cy={-28.5} r={1.2} fill="#2e3139" />
                <path d="M 1 -33 Q 4 -31 1.5 -28.6" {...pen('#2e3139', 0.6)} opacity={0.6} />
                <g data-without="paper">
                    <rect x={-26} y={-55} width={7.5} height={22} rx={3.4} fill={g.url('sleeve')} {...fine(1.4)} />
                    <circle cx={-22.2} cy={-31.4} r={3.9} fill={hand} {...fine(1.2)} />
                </g>
                <g className="crew-arm-bump" data-without="paper radio">
                    <rect x={18.5} y={-55} width={7.5} height={22} rx={3.4} fill={g.url('sleeve')} {...fine(1.4)} />
                    <circle cx={22.2} cy={-31.4} r={3.9} fill={hand} {...fine(1.2)} />
                </g>
                {/* The walkie-talkie, held up to his mouth */}
                <g data-gear="radio" style={hidden}>
                    <path d="M 19 -54 L 24 -44 L 13 -51" fill="none" stroke={OUTLINE} strokeWidth={8.8} strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M 19 -54 L 24 -44 L 13 -51" fill="none" stroke="#6b7180" strokeWidth={6.4} strokeLinecap="round" strokeLinejoin="round" />
                    <rect x={6} y={-62} width={7} height={12} rx={1.6} fill="#23252b" {...fine(1)} />
                    <path d="M 11.5 -62 V -70" {...pen('#23252b', 1.4)} />
                    <circle cx={9.5} cy={-58} r={1.1} fill="#e5484d" className="fo-radio-light" />
                    <circle cx={11.5} cy={-52} r={3.6} fill={hand} {...fine(1.1)} />
                </g>
                {/* A big round head */}
                <ellipse cx={-13.4} cy={-68} rx={2.6} ry={3.4} fill={hand} {...fine(1)} />
                <ellipse cx={13.4} cy={-68} rx={2.6} ry={3.4} fill="#cd9572" {...fine(1)} />
                <path d="M -13.6 -72 Q -14 -82 0 -82.6 Q 14 -82 13.6 -72 Q 13.6 -56.4 0 -55.6 Q -13.6 -56.4 -13.6 -72 Z" fill={skin} {...edge} />
                <path d="M 7 -80 Q 13.6 -76 12.8 -67 Q 11.6 -59 5 -56.6 Q 10.4 -63 10 -71 Z" fill="#9c6444" opacity={0.24} />
                <ellipse cx={-8.4} cy={-63.4} rx={3} ry={1.8} fill="#e8806c" opacity={0.4} />
                <ellipse cx={8.4} cy={-63.4} rx={3} ry={1.8} fill="#e8806c" opacity={0.3} />
                <Eyes y={-70.5} dx={5.2} rx={2.6} ry={2.4} iris="#6b4a2e" />
                <path d="M -9.6 -75 Q -5.4 -77.6 -1.6 -75.4 M 9.6 -75 Q 5.4 -77.6 1.6 -75.4" {...pen('#3a2a20', 1.9)} className="fo-brows" />
                <ellipse cx={0} cy={-65.6} rx={3.4} ry={2.8} fill="#e4a283" {...fine(1)} />
                <ellipse cx={-1} cy={-66.6} rx={1.1} ry={0.8} fill="#fff" opacity={0.5} />
                <path d="M -2.6 -59.4 Q 0 -58.4 2.6 -59.4" {...pen('#5a3424', 1.1)} data-without="gasp" />
                <ellipse cx={0} cy={-59.2} rx={2} ry={2.4} fill="#3a1d16" data-gear="gasp" style={hidden} />
                {/* The fake mustache: on crooked, or stuck back on upside down */}
                <g data-gear="stache">
                    <path d={stache} transform="translate(0 -61.8) rotate(-8)" fill={g.url('stache')} {...fine(0.7)} />
                </g>
                <g data-gear="upside" style={hidden}>
                    <path d={stache} transform="translate(0.6 -61.4) rotate(172)" fill={g.url('stache')} {...fine(0.7)} />
                </g>
                {/* The fedora */}
                <path d="M -11.6 -79 Q -12 -93 0 -93.6 Q 12 -93 11.6 -79 Z" fill={g.url('hat')} {...edge} />
                <path d="M -3 -93.2 Q 0 -89.6 3 -93.2" {...pen('#2a1b0f', 1)} />
                <path d="M -11.8 -83.4 Q 0 -85 11.8 -83.4 V -79.6 Q 0 -81 -11.8 -79.6 Z" fill="#8f2f2f" {...fine(0.8)} />
                <path d="M -19.6 -79 Q -20 -82.4 -11.6 -81.6 H 11.6 Q 20 -82.4 19.6 -79 Q 19.4 -76.4 11.6 -77.4 H -11.6 Q -19.4 -76.4 -19.6 -79 Z" fill="#4a3220" {...fine(1.3)} />
                <path d="M -9.6 -91 Q -9.4 -86 -9.8 -84.4" {...pen('#fff', 1.2)} opacity={0.18} />
                <Newspaper y={-70} skin={hand} wide={28} />
            </g>
        </g>
    );
}

/** Agent Short's mustache, after it falls off */
export function FallenStache({ elRef }) {
    return (
        <g ref={elRef} style={hidden}>
            <path d="M -11 1.5 Q -12.5 -3 -8.5 -2.6 Q -4 -4.6 0 -2 Q 4 -4.6 8.5 -2.6 Q 12.5 -3 11 1.5 Q 13.5 0.6 14 -2.4 Q 15.5 3.6 9.5 3.4 Q 4 4.6 0 2.4 Q -4 4.6 -9.5 3.4 Q -15.5 3.6 -14 -2.4 Q -13.5 0.6 -11 1.5 Z" fill="#1c1714" {...fine(0.7)} />
        </g>
    );
}

// ---------------------------------------------------------------------------------------------
// 🧥 The kids in the trench coat: one on the other's shoulders, in a coat, a hat that's too big, sunglasses that have
// slid down and a big fake mustache. Two little sneakers poke out underneath, and sometimes a pair of eyes peeks out
// between the buttons. The coat sways. Gear: 'peek' (the eyes in the gap), 'lolly' (a hand with a lollipop),
// 'gasp'. Its right sleeve (.crew-arm-bump) is the one that slaps the lollipop away.
// ---------------------------------------------------------------------------------------------
export function TrenchKids({ elRef }) {
    const g = useGradients();
    const kid = g.url('kid');
    return (
        <g ref={elRef} className="crew-actor fo-kids" data-look="front">
            <defs>
                <Across id={g.id('coat')} stops={['#e2c995', '#bf9f69', '#8d7044']} />
                <Across id={g.id('sleeve')} stops={['#d5bb86', '#9a7c4d']} />
                <Glow id={g.id('kid')} stops={['#f9dcc0', '#e7b893', '#c98f69']} />
                <Down id={g.id('hat')} stops={['#4a4d57', '#22242b']} />
                <Down id={g.id('lens')} stops={['#2b3446', '#07080b']} />
                <Down id={g.id('stache')} stops={['#2c2420', '#0c0a09']} />
            </defs>
            <g className="crew-fig">
                {/* The bottom kid's legs and sneakers */}
                {[-1, 1].map((side) => (
                    <g key={side} className={`crew-leg crew-leg-${side < 0 ? 'l' : 'r'}`}>
                        <path d={`M ${side * 8.5} -18 H ${side * 2} V -5 H ${side * 8} Z`} fill="#3d5f9e" {...fine(1.3)} />
                        <path d={`M ${side * 1.5} 0 H ${side * 14} Q ${side * 15} -5.6 ${side * 9} -6.4 H ${side * 1.5} Z`} fill="#e5484d" {...fine(1.2)} />
                        <path d={`M ${side * 1.5} -1.2 H ${side * 14.2}`} {...pen('#fff', 1.4)} />
                        <path d={`M ${side * 5} -5 L ${side * 7.5} -3.6 M ${side * 6.8} -5.6 L ${side * 9.2} -4.2`} {...pen('#fff', 0.6)} />
                    </g>
                ))}
                <g className="fo-kids-body">
                    {/* The coat, belted, the collar up */}
                    <path d="M -21 -113 Q -25 -62 -30 -16 Q 0 -11.5 30 -16 Q 25 -62 21 -113 Q 0 -118.5 -21 -113 Z" fill={g.url('coat')} {...edge} />
                    <path d="M -19 -108 Q -22 -64 -26.4 -20" {...pen('#fff', 1.6)} opacity={0.2} />
                    <path d="M 4 -112 Q 5 -62 7 -14" {...pen('#6e5530', 1.2)} />
                    <path d="M 4 -112 Q 5 -62 7 -14 L 13 -14.6 Q 9.6 -62 9 -112 Z" fill="#000" opacity={0.08} />
                    {[-97, -86, -75].map((y) => (
                        <g key={y}>
                            <circle cx={-5} cy={y} r={1.6} fill="#5e4524" />
                            <circle cx={12} cy={y} r={1.6} fill="#5e4524" />
                        </g>
                    ))}
                    {/* The gap between the buttons, where the bottom kid looks out */}
                    <path d="M -1.6 -52 Q 4 -49.6 9.6 -52 L 9.8 -42.6 Q 4 -45 -1.8 -42.6 Z" fill="#2a2018" {...fine(0.8)} />
                    <g data-gear="peek" style={hidden}>
                        <g className="crew-eyes">
                            <ellipse cx={1.6} cy={-47.4} rx={2} ry={1.7} fill="#fbf8f0" />
                            <ellipse cx={6.6} cy={-47.4} rx={2} ry={1.7} fill="#fbf8f0" />
                            <g className="crew-pupils">
                                <circle cx={1.6} cy={-47.4} r={1} fill="#0d0d10" />
                                <circle cx={6.6} cy={-47.4} r={1} fill="#0d0d10" />
                            </g>
                        </g>
                    </g>
                    <path d="M -24.4 -68 Q 0 -64.4 24.4 -68 L 24.8 -61.6 Q 0 -58 -24.8 -61.6 Z" fill="#a8885a" {...fine(1)} />
                    <rect x={0} y={-68.4} width={8} height={7.4} rx={1} fill="none" stroke="#5e4524" strokeWidth={1.4} />
                    <path d="M 4 -67.6 V -62" {...pen('#5e4524', 1)} />
                    {/* A hand with a lollipop, poking out of the gap */}
                    <g data-gear="lolly" style={hidden}>
                        <path d="M 9.4 -47.6 L 13.4 -55.4" stroke="#f3efe6" strokeWidth={1.4} strokeLinecap="round" />
                        <circle cx={14.4} cy={-59} r={4.6} fill="#ff6fb5" {...fine(1)} />
                        <path d="M 14.4 -59 m -3 0 a 3 3 0 1 1 3 3 a 2 2 0 1 1 -2 -2 a 1 1 0 1 1 1 1" {...pen('#fff', 0.9)} />
                        <circle cx={8.4} cy={-46.6} r={2.6} fill={kid} {...fine(0.9)} />
                    </g>
                    {/* The sleeves: far too long, nothing at the ends */}
                    <path d="M -20 -110 Q -27 -100 -30 -86 Q -32.6 -74 -33 -58 L -24.6 -57 Q -24 -74 -21.8 -84 Q -19.6 -94 -16 -102 Z" fill={g.url('sleeve')} {...fine(1.3)} />
                    <path d="M -33.2 -58.8 L -24.4 -57.6 L -24.8 -54 Q -29 -52.6 -33.4 -55.2 Z" fill="#9a7c4d" {...fine(1)} />
                    <g className="crew-arm-bump">
                        <path d="M 20 -110 Q 27 -100 30 -86 Q 32.6 -74 33 -58 L 24.6 -57 Q 24 -74 21.8 -84 Q 19.6 -94 16 -102 Z" fill={g.url('sleeve')} {...fine(1.3)} />
                        <path d="M 33.2 -58.8 L 24.4 -57.6 L 24.8 -54 Q 29 -52.6 33.4 -55.2 Z" fill="#9a7c4d" {...fine(1)} />
                    </g>
                    <path d="M -11 -117 L -16.4 -128 L -2.6 -116 Z M 11 -117 L 16.4 -128 L 2.6 -116 Z" fill="#c9ab76" {...fine(1.1)} />
                    {/* The top kid: a round face, freckles, sunglasses slid down the nose, the big mustache */}
                    <ellipse cx={-12} cy={-129} rx={2.4} ry={3.2} fill={kid} {...fine(0.9)} />
                    <ellipse cx={12} cy={-129} rx={2.4} ry={3.2} fill="#d9a07a" {...fine(0.9)} />
                    <path d="M -12 -131 Q -12 -145 0 -145.4 Q 12 -145 12 -131 Q 12 -115.6 0 -115.2 Q -12 -115.6 -12 -131 Z" fill={kid} {...edge} />
                    <path d="M 6.4 -142 Q 12 -137 11.2 -127 Q 10 -118 4.4 -116 Q 9.2 -124 8.8 -132 Z" fill="#a8704e" opacity={0.2} />
                    <Eyes y={-134.6} dx={4.4} rx={2.5} ry={2.5} iris="#3f7fc4" irisR={1.6} />
                    <ellipse cx={-7.4} cy={-126.4} rx={2.4} ry={1.4} fill="#ef8a78" opacity={0.35} />
                    <ellipse cx={7.4} cy={-126.4} rx={2.4} ry={1.4} fill="#ef8a78" opacity={0.28} />
                    {[[-6.8, -128.8], [-5, -128], [-7.8, -127.6], [6.8, -128.8], [5, -128], [7.8, -127.6]].map(([x, y]) => (
                        <circle key={`${x}${y}`} cx={x} cy={y} r={0.45} fill="#b9714c" opacity={0.85} />
                    ))}
                    {/* The sunglasses, slid halfway down the nose */}
                    <path d="M -8.8 -130.4 H 8.8" {...pen('#0b0b0e', 1)} />
                    <path d="M -8.2 -130.6 Q -8.4 -126.8 -5 -126.6 Q -1.6 -126.8 -1.4 -130.6 Z M 8.2 -130.6 Q 8.4 -126.8 5 -126.6 Q 1.6 -126.8 1.4 -130.6 Z" fill={g.url('lens')} {...fine(0.7)} />
                    <path d="M -6.8 -129.8 L -5.2 -127.8 M 2.6 -129.8 L 4.2 -127.8" {...pen('#9fc6ff', 0.7)} opacity={0.7} />
                    <path d={'M -11 1.5 Q -12.5 -3 -8.5 -2.6 Q -4 -4.6 0 -2 Q 4 -4.6 8.5 -2.6 Q 12.5 -3 11 1.5 Q 13.5 0.6 14 -2.4 Q 15.5 3.6 9.5 3.4 Q 4 4.6 0 2.4 Q -4 4.6 -9.5 3.4 Q -15.5 3.6 -14 -2.4 Q -13.5 0.6 -11 1.5 Z'}
                        transform="translate(0 -123.2) scale(0.8 0.78)" fill={g.url('stache')} {...fine(0.8)} />
                    <path d="M -3.4 -119.6 Q 0 -117.2 3.4 -119.6" {...pen('#7a3a2a', 1.1)} data-without="gasp" />
                    <ellipse cx={0} cy={-119} rx={1.6} ry={1.9} fill="#3a1d16" data-gear="gasp" style={hidden} />
                    {/* A grown-up's hat, far too big */}
                    <path d="M -13.6 -140.6 Q -14 -157.6 0 -158.2 Q 14 -157.6 13.6 -140.6 Z" fill={g.url('hat')} {...edge} />
                    <path d="M -3.4 -157.8 Q 0 -153.6 3.4 -157.8" {...pen('#121318', 1)} />
                    <path d="M -13.8 -145.6 Q 0 -147.4 13.8 -145.6 V -141.2 Q 0 -143 -13.8 -141.2 Z" fill="#2c2e36" {...fine(0.8)} />
                    <path d="M -22 -140.6 Q -22.4 -144.2 -13.6 -143.4 H 13.6 Q 22.4 -144.2 22 -140.6 Q 21.8 -137.8 13.6 -138.8 H -13.6 Q -21.8 -137.8 -22 -140.6 Z" fill="#1d1e24" {...fine(1.2)} />
                    <path d="M -11.4 -154.6 Q -11.2 -148.6 -11.6 -146.6" {...pen('#fff', 1.2)} opacity={0.16} />
                </g>
            </g>
        </g>
    );
}

/** A puff of dust, for falling over */
export function Dust({ elRef }) {
    return (
        <g ref={elRef} className="fo-dust" style={hidden}>
            {[[-26, -6, 9], [-12, -12, 11], [4, -8, 12], [20, -11, 10], [32, -5, 8]].map(([x, y, r]) => (
                <circle key={x} cx={x} cy={y} r={r} fill="#e9e1cf" stroke={OUTLINE} strokeWidth={1.4} />
            ))}
        </g>
    );
}
