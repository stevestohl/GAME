import React from 'react';
import { LineIcon, ClockIcon } from '../Menu/LineIcons.jsx';

/** 🎤 Hot Mic's outline icons, in the game tiles' line style (they take the text colour around them) */

/** A handheld mic */
export const MicIcon = (props) => (
    <LineIcon {...props}>
        <rect x="8.5" y="2.5" width="7" height="11" rx="3.5" />
        <path d="M8.5 7.5 H15.5 M8.5 10 H15.5" />
        <path d="M5.5 11 a6.5 6.5 0 0 0 13 0 M12 17.5 V21.5 M8.5 21.5 H15.5" />
    </LineIcon>
);
/** Two arrows: passing it on */
export const PassIcon = (props) => (
    <LineIcon {...props}>
        <path d="M4 8 H18 M14 4 L18 8 L14 12 M20 16 H6 M10 12 L6 16 L10 20" />
    </LineIcon>
);
/** A speaker blaring: the mic goes live */
export const BuzzIcon = (props) => (
    <LineIcon {...props}>
        <path d="M4 9.5 H7.5 L12.5 5.5 V18.5 L7.5 14.5 H4 Z" />
        <path d="M16 9 a4 4 0 0 1 0 6 M18.5 6.5 a7.5 7.5 0 0 1 0 11" />
    </LineIcon>
);
export const SkipIcon = (props) => (
    <LineIcon {...props}>
        <path d="M5 5 L14 12 L5 19 Z M18 5 V19" />
    </LineIcon>
);
export const CheckIcon = (props) => (
    <LineIcon {...props}>
        <path d="M4.5 12.5 L9.5 17.5 L19.5 6.5" />
    </LineIcon>
);
export const TrophyIcon = (props) => (
    <LineIcon {...props}>
        <path d="M7 3.5 H17 V9 a5 5 0 0 1 -10 0 Z M7 5.5 H4 q0 5 4 5.5 M17 5.5 H20 q0 5 -4 5.5 M12 14 V17.5 M8 20.5 H16 L15 17.5 H9 Z" />
    </LineIcon>
);

export const RULE_ICONS = { mic: MicIcon, pass: PassIcon, tick: ClockIcon, buzz: BuzzIcon };
