import React from 'react';

// 🎪 The drawings for Temple Mix Up's circus (CircusShow.jsx): two clowns, Oopsy and Daisy, the ringmaster, a lion,
// a clown car that's far too small, a cannon and a trapeze. The people are ~100 units tall with their feet at (0, 0),
// and wear their props as `gear`: groups that are switched on and off with wearGear().

const INK = '#16161d';
const ink = { stroke: INK, strokeWidth: 2.4, strokeLinejoin: 'round' };
const line = { stroke: INK, strokeLinecap: 'round', fill: 'none' };
const GLOVE = '#ffffff';

/**
 * Put these props on this performer, and take everything else off.
 * `data-without` marks the parts a prop replaces (the arms hanging down, while they're up holding a trapeze).
 */
export const wearGear = (el, gear = []) => {
    el.querySelectorAll('[data-gear]').forEach((g) => { g.style.display = gear.includes(g.dataset.gear) ? '' : 'none'; });
    el.querySelectorAll('[data-without]').forEach((g) => {
        g.style.display = g.dataset.without.split(' ').some((name) => gear.includes(name)) ? 'none' : '';
    });
};

// A daisy's five petals around (x, y)
const petals = (x, y, r = 3.2) => [0, 1, 2, 3, 4].map((k) => {
    const angle = (k * 72 - 90) * (Math.PI / 180);
    return { cx: x + r * Math.cos(angle), cy: y + r * Math.sin(angle) };
});

// 🤡 Oopsy and Daisy are jointed: their legs swing from the hips, their arms from the shoulders, their upper body bends at the
// waist and their head turns on the neck. cards.css moves each joint (walking, running, bowing, breathing...).
const SHADE = 'rgba(22, 22, 29, 0.17)';
const SHINE = 'rgba(255, 255, 255, 0.4)';

/**
 * A part that turns about (x, y): it's drawn in the clown's own coordinates, and cards.css turns `className` about
 * (0, 0) of its own group, which is the joint. Turning about (0, 0) rather than a share of the part's box puts the
 * joint in the same place in every browser.
 */
const Joint = ({ x, y, className, children }) => (
    <g transform={`translate(${x} ${y})`}>
        <g className={`clown-pivot ${className}`}>
            <g transform={`translate(${-x} ${-y})`}>{children}</g>
        </g>
    </g>
);

/** A fluffy outline: `n` bumps around an ellipse (hair, pompoms, the ruff) */
const fluff = (cx, cy, rx, ry, n, bump) => {
    let d = '';
    for (let k = 0; k <= n; k += 1) {
        const a = (k / n) * 2 * Math.PI - Math.PI / 2;
        const x = (cx + rx * Math.cos(a)).toFixed(2);
        const y = (cy + ry * Math.sin(a)).toFixed(2);
        d += k ? ` A ${bump} ${bump} 0 0 1 ${x} ${y}` : `M ${x} ${y}`;
    }
    return `${d} Z`;
};

// A little five-pointed star, centred on (0, 0)
const STAR = 'M 0 -2.9 L 0.85 -0.95 L 2.8 -0.9 L 1.3 0.4 L 1.8 2.4 L 0 1.25 L -1.8 2.4 L -1.3 0.4 L -2.8 -0.9 L -0.85 -0.95 Z';
// A swirl for a dizzy eye: half circles getting bigger, about (x, y)
const swirl = (x, y) => `M ${x} ${y} a 0.7 0.7 0 0 1 1.4 0 a 1.4 1.4 0 0 1 -2.8 0 a 2.1 2.1 0 0 1 4.2 0 a 2.8 2.8 0 0 1 -5.6 0`;

const TROUSER = 'M -14.5 -32 L -1 -32 L 0.2 -12 Q -8.6 -9.6 -17.4 -12 Z';
const SHOE = 'M 0 0 L -24 0 C -31 0 -34.5 -3.5 -33 -7.5 C -31.6 -11.2 -26.5 -12.4 -21 -11.2 L -14 -10.4 C -10 -10 -6 -12 -2.4 -12 C 0.2 -12 1.2 -8.4 0.9 -4.6 Q 0.7 -1.2 0 0 Z';
const TORSO = 'M -15 -62 C -21 -56 -24.5 -45 -22.5 -35 C -21.5 -28.5 -16 -25.5 -9.5 -26 Q -4 -26.5 0 -29 Q 4 -26.5 9.5 -26 C 16 -25.5 21.5 -28.5 22.5 -35 C 24.5 -45 21 -56 15 -62 Q 0 -66.5 -15 -62 Z';
const SLEEVE = 'M -13 -62 C -19.5 -63.5 -25 -59.5 -25.5 -52 L -26 -40 C -23.5 -37.6 -18.5 -37.6 -16.5 -40 L -15.6 -50 C -15.4 -55 -14.6 -59 -13 -62 Z';
const UPPER_SLEEVE = 'M -13 -62 C -19.5 -63.5 -25 -59.5 -25.5 -52 L -25 -45 C -23.5 -41.6 -19 -41.6 -17.4 -44.6 L -15.6 -50 C -15.4 -55 -14.6 -59 -13 -62 Z';
const HEAD = 'M -14 -82 C -14 -91 -8 -95.5 0 -95.5 C 8 -95.5 14 -91 14 -82 L 14 -77 C 14 -68 8.5 -62.3 0 -62.3 C -8.5 -62.3 -14 -68 -14 -77 Z';

/** The left leg, its baggy trouser and a very long shoe (the right one is this, mirrored) */
function ClownLeg({ suit, trim, pattern, shoes }) {
    return (
        <g>
            <path d={SHOE} fill={shoes} />
            <path d="M 0 0 L -24 0 C -28.6 0 -31.4 -1 -32 -2.4 L 0.7 -2.4 Q 0.5 -0.9 0 0 Z" fill="rgba(22, 22, 29, 0.28)" />
            <ellipse cx={-26} cy={-7.6} rx={3.6} ry={1.6} transform="rotate(-18 -26 -7.6)" fill="#fff" opacity={0.55} />
            <path d={SHOE} fill="none" {...ink} strokeWidth={1.8} />
            <path d={TROUSER} fill={suit} />
            {pattern === 'dots' && <g fill={trim}><circle cx={-11} cy={-25} r={2.2} /><circle cx={-5} cy={-19.5} r={2} /></g>}
            {pattern === 'stripes' && <path d="M -8 -32 L -8.4 -15" stroke={trim} strokeWidth={2.8} />}
            <path d="M -17.1 -15.5 Q -8.6 -13 0 -15.5 L 0.2 -12 Q -8.6 -9.6 -17.4 -12 Z" fill={trim} stroke={INK} strokeWidth={1.1} strokeLinejoin="round" />
            <path d="M -4.5 -32 L -1 -32 L 0.2 -12 Q -2 -11.2 -4.2 -11 Z" fill={SHADE} />
            <path d={TROUSER} fill="none" {...ink} strokeWidth={2} />
        </g>
    );
}

/** A white glove, hanging down, on the left hand (mirrored for the right): its middle on (-21.3, -32.2) */
function Glove() {
    return (
        <g>
            <path d="M -25.8 -40.8 Q -21 -42 -16.6 -40.8 L -15.4 -36.4 Q -21.2 -35 -27 -36.4 Z" fill={GLOVE} stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
            <ellipse cx={-17} cy={-34.2} rx={1.9} ry={2.8} transform="rotate(-35 -17 -34.2)" fill={GLOVE} stroke={INK} strokeWidth={1.3} />
            <ellipse cx={-21.3} cy={-32.2} rx={4.6} ry={4.4} fill={GLOVE} stroke={INK} strokeWidth={1.6} />
            <path d="M -25.4 -30.4 Q -21.3 -26.8 -17.2 -30.4 Q -21.3 -28.6 -25.4 -30.4 Z" fill="rgba(22, 22, 29, 0.12)" />
            <path d="M -23.4 -29.2 L -23.6 -31.4 M -21 -28.4 L -21.1 -30.8" {...line} strokeWidth={0.9} />
        </g>
    );
}

