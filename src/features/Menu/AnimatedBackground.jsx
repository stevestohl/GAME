import React from 'react';
import { useBackgroundTheme } from './backgroundTheme.js';
import RetroBackdrop from './RetroBackdrop.jsx';
import GardenBackdrop from './GardenBackdrop.jsx';
import '../../styles/springdeck.css';   // 🌷 the Full Bloom deck's colours (its background, lobby and crew)
import SnackBackdrop from './SnackBackdrop.jsx';
import '../../styles/snackdeck.css';    // 🍔 the Snack Attack deck's (its drive-thru background, lobby and crew)

/**
 * 🌌 Full-screen animated background.
 * Deep-blue gradient, slowly drifting light blobs and outlined party icons
 * (dice, a trophy, cards, controller, stars). Vector-only, so it is sharp on
 * any screen and weighs almost nothing. Render it once, near the top of App.
 *
 * Games can swap the floating icons and colours with a theme
 * (see backgroundTheme.js): Couch Cast gets couches, gavels and cast screens,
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
    trophy: (
        <>
            <path d="M30 12 H70 V36 a20 20 0 0 1 -40 0 Z" />
            <path d="M30 20 H19 q-7 0 -7 8 q0 16 22 20" />
            <path d="M70 20 H81 q7 0 7 8 q0 16 -22 20" />
            <path d="M50 56 V70" />
            <path d="M40 70 H60 L64 80 H36 Z" />
            <rect x="30" y="80" width="40" height="10" rx="3" />
            <path d="M50 22 l3.5 7 7.5 1 -5.5 5 1.5 7.5 -7 -4 -7 4 1.5 -7.5 -5.5 -5 7.5 -1 z" className="gt-icon-dot" />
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

    // 🎤 Hot Mic: a handheld mic, and sound waves
    mic: (
        <>
            <rect x="35" y="8" width="30" height="46" rx="15" />
            <path d="M35 26 H65 M35 38 H65" />
            <path d="M24 46 a26 26 0 0 0 52 0 M50 72 V90 M36 90 H64" />
        </>
    ),
    soundwaves: (
        <>
            <path d="M20 50 H28 M36 34 V66 M48 22 V78 M60 38 V62 M72 28 V72 M84 44 V56" />
        </>
    ),

    // 🎲 Dice Cast: dice showing other numbers, and a scorecard
    dieTwo: (
        <>
            <rect x="8" y="8" width="84" height="84" rx="18" />
            <circle cx="30" cy="30" r="6" className="gt-icon-dot" />
            <circle cx="70" cy="70" r="6" className="gt-icon-dot" />
        </>
    ),
    dieThree: (
        <>
            <rect x="8" y="8" width="84" height="84" rx="18" />
            <circle cx="30" cy="30" r="6" className="gt-icon-dot" />
            <circle cx="50" cy="50" r="6" className="gt-icon-dot" />
            <circle cx="70" cy="70" r="6" className="gt-icon-dot" />
        </>
    ),
    dieSix: (
        <>
            <rect x="8" y="8" width="84" height="84" rx="18" />
            <circle cx="32" cy="30" r="6" className="gt-icon-dot" />
            <circle cx="68" cy="30" r="6" className="gt-icon-dot" />
            <circle cx="32" cy="50" r="6" className="gt-icon-dot" />
            <circle cx="68" cy="50" r="6" className="gt-icon-dot" />
            <circle cx="32" cy="70" r="6" className="gt-icon-dot" />
            <circle cx="68" cy="70" r="6" className="gt-icon-dot" />
        </>
    ),
    scorecard: (
        <>
            <rect x="20" y="8" width="60" height="84" rx="8" />
            <path d="M32 26 H68 M32 42 H68 M32 58 H56 M32 74 l6 6 12 -14" />
        </>
    ),

    // 🛋️ Couch Cast
    couch: (
        <>
            <path d="M22 52 V36 a10 10 0 0 1 10 -10 H68 a10 10 0 0 1 10 10 V52" />
            <path d="M10 56 a8 8 0 0 1 16 0 V64 H74 V56 a8 8 0 0 1 16 0 V78 H10 Z" />
            <path d="M50 28 V64" />
            <path d="M20 78 V86 M80 78 V86" />
        </>
    ),
    gavel: (
        <>
            <g transform="rotate(-40 46 46)">
                <rect x="24" y="16" width="44" height="24" rx="6" />
                <rect x="42" y="40" width="8" height="46" rx="4" />
            </g>
            <rect x="54" y="80" width="38" height="10" rx="4" />
        </>
    ),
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

    // 🎭 Fake Out: round glasses, a big nose and a moustache
    disguise: (
        <>
            <circle cx="32" cy="38" r="13" />
            <circle cx="68" cy="38" r="13" />
            <path d="M45 38 H55 M19 36 L8 30 M81 36 L92 30" />
            <path d="M50 46 Q42 62 50 68 Q58 62 50 46" />
            <path d="M26 78 Q38 68 50 74 Q62 68 74 78 Q62 84 50 79 Q38 84 26 78 Z" />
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

    // 📝 Lists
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

    // 🎄 Holiday
    pineTree: (
        <>
            <path d="M50 8 L72 40 H60 L80 66 H62 L86 90 H14 L38 66 H20 L40 40 H28 Z" />
            <circle cx="46" cy="38" r="3.5" className="gt-icon-dot" />
            <circle cx="58" cy="58" r="3.5" className="gt-icon-dot" />
            <circle cx="38" cy="72" r="3.5" className="gt-icon-dot" />
        </>
    ),
    gift: (
        <>
            <rect x="16" y="40" width="68" height="48" rx="4" />
            <rect x="10" y="28" width="80" height="16" rx="4" />
            <path d="M50 28 V88" />
            <path d="M50 28 Q30 4 22 16 Q18 28 50 28 Q82 28 78 16 Q70 4 50 28 Z" />
        </>
    ),
    snowflake: (
        <path d="M50 8 V92 M14 29 L86 71 M14 71 L86 29 M50 22 L40 12 M50 22 L60 12 M50 78 L40 88 M50 78 L60 88 M24 34 L11 38 M24 34 L20 21 M76 66 L89 62 M76 66 L80 79 M24 66 L11 62 M24 66 L20 79 M76 34 L89 38 M76 34 L80 21" />
    ),

    // 🎪 The circus
    bearUnicycle: (
        <>
            <circle cx="50" cy="20" r="11" />
            <circle cx="41" cy="11" r="4" /><circle cx="59" cy="11" r="4" />
            <circle cx="50" cy="23" r="2.5" className="gt-icon-dot" />
            <ellipse cx="50" cy="45" rx="13" ry="15" />
            <path d="M38 38 L24 30 M62 38 L76 30" />
            <path d="M44 58 L46 70 M56 58 L54 70" />
            <path d="M50 60 V72" />
            <circle cx="50" cy="82" r="13" />
            <path d="M50 82 L50 69 M37 82 H63" />
        </>
    ),
    clownFace: (
        <>
            <circle cx="50" cy="54" r="26" />
            <circle cx="22" cy="44" r="9" /><circle cx="78" cy="44" r="9" />
            <path d="M36 30 L50 6 L64 30" />
            <circle cx="50" cy="6" r="3" className="gt-icon-dot" />
            <circle cx="40" cy="48" r="3" className="gt-icon-dot" /><circle cx="60" cy="48" r="3" className="gt-icon-dot" />
            <circle cx="50" cy="58" r="6" className="gt-icon-dot" />
            <path d="M36 66 Q50 80 64 66" />
        </>
    ),
    bigTop: (
        <>
            <path d="M10 88 L18 42 L50 14 L82 42 L90 88 Z" />
            <path d="M18 42 Q26 51 34 42 Q42 51 50 42 Q58 51 66 42 Q74 51 82 42" />
            <path d="M34 47 L30 88 M66 47 L70 88" />
            <path d="M41 88 L50 64 L59 88" />
            <path d="M50 14 V3 L63 7 L50 11" className="gt-icon-dot" />
        </>
    ),
    balloon: (
        <>
            <ellipse cx="50" cy="38" rx="24" ry="29" />
            <path d="M45 67 L50 72 L55 67 Z" className="gt-icon-dot" />
            <path d="M50 72 Q42 81 50 88 Q57 94 51 99" />
            <path d="M37 27 Q39 19 46 17" />
        </>
    ),
    ticket: (
        <>
            <path d="M10 30 H90 V44 a6 6 0 0 0 0 12 V70 H10 V56 a6 6 0 0 0 0 -12 Z" />
            <path d="M30 34 V66" strokeDasharray="4 6" />
            <path d="M60 39 L63.5 46 L71 47 L65.5 52 L67 60 L60 56 L53 60 L54.5 52 L49 47 L56.5 46 Z" className="gt-icon-dot" />
        </>
    ),
    popcorn: (
        <>
            <path d="M27 48 L33 93 H67 L73 48 Z" />
            <path d="M43 48 L45 93 M57 48 L55 93" />
            <circle cx="33" cy="43" r="8" />
            <circle cx="47" cy="36" r="9" />
            <circle cx="62" cy="38" r="8" />
            <circle cx="71" cy="46" r="6" />
            <circle cx="53" cy="24" r="7" />
        </>
    ),
    juggling: (
        <>
            <circle cx="26" cy="70" r="12" />
            <circle cx="50" cy="26" r="12" className="gt-icon-dot" />
            <circle cx="74" cy="70" r="12" />
            <path d="M24 52 Q28 30 36 22 M76 52 Q72 30 64 22" strokeDasharray="3 7" />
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
    { icon: 'trophy',     top: '14%', left: '4%',  size: 170, dur: 38, delay: 0,   rot: -14 },
    { icon: 'die',        top: '62%', left: '78%', size: 190, dur: 44, delay: -8,  rot: 18 },
    { icon: 'card',       top: '70%', left: '6%',  size: 120, dur: 36, delay: -14, rot: 12 },
    { icon: 'controller', top: '10%', left: '80%', size: 150, dur: 48, delay: -20, rot: -8 },
    { icon: 'star',       top: '42%', left: '90%', size: 60,  dur: 30, delay: -5,  rot: 0 },
    { icon: 'xo',         top: '40%', left: '-1%', size: 110, dur: 42, delay: -26, rot: 6 },
    { icon: 'die',        top: '86%', left: '44%', size: 90,  dur: 40, delay: -12, rot: -22 },
    { icon: 'star',       top: '6%',  left: '42%', size: 44,  dur: 28, delay: -18, rot: 10 },
];

const COUCHCAST_FLOATERS = [
    { icon: 'couch',      top: '12%', left: '3%',  size: 180, dur: 38, delay: 0,   rot: -10 },
    { icon: 'castScreen', top: '60%', left: '78%', size: 190, dur: 44, delay: -8,  rot: 12 },
    { icon: 'gavel',      top: '68%', left: '5%',  size: 130, dur: 36, delay: -14, rot: 8 },
    { icon: 'phone',      top: '8%',  left: '82%', size: 130, dur: 48, delay: -20, rot: -14 },
    { icon: 'star',       top: '42%', left: '91%', size: 60,  dur: 30, delay: -5,  rot: 0 },
    { icon: 'bubble',     top: '38%', left: '-1%', size: 110, dur: 42, delay: -26, rot: 6 },
    { icon: 'card',       top: '84%', left: '44%', size: 100, dur: 40, delay: -12, rot: -18 },
    { icon: 'gavel',      top: '4%',  left: '44%', size: 70,  dur: 34, delay: -18, rot: 20 },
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

const HOLIDAY_FLOATERS = [
    { icon: 'pineTree',  top: '12%', left: '3%',  size: 180, dur: 38, delay: 0,   rot: -8 },
    { icon: 'gift',      top: '58%', left: '79%', size: 170, dur: 44, delay: -8,  rot: 10 },
    { icon: 'snowflake', top: '66%', left: '5%',  size: 130, dur: 36, delay: -14, rot: -8 },
    { icon: 'star',      top: '8%',  left: '82%', size: 110, dur: 48, delay: -20, rot: -8 },
    { icon: 'candy',     top: '42%', left: '90%', size: 80,  dur: 30, delay: -5,  rot: 30 },
    { icon: 'snowflake', top: '38%', left: '-1%', size: 100, dur: 42, delay: -26, rot: 6 },
    { icon: 'pineTree',  top: '84%', left: '44%', size: 100, dur: 40, delay: -12, rot: 10 },
    { icon: 'gift',      top: '4%',  left: '42%', size: 80,  dur: 34, delay: -18, rot: 10 },
];

const CIRCUS_FLOATERS = [
    { icon: 'bearUnicycle', top: '12%', left: '3%',  size: 180, dur: 38, delay: 0,   rot: -6 },
    { icon: 'clownFace',    top: '58%', left: '79%', size: 170, dur: 44, delay: -8,  rot: 8 },
    { icon: 'bigTop',       top: '66%', left: '5%',  size: 130, dur: 36, delay: -14, rot: -8 },
    { icon: 'popcorn',      top: '8%',  left: '82%', size: 110, dur: 48, delay: -20, rot: 8 },
    { icon: 'balloon',      top: '42%', left: '90%', size: 80,  dur: 30, delay: -5,  rot: 12 },
    { icon: 'juggling',     top: '38%', left: '-1%', size: 100, dur: 42, delay: -26, rot: 6 },
    { icon: 'clownFace',    top: '84%', left: '44%', size: 90,  dur: 40, delay: -12, rot: -10 },
    { icon: 'bearUnicycle', top: '4%',  left: '42%', size: 80,  dur: 34, delay: -18, rot: 6 },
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
// 🎲 Dice Cast: dice showing different numbers, tumbling past scorecards and stars
const DICECAST_FLOATERS = [
    { icon: 'die',       top: '12%', left: '4%',  size: 170, dur: 38, delay: 0,   rot: -16 },
    { icon: 'dieThree',  top: '60%', left: '79%', size: 180, dur: 44, delay: -8,  rot: 14 },
    { icon: 'scorecard', top: '68%', left: '5%',  size: 130, dur: 36, delay: -14, rot: 8 },
    { icon: 'dieTwo',    top: '8%',  left: '82%', size: 130, dur: 48, delay: -20, rot: -24 },
    { icon: 'star',      top: '42%', left: '91%', size: 60,  dur: 30, delay: -5,  rot: 0 },
    { icon: 'dieSix',    top: '38%', left: '-1%', size: 110, dur: 42, delay: -26, rot: 20 },
    { icon: 'dieThree',  top: '84%', left: '44%', size: 90,  dur: 40, delay: -12, rot: -30 },
    { icon: 'star',      top: '4%',  left: '44%', size: 44,  dur: 34, delay: -18, rot: 10 },
];

// 🎤 Hot Mic: mics and sound waves drifting past speech bubbles
const HOTMIC_FLOATERS = [
    { icon: 'mic',        top: '12%', left: '4%',  size: 170, dur: 38, delay: 0,   rot: -18 },
    { icon: 'soundwaves', top: '60%', left: '78%', size: 180, dur: 44, delay: -8,  rot: 10 },
    { icon: 'bubble',     top: '68%', left: '5%',  size: 130, dur: 36, delay: -14, rot: 8 },
    { icon: 'mic',        top: '8%',  left: '82%', size: 130, dur: 48, delay: -20, rot: 20 },
    { icon: 'star',       top: '42%', left: '91%', size: 60,  dur: 30, delay: -5,  rot: 0 },
    { icon: 'soundwaves', top: '38%', left: '-1%', size: 110, dur: 42, delay: -26, rot: -6 },
    { icon: 'mic',        top: '84%', left: '44%', size: 90,  dur: 40, delay: -12, rot: -24 },
    { icon: 'star',       top: '4%',  left: '44%', size: 44,  dur: 34, delay: -18, rot: 10 },
];

// 🎭 Fake Out: disguises, question marks and pencils, on a violet night
const FAKEOUT_FLOATERS = [
    { icon: 'disguise', top: '12%', left: '4%',  size: 170, dur: 38, delay: 0,   rot: -12 },
    { icon: 'question', top: '60%', left: '78%', size: 180, dur: 44, delay: -8,  rot: 12 },
    { icon: 'pencil',   top: '66%', left: '5%',  size: 130, dur: 36, delay: -14, rot: 10 },
    { icon: 'disguise', top: '8%',  left: '82%', size: 130, dur: 48, delay: -20, rot: 14 },
    { icon: 'star',     top: '42%', left: '91%', size: 60,  dur: 30, delay: -5,  rot: 0 },
    { icon: 'bubble',   top: '38%', left: '-1%', size: 110, dur: 42, delay: -26, rot: 6 },
    { icon: 'question', top: '84%', left: '44%', size: 90,  dur: 40, delay: -12, rot: -16 },
    { icon: 'star',     top: '4%',  left: '44%', size: 44,  dur: 34, delay: -18, rot: 10 },
];

const THEMES = {
    home: FLOATERS,
    couchcast: COUCHCAST_FLOATERS,
    halloween: HALLOWEEN_FLOATERS,
    holiday: HOLIDAY_FLOATERS,
    circus: CIRCUS_FLOATERS,
    trivia: TRIVIA_FLOATERS,
    animals: ANIMALS_FLOATERS,
    lists: LISTS_FLOATERS,
    town: FLOATERS,      // 🏙️ Temple Town: the usual icons, in teal
    spades: FLOATERS,    // ♠️ Spades: the usual icons, on card-table green
    wordweave: FLOATERS, // 🧶 Word Weave: the usual icons, on a plum night
    dicecast: DICECAST_FLOATERS,   // 🎲 Dice Cast: dice of every number and scorecards, on wine-red felt
    hotmic: HOTMIC_FLOATERS,       // 🎤 Hot Mic: mics, sound waves and speech bubbles, in a studio at night
    fakeout: FAKEOUT_FLOATERS,     // 🎭 Fake Out: disguises, question marks and pencils, on a violet night
    newsquiz: [],      // 📰 The news quiz: plain black, with a little lamplight
    jeffinitely: [],   // 📼 draws its own full-colour retro scene instead (RetroBackdrop.jsx)
    spring: [],        // 🌷 draws its own full-colour garden instead (GardenBackdrop.jsx)
    snacks: [],        // 🍔 draws its own drive-thru parking lot at night instead (SnackBackdrop.jsx)
};

export default function AnimatedBackground() {
    const { theme, cover } = useBackgroundTheme();
    const floaters = THEMES[theme] || THEMES.home;

    return (
        <div className={`gt-bg theme-${theme} ${cover ? 'gt-bg-cover' : ''}`} aria-hidden="true">
            <div className="gt-blob b1" />
            <div className="gt-blob b2" />
            <div className="gt-blob b3" />
            {theme === 'jeffinitely' && <RetroBackdrop />}
            {theme === 'spring' && <GardenBackdrop />}
            {theme === 'snacks' && <SnackBackdrop />}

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
