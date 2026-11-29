import React from 'react';

/**
 * ✏️ Small outline icons for buttons, in the game tiles' line style (round ends, no fill). They take the text colour
 * around them and are 1.2em square, so they size with the button's text. Buttons use these instead of emoji.
 * Styles: .gt-line-icon in cards.css.
 */
export const LineIcon = ({ children, className = '', label }) => (
    <svg viewBox="0 0 24 24" className={`gt-line-icon ${className}`} aria-hidden={label ? undefined : 'true'} role={label ? 'img' : undefined} aria-label={label}>
        {children}
    </svg>
);

/** ⏱️ The Game-Temple clock: a stopwatch, for every countdown (instead of the clock emoji) */
export const ClockIcon = (props) => (
    <LineIcon {...props}>
        <circle cx="12" cy="13.5" r="7.5" />
        <path d="M12 13.5 V9.2 M12 13.5 L15 15.3" />
        <path d="M10 2.75 H14 M12 2.75 V6" />
        <path d="M18.4 6.9 L19.8 5.5" />
    </LineIcon>
);

export const PauseIcon = (props) => (
    <LineIcon {...props}>
        <path d="M9 5 V19 M15 5 V19" />
    </LineIcon>
);

export const PlayIcon = (props) => (
    <LineIcon {...props}>
        <path d="M8 5 L19 12 L8 19 Z" />
    </LineIcon>
);

/** A pair of music notes; `off` crosses them out (music muted) */
export const MusicIcon = ({ off = false, ...props }) => (
    <LineIcon {...props}>
        <path d="M9 18 V5.5 L19 3.5 V16" />
        <circle cx="6.5" cy="18" r="2.5" />
        <circle cx="16.5" cy="16" r="2.5" />
        {off && <path d="M3.5 3.5 L20.5 20.5" />}
    </LineIcon>
);

/** Two arrows chasing each other: Play Again */
export const AgainIcon = (props) => (
    <LineIcon {...props}>
        <path d="M19.5 9 a8 8 0 0 0 -14.5 -1.5 M4.5 15 a8 8 0 0 0 14.5 1.5" />
        <path d="M5 3.5 V7.5 H9 M19 20.5 V16.5 H15" />
    </LineIcon>
);

export const HomeIcon = (props) => (
    <LineIcon {...props}>
        <path d="M3.5 11 L12 4 L20.5 11 M6 9.5 V20 H18 V9.5 M10 20 V14.5 H14 V20" />
    </LineIcon>
);
