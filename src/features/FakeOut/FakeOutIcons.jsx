import React from 'react';
import { LineIcon } from '../Menu/LineIcons.jsx';

/** 🎭 Fake Out's outline icons, in the game tiles' line style (they take the text colour around them) */

/** A pencil: writing a fake */
export const PencilIcon = (props) => (
    <LineIcon {...props}>
        <path d="M5 19 L6 15 L16 5 L19 8 L9 18 Z M14 7 L17 10 M5 19 L9 18" />
    </LineIcon>
);
/** A magnifying glass: finding the truth */
export const SearchIcon = (props) => (
    <LineIcon {...props}>
        <circle cx="10.5" cy="10.5" r="6" />
        <path d="M15 15 L20 20" />
    </LineIcon>
);
/** Glasses, a big nose and a moustache: the disguise */
export const MaskIcon = (props) => (
    <LineIcon {...props}>
        <circle cx="7.5" cy="9" r="3" />
        <circle cx="16.5" cy="9" r="3" />
        <path d="M10.5 9 H13.5 M4.5 8.5 L3 7.5 M19.5 8.5 L21 7.5" />
        <path d="M12 10.5 Q10.6 13.5 12 15 Q13.4 13.5 12 10.5" />
        <path d="M6.5 17.5 Q9 15 12 16.5 Q15 15 17.5 17.5 Q15 18.6 12 17.6 Q9 18.6 6.5 17.5 Z" />
    </LineIcon>
);
export const CheckIcon = (props) => (
    <LineIcon {...props}>
        <path d="M4.5 12.5 L9.5 17.5 L19.5 6.5" />
    </LineIcon>
);
export const SendIcon = (props) => (
    <LineIcon {...props}>
        <path d="M4 12 L20 4 L14 20 L11 13 Z M11 13 L20 4" />
    </LineIcon>
);
export const SkipIcon = (props) => (
    <LineIcon {...props}>
        <path d="M5 5 L14 12 L5 19 Z M18 5 V19" />
    </LineIcon>
);
export const TrophyIcon = (props) => (
    <LineIcon {...props}>
        <path d="M7 4 H17 V9 a5 5 0 0 1 -10 0 Z M7 6 H4 a3 3 0 0 0 3 4.5 M17 6 H20 a3 3 0 0 1 -3 4.5 M12 14 V18 M8.5 20 H15.5" />
    </LineIcon>
);

/** A face laughing, eyes screwed shut: the funniest fake */
export const LaughIcon = (props) => (
    <LineIcon {...props}>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M7.5 9.5 L9.5 10.5 L7.5 11.5 M16.5 9.5 L14.5 10.5 L16.5 11.5" />
        <path d="M7.5 13.5 H16.5 Q16 17.5 12 17.5 Q8 17.5 7.5 13.5 Z" />
    </LineIcon>
);

export const RULE_ICONS = { pencil: PencilIcon, search: SearchIcon, mask: MaskIcon, check: CheckIcon, laugh: LaughIcon, trophy: TrophyIcon };