/** The left sleeve, hanging down from the shoulder (mirrored for the right) */
function Sleeve({ suit, trim, pattern, d = SLEEVE }) {
    return (
        <g>
            <path d={d} fill={suit} />
            {pattern === 'dots' && <circle cx={-21} cy={-50} r={2.1} fill={trim} />}
            {pattern === 'stripes' && <path d="M -20.6 -61.6 C -21.2 -55 -21.2 -49 -21.2 -42" stroke={trim} strokeWidth={2.6} fill="none" />}
            <path d="M -16.5 -40 L -15.6 -50 C -15.4 -55 -14.6 -59 -13 -62 C -16 -61 -18.4 -56 -18.9 -50 L -19.4 -39 C -18.4 -38.6 -17.3 -39.1 -16.5 -40 Z" fill={SHADE} />
            <path d="M -23 -57 C -24 -53 -24.2 -48 -24.3 -44" stroke={SHINE} strokeWidth={1.8} strokeLinecap="round" fill="none" />
            <path d={d} fill="none" {...ink} strokeWidth={2} />
        </g>
    );
}

/** The left arm up in the air, its hand open (ta-da!, or holding a trapeze bar): the hand's middle on (-27.5, -92.5) */
function ArmUp({ suit, trim, pattern }) {
    const fingers = [-46, -18, 8, 32].map((deg) => {
        const r = deg * (Math.PI / 180);
        return `M -27.5 -92.5 L ${(-27.5 + 6.2 * Math.sin(r)).toFixed(2)} ${(-92.5 - 6.2 * Math.cos(r)).toFixed(2)}`;
    }).join(' ') + ' M -27.5 -92.5 L -22.6 -90.6';
    return (
        <g>
            <path d="M -17 -59 Q -22 -72 -27 -85" stroke={INK} strokeWidth={11} strokeLinecap="round" fill="none" />
            <path d="M -17 -59 Q -22 -72 -27 -85" stroke={suit} strokeWidth={7.6} strokeLinecap="round" fill="none" />
            {pattern === 'dots' && <circle cx={-21.6} cy={-71} r={1.9} fill={trim} />}
            {pattern === 'stripes' && <path d="M -17.6 -61 Q -22 -72 -26.4 -83" stroke={trim} strokeWidth={2.2} fill="none" />}
            <path d="M -31.5 -84.4 L -22.9 -87.7" stroke={INK} strokeWidth={5.2} strokeLinecap="round" />
            <path d="M -31.5 -84.4 L -22.9 -87.7" stroke={GLOVE} strokeWidth={2.8} strokeLinecap="round" />
            <Joint x={-27.5} y={-90} className="clown-jazz">
                <path d={fingers} stroke={INK} strokeWidth={3.8} strokeLinecap="round" fill="none" />
                <path d={fingers} stroke={GLOVE} strokeWidth={2.1} strokeLinecap="round" fill="none" />
                <circle cx={-27.5} cy={-92.5} r={4.3} fill={GLOVE} stroke={INK} strokeWidth={1.5} />
            </Joint>
        </g>
    );
}

/** The left arm bent for juggling: the forearm comes forward, the hand open and palm up on (-14, -38) */
function ArmJuggle({ suit, trim, pattern, side }) {
    return (
        <g>
            <Sleeve suit={suit} trim={trim} pattern={pattern} d={UPPER_SLEEVE} />
            <Joint x={-21.5} y={-44.5} className={`clown-toss-${side}`}>
                <path d="M -21.5 -44.5 L -16 -41" stroke={INK} strokeWidth={9.4} strokeLinecap="round" />
                <path d="M -21.5 -44.5 L -16 -41" stroke={suit} strokeWidth={6.6} strokeLinecap="round" />
                <path d="M -18.6 -45.6 L -12.6 -41.4" stroke={INK} strokeWidth={5} strokeLinecap="round" />
                <path d="M -18.6 -45.6 L -12.6 -41.4" stroke={GLOVE} strokeWidth={2.8} strokeLinecap="round" />
                <ellipse cx={-10.6} cy={-36.6} rx={1.7} ry={2.5} transform="rotate(40 -10.6 -36.6)" fill={GLOVE} stroke={INK} strokeWidth={1.2} />
                <ellipse cx={-14} cy={-37.8} rx={4.4} ry={3.5} fill={GLOVE} stroke={INK} strokeWidth={1.5} />
                <path d="M -16.6 -36.2 Q -14 -34.8 -11.4 -36.2" {...line} strokeWidth={0.9} />
            </Joint>
        </g>
    );
}

/** A side of fluffy hair, the left one (mirrored for the right) */
function HairTuft({ hair }) {
    return (
        <g>
            <path d={fluff(-17.5, -80, 6, 8, 7, 3.6)} fill={hair} {...ink} strokeWidth={1.6} />
            <path d={fluff(-15.6, -78.5, 3.4, 5.2, 6, 2.2)} fill={SHADE} />
            <path d="M -21 -86 q 1.5 -1.8 3.4 -0.8 M -22.4 -78.5 q 1.4 -1.6 3.2 -0.6" stroke={SHINE} strokeWidth={1.3} strokeLinecap="round" fill="none" />
        </g>
    );
}

/**
 * A clown. `pattern`: 'dots' or 'stripes' on the suit (in `trim`). `hat`: 'bowler' or 'cone'.
 * `brows`: 'arches' (painted high eyebrows) or 'diamonds' (blue diamonds over the eyes). `flower`: one to squirt with.
 * `buttons`: the pompoms down the front. `ruff`: the back of the collar.
 * Gear (wearGear): horn, pie, juggle (arms out to juggle), hands (up), piefaced, helmet, sooty.
 * Moods (classes): crew-walking, crew-running, quiz-scared, circus-dizzy, quiz-bowing, is-swinging (on a trapeze).
 */
