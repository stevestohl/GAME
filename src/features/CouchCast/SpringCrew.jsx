import React from 'react';
import { Robot, Dog, Alien, Cat, Couch, Sasquatch } from './CouchCrew.jsx';

// 🌷 The Full Bloom deck's cast: the Core crew (run by the same show, in CouchCrew.jsx) dressed for the garden.
// The Robot wears a flower pot with a tulip coming up out of it, the Dog a flower crown and a daisy chain,
// the Alien a pink hoodie with a butterfly resting on its antenna, the Cat a flower behind its ear, and
// Sasquatch a flower crown. The mountain comes up as a green hill in bloom, and the couch grew a vine.
//
// The outfits are drawn over the Core drawings, in the same units: feet at (0, 0), up is negative y.

const INK = '#16161d';
const ink = { stroke: INK, strokeWidth: 2.4, strokeLinejoin: 'round' };

const PINK = '#ff5fa2';
const PINK_LIGHT = '#ff9cc8';
const YELLOW = '#ffd23f';
const ORANGE = '#ff7a3d';
const VIOLET = '#9b5de5';
const WHITE = '#fffaf0';
const LEAF = '#2a9a55';
const GREEN = '#3fbf6b';
const CLAY = '#d8622f';
const CLAY_LIGHT = '#f08a4b';

// A little five-petal flower, centred on (x, y)
function Bloom({ x, y, r = 3, petal = PINK, center = YELLOW, line = 1 }) {
    return (
        <g>
            {[0, 72, 144, 216, 288].map((a) => {
                const rad = (a * Math.PI) / 180;
                return <circle key={a} cx={x + Math.sin(rad) * r} cy={y - Math.cos(rad) * r} r={r * 0.72} fill={petal} stroke={INK} strokeWidth={line} />;
            })}
            <circle cx={x} cy={y} r={r * 0.55} fill={center} stroke={INK} strokeWidth={line} />
        </g>
    );
}

// A crown of flowers on a green vine, through the given points (left to right)
function Crown({ points, r = 3, vine }) {
    const colors = [[PINK, YELLOW], [YELLOW, ORANGE], [VIOLET, YELLOW], [WHITE, YELLOW]];
    return (
        <>
            <path d={vine} fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />
            <path d={vine} fill="none" stroke={LEAF} strokeWidth={2.6} strokeLinecap="round" />
            {points.map(([x, y], i) => <Bloom key={`${x}${y}`} x={x} y={y} r={r} petal={colors[i % colors.length][0]} center={colors[i % colors.length][1]} />)}
        </>
    );
}

export function SpringRobot({ elRef }) {
    // A clay flower pot for a hat (beside the antenna), a tulip coming up out of it, and a daisy pinned on
    return (
        <Robot elRef={elRef}>
            <path d="M -6 -104 V -117" stroke={INK} strokeWidth={4.4} strokeLinecap="round" />
            <path d="M -6 -104 V -117" stroke={LEAF} strokeWidth={2} strokeLinecap="round" />
            <path d="M -6 -108 Q 1 -114 5 -110 Q 0 -105 -6 -108 Z" fill={GREEN} stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
            <path d="M -11.5 -127 Q -11.5 -116.5 -6 -116 Q -0.5 -116.5 -0.5 -127 L -3.2 -123.2 L -6 -128.5 L -8.8 -123.2 Z" fill={PINK} {...ink} strokeWidth={1.8} />
            <path d="M -13 -100.5 H 1 L -1 -92 H -11 Z" fill={CLAY} {...ink} strokeWidth={2} />
            <rect x={-14.5} y={-104.5} width={17} height={5} rx={1.6} fill={CLAY_LIGHT} {...ink} strokeWidth={1.8} />
            <Bloom x={13} y={-57} r={3} petal={WHITE} />
        </Robot>
    );
}

export function SpringDog({ elRef }) {
    // A flower crown (it did not ask for this) and a daisy chain over the spiked collar
    return (
        <Dog elRef={elRef}>
            <Crown vine="M -16 -90 Q 0 -99 16 -90" points={[[-13, -91], [-6.5, -94.5], [0, -95.5], [6.5, -94.5], [13, -91]]} r={2.8} />
            {[-9, 0, 9].map((x) => <Bloom key={x} x={x} y={-60} r={2.6} petal={WHITE} />)}
        </Dog>
    );
}

