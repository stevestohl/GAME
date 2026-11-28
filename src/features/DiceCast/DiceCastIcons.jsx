import React from 'react';

// The pause, play, Play Again and home icons are the site's shared ones
export { PauseIcon, PlayIcon, AgainIcon, HomeIcon } from '../Menu/LineIcons.jsx';

/**
 * 🎲 Dice Cast's outline icons, in the game tiles' line style: they take the text colour around them.
 * Buttons use these instead of emoji.
 */
const Svg = ({ children, className = '', viewBox = '0 0 24 24', label }) => (
    <svg viewBox={viewBox} className={`dc-icon ${className}`} aria-hidden={label ? undefined : 'true'} role={label ? 'img' : undefined} aria-label={label}>
        {children}
    </svg>
);

/** Two dice, one tipped over: Roll */
export const RollIcon = (props) => (
    <Svg {...props}>
        <rect x="2.5" y="8.5" width="10" height="10" rx="2.2" />
        <rect x="11.5" y="3.5" width="10" height="10" rx="2.2" transform="rotate(14 16.5 8.5)" />
        <circle cx="5.6" cy="11.6" r="0.9" className="dc-icon-dot" />
        <circle cx="9.4" cy="15.4" r="0.9" className="dc-icon-dot" />
        <circle cx="16.5" cy="8.5" r="0.9" className="dc-icon-dot" />
    </Svg>
);
/** A hand over a die: Hold */
export const HoldIcon = (props) => (
    <Svg {...props}>
        <rect x="5" y="10" width="11" height="11" rx="2.4" />
        <circle cx="10.5" cy="15.5" r="1" className="dc-icon-dot" />
        <path d="M8 7 V3.5 M12 6 V2.5 M16 7 V3.5 M19 9.5 l1.5 -2" />
    </Svg>
);
/** A scorecard with a tick */
export const CardIcon = (props) => (
    <Svg {...props}>
        <rect x="4.5" y="2.5" width="15" height="19" rx="2.5" />
        <path d="M8 8 H16 M8 12 H16 M8 16 l2 2 4 -4.5" />
    </Svg>
);
export const StarIcon = (props) => (
    <Svg {...props}>
        <path d="M12 3 l2.7 5.6 6.1 0.8 -4.5 4.2 1.1 6 -5.4 -2.9 -5.4 2.9 1.1 -6 -4.5 -4.2 6.1 -0.8 z" />
    </Svg>
);
export const SkipIcon = (props) => (
    <Svg {...props}>
        <path d="M5 5 L14 12 L5 19 Z M18 5 V19" />
    </Svg>
);
export const TrophyIcon = (props) => (
    <Svg {...props}>
        <path d="M7 3.5 H17 V9 a5 5 0 0 1 -10 0 Z M7 5.5 H4 q0 5 4 5.5 M17 5.5 H20 q0 5 -4 5.5 M12 14 V17.5 M8 20.5 H16 L15 17.5 H9 Z" />
    </Svg>
);

export const RULE_ICONS = { roll: RollIcon, hold: HoldIcon, card: CardIcon, star: StarIcon };

// ---------- Each box's little picture on the card ----------
// Number boxes show their die face; the combinations get a line drawing.
const PIPS = {
    1: [[12, 12]],
    2: [[8, 8], [16, 16]],
    3: [[7.5, 7.5], [12, 12], [16.5, 16.5]],
    4: [[8, 8], [16, 8], [8, 16], [16, 16]],
    5: [[7.5, 7.5], [16.5, 7.5], [12, 12], [7.5, 16.5], [16.5, 16.5]],
    6: [[8, 7], [16, 7], [8, 12], [16, 12], [8, 17], [16, 17]],
};
export const FaceIcon = ({ face, ...props }) => (
    <Svg {...props}>
        <rect x="3" y="3" width="18" height="18" rx="4" />
        {PIPS[face].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.7" className="dc-icon-dot" />)}
    </Svg>
);
const stack = (n) => Array.from({ length: n }, (_, i) => <rect key={i} x={3 + i * 3} y={11 - i * 3} width="10" height="10" rx="2" />);
const BOX_ICONS = {
    threeKind: (props) => <Svg {...props}>{stack(3)}</Svg>,
    fourKind: (props) => <Svg {...props}>{stack(4).map((r, i) => React.cloneElement(r, { x: 2 + i * 2.6, y: 12 - i * 2.6, width: 9.5, height: 9.5 }))}</Svg>,
    fullHouse: (props) => <Svg {...props}><path d="M3.5 11.5 L12 4 L20.5 11.5 M6 10 V20 H18 V10" /><path d="M10 20 V15 H14 V20" /></Svg>,
    smallRun: (props) => <Svg {...props}><path d="M3 20 H7 V15.5 H11 V11 H15 V6.5 H19" /></Svg>,
    bigRun: (props) => <Svg {...props}><path d="M2.5 21 H6 V17.5 H9.5 V14 H13 V10.5 H16.5 V7 H20 V3.5" /></Svg>,
    fullCast: (props) => <StarIcon {...props} />,
    chance: (props) => <Svg {...props}><path d="M8.5 8.5 a3.5 3.5 0 1 1 5.5 2.9 q-2 1.3 -2 3.4" /><circle cx="12" cy="18.5" r="1.2" className="dc-icon-dot" /></Svg>,
};
export function BoxIcon({ box, ...props }) {
    const face = { ones: 1, twos: 2, threes: 3, fours: 4, fives: 5, sixes: 6 }[box];
    if (face) return <FaceIcon face={face} {...props} />;
    const Icon = BOX_ICONS[box];
    return Icon ? <Icon {...props} /> : null;
}
