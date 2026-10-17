import React from 'react';
import { useBackgroundTheme } from './backgroundTheme.js';

/**
 * 🌌 Full-screen animated background.
 * Deep-blue gradient, slowly drifting light blobs and outlined party icons
 * (dice, martini, cards, controller, stars). Vector-only, so it is sharp on
 * any screen and weighs almost nothing. Render it once, near the top of App.
 *
 * Games can swap the floating icons and colours with a theme
 * (see backgroundTheme.js): Cast Around Bottom gets disco balls, wigs, heels and cocktails,
 * its Halloween deck goes orange with pumpkins and ghosts.
 */

const ICONS = {
    die: (
        <>
            <rect x="8" y="8" width="84" height="84" rx="18" />
            <circle cx="30" cy="30" r="6" className="gt-icon-dot" />
            <circle cx="70" cy="30" r="6" className="gt-icon-dot" />
            <circle cx="50" cy="50" r="6" className="gt-icon-dot" />
            <circle cx="30" cy="70" r="6" className="gt-icon-dot" />
            <circle cx="70" cy="70" r="6" className="gt-icon-dot" />
        </>
    ),
    martini: (
        <>
            <path d="M12 18 H88 L50 58 Z" />
            <path d="M50 58 V88" />
            <path d="M30 92 H70" />
            <path d="M62 8 L44 40" />
            <circle cx="44" cy="40" r="6" />
        </>
    ),
    card: (
        <>
            <rect x="22" y="6" width="56" height="88" rx="10" />
            <path d="M50 66 c-14 -10 -18 -17 -18 -23 a8 8 0 0 1 18 -3 a8 8 0 0 1 18 3 c0 6 -4 13 -18 23 z" />
        </>
    ),
    controller: (
        <>
            <path d="M28 30 H72 a20 20 0 0 1 20 20 v10 a14 14 0 0 1 -26 7 l-6 -9 H40 l-6 9 a14 14 0 0 1 -26 -7 v-10 a20 20 0 0 1 20 -20 z" />
            <path d="M28 42 v14 M21 49 h14" />
            <circle cx="68" cy="45" r="3.5" className="gt-icon-dot" />
            <circle cx="76" cy="53" r="3.5" className="gt-icon-dot" />
        </>
    ),
    star: <path d="M50 8 l11 26 28 3 -21 19 6 28 -24 -14 -24 14 6 -28 -21 -19 28 -3 z" />,
    xo: (
        <>
            <path d="M10 22 L42 54 M42 22 L10 54" />
            <circle cx="72" cy="66" r="18" />
        </>
    ),

    // 🍑 Cast Around Bottom
    // Douche bulb
    douche: (
        <>
            <path d="M50 34 C28 34 18 52 20 68 C22 84 36 92 50 92 C64 92 78 84 80 68 C82 52 72 34 50 34 Z" />
            <path d="M44 34 V24 H56 V34" />
            <path d="M47 24 L49 6 H51 L53 24" />
            <path d="M34 56 q4 -8 12 -10" />
        </>
    ),
    // Drag queen: big hair, lashes, a lip
    dragQueen: (
        <>
            <path d="M30 62 C14 58 10 34 24 22 C34 10 56 6 70 16 C86 26 90 48 78 62" />
            <path d="M36 46 C36 34 44 28 52 28 C62 28 68 36 68 48 C68 62 60 72 52 72 C42 72 36 60 36 46 Z" />
            <path d="M42 44 q5 -4 10 0 M56 44 q5 -4 10 0" />
            <path d="M41 42 l-3 -3 M44 40 l-2 -4 M67 42 l3 -3 M64 40 l2 -4" />
            <path d="M46 58 q6 -4 12 0 q-6 6 -12 0 z" className="gt-icon-dot" />
            <path d="M44 72 L40 92 M60 72 L64 92" />
            <circle cx="34" cy="54" r="3" className="gt-icon-dot" />
            <circle cx="70" cy="54" r="3" className="gt-icon-dot" />
        </>
    ),
    // Cocktail coupe with a cherry
    coupe: (
        <>
            <path d="M14 30 H86 C84 52 68 60 50 60 C32 60 16 52 14 30 Z" />
            <path d="M18 40 H82" />
            <path d="M50 60 V86" />
            <path d="M32 90 H68" />
            <circle cx="74" cy="22" r="7" />
            <path d="M74 15 q2 -10 10 -12" />
        </>
    ),
    // Big wig
    wig: (
        <>
            <path d="M50 10 C26 10 16 28 18 48 C14 58 14 72 22 82 C26 74 30 72 32 64 C30 56 32 44 40 36 C48 46 62 46 70 38 C72 48 70 58 68 64 C70 72 74 74 78 82 C86 72 86 58 82 48 C84 28 74 10 50 10 Z" />
            <path d="M30 26 q8 -6 14 2 q6 -8 14 -2 q8 -6 14 2" />
            <path d="M20 62 q6 4 4 12 M80 62 q-6 4 -4 12" />
        </>
    ),
    // Disco ball with a sparkle
    discoBall: (
        <>
            <path d="M50 4 V18" />
            <circle cx="50" cy="56" r="36" />
            <ellipse cx="50" cy="56" rx="16" ry="36" />
            <path d="M50 20 V92" />
            <path d="M14 56 H86" />
            <path d="M20 38 H80 M20 74 H80" />
            <path d="M84 18 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3 z" className="gt-icon-dot" />
        </>
    ),
    // Stiletto
    heel: (
        <>
            <path d="M8 86 Q8 74 24 72 Q40 70 52 56 Q62 44 74 40 Q86 38 88 46 L86 52 Q76 54 72 62 L70 64 Q56 82 40 86 Z" />
            <path d="M74 58 L78 90 H72 L70 64" />
            <path d="M50 58 Q60 62 70 50" />
        </>
    ),
    // Lipstick
    lipstick: (
        <>
            <rect x="32" y="56" width="36" height="38" rx="4" />
            <path d="M36 56 V40 H64 V56" />
            <path d="M40 40 V22 L60 12 V40" />
            <path d="M32 66 H68" />
        </>
    ),
    // Peach
    peach: (
        <>
            <path d="M50 34 C42 18 12 20 14 50 C16 74 38 86 50 76 C62 86 84 74 86 50 C88 20 58 18 50 34 Z" />
            <path d="M50 36 Q46 56 50 74" />
            <path d="M48 22 Q36 8 24 14 Q34 26 48 22 Z" />
            <path d="M52 26 Q66 12 80 18 Q68 32 52 26 Z" />
        </>
    ),
    // Hand fan, for the reveal
    fan: (
        <>
            <path d="M50 86 L12 40 C24 20 76 20 88 40 Z" />
            <path d="M50 86 L26 30 M50 86 L42 25 M50 86 L58 25 M50 86 L74 30" />
            <circle cx="50" cy="86" r="4" className="gt-icon-dot" />
        </>
    ),

    // 📺 Shared by the cast games
    castScreen: (
        <>
            <rect x="8" y="16" width="84" height="58" rx="8" />
            <path d="M50 74 V88 M34 88 H66" />
            <circle cx="22" cy="60" r="3.5" className="gt-icon-dot" />
            <path d="M20 47 a15 15 0 0 1 15 15" />
            <path d="M20 34 a28 28 0 0 1 28 28" />
        </>
    ),
    phone: (
        <>
            <rect x="28" y="6" width="44" height="88" rx="10" />
            <path d="M44 82 H56" />
            <rect x="38" y="24" width="24" height="34" rx="5" />
        </>
    ),
    bubble: (
        <>
            <path d="M14 18 H86 a8 8 0 0 1 8 8 V58 a8 8 0 0 1 -8 8 H48 L28 84 V66 H14 a8 8 0 0 1 -8 -8 V26 a8 8 0 0 1 8 -8 z" />
            <circle cx="32" cy="42" r="4" className="gt-icon-dot" />
            <circle cx="50" cy="42" r="4" className="gt-icon-dot" />
            <circle cx="68" cy="42" r="4" className="gt-icon-dot" />
        </>
    ),

    // ❔ Trivia
    question: (
        <>
            <path d="M32 36 a18 18 0 1 1 27 15.5 q-9 5.5 -9 16" />
            <circle cx="50" cy="84" r="5" className="gt-icon-dot" />
        </>
    ),
    bulb: (
        <>
            <path d="M50 8 a27 27 0 0 0 -17 48 q5 5 5 12 h24 q0 -7 5 -12 a27 27 0 0 0 -17 -48 z" />
            <path d="M40 78 H60 M43 88 H57" />
        </>
    ),

    // 📝 The Gay Agenda
    pencil: (
        <>
            <path d="M22 78 L18 92 L32 88 L86 34 L76 24 Z" />
            <path d="M68 32 L78 42" />
        </>
    ),
    checklist: (
        <>
            <rect x="18" y="8" width="64" height="84" rx="10" />
            <path d="M32 30 H68 M32 50 H68 M32 70 H56" />
            <path d="M26 50 H74" className="gt-icon-dot" />
        </>
    ),

    // 🐾 Animals
    paw: (
        <>
            <ellipse cx="24" cy="46" rx="9" ry="12" transform="rotate(-18 24 46)" />
            <ellipse cx="41" cy="27" rx="9" ry="12" transform="rotate(-6 41 27)" />
            <ellipse cx="60" cy="27" rx="9" ry="12" transform="rotate(6 60 27)" />
            <ellipse cx="77" cy="46" rx="9" ry="12" transform="rotate(18 77 46)" />
            <path d="M50 48 c-14 0 -25 13 -25 25 c0 9 7 14 14 14 c5 0 7 -3 11 -3 c4 0 6 3 11 3 c7 0 14 -5 14 -14 c0 -12 -11 -25 -25 -25 z" />
        </>
    ),
    fish: (
        <>
            <path d="M8 50 q28 -30 58 0 q-30 30 -58 0 z" />
            <path d="M66 50 L92 30 V70 Z" />
            <circle cx="28" cy="45" r="4" className="gt-icon-dot" />
        </>
    ),
    leaf: (
        <>
            <path d="M18 84 q-4 -56 64 -66 q-4 64 -64 66 z" />
            <path d="M18 84 L60 42" />
        </>
    ),

    // 🎃 Halloween
    pumpkin: (
        <>
            <path d="M46 26 q1 -13 12 -16 l4 6 q-7 3 -7 10" />
            <ellipse cx="32" cy="58" rx="22" ry="28" />
            <ellipse cx="68" cy="58" rx="22" ry="28" />
            <ellipse cx="50" cy="58" rx="19" ry="31" />
            <path d="M30 52 l9 -11 l6 12 z" className="gt-icon-dot" />
            <path d="M70 52 l-9 -11 l-6 12 z" className="gt-icon-dot" />
            <path d="M29 66 l7 4 l5 -5 l9 6 l9 -6 l5 5 l7 -4 q-5 15 -21 15 q-16 0 -21 -15 z" className="gt-icon-dot" />
        </>
    ),
    ghost: (
        <>
            <path d="M22 88 V44 a28 28 0 0 1 56 0 V88 l-9.33 -10 l-9.33 10 l-9.34 -10 l-9.33 10 l-9.33 -10 z" />
            <ellipse cx="40" cy="44" rx="4.5" ry="6.5" className="gt-icon-dot" />
            <ellipse cx="60" cy="44" rx="4.5" ry="6.5" className="gt-icon-dot" />
            <ellipse cx="50" cy="61" rx="5" ry="7" />
        </>
    ),
    bat: (
        <path d="M50 40 L45 29 L42 40 Q26 28 6 36 Q19 43 20 60 Q28 51 36 59 Q42 53 46 63 L50 72 L54 63 Q58 53 64 59 Q72 51 80 60 Q81 43 94 36 Q74 28 58 40 L55 29 Z" />
    ),
    moon: <path d="M60 10 a40 40 0 1 0 30 58 a32 32 0 1 1 -30 -58 z" />,
    candy: (
        <>
            <circle cx="50" cy="50" r="17" />
            <path d="M34 44 L14 34 V66 L34 56" />
            <path d="M66 44 L86 34 V66 L66 56" />
            <path d="M41 46 q9 -6 14 3 q-2 9 -11 6" />
        </>
    ),
};