export function Clown({ elRef, suit, trim, pattern = 'dots', shoes, hair, hat = 'bowler', brows = 'arches', flower = false, skin = '#fbf7ef', buttons = '#ffffff', ruff = trim }) {
    const cloth = { suit, trim, pattern };
    return (
        <g ref={elRef} className="crew-actor circus-clown" data-look="front" style={{ '--clown-phase': hat === 'cone' ? '-1.4s' : '0s' }}>
            {/* Its shadow on the floor (placed by the scene: it stays down when they jump) */}
            <ellipse className="crew-shadow" cx={0} cy={0} rx={27} ry={3.6} fill="#000" fillOpacity={0.26} />
            <g className="crew-fig">
                <g className="clown-pivot clown-body">
                    {/* Baggy trousers and very long shoes */}
                    <Joint x={-8} y={-29} className="clown-leg-l"><ClownLeg {...cloth} shoes={shoes} /></Joint>
                    <Joint x={8} y={-29} className="clown-leg-r"><g transform="scale(-1 1)"><ClownLeg {...cloth} shoes={shoes} /></g></Joint>

                    <Joint x={0} y={-29} className="clown-upper">
                        {/* The suit, a pear with a ruff on top */}
                        <path d={TORSO} fill={suit} />
                        {pattern === 'dots' && (
                            <g fill={trim}>
                                <circle cx={-10} cy={-54} r={2.7} /><circle cx={9.5} cy={-52} r={2.7} />
                                <circle cx={-17} cy={-43} r={2.4} /><circle cx={14} cy={-42} r={2.6} />
                                <circle cx={-8} cy={-34.5} r={2.5} /><circle cx={7} cy={-31} r={2.2} />
                                <circle cx={17.5} cy={-31.5} r={2.2} /><circle cx={-17.5} cy={-30.5} r={2.1} />
                            </g>
                        )}
                        {pattern === 'stripes' && (
                            <path d="M -8 -64 C -11.5 -53 -12.5 -40 -10.5 -26.5 M 8 -64 C 11.5 -53 12.5 -40 10.5 -26.5 M -16 -59.5 C -19.5 -50 -20 -40 -19 -31.5 M 16 -59.5 C 19.5 -50 20 -40 19 -31.5" stroke={trim} strokeWidth={2.8} fill="none" />
                        )}
                        <path d="M 15 -62 C 21 -56 24.5 -45 22.5 -35 C 21.5 -28.5 16 -25.5 9.5 -26 C 15 -31 17.5 -40 16.5 -50 C 16 -56 13 -60 9 -63.5 Q 12 -63 15 -62 Z" fill={SHADE} />
                        <path d="M -15 -62 Q 0 -66.5 15 -62 L 14.4 -58.6 Q 0 -62.4 -14.4 -58.6 Z" fill={SHADE} />
                        <path d="M -14.5 -56 C -18.5 -49 -19.5 -41 -18 -34" stroke={SHINE} strokeWidth={2.4} strokeLinecap="round" fill="none" />
                        <path d={TORSO} fill="none" {...ink} />
                        {/* Pompom buttons */}
                        {[-55, -45, -35].map((y) => (
                            <g key={y}>
                                <path d={fluff(0, y, 3, 3, 7, 1.7)} fill={buttons} stroke={INK} strokeWidth={1} />
                                <circle cx={-1} cy={y - 1} r={0.9} fill="#fff" opacity={0.75} />
                            </g>
                        ))}
                        {flower && (
                            <g>
                                <path d="M -10 -52 Q -12.5 -47 -11 -43" stroke="#2e7d32" strokeWidth={1.3} fill="none" strokeLinecap="round" />
                                <path d="M -11.6 -46.6 Q -15 -47.6 -15.4 -45 Q -13 -44.4 -11.6 -46.6 Z" fill="#43a047" stroke={INK} strokeWidth={0.7} />
                                {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => (
                                    <ellipse key={k} cx={-10} cy={-54.7} rx={1.3} ry={2.5} transform={`rotate(${k * 45} -10 -52)`} fill="#fff" stroke={INK} strokeWidth={0.7} />
                                ))}
                                <circle cx={-10} cy={-52} r={1.8} fill="#ffd23f" stroke={INK} strokeWidth={0.8} />
                            </g>
                        )}

                        {/* Arms down (they go up for the trapeze and the ta-da, and out for juggling) */}
                        <g data-without="hands juggle">
                            <Joint x={-15} y={-60} className="clown-arm-l">
                                <Sleeve {...cloth} />
                                <Glove />
                            </Joint>
                            <Joint x={15} y={-60} className="clown-arm-r">
                                <g transform="scale(-1 1)"><Sleeve {...cloth} /></g>
                                {/* A bicycle horn */}
                                <g data-gear="horn" style={{ display: 'none' }}>
                                    <path d="M 24 -34 Q 30 -33 33 -33.6" stroke={INK} strokeWidth={5} strokeLinecap="round" fill="none" />
                                    <path d="M 24 -34 Q 30 -33 33 -33.6" stroke="#e8b93c" strokeWidth={2.6} strokeLinecap="round" fill="none" />
                                    <path d="M 32 -36.6 L 42.5 -42 Q 44.6 -33.6 42.5 -24.6 L 32 -30.4 Z" fill="#e8b93c" {...ink} strokeWidth={1.6} />
                                    <path d="M 34 -35.4 L 40.6 -38.8" stroke={SHINE} strokeWidth={1.3} strokeLinecap="round" />
                                    <ellipse cx={42.8} cy={-33.3} rx={1.8} ry={8.2} fill="#a8781e" stroke={INK} strokeWidth={1.2} />
                                    <ellipse cx={20.5} cy={-41} rx={5} ry={5.6} fill="#e5484d" {...ink} strokeWidth={1.6} />
                                    <ellipse cx={19} cy={-43.2} rx={1.6} ry={1.1} fill="#fff" opacity={0.6} />
                                </g>
                                {/* A cream pie */}
                                <g data-gear="pie" style={{ display: 'none' }}>
                                    <path d="M 9 -37.5 H 38 L 35.5 -32 H 11.5 Z" fill="#d8a35f" {...ink} strokeWidth={1.5} />
                                    <path d="M 15 -37 L 15.5 -32.6 M 20.5 -37 L 20.8 -32.6 M 26 -37 L 26 -32.6 M 31.5 -37 L 31.2 -32.6" stroke="#a8743a" strokeWidth={0.9} />
                                    <path d="M 10 -37.5 Q 10.5 -42 15 -42.6 Q 16.6 -46.5 21 -46 Q 23.4 -49.2 27.6 -46.4 Q 32.6 -46.8 33.4 -42.6 Q 37.6 -42 37 -37.5 Z" fill="#fffaf0" {...ink} strokeWidth={1.5} />
                                    <path d="M 14 -40 Q 18 -41.6 22 -40.4 M 25 -42.4 Q 28.6 -43.6 31.4 -41.6" {...line} stroke="rgba(22, 22, 29, 0.25)" strokeWidth={0.9} />
                                    <path d="M 24.5 -51 q 1.5 -2.5 3.6 -3" stroke={INK} strokeWidth={0.9} fill="none" strokeLinecap="round" />
                                    <circle cx={24} cy={-48.6} r={2.6} fill="#d11f3a" stroke={INK} strokeWidth={1} />
                                    <circle cx={23.2} cy={-49.5} r={0.8} fill="#fff" opacity={0.8} />
                                </g>
                                <g transform="scale(-1 1)"><Glove /></g>
                            </Joint>
                        </g>
                        <g data-gear="juggle" style={{ display: 'none' }}>
                            <Joint x={-15} y={-60} className="clown-arm-l"><ArmJuggle {...cloth} side="l" /></Joint>
                            <Joint x={15} y={-60} className="clown-arm-r"><g transform="scale(-1 1)"><ArmJuggle {...cloth} side="r" /></g></Joint>
                        </g>

                        {/* A ruffled collar */}
                        <path d={fluff(0, -63, 18.5, 6.2, 14, 4)} fill={ruff} stroke={INK} strokeWidth={1.3} />
                        <path d={fluff(0, -64, 15, 4.4, 12, 3.2)} fill="#fff" stroke={INK} strokeWidth={1.2} />

                        <Joint x={0} y={-65} className="clown-head">
                            {/* Hair on the sides, a face painted white */}
                            <Joint x={-12} y={-80} className="clown-hair-l"><HairTuft hair={hair} /></Joint>
                            <Joint x={12} y={-80} className="clown-hair-r"><g transform="scale(-1 1)"><HairTuft hair={hair} /></g></Joint>
                            <path d={HEAD} fill={skin} />
                            <path d="M 14 -82 L 14 -77 C 14 -68 8.5 -62.3 0 -62.3 C 6.5 -64.3 10.6 -70 11 -77.5 C 11.4 -84 10.4 -90 6.4 -94.4 C 11 -93 14 -88.5 14 -82 Z" fill="rgba(22, 22, 29, 0.08)" />
                            <path d={HEAD} fill="none" {...ink} />

                            {/* The face turns a little towards where they're looking */}
                            <g className="clown-face">
                                {brows === 'diamonds' && <path d="M -5.5 -89.6 L -2.9 -82.4 L -5.5 -74.8 L -8.1 -82.4 Z M 5.5 -89.6 L 8.1 -82.4 L 5.5 -74.8 L 2.9 -82.4 Z" fill="#3b7bff" stroke={INK} strokeWidth={0.8} strokeLinejoin="round" />}
                                {brows === 'arches' && <path d="M -9.4 -87.4 Q -5.5 -92.8 -1.6 -87.4 M 1.6 -87.4 Q 5.5 -92.8 9.4 -87.4" {...line} strokeWidth={1.5} />}
                                <g className="crew-eyes">
                                    <ellipse cx={-5.5} cy={-82.4} rx={2.6} ry={3.2} fill="#fff" stroke={INK} strokeWidth={1} />
                                    <ellipse cx={5.5} cy={-82.4} rx={2.6} ry={3.2} fill="#fff" stroke={INK} strokeWidth={1} />
                                    <g className="crew-pupils">
                                        <circle cx={-5.5} cy={-82} r={1.55} fill={INK} /><circle cx={5.5} cy={-82} r={1.55} fill={INK} />
                                        <circle cx={-6.05} cy={-82.7} r={0.6} fill="#fff" /><circle cx={4.95} cy={-82.7} r={0.6} fill="#fff" />
                                    </g>
                                </g>
                                {/* Seeing stars */}
                                <g className="clown-swirl">
                                    {[-5.5, 5.5].map((x) => (
                                        <g key={x}>
                                            <ellipse cx={x} cy={-82.4} rx={2.9} ry={3.3} fill="#fff" stroke={INK} strokeWidth={1} />
                                            <Joint x={x} y={-82.4} className="clown-swirl-spin">
                                                <path d={swirl(x, -82.4)} {...line} strokeWidth={0.9} />
                                            </Joint>
                                        </g>
                                    ))}
                                </g>
                                <circle cx={-9.6} cy={-74.4} r={2.9} fill="#ff5f7a" opacity={0.4} />
                                <circle cx={9.6} cy={-74.4} r={2.9} fill="#ff5f7a" opacity={0.4} />
                                {/* A big painted grin (and an O, for a fright) */}
                                <g className="clown-mouth">
                                    <path d="M -9.6 -72.2 Q 0 -60.4 9.6 -72.2 Q 7.2 -69.6 0 -69 Q -7.2 -69.6 -9.6 -72.2 Z" fill="#e5484d" stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
                                    <path d="M -6.8 -70.4 Q 0 -63.4 6.8 -70.4 Q 0 -68.6 -6.8 -70.4 Z" fill="#5a1720" />
                                    <path d="M -5.6 -70 Q 0 -68.7 5.6 -70 L 5 -69 Q 0 -67.9 -5 -69 Z" fill="#fff" />
                                    <path d="M -3 -67.4 Q 0 -69.4 3 -67.4 Q 0 -66.4 -3 -67.4 Z" fill="#ff7b8a" />
                                    <path d="M -9.6 -72.2 q -1.6 -0.6 -2 -2.2 M 9.6 -72.2 q 1.6 -0.6 2 -2.2" {...line} strokeWidth={1.1} />
                                </g>
                                <g className="clown-mouth-o">
                                    <ellipse cx={0} cy={-68.2} rx={3.8} ry={4.4} fill="#e5484d" stroke={INK} strokeWidth={1.2} />
                                    <ellipse cx={0} cy={-68} rx={2.1} ry={2.8} fill="#5a1720" />
                                </g>
                                {/* A red nose, shiny */}
                                <Joint x={0} y={-76.6} className="clown-nose">
                                    <circle cx={0} cy={-76.6} r={4.3} fill="#c7313b" stroke={INK} strokeWidth={1.4} />
                                    <circle cx={-0.7} cy={-77.3} r={3.2} fill="#ef5a60" />
                                    <ellipse cx={-1.6} cy={-78.6} rx={1.4} ry={1} fill="#fff" opacity={0.85} />
                                </Joint>
                            </g>

                            {/* The hat (blown off by the cannon) */}
                            <g data-without="helmet sooty">
                                <Joint x={0} y={-93} className="clown-hat">
                                    {hat === 'bowler' && (
                                        <g>
                                            <path d="M -7.6 -93.6 C -8.2 -101 -5 -104.6 0 -104.6 C 5 -104.6 8.2 -101 7.6 -93.6 Z" fill="#2e9e5b" />
                                            <path d="M 7.6 -93.6 C 8.2 -101 5 -104.6 0 -104.6 C 3.4 -103 4.6 -99 4.4 -93.6 Z" fill={SHADE} />
                                            <path d="M -7.7 -96.4 Q 0 -98.2 7.7 -96.4 L 7.6 -93.6 Q 0 -95.4 -7.6 -93.6 Z" fill="#e5484d" />
                                            <path d="M -5 -100.6 Q -4.2 -103 -2 -103.6" stroke={SHINE} strokeWidth={1.2} strokeLinecap="round" fill="none" />
                                            <path d="M -7.6 -93.6 C -8.2 -101 -5 -104.6 0 -104.6 C 5 -104.6 8.2 -101 7.6 -93.6" fill="none" {...ink} strokeWidth={1.8} />
                                            <path d="M -12.5 -93.8 Q 0 -96.8 12.5 -93.8 Q 13.6 -91.4 10.4 -91.2 Q 0 -93.2 -10.4 -91.2 Q -13.6 -91.4 -12.5 -93.8 Z" fill="#2e9e5b" {...ink} strokeWidth={1.6} />
                                            {/* A daisy in the hatband, on a spring */}
                                            <Joint x={6.6} y={-96} className="clown-hat-flower">
                                                <path d="M 6.6 -96 Q 8.4 -100 10.4 -102.6" stroke="#2e7d32" strokeWidth={1.1} fill="none" strokeLinecap="round" />
                                                {petals(10.6, -103.6, 1.9).map((p, i) => <circle key={i} {...p} r={1.5} fill="#fff" stroke={INK} strokeWidth={0.7} />)}
                                                <circle cx={10.6} cy={-103.6} r={1.2} fill="#ffd23f" stroke={INK} strokeWidth={0.7} />
                                            </Joint>
                                        </g>
                                    )}
                                    {hat === 'cone' && (
                                        <g>
                                            <path d="M -10 -91 L 1 -117 L 11 -91 Q 0.5 -94.4 -10 -91 Z" fill="#ffd23f" />
                                            <path d="M 1 -117 L 11 -91 Q 8 -92.3 5 -92.9 Z" fill={SHADE} />
                                            <g fill="#e5484d">
                                                <circle cx={-3} cy={-99.5} r={1.9} /><circle cx={5.5} cy={-96.5} r={1.7} />
                                                <circle cx={3} cy={-104.5} r={1.5} /><circle cx={0.6} cy={-109.8} r={1.25} />
                                            </g>
                                            <path d="M -10 -91 L 1 -117 L 11 -91 Q 0.5 -94.4 -10 -91 Z" fill="none" {...ink} strokeWidth={1.9} />
                                            <path d={fluff(0.5, -91.8, 11, 2.2, 10, 2)} fill="#fff" stroke={INK} strokeWidth={1} />
                                            <Joint x={1} y={-117} className="clown-pompom">
                                                <path d={fluff(1, -120, 3.8, 3.8, 8, 1.9)} fill="#e5484d" stroke={INK} strokeWidth={1.3} />
                                                <circle cx={0} cy={-121.2} r={1} fill="#fff" opacity={0.6} />
                                            </Joint>
                                        </g>
                                    )}
                                </Joint>
                            </g>

                            {/* A cream pie, right in the face */}
                            <g data-gear="piefaced" style={{ display: 'none' }}>
                                <path d="M -15.5 -82 Q -17.5 -75 -14.5 -69.5 Q -16.5 -63.5 -10.5 -62.5 Q -8.5 -56.5 -5 -62.5 Q 0 -59.5 4 -62.5 Q 8 -55.5 10.5 -62.5 Q 16.5 -63.5 14.5 -70.5 Q 17.5 -77 14.5 -84 Q 15 -90 8 -92.6 Q 0 -95 -8 -92.6 Q -15 -90 -15.5 -82 Z" fill="#fffaf0" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
                                <path d="M 13 -80 Q 14 -74 11.5 -69 M -10 -88 Q -6 -90.4 -2 -90.6" {...line} stroke="rgba(22, 22, 29, 0.2)" strokeWidth={1.2} />
                                <circle cx={-5.5} cy={-81.4} r={1.6} fill={INK} />
                                <circle cx={5.5} cy={-81.4} r={1.6} fill={INK} />
                                <circle cx={3} cy={-88.6} r={2.4} fill="#d11f3a" stroke={INK} strokeWidth={1} />
                                <circle cx={2.3} cy={-89.4} r={0.7} fill="#fff" opacity={0.8} />
                            </g>

                            {/* A crash helmet, for being fired out of a cannon */}
                            <g data-gear="helmet" style={{ display: 'none' }}>
                                <path d="M -16 -81 Q -16 -105 0 -105 Q 16 -105 16 -81 Z" fill="#d5dae3" />
                                <path d="M 16 -81 Q 16 -105 0 -105 Q 10 -100 11 -81 Z" fill={SHADE} />
                                <path d="M 0 -104.4 V -81.6" stroke="#e5484d" strokeWidth={4} />
                                <path d="M -11 -91 Q -10 -99 -4 -102" stroke={SHINE} strokeWidth={1.8} strokeLinecap="round" fill="none" />
                                <path d="M -16 -81 Q -16 -105 0 -105 Q 16 -105 16 -81 Z" fill="none" {...ink} strokeWidth={2} />
                                <path d="M -14.6 -81 Q -13.6 -70 -8.5 -65.4 M 14.6 -81 Q 13.6 -70 8.5 -65.4" {...line} strokeWidth={1.2} />
                            </g>

                            {/* After the cannon goes off in your face: soot, singed hair and a little smoke */}
                            <g data-gear="sooty" style={{ display: 'none' }}>
                                <path d="M -12 -90 L -17 -102 L -8 -95 L -6 -109 L -1 -96 L 3 -110 L 6 -96 L 12 -105 L 12 -90 Z" fill="#3a3a40" {...ink} strokeWidth={1.6} />
                                <path d={HEAD} fill="#26262c" opacity={0.9} />
                                <circle cx={-5.5} cy={-82} r={3} fill="#fff" /><circle cx={5.5} cy={-82} r={3} fill="#fff" />
                                <circle cx={-5.5} cy={-82} r={1.4} fill={INK} /><circle cx={5.5} cy={-82} r={1.4} fill={INK} />
                                <path d="M -2 -113 q -5 -5 0 -10 q 5 -5 0 -10 M 7 -111 q -4 -4 0 -8" stroke="#a9adb6" strokeWidth={1.6} strokeLinecap="round" fill="none" />
                            </g>

                            {/* Three little stars, round and round the head */}
                            <g className="clown-stars">
                                {[0, 1, 2].map((k) => (
                                    <g key={k} transform="translate(0 -99)">
                                        <g className="clown-orbit-x" style={{ animationDelay: `${-k * 0.3}s` }}>
                                            <g className="clown-orbit-y" style={{ animationDelay: `${-0.225 - k * 0.3}s` }}>
                                                <path d={STAR} fill="#ffd23f" stroke={INK} strokeWidth={0.8} strokeLinejoin="round" />
                                            </g>
                                        </g>
                                    </g>
                                ))}
                            </g>
                        </Joint>

                        {/* Arms up: holding the trapeze, or ta-da! */}
                        <g data-gear="hands" style={{ display: 'none' }}>
                            <Joint x={-15} y={-60} className="clown-arm-up-l"><ArmUp {...cloth} /></Joint>
                            <Joint x={15} y={-60} className="clown-arm-up-r"><g transform="scale(-1 1)"><ArmUp {...cloth} /></g></Joint>
                        </g>
                    </Joint>
                </g>
            </g>
        </g>
    );
}

