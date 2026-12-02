import React, { useId } from 'react';

// 🎓 The drawings for Trivia Cast's lobby show (QuizShow.jsx). Like the Couch Cast crew, each character is
// ~100 units tall with its feet at (0, 0), and uses the same class names for the parts that move.

const INK = '#16161d';
const ink = { stroke: INK, strokeWidth: 2.4, strokeLinejoin: 'round' };
const line = { stroke: INK, strokeLinecap: 'round', fill: 'none' };

// 🎨 The four contestants are shaded, lit from the upper left: gradients for the light, see-through shapes for the
// shadows, and eyes with a colored iris and a glint. Their outlines are finer than the props' and softer than black.
export const OUTLINE = '#1b1a24';
export const edge = { stroke: OUTLINE, strokeWidth: 1.8, strokeLinejoin: 'round' };
export const fine = (width) => ({ stroke: OUTLINE, strokeWidth: width, strokeLinejoin: 'round' });
export const pen = (color, width) => ({ stroke: color, strokeWidth: width, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' });

// Gradient ids have to be unique on the page (the lobby show and a round's scene can both be drawing Lincoln)
export const useGradients = () => {
    const base = `qg${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
    return { id: (name) => base + name, url: (name) => `url(#${base}${name})` };
};
// Stops are colors spread evenly, or [offset, color]
const stopsOf = (stops) => stops.map((s, i) => {
    const [offset, color] = Array.isArray(s) ? s : [i / (stops.length - 1), s];
    return <stop key={i} offset={offset} stopColor={color} />;
});
export const Across = ({ id, stops }) => <linearGradient id={id} x1="0" y1="0" x2="1" y2="0">{stopsOf(stops)}</linearGradient>;
export const Down = ({ id, stops }) => <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">{stopsOf(stops)}</linearGradient>;
export const Glow = ({ id, stops }) => <radialGradient id={id} cx="0.36" cy="0.3" r="0.85">{stopsOf(stops)}</radialGradient>;

// A pair of eyes dx either side of the middle: the whites, an iris with a pupil and a glint (they move together
// in .crew-pupils), and an upper lid
export const Eyes = ({ y, dx, rx = 2.7, ry = 2.2, iris, irisR = 1.5, lid = 1.1 }) => (
    <g className="crew-eyes">
        {[-dx, dx].map((x) => <ellipse key={x} cx={x} cy={y} rx={rx} ry={ry} fill="#fbf8f0" stroke={OUTLINE} strokeWidth={0.6} />)}
        <g className="crew-pupils">
            {[-dx, dx].map((x) => (
                <g key={x}>
                    <circle cx={x} cy={y} r={irisR} fill={iris} />
                    <circle cx={x} cy={y} r={irisR * 0.52} fill="#0d0d10" />
                    <circle cx={x + irisR * 0.37} cy={y - irisR * 0.4} r={irisR * 0.3} fill="#fff" />
                </g>
            ))}
        </g>
        <path d={[-dx, dx].map((x) => `M ${x - rx - 0.2} ${y - 0.6} Q ${x} ${y - ry - 1.6} ${x + rx + 0.2} ${y - 0.6}`).join(' ')} {...pen(OUTLINE, lid)} />
    </g>
);

export function Lincoln({ elRef }) {
    // A tall stovepipe hat, a chin beard with no mustache, a bow tie, a long black frock coat, and the mole
    const g = useGradients();
    const hand = g.url('hand');
    return (
        <g ref={elRef} className="crew-actor quiz-lincoln" data-look="front">
            <defs>
                <Across id={g.id('coat')} stops={['#4a4a5c', '#292935', '#15151c']} />
                <Across id={g.id('sleeve')} stops={['#40404f', '#1a1a22']} />
                <Across id={g.id('hat')} stops={['#26262f', [0.28, '#5a5a70'], [0.42, '#25252e'], [1, '#0d0d12']]} />
                <Glow id={g.id('skin')} stops={['#f3d2b2', '#ddb08a', '#c08a64']} />
                <Glow id={g.id('hand')} stops={['#f3d2b2', '#c99470']} />
                <Down id={g.id('beard')} stops={['#3a2f29', '#110e0d']} />
                <Across id={g.id('trousers')} stops={['#56566b', '#2c2c37']} />
                <Across id={g.id('shirt')} stops={['#ffffff', '#dcd6c8']} />
            </defs>
            <g className="crew-fig">
                {[-1, 1].map((side) => (
                    <g key={side} className={`crew-leg crew-leg-${side < 0 ? 'l' : 'r'}`}>
                        <path d={`M ${side * 12.5} -31 H ${side * 3} V -5 H ${side * 11.5} Z`} fill={g.url('trousers')} {...fine(1.6)} />
                        <path d={`M ${side * 7.5} -28 V -7`} stroke="#000" strokeOpacity={0.25} strokeWidth={0.8} />
                        <path d={`M ${side * 3} 0 H ${side * 19.5} Q ${side * 20} -6.5 ${side * 12.5} -7 H ${side * 3} Z`} fill="#121218" {...fine(1.4)} />
                        <ellipse cx={side * 13} cy={-4.6} rx={3.2} ry={1} fill="#fff" opacity={0.32} />
                    </g>
                ))}
                {/* The frock coat, with a split tail */}
                <path d="M -15 -62 L -19 -20 Q -9 -18.5 -1.5 -21 L 0 -36 L 1.5 -21 Q 9 -18.5 19 -20 L 15 -62 Q 0 -67 -15 -62 Z" fill={g.url('coat')} {...edge} />
                <path d="M -13.5 -59 L -16.8 -24" {...pen('#fff', 1.6)} opacity={0.14} />
                <path d="M 10 -50 Q 11.5 -38 13.5 -23" {...pen('#000', 0.9)} opacity={0.35} />
                <path d="M -7 -63 L 0 -38 L 7 -63 Z" fill={g.url('shirt')} {...fine(1)} />
                <path d="M -4 -52 L 0 -42 L 4 -52 L 2.5 -47 L 0 -40.5 L -2.5 -47 Z" fill="#2b2b36" />
                {/* The lapels, the lit one paler */}
                <path d="M -7.5 -63.5 L -12 -60 L -8.5 -55.5 L -10 -53 L -0.8 -39 Z" fill="#40404f" {...fine(1)} />
                <path d="M 7.5 -63.5 L 12 -60 L 8.5 -55.5 L 10 -53 L 0.8 -39 Z" fill="#2e2e3b" {...fine(1)} />
                <circle cx={-2.4} cy={-33} r={1} fill="#6b6b7c" />
                <circle cx={-2.4} cy={-27} r={1} fill="#6b6b7c" />
                <path d="M 0 -60 L -7 -64.5 Q -8.2 -60 -7 -55.5 Z M 0 -60 L 7 -64.5 Q 8.2 -60 7 -55.5 Z" fill="#0f0f14" {...fine(0.8)} />
                <circle cx={0} cy={-60} r={1.6} fill="#22222b" />
                <rect x={-22.5} y={-60} width={7.5} height={25} rx={3} fill={g.url('sleeve')} {...fine(1.6)} />
                <rect x={-22} y={-37.8} width={6.5} height={2.4} rx={0.8} fill="#f2efe6" />
                <circle cx={-18.7} cy={-33.6} r={3.7} fill={hand} {...fine(1.3)} />
                <g className="crew-arm-bump">
                    <rect x={15} y={-60} width={7.5} height={25} rx={3} fill={g.url('sleeve')} {...fine(1.6)} />
                    <rect x={15.5} y={-37.8} width={6.5} height={2.4} rx={0.8} fill="#f2efe6" />
                    <circle cx={18.7} cy={-33.6} r={3.7} fill={hand} {...fine(1.3)} />
                </g>
                <rect x={-3.5} y={-70} width={7} height={8} fill="#c99470" {...fine(1.3)} />
                {/* A long, gaunt face: sunken eyes, hollow cheeks, shaded on the right */}
                <ellipse cx={-12.6} cy={-83} rx={2.5} ry={3.6} fill={hand} {...fine(1.1)} />
                <ellipse cx={12.6} cy={-83} rx={2.5} ry={3.6} fill="#c99470" {...fine(1.1)} />
                <path d="M -12 -94 V -76 Q -12 -66 0 -65 Q 12 -66 12 -76 V -94 Z" fill={g.url('skin')} {...edge} />
                <path d="M 6.5 -93 Q 12 -90 11.6 -78 Q 11 -69 4 -66.5 Q 9.5 -75 8.6 -85 Z" fill="#9c6444" opacity={0.28} />
                <path d="M -8.6 -79 Q -7.6 -75 -5.6 -73.6 M 8.6 -79 Q 7.6 -75 5.6 -73.6" {...pen('#8a5a3c', 0.8)} opacity={0.45} />
                <ellipse cx={-5} cy={-85} rx={4} ry={3.2} fill="#a8704e" opacity={0.3} />
                <ellipse cx={5} cy={-85} rx={4} ry={3.2} fill="#a8704e" opacity={0.3} />
                <Eyes y={-85} dx={5} iris="#5d6570" />
                <path d="M -9.6 -89 Q -6 -91.8 -1.9 -89.6 L -2.2 -88.5 Q -6 -90.2 -9.3 -87.9 Z M 9.6 -89 Q 6 -91.8 1.9 -89.6 L 2.2 -88.5 Q 6 -90.2 9.3 -87.9 Z" fill="#1d1714" />
                <path d="M 0.2 -86 Q -1.6 -80.5 -2.3 -78.6 Q -1 -77 1.9 -77.9" {...pen('#7a4a30', 1.1)} />
                <path d="M 0.9 -85 Q 0.4 -82 0.6 -80" {...pen('#fff', 0.8)} opacity={0.35} />
                <ellipse cx={-7.2} cy={-78.4} rx={2.4} ry={1.4} fill="#e3897a" opacity={0.3} />
                <ellipse cx={7.2} cy={-78.4} rx={2.4} ry={1.4} fill="#e3897a" opacity={0.22} />
                <circle cx={5.9} cy={-76.4} r={0.85} fill="#6a4532" />
                <path d="M -3.8 -73.8 Q 0 -72.9 3.8 -73.8" {...pen('#5a3424', 1.3)} />
                {/* The chin beard: along the jaw, with a clean upper lip */}
                <path d="M -12.5 -80 Q -13 -62 0 -60 Q 13 -62 12.5 -80 L 9 -77 Q 8 -71 4 -71 H -4 Q -8 -71 -9 -77 Z" fill={g.url('beard')} {...fine(1.1)} />
                <path d="M -10.5 -75 Q -9.5 -68 -6.5 -64 M -6.5 -69.5 Q -4.5 -65 -2.2 -62.3 M 10.5 -75 Q 9.5 -68 6.5 -64 M 6.5 -69.5 Q 4.5 -65 2.2 -62.3 M 0 -69 V -61.5" {...pen('#4a3d35', 0.5)} opacity={0.8} />
                <path d="M -12 -90 Q -14 -96 -9 -96 H 9 Q 14 -96 12 -90 Q 8 -93 0 -92 Q -8 -93 -12 -90 Z" fill={g.url('beard')} />
                <path d="M -12 -91 Q -16.5 -92 -15 -86.5 Q -13.5 -88.5 -12 -87 Z M 12 -91 Q 16.5 -92 15 -86.5 Q 13.5 -88.5 12 -87 Z" fill="#1d1714" />
                {/* The hat, with a sheen down the crown */}
                <path d="M -11.6 -97 L -12.4 -132 Q 0 -134.4 12.4 -132 L 11.6 -97 Z" fill={g.url('hat')} {...edge} />
                <ellipse cx={0} cy={-132.2} rx={12.4} ry={2.1} fill="#2e2e3a" {...fine(1.1)} />
                <path d="M -11.8 -103.5 Q 0 -105 11.8 -103.5 V -98.5 Q 0 -100 -11.8 -98.5 Z" fill="#3a3a48" {...fine(0.9)} />
                <path d="M -19 -96 Q -19 -99.6 -12 -99.1 H 12 Q 19 -99.6 19 -96 Q 19 -93.4 12 -94 H -12 Q -19 -93.4 -19 -96 Z" fill="#121218" {...fine(1.5)} />
                <path d="M -16 -97.9 Q 0 -99 16 -97.9" {...pen('#fff', 0.8)} opacity={0.18} />
            </g>
        </g>
    );
}

// Babe Ruth's bat, lying from his hand (23.5, -41) up over his shoulder: a thin handle swelling to a round-ended barrel
const BAT = 'M 24.4 -38.7 L 32.1 -64.6 L 37 -76.7 L 42.8 -97.4 Q 43.7 -100.7 40.4 -101.6 Q 37.2 -102.5 36.3 -99.2 L 30.5 -78.5 L 28.4 -65.6 L 21.5 -39.5 Z';

export function BabeRuth({ elRef }) {
    // A round-faced slugger in old-time pinstripes and a plain navy cap, with a bat over the shoulder
    const g = useGradients();
    const flannel = g.url('flannel');
    const navy = g.url('navy');
    const hand = g.url('hand');
    const stripe = { stroke: '#27386b', strokeOpacity: 0.7, strokeWidth: 0.8, fill: 'none' };
    return (
        <g ref={elRef} className="crew-actor quiz-ruth" data-look="front">
            <defs>
                <Across id={g.id('flannel')} stops={['#ffffff', '#efeadb', '#cdc5b0']} />
                <Across id={g.id('navy')} stops={['#3a4e84', '#1b2a4e', '#0f1830']} />
                <Glow id={g.id('skin')} stops={['#f8d4b4', '#e6b690', '#c98f6a']} />
                <Glow id={g.id('hand')} stops={['#f8d4b4', '#d29c76']} />
                <Across id={g.id('wood')} stops={['#f0c784', '#c6924f', '#93622e']} />
            </defs>
            <g className="crew-fig">
                {[-1, 1].map((side) => (
                    <g key={side} className={`crew-leg crew-leg-${side < 0 ? 'l' : 'r'}`}>
                        <rect x={side < 0 ? -15 : 3} y={-30} width={12} height={18} fill={flannel} {...fine(1.6)} />
                        <path d={`M ${side * 7} -29 V -13 M ${side * 11} -29 V -13`} {...stripe} />
                        <rect x={side < 0 ? -15 : 3} y={-14} width={12} height={9} fill={navy} {...fine(1.6)} />
                        <path d={`M ${side * 3.8} -10.4 H ${side * 14.2}`} stroke="#c8242c" strokeWidth={1.2} />
                        <path d={`M ${side * 3} 0 H ${side * 20} Q ${side * 20.5} -6.5 ${side * 14} -6.5 H ${side * 3} Z`} fill="#121218" {...fine(1.4)} />
                        <ellipse cx={side * 14} cy={-4.4} rx={3} ry={0.9} fill="#fff" opacity={0.3} />
                    </g>
                ))}
                {/* The barrel chest, in pinstripes, buttoned down the middle */}
                <path d="M -19 -62 Q -26 -42 -19 -26 H 19 Q 26 -42 19 -62 Q 0 -68 -19 -62 Z" fill={flannel} {...edge} />
                <path d="M -13 -63 Q -14.6 -45 -13 -27 M -6.5 -64 V -26 M 6.5 -64 V -26 M 13 -63 Q 14.6 -45 13 -27" {...stripe} strokeWidth={0.9} />
                <path d="M 13.5 -63.4 L 19 -62 Q 26 -42 19 -26 H 14 Q 20 -42 13.5 -63.4 Z" fill="#3a3550" opacity={0.16} />
                <path d="M 0 -60 V -26" stroke={OUTLINE} strokeWidth={1.1} />
                <circle cx={-1.9} cy={-54} r={0.8} fill="#8f897c" />
                <circle cx={-1.9} cy={-46} r={0.8} fill="#8f897c" />
                <circle cx={-1.9} cy={-38} r={0.8} fill="#8f897c" />
                <rect x={-20} y={-31} width={40} height={5} fill={navy} {...fine(1.2)} />
                <rect x={-2.6} y={-30.4} width={5.2} height={3.8} rx={0.8} fill="none" stroke="#d9b45a" strokeWidth={0.9} />
                <rect x={-28} y={-60} width={9} height={22} rx={3} fill={flannel} {...fine(1.6)} />
                <path d="M -25 -59 V -39 M -22 -59 V -39" {...stripe} strokeOpacity={0.55} strokeWidth={0.7} />
                <circle cx={-23.5} cy={-36} r={4.4} fill={hand} {...fine(1.3)} />
                {/* The bat, in hand: it swings about the hand (QuizScenes.jsx) */}
                <g className="quiz-bat">
                    <path d={BAT} fill={g.url('wood')} {...fine(1.4)} />
                    <path d="M 31.6 -77.6 L 37.1 -97.2" {...pen('#fff6e0', 0.9)} opacity={0.55} />
                    <ellipse cx={22.7} cy={-38.2} rx={2.6} ry={1.6} transform="rotate(15.6 22.7 -38.2)" fill="#93622e" {...fine(1.1)} />
                </g>
                <g className="crew-arm-bump">
                    <rect x={19} y={-60} width={9} height={18} rx={3} fill={flannel} {...fine(1.6)} />
                    <path d="M 22 -59 V -43 M 25 -59 V -43" {...stripe} strokeOpacity={0.55} strokeWidth={0.7} />
                    <circle cx={23.5} cy={-41} r={4.4} fill={hand} {...fine(1.3)} />
                </g>
                <rect x={-5} y={-69} width={10} height={7} fill="#d29c76" {...fine(1.3)} />
                <path d="M -7 -65 L 0 -58 L 7 -65 L 3 -68 H -3 Z" fill={flannel} {...fine(1.2)} />
                {/* The big moon face, ruddy cheeks and a wide grin */}
                <ellipse cx={-17.2} cy={-80} rx={2.6} ry={3.6} fill={hand} {...fine(1.1)} />
                <ellipse cx={17.2} cy={-80} rx={2.6} ry={3.6} fill="#d29c76" {...fine(1.1)} />
                <path d="M -17 -84 Q -18 -66 0 -65 Q 18 -66 17 -84 Q 17 -94 0 -94 Q -17 -94 -17 -84 Z" fill={g.url('skin')} {...edge} />
                <path d="M 9 -92 Q 17 -90 17 -84 Q 18 -68 4 -65.4 Q 14 -71 13.5 -82 Q 13 -89 9 -92 Z" fill="#a0603e" opacity={0.25} />
                <ellipse cx={-10} cy={-75} rx={3.6} ry={2.3} fill="#e87b6a" opacity={0.34} />
                <ellipse cx={10} cy={-75} rx={3.6} ry={2.3} fill="#e87b6a" opacity={0.28} />
                <Eyes y={-82} dx={6.5} iris="#4a3426" />
                <ellipse cx={0.8} cy={-73.1} rx={3.4} ry={0.9} fill="#a0603e" opacity={0.3} />
                <path d="M -4.2 -78.4 Q -5.8 -74 -2 -73.8 H 2 Q 5.8 -74 4.2 -78.4" {...pen('#7a4630', 1.3)} />
                <path d="M -2.6 -75.2 Q -1.6 -74.6 -1 -75.4 M 2.6 -75.2 Q 1.6 -74.6 1 -75.4" {...pen('#5a3020', 0.8)} />
                <ellipse cx={-1} cy={-77} rx={1.4} ry={0.9} fill="#fff" opacity={0.35} />
                <path d="M -8 -70.8 Q 0 -64.6 8 -70.8 Q 0 -68.4 -8 -70.8 Z" fill="#6b2622" {...fine(1.2)} />
                <path d="M -6.4 -70.25 Q 0 -68.6 6.4 -70.25 Q 0 -67.6 -6.4 -70.25 Z" fill="#fbf8f0" />
                <path d="M -1.6 -66.4 Q 0 -65.6 1.6 -66.4" {...pen('#9a5a3c', 0.7)} opacity={0.6} />
                {/* The cap, and its shadow on his face */}
                <path d="M -16 -84.6 Q 0 -81.6 16 -84.6 Q 0 -79.6 -16 -84.6 Z" fill="#000" opacity={0.16} />
                <path d="M -17 -86 Q -18 -104 0 -104 Q 18 -104 17 -86 Z" fill={navy} {...edge} />
                <path d="M -6 -103 Q -7.5 -95 -6.5 -88.5 M 6 -103 Q 7.5 -95 6.5 -88.5" {...pen('#4a5f9a', 0.9)} />
                <path d="M -11 -100 Q -13 -95 -12.5 -89" {...pen('#fff', 1.2)} opacity={0.18} />
                <ellipse cx={0} cy={-104} rx={2} ry={1} fill="#26365f" {...fine(0.8)} />
                <path d="M -21 -85 Q 0 -91 21 -85 Q 0 -82 -21 -85 Z" fill="#14203d" {...fine(1.5)} />
                <path d="M -17 -86.1 Q 0 -89.6 17 -86.1" {...pen('#fff', 0.8)} opacity={0.2} />
            </g>
        </g>
    );
}

export function Cleopatra({ elRef }) {
    // A black bob with heavy bangs, a gold headdress with a cobra on it, and a great deal of eyeliner
    const g = useGradients();
    const gold = g.url('gold');
    const limb = g.url('limb');
    const hair = g.url('hair');
    return (
        <g ref={elRef} className="crew-actor quiz-cleopatra" data-look="front">
            <defs>
                <Across id={g.id('hair')} stops={['#3c3d55', '#16151d', '#08080b']} />
                <Glow id={g.id('skin')} stops={['#e4b088', '#c98f62', '#a06a44']} />
                <Across id={g.id('limb')} stops={['#dca67c', '#c98f62', '#9e6a44']} />
                <Across id={g.id('linen')} stops={['#ffffff', '#f2ede0', '#d6cdb4']} />
                <Down id={g.id('gold')} stops={['#fff0b0', '#e8b93c', '#b0802a']} />
                <Across id={g.id('lapis')} stops={['#5aa6f0', '#2f7fd1', '#1d5aa0']} />
                <Down id={g.id('lids')} stops={['#6cb2f4', '#2f6fc4']} />
                <Down id={g.id('cobra')} stops={['#5fd08e', '#1f8a52']} />
            </defs>
            <g className="crew-fig">
                {/* The back of the bob */}
                <path d="M -15 -86 Q -22 -72 -20 -55 H -11 V -86 Z M 15 -86 Q 22 -72 20 -55 H 11 V -86 Z" fill={hair} {...fine(1.6)} />
                <path d="M -16.6 -80 Q -18.6 -70 -17.6 -60" {...pen('#7d8bc0', 1)} opacity={0.5} />
                {[-1, 1].map((side) => (
                    <g key={side} className={`crew-leg crew-leg-${side < 0 ? 'l' : 'r'}`}>
                        <rect x={side < 0 ? -11 : 3} y={-24} width={8} height={20} fill={limb} {...fine(1.5)} />
                        <path d={`M ${side * 3} 0 H ${side * 17} Q ${side * 17.5} -5.5 ${side * 11} -5.5 H ${side * 3} Z`} fill={gold} {...fine(1.3)} />
                        <path d={`M ${side * 10.5} -9.5 L ${side * 3.5} -7`} {...pen('#b0802a', 1.2)} />
                    </g>
                ))}
                {/* The white linen dress, pleated */}
                <path d="M -13 -62 L -19 -14 H 19 L 13 -62 Q 0 -66 -13 -62 Z" fill={g.url('linen')} {...edge} />
                <path d="M -9 -42 L -12 -16 M -4.5 -40 L -5.8 -16 M 0 -40 V -16 M 4.5 -40 L 5.8 -16 M 9 -42 L 12 -16" {...pen('#c9c0a6', 0.9)} />
                {/* The blue sash, edged in gold */}
                <path d="M -17 -38 H 17 L 4 -33 V -18 H -4 V -33 Z" fill={g.url('lapis')} {...fine(1.2)} />
                <path d="M -15.6 -37.1 H 15.6 M -3.2 -19.6 H 3.2" {...pen('#f2cf62', 0.9)} />
                <circle cx={0} cy={-29} r={1} fill="#f2cf62" />
                <circle cx={0} cy={-24.5} r={1} fill="#f2cf62" />
                <rect x={-20} y={-59} width={6} height={22} rx={2} fill={limb} {...fine(1.5)} />
                <rect x={-21} y={-50} width={8} height={3.5} rx={0.8} fill={gold} {...fine(0.9)} />
                <circle cx={-17} cy={-36} r={3.4} fill={g.url('skin')} {...fine(1.2)} />
                <g className="crew-arm-bump">
                    <rect x={14} y={-59} width={6} height={22} rx={2} fill={limb} {...fine(1.5)} />
                    <rect x={13} y={-50} width={8} height={3.5} rx={0.8} fill={gold} {...fine(0.9)} />
                    <circle cx={17} cy={-36} r={3.4} fill={g.url('skin')} {...fine(1.2)} />
                </g>
                <rect x={-3.5} y={-69} width={7} height={8} fill="#a8724a" {...fine(1.3)} />
                {/* The broad jeweled collar: gold, turquoise and lapis, with a row of carnelian beads */}
                <path d="M -15 -64 Q 0 -70 15 -64 Q 12 -50 0 -48 Q -12 -50 -15 -64 Z" fill={gold} {...fine(1.5)} />
                <path d="M -11 -61 Q 0 -64 11 -61 Q 8 -54 0 -53 Q -8 -54 -11 -61 Z" fill="#1f8f8a" {...fine(0.9)} />
                <path d="M -8.6 -60.6 Q 0 -62.9 8.6 -60.6 Q 6.4 -56.4 0 -55.6 Q -6.4 -56.4 -8.6 -60.6 Z" fill={g.url('lapis')} />
                <g fill="#c8242c">
                    {[[12.4, -59.8], [9.4, -55.4], [5, -52], [-5, -52], [-9.4, -55.4], [-12.4, -59.8]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={0.9} />)}
                    <circle cx={0} cy={-50.5} r={0.9} />
                </g>
                {/* Her face, shaded on the right */}
                <path d="M -12 -86 V -76 Q -12 -67 0 -66 Q 12 -67 12 -76 V -86 Q 0 -98 -12 -86 Z" fill={g.url('skin')} {...edge} />
                <path d="M 7 -90 Q 12 -88 12 -80 V -76 Q 12 -68 4 -66.3 Q 9.6 -71 9.4 -80 Q 9.2 -86 7 -90 Z" fill="#7a4628" opacity={0.25} />
                <ellipse cx={-7.4} cy={-75.4} rx={2.4} ry={1.4} fill="#d8665a" opacity={0.3} />
                <ellipse cx={7.4} cy={-75.4} rx={2.4} ry={1.4} fill="#d8665a" opacity={0.24} />
                {/* Blue lids, the eyes, and the eyeliner out past the temples */}
                <path d="M -9.4 -81 Q -5.5 -87 -1.6 -81 Z M 9.4 -81 Q 5.5 -87 1.6 -81 Z" fill={g.url('lids')} />
                <Eyes y={-80} dx={5.5} rx={3.2} ry={2.4} iris="#3a2618" irisR={1.6} lid={1.3} />
                <path d="M -2.5 -79.4 Q -6 -77.4 -12.2 -80.4 M 2.5 -79.4 Q 6 -77.4 12.2 -80.4 M -8.8 -80.8 L -12.2 -82.2 M 8.8 -80.8 L 12.2 -82.2" {...pen(OUTLINE, 1.1)} />
                <path d="M 0.2 -79 Q -0.8 -76 -1 -74.8 Q 0.2 -74 1.8 -74.6" {...pen('#6e3e22', 1)} />
                <path d="M 0.8 -78.4 Q 0.5 -77 0.6 -76" {...pen('#fff', 0.7)} opacity={0.3} />
                <path d="M -3.8 -71 Q -1.8 -72.6 0 -71.8 Q 1.8 -72.6 3.8 -71 Q 0 -68.6 -3.8 -71 Z" fill="#b0283a" {...fine(0.6)} />
                <path d="M -1.6 -70.1 Q 0 -69.6 1.6 -70.1" {...pen('#ff9aa8', 0.7)} opacity={0.7} />
                {/* The bangs, with a blue-black sheen */}
                <path d="M -15 -84 Q -16 -102 0 -102 Q 16 -102 15 -84 L 11 -84 Q 0 -88 -11 -84 Z" fill={hair} {...fine(1.6)} />
                <path d="M -6 -87.4 V -90.4 M -2 -88 V -91 M 2 -88 V -91 M 6 -87.4 V -90.4" {...pen('#5a6690', 0.6)} opacity={0.6} />
                <path d="M -12.6 -86 Q -13.4 -91 -11.6 -94" {...pen('#7d8bc0', 1)} opacity={0.55} />
                {/* The headdress and the cobra */}
                <path d="M -15 -90 Q 0 -100 15 -90 L 15 -95 Q 0 -106 -15 -95 Z" fill={gold} {...fine(1.5)} />
                <path d="M -14 -92.6 Q 0 -102.4 14 -92.6" {...pen('#2f6fc4', 1.1)} />
                <circle cx={-9} cy={-95.7} r={0.9} fill="#c8242c" />
                <circle cx={9} cy={-95.7} r={0.9} fill="#c8242c" />
                <path d="M 0 -96 Q -4 -102 -1 -107 Q 2 -112 4 -107 Q 4 -103 1.5 -99 Z" fill={g.url('cobra')} {...fine(1.1)} />
                <path d="M 0.4 -100.6 Q 1.8 -103.4 1.2 -106" {...pen('#e8b93c', 0.8)} />
                <circle cx={1} cy={-107.5} r={0.8} fill="#ff4d4d" />
            </g>
        </g>
    );
}

export function Earhart({ elRef }) {
    // Short curls under a leather flying cap with brass goggles pushed up, a bomber jacket with a fleece collar,
    // a white silk scarf, and freckles
    const g = useGradients();
    const leather = g.url('leather');
    const hand = g.url('hand');
    const silk = g.url('silk');
    return (
        <g ref={elRef} className="crew-actor quiz-earhart" data-look="front">
            <defs>
                <Across id={g.id('leather')} stops={['#a8703f', '#7a4a26', '#4e2c14']} />
                <Across id={g.id('cap')} stops={['#8e5a2c', '#5c3519', '#3a2010']} />
                <Glow id={g.id('skin')} stops={['#fbe0c8', '#ecc6a4', '#d29f7c']} />
                <Glow id={g.id('hand')} stops={['#fbe0c8', '#d6a580']} />
                <Across id={g.id('khaki')} stops={['#dcc79e', '#c4ad84', '#9c8660']} />
                <Across id={g.id('boot')} stops={['#5a3a24', '#3b2415', '#20130a']} />
                <Down id={g.id('silk')} stops={['#ffffff', '#e8e1cf']} />
                <Across id={g.id('fleece')} stops={['#fbf3df', '#e3d3ae']} />
                <Glow id={g.id('lens')} stops={['#e4f6fc', '#9fd5e8', '#4f97b8']} />
            </defs>
            <g className="crew-fig">
                {[-1, 1].map((side) => (
                    <g key={side} className={`crew-leg crew-leg-${side < 0 ? 'l' : 'r'}`}>
                        <rect x={side < 0 ? -12 : 3} y={-30} width={9} height={14} fill={g.url('khaki')} {...fine(1.6)} />
                        <path d={`M ${side * 3} 0 H ${side * 17} Q ${side * 17.5} -6.5 ${side * 12} -6.5 V -18 H ${side * 3} Z`} fill={g.url('boot')} {...fine(1.4)} />
                        <path d={`M ${side * 10.5} -15.6 L ${side * 4.5} -14.2 M ${side * 10.5} -12.2 L ${side * 4.5} -10.8`} {...pen('#c9a06a', 0.8)} />
                        <ellipse cx={side * 13} cy={-4.4} rx={2.6} ry={0.9} fill="#fff" opacity={0.25} />
                    </g>
                ))}
                {/* The bomber jacket: zipped, with pockets and a ribbed waistband */}
                <path d="M -16 -62 Q -19 -42 -15 -27 H 15 Q 19 -42 16 -62 Q 0 -67 -16 -62 Z" fill={leather} {...edge} />
                <path d="M -14.6 -58 Q -17 -44 -14.6 -31" {...pen('#fff', 1.4)} opacity={0.14} />
                <path d="M 0 -60 V -27" stroke={OUTLINE} strokeWidth={1.2} />
                <path d="M 0.9 -58 V -28" stroke="#d4b06a" strokeWidth={0.7} strokeDasharray="0.8 0.8" />
                <path d="M -13.4 -46 H -4.6 V -42.2 H -13.4 Z M 4.6 -46 H 13.4 V -42.2 H 4.6 Z" fill="#000" fillOpacity={0.12} stroke="#2e1a0b" strokeWidth={0.8} strokeLinejoin="round" />
                <rect x={-16} y={-31} width={32} height={5} rx={1} fill="#4f2f17" {...fine(1.2)} />
                <path d="M -12 -30.4 V -26.6 M -8 -30.4 V -26.6 M -4 -30.4 V -26.6 M 4 -30.4 V -26.6 M 8 -30.4 V -26.6 M 12 -30.4 V -26.6" {...pen('#2e1a0b', 0.7)} />
                <rect x={-23} y={-60} width={7} height={22} rx={2.5} fill={leather} {...fine(1.6)} />
                <rect x={-22.7} y={-40.6} width={6.4} height={2.6} rx={0.8} fill="#4f2f17" />
                <circle cx={-19.5} cy={-36} r={3.6} fill={hand} {...fine(1.3)} />
                <g className="crew-arm-bump">
                    <rect x={16} y={-60} width={7} height={22} rx={2.5} fill={leather} {...fine(1.6)} />
                    <rect x={16.3} y={-40.6} width={6.4} height={2.6} rx={0.8} fill="#4f2f17" />
                    <circle cx={19.5} cy={-36} r={3.6} fill={hand} {...fine(1.3)} />
                </g>
                {/* The fleece collar, folded down */}
                <path d="M -16.2 -61.5 Q -13 -63.6 -9 -63 L -3.6 -60 L -6.4 -51.5 Q -11.4 -56 -16.2 -61.5 Z M 16.2 -61.5 Q 13 -63.6 9 -63 L 3.6 -60 L 6.4 -51.5 Q 11.4 -56 16.2 -61.5 Z" fill={g.url('fleece')} {...fine(1.1)} />
                {/* The scarf, one end flying out */}
                <g className="crew-scarf-end">
                    <path d="M 3 -64 Q 16 -68 25 -60 L 30 -63 L 29 -55 Q 16 -60 4 -58 Z" fill={silk} {...fine(1.2)} />
                    <path d="M 8 -62.4 Q 16 -64 23.4 -59.4" {...pen('#cfc6b0', 0.7)} />
                </g>
                <rect x={-3.5} y={-70} width={7} height={8} fill="#d6a580" {...fine(1.3)} />
                <rect x={-10} y={-67} width={20} height={7} rx={3.5} fill={silk} {...fine(1.3)} />
                <path d="M -7 -63.4 Q 0 -62.2 7 -63.4" {...pen('#cfc6b0', 0.7)} />
                {/* Her face, shaded on the right, with freckles */}
                <path d="M -13 -84 Q -13 -68 0 -67 Q 13 -68 13 -84 Q 13 -96 0 -96 Q -13 -96 -13 -84 Z" fill={g.url('skin')} {...edge} />
                <path d="M 8 -90 Q 13 -88 13 -84 Q 13 -70 4 -67.4 Q 10.6 -72 10.4 -82 Q 10.2 -87 8 -90 Z" fill="#b07a58" opacity={0.25} />
                <ellipse cx={-7.6} cy={-76.6} rx={2.5} ry={1.5} fill="#ec8a7c" opacity={0.32} />
                <ellipse cx={7.6} cy={-76.6} rx={2.5} ry={1.5} fill="#ec8a7c" opacity={0.26} />
                <g fill="#b9774f" opacity={0.75}>
                    {[[8.6, -78.4, 0.45], [6.8, -77.5, 0.4], [7.9, -76.3, 0.4], [2.4, -78.6, 0.35]].flatMap(([x, y, r]) => [
                        <circle key={`l${x}`} cx={-x} cy={y} r={r} />,
                        <circle key={`r${x}`} cx={x} cy={y} r={r} />,
                    ])}
                </g>
                <Eyes y={-82} dx={5.5} rx={2.6} ry={2.1} iris="#6d8297" irisR={1.4} />
                <path d="M -0.6 -79.6 Q -1.8 -76.4 -2 -75.4 Q -0.6 -74.6 1.2 -75.2" {...pen('#9a6444', 1)} />
                <path d="M 0.2 -79 Q -0.2 -77.6 0 -76.6" {...pen('#fff', 0.7)} opacity={0.35} />
                <path d="M -5.6 -72.2 Q 0 -68.2 5.6 -72.2 Q 0 -70.4 -5.6 -72.2 Z" fill="#8a3a2e" {...fine(0.9)} />
                <path d="M -4.2 -71.6 Q 0 -70.1 4.2 -71.6 Q 0 -69.5 -4.2 -71.6 Z" fill="#fbf8f0" />
                {/* Curls poking out under the cap */}
                <g fill="#b5793b" {...fine(0.9)}>
                    {[[14.2, -84.4, 2.6], [14.8, -80.4, 2.5], [13.6, -76.6, 2.2]].flatMap(([x, y, r]) => [
                        <circle key={`l${y}`} cx={-x} cy={y} r={r} />,
                        <circle key={`r${y}`} cx={x} cy={y} r={r} />,
                    ])}
                </g>
                <path d="M -15.4 -85.4 Q -14.8 -86.5 -13.6 -86.2 M -16 -81.4 Q -15.4 -82.5 -14.2 -82.2 M -14.8 -77.4 Q -14.2 -78.4 -13.2 -78.2 M 13 -86.2 Q 14 -86.6 14.6 -85.8 M 13.6 -82.2 Q 14.6 -82.6 15.2 -81.8 M 12.8 -78.2 Q 13.8 -78.5 14.2 -77.8" {...pen('#e3ad6c', 0.8)} />
                {/* The cap, and its brass goggles with glass that catches the light */}
                <path d="M -13.6 -84.6 Q 0 -90.2 13.6 -84.6 Q 0 -87.4 -13.6 -84.6 Z" fill="#000" opacity={0.12} />
                <path d="M -14 -84 Q -16 -103 0 -103 Q 16 -103 14 -84 Q 0 -90 -14 -84 Z" fill={g.url('cap')} {...edge} />
                <path d="M -10 -99 Q -12.6 -94 -12.4 -88" {...pen('#fff', 1.2)} opacity={0.16} />
                <path d="M -13 -94 Q 0 -99 13 -94" {...pen('#2b2118', 2.4)} />
                {[-5.5, 5.5].map((x) => (
                    <g key={x}>
                        <circle cx={x} cy={-95} r={4.2} fill="#c9a24a" {...fine(1.2)} />
                        <circle cx={x} cy={-95} r={3.1} fill={g.url('lens')} stroke="#7a5a1e" strokeWidth={0.6} />
                        <path d={`M ${x - 2} -96 Q ${x - 1.4} -97.6 ${x + 0.2} -97.9`} {...pen('#fff', 0.8)} opacity={0.85} />
                    </g>
                ))}
                <rect x={-1.6} y={-96} width={3.2} height={2} rx={0.6} fill="#c9a24a" {...fine(0.7)} />
            </g>
        </g>
    );
}

export function Ball({ elRef }) {
    return (
        <g ref={elRef} className="quiz-ball" style={{ display: 'none' }}>
            <circle r={4} fill="#fbf9f2" stroke={INK} strokeWidth={1.3} />
            <path d="M -2 -3 Q 0 0 -2 3 M 2 -3 Q 0 0 2 3" fill="none" stroke="#c8242c" strokeWidth={0.9} />
        </g>
    );
}

export function Litter({ elRef }) {
    // Cleopatra's ride: long carrying poles at shoulder height (y = -68) and a gilded box she stands in, feet on y = -70
    return (
        <g ref={elRef} className="quiz-litter">
            <rect x={-74} y={-70} width={148} height={6} rx={3} fill="#7a4a26" {...ink} strokeWidth={2} />
            <path d="M -38 -98 H 38 L 34 -68 H -34 Z" fill="#e8b93c" {...ink} />
            <path d="M -32 -92 H 32 L 29 -74 H -29 Z" fill="#2f7fd1" stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
            <path d="M -24 -83 L -16 -89 L -8 -83 L -16 -77 Z M 8 -83 L 16 -89 L 24 -83 L 16 -77 Z" fill="#e8b93c" stroke={INK} strokeWidth={1.1} strokeLinejoin="round" />
            <circle cx={0} cy={-83} r={4} fill="#e5484d" stroke={INK} strokeWidth={1.1} />
            <path d="M -42 -102 L -36 -96 L -42 -94 Z M 42 -102 L 36 -96 L 42 -94 Z" fill="#e8b93c" stroke={INK} strokeWidth={1.1} strokeLinejoin="round" />
        </g>
    );
}

export function Bearer({ elRef }) {
    // A hard-working litter carrier in a kilt and a striped headcloth, one arm up to steady the pole
    const skin = '#c98f62';
    return (
        <g ref={elRef} className="crew-actor quiz-bearer" data-look="front">
            <g className="crew-fig">
                <g className="crew-leg crew-leg-l">
                    <rect x={-10} y={-32} width={8} height={28} fill={skin} {...ink} strokeWidth={1.8} />
                    <path d="M -2 0 H -15 Q -15 -5 -10 -5 H -2 Z" fill="#b9975b" {...ink} strokeWidth={1.5} />
                </g>
                <g className="crew-leg crew-leg-r">
                    <rect x={2} y={-32} width={8} height={28} fill={skin} {...ink} strokeWidth={1.8} />
                    <path d="M 2 0 H 15 Q 15 -5 10 -5 H 2 Z" fill="#b9975b" {...ink} strokeWidth={1.5} />
                </g>
                <path d="M -14 -38 L -17 -20 H 17 L 14 -38 Z" fill="#f6f2e4" {...ink} strokeWidth={2} />
                <path d="M -14 -64 Q -16 -48 -14 -36 H 14 Q 16 -48 14 -64 Q 0 -68 -14 -64 Z" fill={skin} {...ink} />
                <rect x={-15} y={-40} width={30} height={4.5} fill="#e8b93c" stroke={INK} strokeWidth={1.2} />
                <path d="M -14 -62 L -22 -76 M 14 -62 L 22 -76" stroke={INK} strokeWidth={7.5} strokeLinecap="round" />
                <path d="M -14 -62 L -22 -76 M 14 -62 L 22 -76" stroke={skin} strokeWidth={4.5} strokeLinecap="round" />
                <rect x={-3} y={-70} width={6} height={7} fill={skin} {...ink} strokeWidth={1.7} />
                <path d="M -12 -90 V -76 Q -12 -67 0 -66 Q 12 -67 12 -76 V -90 Z" fill={skin} {...ink} />
                <g className="crew-eyes">
                    <circle cx={-5} cy={-81} r={1.7} fill={INK} />
                    <circle cx={5} cy={-81} r={1.7} fill={INK} />
                </g>
                <path d="M -4 -72 Q 0 -70 4 -72" {...line} strokeWidth={1.4} />
                {/* The headcloth */}
                <path d="M -13 -85 Q -14 -100 0 -100 Q 14 -100 13 -85 L 19 -66 L 12 -68 L 11 -85 Q 0 -89 -11 -85 L -12 -68 L -19 -66 Z" fill="#f2d774" {...ink} strokeWidth={1.8} />
                <path d="M -15 -78 L -12 -77 M -17 -72 L -13 -71 M 15 -78 L 12 -77 M 17 -72 L 13 -71 M -6 -98 L -6 -89 M 6 -98 L 6 -89" stroke="#2f7fd1" strokeWidth={1.4} />
            </g>
        </g>
    );
}

// 🎭 A box at the theatre, with the party behind its front (centered on x = 200, floor at y = 96)
export function TheatreBoxBack({ elRef }) {
    return (
        <g ref={elRef} style={{ display: 'none' }}>
            <rect x={94} y={10} width={212} height={86} fill="#24121c" stroke={INK} strokeWidth={2.2} />
            <path d="M 94 10 H 306 V 24 Q 279 44 253 24 Q 226 44 200 24 Q 174 44 147 24 Q 121 44 94 24 Z" fill="#a81f28" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
            <path d="M 94 10 H 306" stroke="#e8b93c" strokeWidth={3} />
            <rect x={86} y={6} width={13} height={90} fill="#7a1820" stroke={INK} strokeWidth={2} />
            <rect x={301} y={6} width={13} height={90} fill="#7a1820" stroke={INK} strokeWidth={2} />
        </g>
    );
}

export function TheatreBoxFront({ elRef }) {
    return (
        <g ref={elRef} style={{ display: 'none' }}>
            <rect x={90} y={62} width={220} height={34} fill="#6c3f2a" stroke={INK} strokeWidth={2.2} />
            <rect x={86} y={58} width={228} height={6} rx={3} fill="#e8b93c" stroke={INK} strokeWidth={1.6} />
            {/* Bunting along the front */}
            {[120, 170, 230, 280].map((x) => (
                <g key={x}>
                    <path d={`M ${x - 24} 65 Q ${x} 88 ${x + 24} 65 Z`} fill="#c8242c" stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
                    <path d={`M ${x - 18} 65 Q ${x} 81 ${x + 18} 65 Z`} fill="#fbf9f2" />
                    <path d={`M ${x - 11} 65 Q ${x} 74 ${x + 11} 65 Z`} fill="#27509b" />
                </g>
            ))}
        </g>
    );
}

export function Plane({ planeRef }) {
    // A little red plane, side-on and facing left (centered on 0,0), which seems to know the way home
    return (
        <g ref={planeRef} className="quiz-plane" style={{ display: 'none' }}>
            <path d="M 42 -2 L 60 -22 H 69 L 64 2 Z" fill="#a81f28" {...ink} />
            <g className="quiz-plane-pilot">
                <path d="M 2 -6 Q 2 -20 14 -20 Q 25 -20 25 -6 Z" fill="#7a4a26" {...ink} strokeWidth={2} />
                <circle cx={13} cy={-27} r={8} fill="#ecc6a4" {...ink} strokeWidth={2} />
                <path d="M 5 -28 Q 5 -37 13 -37 Q 22 -37 22 -27 Q 13 -31 5 -28 Z" fill="#5c3519" {...ink} strokeWidth={1.8} />
                <circle cx={9} cy={-33} r={2.6} fill="#9fd5e8" stroke={INK} strokeWidth={1.2} />
                <path d="M 20 -18 Q 32 -22 40 -15 L 44 -19 L 44 -11 Q 32 -15 21 -13 Z" fill="#fbf9f2" stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
            </g>
            {/* The body and the wing */}
            <path d="M -44 -4 Q -44 -14 -30 -14 L 40 -8 Q 58 -4 64 0 Q 46 8 -30 10 Q -44 10 -44 -4 Z" fill="#c8242c" {...ink} />
            <path d="M -30 1 L 56 0" stroke="#f6f2e4" strokeWidth={2.6} />
            <path d="M -16 2 Q 8 -3 32 2 L 28 14 Q 4 20 -20 14 Z" fill="#a81f28" {...ink} strokeWidth={2} />
            <path d="M -14 10 L -22 24 M 20 11 L 26 24" stroke={INK} strokeWidth={2.4} />
            <circle cx={-22} cy={26} r={4} fill="#1d1a22" {...ink} strokeWidth={1.6} />
            <circle cx={26} cy={26} r={4} fill="#1d1a22" {...ink} strokeWidth={1.6} />
            {/* The propeller */}
            <circle cx={-46} cy={-2} r={4} fill="#e8b93c" {...ink} strokeWidth={1.6} />
            <path className="quiz-prop" d="M -47 -2 Q -51 -18 -47 -26 Q -43 -18 -45 -2 Q -43 14 -47 22 Q -51 14 -47 -2 Z" fill="#3b3b47" stroke={INK} strokeWidth={1} />
        </g>
    );
}

export function Podium({ elRef, letter, color }) {
    // A game show podium, 50 wide and 46 tall, with a lit panel and a light along the top
    return (
        <g ref={elRef} className="quiz-podium">
            <path d="M -24 -38 L -20 0 H 20 L 24 -38 Z" fill="#20345f" {...ink} />
            <rect x={-27} y={-46} width={54} height={9} rx={2.5} fill="#2d4a85" {...ink} strokeWidth={2} />
            <rect className="quiz-podium-light" x={-22} y={-43.5} width={44} height={3.5} rx={1.6} fill={color} />
            <rect x={-14} y={-31} width={28} height={25} rx={3} fill={color} {...ink} strokeWidth={1.8} />
            <text x={0} y={-12} textAnchor="middle" fontSize={20} fontWeight={900} fill="#fff" stroke={INK} strokeWidth={0.6} fontFamily="system-ui, sans-serif">{letter}</text>
        </g>
    );
}

// The backdrop grows out of the floor: base 400 wide and 190 tall, stretched to fit the space under the players
// card (so the outlines keep their width however it's stretched), with the volcano off to the right
const outline = { stroke: INK, strokeWidth: 2.4, strokeLinejoin: 'round', vectorEffect: 'non-scaling-stroke' };

function Palm({ x, height, lean = 0 }) {
    const top = [x + lean, -height];
    const frond = (dx, dy) => `M ${top[0]} ${top[1]} Q ${top[0] + dx * 0.6} ${top[1] + dy - 18} ${top[0] + dx} ${top[1] + dy + 6} Q ${top[0] + dx * 0.5} ${top[1] + dy - 6} ${top[0]} ${top[1]} Z`;
    return (
        <g>
            <path d={`M ${x - 4} 0 Q ${x + lean * 0.3} ${-height * 0.5} ${top[0] - 2} ${top[1]} L ${top[0] + 2} ${top[1]} Q ${x + lean * 0.3 + 5} ${-height * 0.5} ${x + 4} 0 Z`} fill="#6b4a2c" {...outline} />
            {[[-38, 14], [38, 14], [-30, -4], [30, -4], [-14, 24], [14, 24]].map(([dx, dy]) => (
                <path key={`${dx}${dy}`} d={frond(dx, dy)} fill={dy > 10 ? '#1f8f4d' : '#2fae5f'} {...outline} />
            ))}
        </g>
    );
}

export function JungleBack({ backRef }) {
    return (
        <g ref={backRef} style={{ display: 'none' }}>
            {/* The volcano */}
            <path d="M 18 0 L 96 -146 H 138 L 214 0 Z" fill="#574a48" {...outline} />
            <path d="M 117 -146 L 214 0 H 150 L 118 -80 Z" fill="#463a39" {...outline} />
            <path d="M 96 -146 Q 117 -136 138 -146 Q 117 -156 96 -146 Z" fill="#ff7a1f" {...outline} />
            <path d="M 106 -143 Q 100 -120 108 -102 Q 114 -82 102 -52 Q 118 -80 118 -104 Q 116 -124 124 -143 Z" fill="#ff8f2e" {...outline} />
            {/* The smoke */}
            <g className="quiz-smoke">
                <circle cx={110} cy={-160} r={9} fill="#8a8486" {...outline} />
                <circle cx={124} cy={-170} r={12} fill="#9d9799" {...outline} />
                <circle cx={106} cy={-180} r={8} fill="#b3adaf" {...outline} />
            </g>
            <Palm x={-170} height={130} lean={8} />
            <Palm x={-82} height={158} lean={-10} />
            <Palm x={-8} height={118} lean={6} />
            <Palm x={172} height={124} lean={-8} />
            <path d="M -200 0 Q -190 -42 -150 -36 Q -130 -60 -96 -40 Q -70 -56 -40 -38 Q -10 -56 22 -36 Q 60 -52 92 -34 Q 130 -50 160 -34 Q 190 -44 200 0 Z" fill="#17703d" {...outline} />
        </g>
    );
}

export function JungleFront({ frontRef }) {
    // Low ferns, in front of the dinosaur's feet and behind the crew
    const fern = (x, h) => `M ${x - 22} 0 Q ${x - 18} ${-h * 0.7} ${x - 26} ${-h} Q ${x - 8} ${-h * 0.8} ${x - 6} ${-h * 0.4} Q ${x - 4} ${-h * 1.05} ${x} ${-h * 1.2} Q ${x + 4} ${-h * 1.05} ${x + 6} ${-h * 0.4} Q ${x + 8} ${-h * 0.8} ${x + 26} ${-h} Q ${x + 18} ${-h * 0.7} ${x + 22} 0 Z`;
    return (
        <g ref={frontRef} style={{ display: 'none' }}>
            {[[-178, 28], [-128, 36], [-74, 26], [-28, 38], [26, 28], [78, 36], [130, 26], [180, 34]].map(([x, h], i) => (
                <path key={x} d={fern(x, h)} fill={i % 2 ? '#25a158' : '#1a8245'} {...outline} />
            ))}
        </g>
    );
}

export function Dinosaur({ elRef }) {
    // A big green T. rex, side-on and facing left, feet at (0, 0) and about 185 tall
    const hide = '#4f9a48';
    const belly = '#b9cf7e';
    const dark = '#3a7a37';
    return (
        <g ref={elRef} className="quiz-dino" style={{ display: 'none' }}>
            <g className="quiz-dino-body">
                {/* The tail and the far leg */}
                <path d="M 26 -108 Q 92 -112 138 -66 Q 102 -78 34 -62 Z" fill={hide} {...ink} />
                <path d="M 22 -68 L 34 -22 L 18 -2 H 44 L 54 -26 L 50 -70 Z" fill={dark} {...ink} />
                {/* The body */}
                <path d="M -40 -128 Q -46 -86 -18 -58 Q 14 -40 44 -60 Q 54 -92 28 -122 Q -6 -146 -40 -128 Z" fill={hide} {...ink} />
                <path d="M -40 -118 Q -44 -84 -18 -60 Q -2 -52 12 -54 Q -20 -80 -22 -122 Z" fill={belly} stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
                <path d="M 12 -128 l 6 -9 l 6 11 M 28 -120 l 8 -8 l 4 12 M 46 -108 l 9 -6 l 2 12 M 66 -102 l 8 -5 l 2 10" fill={dark} stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
                {/* The near leg */}
                <path d="M -12 -74 Q -22 -40 -14 -20 L -30 -6 V 0 H 8 L 8 -20 Q 26 -50 20 -74 Z" fill={hide} {...ink} />
                <path d="M -30 0 v -5 M -21 0 v -5 M -12 0 v -5" stroke="#f4efe4" strokeWidth={2.4} />
                {/* The silly little arm */}
                <path d="M -32 -92 Q -48 -88 -54 -78 L -50 -74 Q -42 -82 -28 -82 Z" fill={dark} {...ink} strokeWidth={1.8} />
                <path d="M -54 -78 l -5 2 M -52 -76 l -4 4" stroke={INK} strokeWidth={1.6} strokeLinecap="round" />
                {/* The head: the top half stays put, the jaw drops to ROAR */}
                <g className="quiz-dino-head">
                    <path className="quiz-dino-jaw" d="M -24 -128 Q -60 -112 -94 -122 L -98 -130 L -22 -146 Z" fill="#c9545c" {...ink} />
                    <g className="quiz-dino-jaw">
                        <path d="M -20 -120 Q -60 -106 -96 -118 Q -102 -122 -96 -128 L -20 -134 Z" fill={hide} {...ink} />
                        <path d="M -88 -126 l 4 -8 l 3 7 M -76 -126 l 4 -8 l 3 7 M -64 -127 l 4 -8 l 3 7 M -52 -128 l 4 -8 l 3 7" fill="#fbf9f2" stroke={INK} strokeWidth={1} strokeLinejoin="round" />
                    </g>
                    <path d="M -8 -134 Q -4 -176 -36 -184 Q -74 -188 -100 -162 Q -108 -150 -100 -140 L -22 -136 Z" fill={hide} {...ink} />
                    <path d="M -96 -140 l 3 7 l 4 -7 M -84 -139 l 3 7 l 4 -7 M -72 -138 l 3 7 l 4 -7 M -60 -138 l 3 7 l 4 -7 M -48 -137 l 3 7 l 4 -7" fill="#fbf9f2" stroke={INK} strokeWidth={1} strokeLinejoin="round" />
                    <circle cx={-90} cy={-156} r={2} fill={INK} />
                    {/* A furious eye under a heavy brow */}
                    <circle cx={-44} cy={-163} r={7} fill="#ffe27a" {...ink} strokeWidth={1.8} />
                    <rect x={-46} y={-168} width={3} height={10} rx={1.5} fill={INK} />
                    <path d="M -58 -174 L -30 -166" stroke={INK} strokeWidth={4.5} strokeLinecap="round" />
                </g>
            </g>
        </g>
    );
}