// Placement of each floating icon. dur/delay in seconds; rot = base tilt.
const FLOATERS = [
    { icon: 'martini',    top: '14%', left: '4%',  size: 170, dur: 38, delay: 0,   rot: -14 },
    { icon: 'die',        top: '62%', left: '78%', size: 190, dur: 44, delay: -8,  rot: 18 },
    { icon: 'card',       top: '70%', left: '6%',  size: 120, dur: 36, delay: -14, rot: 12 },
    { icon: 'controller', top: '10%', left: '80%', size: 150, dur: 48, delay: -20, rot: -8 },
    { icon: 'star',       top: '42%', left: '90%', size: 60,  dur: 30, delay: -5,  rot: 0 },
    { icon: 'xo',         top: '40%', left: '-1%', size: 110, dur: 42, delay: -26, rot: 6 },
    { icon: 'die',        top: '86%', left: '44%', size: 90,  dur: 40, delay: -12, rot: -22 },
    { icon: 'star',       top: '6%',  left: '42%', size: 44,  dur: 28, delay: -18, rot: 10 },
];

// Cast Around Bottom (theme key is still 'couchcast' inside the code)
const COUCHCAST_FLOATERS = [
    { icon: 'discoBall', top: '10%', left: '3%',  size: 170, dur: 38, delay: 0,   rot: -8 },
    { icon: 'dragQueen', top: '58%', left: '78%', size: 190, dur: 44, delay: -8,  rot: 8 },
    { icon: 'coupe',     top: '68%', left: '5%',  size: 130, dur: 36, delay: -14, rot: 10 },
    { icon: 'wig',       top: '8%',  left: '82%', size: 140, dur: 48, delay: -20, rot: -12 },
    { icon: 'douche',    top: '40%', left: '91%', size: 80,  dur: 30, delay: -5,  rot: 14 },
    { icon: 'heel',      top: '36%', left: '-1%', size: 120, dur: 42, delay: -26, rot: -6 },
    { icon: 'peach',     top: '84%', left: '44%', size: 100, dur: 40, delay: -12, rot: -14 },
    { icon: 'lipstick',  top: '4%',  left: '44%', size: 70,  dur: 34, delay: -18, rot: 18 },
    { icon: 'fan',       top: '86%', left: '84%', size: 80,  dur: 39, delay: -22, rot: -18 },
];