// Where a clown's hands are when they're up (the trapeze bar), and its flower, in drawing units from its feet
export const HANDS_UP_Y = -92.5;
export const FLOWER = { x: -10, y: -52 };

export function Ringmaster({ elRef }) {
    return (
        <g ref={elRef} className="crew-actor circus-ringmaster" style={{ display: 'none' }} data-look="right">
            <ellipse className="crew-shadow" cx={0} cy={0} rx={23} ry={3.4} fill="#000" fillOpacity={0.26} />
            <g className="crew-fig">
                {/* The coat's tails, behind the legs */}
                <path d="M -17 -32 L -21 -11 L -7 -28 Z M 17 -32 L 21 -11 L 7 -28 Z" fill="#c8202c" {...ink} strokeWidth={1.8} />
                <g className="crew-leg crew-leg-l">
                    <rect x={-13} y={-30} width={10} height={20} fill="#1b1b22" {...ink} strokeWidth={2} />
                    <path d="M -3 0 H -19 Q -19 -7 -14 -7 V -13 H -3 Z" fill="#101016" {...ink} strokeWidth={1.8} />
                </g>
                <g className="crew-leg crew-leg-r">
                    <rect x={3} y={-30} width={10} height={20} fill="#1b1b22" {...ink} strokeWidth={2} />
                    <path d="M 3 0 H 19 Q 19 -7 14 -7 V -13 H 3 Z" fill="#101016" {...ink} strokeWidth={1.8} />
                </g>
                {/* A red tailcoat with gold buttons */}
                <path d="M -18 -62 L -18 -26 H 18 L 18 -62 Q 0 -67 -18 -62 Z" fill="#c8202c" {...ink} />
                <path d="M -6 -63 L 0 -40 L 6 -63 Z" fill="#f6f4ee" stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
                <path d="M -6 -63 L -12 -47 M 6 -63 L 12 -47" stroke="#8f1520" strokeWidth={2} />
                <path d="M -5 -62 L 0 -59.5 L 5 -62 V -57 L 0 -59.5 L -5 -57 Z" fill={INK} />
                {[[-11, -44], [-11, -35], [11, -44], [11, -35]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={1.9} fill="#e8b93c" stroke={INK} strokeWidth={0.8} />)}
                <path d="M -24 -61 H -14 M 14 -61 H 24" stroke="#e8b93c" strokeWidth={3} strokeLinecap="round" />
                <rect x={-26} y={-60} width={8} height={24} rx={3} fill="#c8202c" {...ink} strokeWidth={2} />
                <circle cx={-22} cy={-34} r={4} fill={GLOVE} {...ink} strokeWidth={1.6} />
                <g className="crew-arm-bump">
                    <rect x={18} y={-60} width={8} height={24} rx={3} fill="#c8202c" {...ink} strokeWidth={2} />
                    {/* The cane */}
                    <path d="M 23 -36 L 26 -1" stroke={INK} strokeWidth={3.4} strokeLinecap="round" />
                    <circle cx={22.5} cy={-39} r={3} fill="#e8b93c" stroke={INK} strokeWidth={1.2} />
                    <circle cx={22} cy={-34} r={4} fill={GLOVE} {...ink} strokeWidth={1.6} />
                </g>
                <rect x={-4} y={-70} width={8} height={8} fill="#e9b994" {...ink} strokeWidth={1.8} />
                <path d="M -13 -86 V -76 Q -13 -66 0 -65 Q 13 -66 13 -76 V -86 Q 0 -94 -13 -86 Z" fill="#e9b994" {...ink} />
                <path d="M -13 -86 V -78 M 13 -86 V -78" stroke="#3a2416" strokeWidth={3} strokeLinecap="round" />
                <g className="crew-eyes">
                    <circle cx={-5.5} cy={-80} r={2.6} fill="#f4efe4" stroke={INK} strokeWidth={0.9} />
                    <circle cx={5.5} cy={-80} r={2.6} fill="#f4efe4" stroke={INK} strokeWidth={0.9} />
                    <g className="crew-pupils"><circle cx={-5.5} cy={-80} r={1.3} fill={INK} /><circle cx={5.5} cy={-80} r={1.3} fill={INK} /></g>
                </g>
                {/* A very curly mustache */}
                <path d="M 0 -72.5 Q -5 -76 -9 -72 Q -12 -69 -14 -72 Q -13 -67 -8 -69 Q -4 -70 0 -70.5 Q 4 -70 8 -69 Q 13 -67 14 -72 Q 12 -69 9 -72 Q 5 -76 0 -72.5 Z" fill="#3a2416" stroke={INK} strokeWidth={0.8} />
                <path d="M -3.5 -67.5 Q 0 -65.5 3.5 -67.5" {...line} strokeWidth={1.4} />
                {/* Two cream pies, one from each side */}
                <g data-gear="piefaced" style={{ display: 'none' }}>
                    <path d="M -15 -84 Q -17 -76 -14 -70 Q -16 -64 -10 -64 Q -8 -58 -5 -64 Q 0 -61 4 -64 Q 8 -57 10 -64 Q 16 -64 14 -71 Q 17 -78 14 -85 Q 0 -90 -15 -84 Z" fill="#fffaf0" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
                    <circle cx={-5.5} cy={-79} r={1.6} fill={INK} />
                    <circle cx={5.5} cy={-79} r={1.6} fill={INK} />
                    <circle cx={-9} cy={-84} r={2.2} fill="#d11f3a" stroke={INK} strokeWidth={1} />
                    <circle cx={9} cy={-83} r={2.2} fill="#d11f3a" stroke={INK} strokeWidth={1} />
                </g>
                {/* The top hat */}
                <rect x={-11} y={-112} width={22} height={24} rx={1.5} fill="#1b1b22" {...ink} strokeWidth={2} />
                <rect x={-11} y={-95} width={22} height={4.5} fill="#c8202c" />
                <path d="M -18 -88 Q 0 -92 18 -88 Q 0 -85 -18 -88 Z" fill="#1b1b22" {...ink} strokeWidth={2} />
            </g>
        </g>
    );
}