export function SpringAlien({ elRef }) {
    // A pink hoodie with a couple of flowers on it, and a butterfly resting on one antenna
    return (
        <Alien elRef={elRef} hoodie="#ff7eb6">
            <Bloom x={-9} y={-35} r={2.6} petal={YELLOW} center={ORANGE} />
            <Bloom x={9} y={-53} r={2.6} petal={WHITE} />
            <g className="crew-butterfly">
                <g className="crew-butterfly-wings">
                    <path d="M -10 -110 Q -21 -123 -25 -113 Q -21 -106 -10 -110 Z" fill={YELLOW} {...ink} strokeWidth={1.4} />
                    <path d="M -10 -110 Q 1 -123 5 -113 Q 1 -106 -10 -110 Z" fill={YELLOW} {...ink} strokeWidth={1.4} />
                    <path d="M -10 -109 Q -18 -105 -18 -100 Q -13 -100 -10 -108 Z" fill={PINK} {...ink} strokeWidth={1.2} />
                    <path d="M -10 -109 Q -2 -105 -2 -100 Q -7 -100 -10 -108 Z" fill={PINK} {...ink} strokeWidth={1.2} />
                </g>
                <path d="M -10 -115 V -104" stroke={INK} strokeWidth={2.2} strokeLinecap="round" />
            </g>
        </Alien>
    );
}

export function SpringCat({ elRef }) {
    // Same cat, same attitude, with a flower tucked behind its ear
    return (
        <Cat elRef={elRef}>
            <path d="M -8 -40 Q -4 -46 -2 -42" fill="none" stroke={LEAF} strokeWidth={1.6} strokeLinecap="round" />
            <Bloom x={-10} y={-43} r={3.2} petal={PINK} />
        </Cat>
    );
}

export function SpringCouch({ couchRef }) {
    // The same old couch, with a flowering vine along the back and a flower pot standing on each arm
    const vine = 'M -86 -82 Q -58 -70 -29 -82 Q 0 -70 29 -82 Q 58 -70 86 -82';
    const colors = [PINK, YELLOW, VIOLET, WHITE, ORANGE, PINK_LIGHT];
    return (
        <Couch couchRef={couchRef}>
            <path d={vine} fill="none" stroke="#1d6b3c" strokeWidth={6} strokeLinecap="round" />
            <path d={vine} fill="none" stroke={GREEN} strokeWidth={3} strokeLinecap="round" />
            {[-58, -1, 56].map((x) => <path key={x} d={`M ${x} -76 q 6 -8 12 -3 q -6 6 -12 3 Z`} fill={GREEN} stroke={INK} strokeWidth={1.2} />)}
            {[-72, -44, -14, 14, 44, 72].map((x, i) => <Bloom key={x} x={x} y={-79} r={3.4} petal={colors[i]} center={colors[i] === YELLOW ? ORANGE : YELLOW} line={1.2} />)}
            {[-89, 89].map((x) => (
                <g key={x}>
                    <path d={`M ${x} -73 V -85`} stroke={LEAF} strokeWidth={2.4} />
                    <Bloom x={x} y={-88} r={4} petal={x < 0 ? PINK : VIOLET} line={1.2} />
                    <path d={`M ${x - 8} -70 H ${x + 8} L ${x + 6} -60 H ${x - 6} Z`} fill={CLAY} stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
                    <rect x={x - 9.5} y={-73.5} width={19} height={4.5} rx={1.5} fill={CLAY_LIGHT} stroke={INK} strokeWidth={1.6} />
                </g>
            ))}
        </Couch>
    );
}

export function FlowerHill({ mountainRef }) {
    // The Core mountain's shape (so Sasquatch's walk down it still fits), as a green hill in bloom:
    // blossom on the peaks instead of snow, and tulips at the foot instead of pines. Base 200 wide, 160 tall.
    const line = { stroke: INK, strokeWidth: 2.4, strokeLinejoin: 'round', vectorEffect: 'non-scaling-stroke' };
    return (
        <g ref={mountainRef} style={{ display: 'none' }}>
            <path d="M -100 0 L -42 -108 L -24 -88 L 10 -160 L 46 -98 L 60 -114 L 100 0 Z" fill="#5cc75e" {...line} />
            <path d="M 10 -160 L 46 -98 L 60 -114 L 100 0 L 30 0 L 22 -60 Z" fill="#43ad55" {...line} />
            <path d="M -8 -124 L 10 -160 L 30 -126 L 21 -131 L 14 -122 L 7 -133 L 0 -121 Z" fill={PINK_LIGHT} {...line} />
            <path d="M -52 -89 L -42 -108 L -32 -95 L -37 -97 L -42 -91 Z" fill="#fff2a8" {...line} />
            {[[-40, -40, PINK], [-14, -70, YELLOW], [-60, -20, WHITE], [36, -40, VIOLET], [4, -24, ORANGE], [62, -70, WHITE], [-28, -100, YELLOW], [-4, -110, WHITE], [44, -84, PINK]].map(([x, y, fill]) => (
                <circle key={`${x}${y}`} cx={x} cy={y} r={4} fill={fill} {...line} />
            ))}
            {[[-74, PINK], [-56, YELLOW], [64, VIOLET], [80, ORANGE], [-20, PINK]].map(([x, fill]) => (
                <g key={x}>
                    <path d={`M ${x} 0 V -12`} stroke={LEAF} strokeWidth={2.4} vectorEffect="non-scaling-stroke" />
                    <path d={`M ${x - 6} -22 Q ${x - 6} -12 ${x} -11 Q ${x + 6} -12 ${x + 6} -22 L ${x + 3} -18 L ${x} -24 L ${x - 3} -18 Z`} fill={fill} {...line} />
                </g>
            ))}
        </g>
    );
}