const HALLOWEEN_FLOATERS = [
    { icon: 'pumpkin', top: '12%', left: '3%',  size: 180, dur: 38, delay: 0,   rot: -10 },
    { icon: 'ghost',   top: '58%', left: '79%', size: 190, dur: 44, delay: -8,  rot: 10 },
    { icon: 'ghost',   top: '66%', left: '5%',  size: 130, dur: 36, delay: -14, rot: -8 },
    { icon: 'bat',     top: '8%',  left: '80%', size: 150, dur: 48, delay: -20, rot: -8 },
    { icon: 'candy',   top: '42%', left: '90%', size: 80,  dur: 30, delay: -5,  rot: 30 },
    { icon: 'moon',    top: '38%', left: '-1%', size: 110, dur: 42, delay: -26, rot: 6 },
    { icon: 'pumpkin', top: '84%', left: '44%', size: 100, dur: 40, delay: -12, rot: 14 },
    { icon: 'bat',     top: '4%',  left: '42%', size: 80,  dur: 34, delay: -18, rot: 10 },
];

const TRIVIA_FLOATERS = [
    { icon: 'question',   top: '12%', left: '4%',  size: 170, dur: 38, delay: 0,   rot: -12 },
    { icon: 'castScreen', top: '60%', left: '78%', size: 190, dur: 44, delay: -8,  rot: 12 },
    { icon: 'bulb',       top: '66%', left: '5%',  size: 130, dur: 36, delay: -14, rot: 10 },
    { icon: 'phone',      top: '8%',  left: '82%', size: 130, dur: 48, delay: -20, rot: -14 },
    { icon: 'star',       top: '42%', left: '91%', size: 60,  dur: 30, delay: -5,  rot: 0 },
    { icon: 'bubble',     top: '38%', left: '-1%', size: 110, dur: 42, delay: -26, rot: 6 },
    { icon: 'question',   top: '84%', left: '44%', size: 90,  dur: 40, delay: -12, rot: 16 },
    { icon: 'bulb',       top: '4%',  left: '44%', size: 70,  dur: 34, delay: -18, rot: -10 },
];