export function Lion({ elRef }) {
    // Side-on and facing left, ~130 long with its paws on y = 0, its mane ~76 high
    const leg = (x, cls, fill) => (
        <g className={`crew-leg ${cls}`}>
            <rect x={x} y={-27} width={10} height={24} rx={4} fill={fill} {...ink} strokeWidth={2} />
            <ellipse cx={x + 4} cy={-3} rx={7} ry={3} fill={fill} {...ink} strokeWidth={1.8} />
        </g>
    );
    const mane = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => {
        const angle = (k * 36) * (Math.PI / 180);
        return { cx: -37 + 16 * Math.cos(angle), cy: -58 + 16 * Math.sin(angle) };
    });
    return (
        <g ref={elRef} className="crew-actor circus-lion" style={{ display: 'none' }} data-look="left">
            <ellipse className="crew-shadow" cx={-4} cy={0} rx={50} ry={4.2} fill="#000" fillOpacity={0.26} />
            <g className="crew-fig">
                <g transform="translate(0 6)"><g className="circus-lion-tail">
                    <path d="M 44 -44 Q 64 -46 63 -66" fill="none" stroke={INK} strokeWidth={5.5} strokeLinecap="round" />
                    <path d="M 44 -44 Q 64 -46 63 -66" fill="none" stroke="#e0a43a" strokeWidth={3} strokeLinecap="round" />
                    <circle cx={63} cy={-70} r={5} fill="#a8541c" {...ink} strokeWidth={1.6} />
                </g></g>
                {/* The far legs, a shade darker */}
                {leg(-22, 'crew-leg-r', '#c78a2c')}
                {leg(31, 'crew-leg-l', '#c78a2c')}
                <path d="M -30 -24 Q -34 -48 -10 -49 H 26 Q 47 -49 47 -32 Q 47 -18 32 -18 H -22 Q -30 -18 -30 -24 Z" fill="#e0a43a" {...ink} />
                {leg(-32, 'crew-leg-l', '#e0a43a')}
                {leg(21, 'crew-leg-r', '#e0a43a')}
                {/* The mane and the face */}
                <g transform="translate(0 6)">
                <circle cx={-37} cy={-58} r={18} fill="#a8541c" />
                {mane.map((p, i) => <circle key={i} {...p} r={8.5} fill="#a8541c" {...ink} strokeWidth={1.8} />)}
                <circle cx={-37} cy={-58} r={17} fill="#a8541c" />
                <circle cx={-38} cy={-57} r={12.5} fill="#efb851" {...ink} strokeWidth={2} />
                <g className="crew-eyes">
                    <circle cx={-43} cy={-61} r={2.6} fill="#f4efe4" stroke={INK} strokeWidth={0.9} />
                    <circle cx={-33.5} cy={-61} r={2.6} fill="#f4efe4" stroke={INK} strokeWidth={0.9} />
                    <g className="crew-pupils"><circle cx={-43} cy={-61} r={1.3} fill={INK} /><circle cx={-33.5} cy={-61} r={1.3} fill={INK} /></g>
                </g>
                <ellipse cx={-38.5} cy={-51} rx={7} ry={5} fill="#fbe3b0" stroke={INK} strokeWidth={1.4} />
                <path d="M -41.5 -55.5 H -35.5 L -38.5 -52.5 Z" fill="#4a2a1a" stroke={INK} strokeWidth={0.8} strokeLinejoin="round" />
                <path d="M -46 -52 H -52 M -46 -50 L -51 -48 M -31 -52 H -25 M -31 -50 L -26 -48" {...line} strokeWidth={0.9} />
                <g data-without="roar">
                    <path d="M -42 -48.5 Q -40 -46.5 -38.5 -49 Q -37 -46.5 -35 -48.5" {...line} strokeWidth={1.2} />
                </g>
                <g data-gear="roar" style={{ display: 'none' }}>
                    <ellipse cx={-38.5} cy={-45.5} rx={5.5} ry={5.5} fill="#7a1f24" stroke={INK} strokeWidth={1.4} />
                    <path d="M -42 -50 l 1.3 2.6 l 1.3 -2.6 Z M -37.6 -50 l 1.3 2.6 l 1.3 -2.6 Z" fill="#fff" stroke={INK} strokeWidth={0.6} />
                </g>
                </g>
            </g>
        </g>
    );
}