export function SpringSasquatch({ elRef }) {
    // Arrives over the hill for fist bumps, as usual, now in a flower crown
    return (
        <Sasquatch elRef={elRef}>
            <Crown vine="M -23 -127 Q -3 -144 21 -129" points={[[-20, -128], [-12, -135.5], [-3, -139], [6, -139], [14, -135], [20, -129]]} r={3.6} />
        </Sasquatch>
    );
}

// 🌻 The picture at the top of the Full Bloom scores (CouchCastScoreboard.jsx): the deck card's clay pot,
// smiling, with a sunflower growing out of it
const MASCOT_PETALS = Array.from({ length: 14 }, (_, i) => (i / 14) * 360);
export function FlowerPotMascot() {
    return (
        <svg viewBox="0 0 120 110" className="cc-mascot cc-mascot-flowerpot" aria-hidden="true">
            <path className="cc-mascot-sparkle" d="M14 26 l2.5 6.5 l6.5 2.5 l-6.5 2.5 l-2.5 6.5 l-2.5 -6.5 l-6.5 -2.5 l6.5 -2.5 z" fill={PINK} />
            <path className="cc-mascot-sparkle cc-mascot-sparkle-late" d="M104 16 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 z" fill={VIOLET} />
            <path className="cc-mascot-sparkle cc-mascot-sparkle-later" d="M102 70 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 z" fill={YELLOW} />
            <g className="cc-mascot-bob">
                <path d="M60 62 V36" stroke="#1d6b3c" strokeWidth="6" strokeLinecap="round" />
                <path d="M60 62 V36" stroke={GREEN} strokeWidth="3" strokeLinecap="round" />
                <path d="M60 52 Q72 40 82 46 Q72 56 60 52 Z" fill={GREEN} stroke="#1d6b3c" strokeWidth="2" strokeLinejoin="round" />
                <path d="M60 56 Q48 46 38 52 Q48 60 60 56 Z" fill={LEAF} stroke="#1d6b3c" strokeWidth="2" strokeLinejoin="round" />
                <g className="cc-mascot-sway">
                    {MASCOT_PETALS.map((a, i) => (
                        <path key={a} d="M60 22 Q65 13 60 4 Q55 13 60 22 Z" transform={`rotate(${a} 60 30)`} fill={i % 2 ? '#f59a23' : YELLOW} stroke="#a8641a" strokeWidth="1.4" strokeLinejoin="round" />
                    ))}
                    <circle cx="60" cy="30" r="10" fill="#7a4a1f" stroke="#4a2a10" strokeWidth="2" />
                    {[[56, 27], [64, 27], [60, 33], [55, 32], [65, 32]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.3" fill="#c8893f" />)}
                </g>
                <path d="M36 72 H84 L78 104 H42 Z" fill={CLAY} stroke="#8a3a17" strokeWidth="3" strokeLinejoin="round" />
                <rect x="31" y="62" width="58" height="12" rx="4" fill={CLAY_LIGHT} stroke="#8a3a17" strokeWidth="3" />
                <ellipse cx="51" cy="85" rx="3.6" ry="5" fill="#3a1d0e" />
                <ellipse cx="69" cy="85" rx="3.6" ry="5" fill="#3a1d0e" />
                <ellipse cx="45" cy="93" rx="4" ry="2.4" fill={PINK_LIGHT} />
                <ellipse cx="75" cy="93" rx="4" ry="2.4" fill={PINK_LIGHT} />
                <path d="M52 94 q8 7 16 0" fill="none" stroke="#3a1d0e" strokeWidth="3.2" strokeLinecap="round" />
                <path d="M41 78 L44 98" stroke="rgba(255, 255, 255, 0.45)" strokeWidth="3" strokeLinecap="round" />
            </g>
        </svg>
    );
}