const ANIMALS_FLOATERS = [
    { icon: 'paw',  top: '12%', left: '4%',  size: 170, dur: 38, delay: 0,   rot: -14 },
    { icon: 'fish', top: '60%', left: '78%', size: 190, dur: 44, delay: -8,  rot: 8 },
    { icon: 'leaf', top: '66%', left: '5%',  size: 130, dur: 36, delay: -14, rot: 10 },
    { icon: 'paw',  top: '8%',  left: '82%', size: 130, dur: 48, delay: -20, rot: 20 },
    { icon: 'star', top: '42%', left: '91%', size: 60,  dur: 30, delay: -5,  rot: 0 },
    { icon: 'fish', top: '38%', left: '-1%', size: 110, dur: 42, delay: -26, rot: -6 },
    { icon: 'leaf', top: '84%', left: '44%', size: 100, dur: 40, delay: -12, rot: -16 },
    { icon: 'paw',  top: '4%',  left: '44%', size: 70,  dur: 34, delay: -18, rot: 10 },
];

const LISTS_FLOATERS = [
    { icon: 'checklist',  top: '12%', left: '4%',  size: 170, dur: 38, delay: 0,   rot: -12 },
    { icon: 'castScreen', top: '60%', left: '78%', size: 190, dur: 44, delay: -8,  rot: 12 },
    { icon: 'pencil',     top: '66%', left: '5%',  size: 130, dur: 36, delay: -14, rot: 10 },
    { icon: 'phone',      top: '8%',  left: '82%', size: 130, dur: 48, delay: -20, rot: -14 },
    { icon: 'star',       top: '42%', left: '91%', size: 60,  dur: 30, delay: -5,  rot: 0 },
    { icon: 'checklist',  top: '38%', left: '-1%', size: 110, dur: 42, delay: -26, rot: 6 },
    { icon: 'pencil',     top: '84%', left: '44%', size: 90,  dur: 40, delay: -12, rot: 16 },
    { icon: 'bubble',     top: '4%',  left: '44%', size: 70,  dur: 34, delay: -18, rot: -10 },
];