export function ClownCar({ elRef }) {
    // A very small car, side-on and facing left, ~70 long with its wheels on y = 0. `.has-clowns`: both clowns squeezed in
    return (
        <g ref={elRef} className="circus-car" style={{ display: 'none' }}>
            <ellipse className="crew-shadow" cx={0} cy={0} rx={38} ry={3.6} fill="#000" fillOpacity={0.26} />
            <g className="circus-car-body">
                {/* The antenna and its flag */}
                <path d="M 24 -36 L 30 -60" stroke={INK} strokeWidth={1.4} strokeLinecap="round" />
                <path d="M 30 -60 L 41 -57 L 30 -53 Z" fill="#e5484d" stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
                {/* Their hair and a party hat, poking out of the roof */}
                <g className="circus-car-clowns">
                    <circle cx={-9} cy={-45} r={5.5} fill="#ff8c1a" {...ink} strokeWidth={1.6} />
                    <circle cx={-2} cy={-47} r={4.5} fill="#ff8c1a" {...ink} strokeWidth={1.6} />
                    <circle cx={11} cy={-46} r={5} fill="#2ea866" {...ink} strokeWidth={1.6} />
                    <circle cx={17} cy={-44} r={4} fill="#2ea866" {...ink} strokeWidth={1.6} />
                    <path d="M 6 -46 L 13 -64 L 18 -46 Z" fill="#ffd23f" {...ink} strokeWidth={1.6} />
                    <circle cx={13} cy={-65} r={2.8} fill="#e5484d" stroke={INK} strokeWidth={1.2} />
                </g>
                <path d="M -34 -9 Q -37 -24 -22 -27 Q -14 -45 4 -45 Q 22 -45 27 -28 Q 37 -26 35 -9 Z" fill="#ffd23f" {...ink} />
                <path d="M -35 -16 H 36" stroke="#e5484d" strokeWidth={4} />
                <path d="M -14 -28 Q -9 -40 3 -40 Q 16 -40 20 -28 Z" fill="#a9d6ec" stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
                <g className="circus-car-clowns">
                    <circle cx={-4} cy={-32.5} r={4.5} fill="#fbf7ef" stroke={INK} strokeWidth={1.2} />
                    <circle cx={10} cy={-32.5} r={4.5} fill="#fbf7ef" stroke={INK} strokeWidth={1.2} />
                    <circle cx={-7.3} cy={-34.4} r={0.75} fill={INK} /><circle cx={-4.5} cy={-34.4} r={0.75} fill={INK} />
                    <circle cx={6.7} cy={-34.4} r={0.75} fill={INK} /><circle cx={9.5} cy={-34.4} r={0.75} fill={INK} />
                    <path d="M -8 -30 Q -5.6 -28.2 -3.2 -30 M 6 -30 Q 8.4 -28.2 10.8 -30" stroke="#e5484d" strokeWidth={1.1} strokeLinecap="round" fill="none" />
                    <circle cx={-6} cy={-31.8} r={1.7} fill="#e5484d" stroke={INK} strokeWidth={0.6} />
                    <circle cx={8} cy={-31.8} r={1.7} fill="#e5484d" stroke={INK} strokeWidth={0.6} />
                </g>
                <path d="M -12 -27 H 19 V -13 H -12 Z" fill="none" stroke={INK} strokeWidth={1.2} />
                <circle cx={-34} cy={-20} r={3} fill="#fff3a0" stroke={INK} strokeWidth={1.2} />
            </g>
            <circle cx={-20} cy={-8} r={8} fill="#1d1a22" {...ink} strokeWidth={2} />
            <circle cx={-20} cy={-8} r={3} fill="#e5484d" stroke={INK} strokeWidth={1.1} />
            <circle cx={20} cy={-8} r={8} fill="#1d1a22" {...ink} strokeWidth={2} />
            <circle cx={20} cy={-8} r={3} fill="#e5484d" stroke={INK} strokeWidth={1.1} />
        </g>
    );
}

/** A bear on a unicycle, in a little red fez: ~108 tall with the wheel on (0, 0). `.is-riding`: the wheel turns */
export function Bear({ elRef }) {
    const fur = '#8b5a2b';
    return (
        <g ref={elRef} className="crew-actor circus-bear" style={{ display: 'none' }} data-look="front">
            <ellipse className="crew-shadow" cx={0} cy={0} rx={15} ry={2.8} fill="#000" fillOpacity={0.26} />
            <g className="crew-fig">
                {/* The unicycle */}
                <path d="M 0 -14 V -42" stroke={INK} strokeWidth={3} strokeLinecap="round" />
                <circle cx={0} cy={-14} r={14} fill="none" stroke={INK} strokeWidth={4} />
                <circle cx={0} cy={-14} r={11.5} fill="none" stroke="#e5484d" strokeWidth={2} />
                <g className="circus-wheel-spokes">
                    <path d="M -11 -14 H 11 M 0 -25 V -3 M -8 -22 L 8 -6 M 8 -22 L -8 -6" stroke={INK} strokeWidth={1.2} />
                </g>
                <circle cx={0} cy={-14} r={2.4} fill="#e8b93c" stroke={INK} strokeWidth={1} />
                <ellipse cx={0} cy={-44} rx={9} ry={3.5} fill="#1d1a22" stroke={INK} strokeWidth={1.4} />
                {/* Legs down to the pedals */}
                <g className="crew-leg crew-leg-l"><path d="M -7 -50 L -5 -22" stroke={INK} strokeWidth={8} strokeLinecap="round" /><path d="M -7 -50 L -5 -22" stroke={fur} strokeWidth={5.5} strokeLinecap="round" /></g>
                <g className="crew-leg crew-leg-r"><path d="M 7 -50 L 5 -22" stroke={INK} strokeWidth={8} strokeLinecap="round" /><path d="M 7 -50 L 5 -22" stroke={fur} strokeWidth={5.5} strokeLinecap="round" /></g>
                {/* Body and arms out for balance */}
                <ellipse cx={0} cy={-60} rx={15} ry={17} fill={fur} {...ink} />
                <ellipse cx={0} cy={-57} rx={9} ry={11} fill="#c08a55" />
                <path d="M -12 -68 L -27 -76 M 12 -68 L 27 -76" stroke={INK} strokeWidth={8} strokeLinecap="round" />
                <path d="M -12 -68 L -27 -76 M 12 -68 L 27 -76" stroke={fur} strokeWidth={5.5} strokeLinecap="round" />
                <path d="M -4.5 -74 L 0 -71.5 L 4.5 -74 V -69 L 0 -71.5 L -4.5 -69 Z" fill="#ffd23f" stroke={INK} strokeWidth={0.9} />
                {/* Head */}
                <circle cx={-9} cy={-96} r={4.5} fill={fur} {...ink} strokeWidth={1.6} />
                <circle cx={9} cy={-96} r={4.5} fill={fur} {...ink} strokeWidth={1.6} />
                <circle cx={0} cy={-86} r={12} fill={fur} {...ink} strokeWidth={2} />
                <g className="crew-eyes">
                    <circle cx={-4.5} cy={-89} r={1.6} fill={INK} />
                    <circle cx={4.5} cy={-89} r={1.6} fill={INK} />
                </g>
                <ellipse cx={0} cy={-82} rx={6} ry={4.5} fill="#d9b48a" stroke={INK} strokeWidth={1} />
                <ellipse cx={0} cy={-84} rx={2.2} ry={1.5} fill={INK} />
                <path d="M -2.5 -80 Q 0 -78.5 2.5 -80" stroke={INK} strokeWidth={1} fill="none" strokeLinecap="round" />
                <path d="M -5 -97 L -4 -106 H 4 L 5 -97 Z" fill="#e5484d" stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
                <path d="M 0 -106 Q 6 -106 7 -100" stroke="#ffd23f" strokeWidth={1.4} fill="none" />
            </g>
        </g>
    );
}

/** The lion tamer's hoop, striped like the rules: a ring `r` across, centred on (0, 0) */
export function Hoop({ elRef }) {
    return (
        <g ref={elRef} className="circus-hoop" style={{ display: 'none' }}>
            <circle r={24} fill="none" stroke={INK} strokeWidth={6} />
            <circle r={24} fill="none" stroke="#fff6e0" strokeWidth={3.6} />
            <circle r={24} fill="none" stroke="#e5484d" strokeWidth={3.6} strokeDasharray="6 6" />
        </g>
    );
}