// Each theme = which icons float around. Colours live in cards.css (.gt-bg.theme-*).
const THEMES = {
    home: FLOATERS,
    couchcast: COUCHCAST_FLOATERS,
    halloween: HALLOWEEN_FLOATERS,
    trivia: TRIVIA_FLOATERS,
    animals: ANIMALS_FLOATERS,
    lists: LISTS_FLOATERS,
};

export default function AnimatedBackground() {
    const { theme, cover } = useBackgroundTheme();
    const floaters = THEMES[theme] || THEMES.home;

    return (
        <div className={`gt-bg theme-${theme} ${cover ? 'gt-bg-cover' : ''}`} aria-hidden="true">
            <div className="gt-blob b1" />
            <div className="gt-blob b2" />
            <div className="gt-blob b3" />

            {floaters.map((f, i) => (
                <div
                    key={i}
                    className="gt-floater"
                    style={{
                        top: f.top,
                        left: f.left,
                        width: f.size,
                        height: f.size,
                        '--dur': `${f.dur}s`,
                        '--delay': `${f.delay}s`,
                        '--rot': `${f.rot}deg`,
                    }}
                >
                    <svg viewBox="0 0 100 100" className="gt-floater-svg">
                        {ICONS[f.icon]}
                    </svg>
                </div>
            ))}

            <div className="gt-vignette" />
        </div>
    );
}