/** A cream pie on its way through the air */
export function FlyingPie({ elRef }) {
    return (
        <g ref={elRef} style={{ display: 'none' }}>
            <path d="M -12 0 H 12 L 10 5 H -10 Z" fill="#c79a5b" stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
            <path d="M -11 0 Q -10 -8 0 -8 Q 10 -8 11 0 Z" fill="#fffaf0" stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
            <circle cx={0} cy={-9.5} r={2.2} fill="#d11f3a" stroke={INK} strokeWidth={0.9} />
        </g>
    );
}

// The cannon points up and to the right, this many degrees above level, pivoting on its wheel's axle
const CANNON_ANGLE = 38;
const AXLE_Y = -19;
const MUZZLE_LENGTH = 68;
const cannonRad = CANNON_ANGLE * (Math.PI / 180);
/** The mouth of the cannon, from the bottom of its wheel, and which way a shot goes (unit vector) */
export const CANNON_MUZZLE = { x: MUZZLE_LENGTH * Math.cos(cannonRad), y: AXLE_Y - MUZZLE_LENGTH * Math.sin(cannonRad) };
export const CANNON_AIM = { x: Math.cos(cannonRad), y: -Math.sin(cannonRad) };

export function Cannon({ elRef }) {
    // Its wheel's bottom on (0, 0). `.is-lit`: the fuse fizzes
    const spokes = [0, 60, 120].map((deg) => {
        const r = deg * (Math.PI / 180);
        return `M ${-16 * Math.cos(r)} ${AXLE_Y - 16 * Math.sin(r)} L ${16 * Math.cos(r)} ${AXLE_Y + 16 * Math.sin(r)}`;
    }).join(' ');
    return (
        <g ref={elRef} className="circus-cannon" style={{ display: 'none' }}>
            <g transform={`translate(0 ${AXLE_Y}) rotate(${-CANNON_ANGLE})`}>
                <path d="M -30 0 Q -38 -6 -39 -15" stroke={INK} strokeWidth={1.8} fill="none" strokeLinecap="round" />
                <g className="circus-fuse-spark">
                    <path d="M -39 -24 L -37 -18 L -31 -17 L -36 -14 L -35 -8 L -39 -12 L -44 -9 L -42 -14 L -47 -18 L -41 -18 Z" fill="#ffd23f" stroke="#ff8c1a" strokeWidth={1} strokeLinejoin="round" />
                </g>
                <path d="M -30 -12 Q -36 0 -30 12 L 62 9 V -9 Z" fill="#3b7bff" {...ink} />
                <path d="M -12 -11.4 V 11.4 M 34 -10 V 10" stroke="#ffd23f" strokeWidth={3.4} />
                <path d="M 12 -5 L 13.5 -1.5 L 17 -1.5 L 14.3 0.8 L 15.3 4.3 L 12 2.2 L 8.7 4.3 L 9.7 0.8 L 7 -1.5 L 10.5 -1.5 Z" fill="#ffd23f" stroke={INK} strokeWidth={0.8} strokeLinejoin="round" />
                <rect x={60} y={-12} width={8} height={24} rx={2} fill="#e5484d" {...ink} strokeWidth={2} />
                <ellipse cx={68} cy={0} rx={2.5} ry={9} fill={INK} />
            </g>
            <circle cx={0} cy={AXLE_Y} r={19} fill="#e5484d" {...ink} />
            <path d={spokes} stroke={INK} strokeWidth={1.8} />
            <circle cx={0} cy={AXLE_Y} r={4} fill="#e8b93c" stroke={INK} strokeWidth={1.4} />
        </g>
    );
}

/** A trapeze: its ropes and bar are drawn in screen pixels by whoever's swinging it (CircusRulesShow) */
export function Trapeze({ elRef }) {
    return (
        <g ref={elRef} className="circus-trapeze" style={{ display: 'none' }}>
            <path className="circus-ropes" fill="none" stroke="#efe3c2" strokeLinecap="round" />
            <path className="circus-bar" fill="none" stroke={INK} strokeLinecap="round" />
            <path className="circus-bar-paint" fill="none" stroke="#e5484d" strokeLinecap="round" />
        </g>
    );
}

/** Three juggling balls */
export function JugglingBalls({ elRef }) {
    return (
        <g ref={elRef} className="circus-balls">
            {['#e5484d', '#ffd23f', '#3b7bff'].map((color) => (
                <g key={color} style={{ display: 'none' }}>
                    <circle r={5.5} fill={color} stroke={INK} strokeWidth={1.6} />
                    <circle cx={-1.8} cy={-1.8} r={1.6} fill="#fff" opacity={0.75} />
                </g>
            ))}
        </g>
    );
}

/** A puff of smoke, for the cannon */
export function Smoke({ elRef }) {
    return (
        <g ref={elRef} className="circus-smoke">
            {[[0, 0, 9], [-9, 4, 7], [8, 5, 7.5], [2, -8, 7], [-6, -6, 5.5]].map(([x, y, r]) => (
                <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill="#ece8df" stroke={INK} strokeWidth={1.4} />
            ))}
        </g>
    );
}

/** The cartoon burst for bumps, bonks and bangs */
export function Pow({ elRef }) {
    return (
        <g ref={elRef} className="crew-pow">
            <path d="M 0 -13 L 3.5 -5 L 12 -7 L 6 0 L 12 7 L 3.5 5 L 0 13 L -3.5 5 L -12 7 L -6 0 L -12 -7 L -3.5 -5 Z" fill="#ffd23f" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
        </g>
    );
}

// A speech bubble `width` wide, its tail on the left (or the right, near the edge of the screen)
const bubblePath = (width, tailRight) => {
    const right = width - 10;
    const mirror = (x) => width - 20 - x;
    const tail = tailRight ? `H ${mirror(0)} L ${mirror(-2)} 20 L ${mirror(8)} 12` : 'H 8 L -2 20 L 0 12';
    return `M -4 -14 H ${right - 6} a 6 6 0 0 1 6 6 V 6 a 6 6 0 0 1 -6 6 ${tail} H -4 a 6 6 0 0 1 -6 -6 V -8 a 6 6 0 0 1 6 -6 Z`;
};

/** A speech bubble: its text is set by whoever's talking (see sayIn) */
export function Bubble({ elRef }) {
    return (
        <g ref={elRef} className="crew-bark">
            <path d={bubblePath(86, false)} fill="#fff" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
            <text x={33} y={4} textAnchor="middle" fontSize={12} fontWeight={900} fill={INK} fontFamily="system-ui, sans-serif" />
        </g>
    );
}

/**
 * Show `text` in a speech bubble whose tail points at (x, y), sized to fit, and flipped to point the other
 * way when it would run off the right of the picture (`maxX`). Resolves when it's gone again.
 */
export const sayIn = async (d, el, text, x, y, ms, scale, maxX = Infinity) => {
    const label = el.querySelector('text');
    label.textContent = text;
    const width = Math.max(48, (label.getComputedTextLength?.() || text.length * 8) + 20);
    const tailRight = x + (width - 12) * scale > maxX;
    el.querySelector('path').setAttribute('d', bubblePath(width, tailRight));
    label.setAttribute('x', width / 2 - 10);
    const tipX = tailRight ? width - 18 : -2;
    el.setAttribute('transform', `translate(${x - tipX * scale} ${y - 20 * scale}) scale(${scale})`);
    el.classList.add('is-on');
    await d.wait(ms);
    el.classList.remove('is-on');
};
