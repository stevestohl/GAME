import React from 'react';

/**
 * 🙂 Player avatars for TopCake's cast games. Players pick one on the Join Room screen; the phone
 * remembers it, sends it with every join, and the TV shows it in the lobby and on the scoreboards.
 * Each avatar is a little drawing in a glossy, lit circle (drawn in code, so it looks the same on every device).
 *
 *   <Avatar id="cake" size={40} />       one avatar
 *   <AvatarPicker value={id} onChange={setId} />
 *   getMyAvatar() / setMyAvatar(id)       this phone's pick (localStorage)
 *
 * To add one: add an entry to AVATARS with an id (lowercase letters, numbers, dashes), a label,
 * a background color and a draw() that returns SVG shapes on a 100 x 100 canvas.
 */

const OUTLINE = '#2b2b2b';

export const AVATARS = [
    {
        id: 'dildo', label: 'Dildo', bg: '#ffb3d9',
        draw: () => (
            <g transform="rotate(-25 50 50)">
                <rect x="34" y="74" width="32" height="10" rx="5" fill="#b5179e" stroke={OUTLINE} strokeWidth="2.5" />
                <path d="M40 76 L40 34 C40 24 44 18 50 18 C56 18 60 24 60 34 L60 76 Z" fill="#f72585" stroke={OUTLINE} strokeWidth="2.5" strokeLinejoin="round" />
                <path d="M40 36 C44 39 56 39 60 36" fill="none" stroke={OUTLINE} strokeWidth="2" />
                <path d="M45 28 C45 24 47 22 49 22" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" opacity="0.85" />
                <path d="M45 46 L45 66" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity="0.6" />
                <path d="M74 20 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2 z" fill="#fff" />
            </g>
        ),
    },
    {
        id: 'douche', label: 'Douche', bg: '#90e0ef',
        draw: () => (
            <>
                <path d="M47 14 L53 14 L53 30 L47 30 Z" fill="#f1faee" stroke={OUTLINE} strokeWidth="2.4" strokeLinejoin="round" />
                <rect x="43" y="28" width="14" height="8" rx="2" fill="#ff8fab" stroke={OUTLINE} strokeWidth="2.4" />
                <path d="M50 36 C30 38 24 54 26 66 C28 80 40 86 50 86 C60 86 72 80 74 66 C76 54 70 38 50 36 Z" fill="#ff8fab" stroke={OUTLINE} strokeWidth="2.5" />
                <path d="M36 52 C36 46 40 43 44 42" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.85" />
                <path d="M78 22 q4 6 0 10 q-4 -4 0 -10 z M84 34 q3 4 0 7 q-3 -3 0 -7 z" fill="#4cc9f0" />
            </>
        ),
    },
    {
        id: 'jock', label: 'Jock', bg: '#ffd166',
        draw: () => (
            <>
                <path d="M14 100 C18 76 32 68 50 68 C68 68 82 76 86 100 Z" fill="#e63946" />
                <path d="M34 70 L40 100 M66 70 L60 100" stroke="#fff" strokeWidth="3" />
                <text x="50" y="94" textAnchor="middle" fontSize="16" fontWeight="900" fill="#fff" fontFamily="Arial Black, sans-serif">69</text>
                <rect x="44" y="56" width="12" height="14" rx="4" fill="#e0a77a" />
                <circle cx="50" cy="42" r="20" fill="#e0a77a" />
                <path d="M29 38 C29 22 42 16 52 17 C64 18 72 26 71 36 Z" fill="#1d4ed8" />
                <path d="M30 36 L18 38 C16 38 16 34 20 33 L32 31 Z" fill="#1d4ed8" stroke={OUTLINE} strokeWidth="1.5" />
                <circle cx="42" cy="44" r="2.5" fill={OUTLINE} />
                <circle cx="58" cy="44" r="2.5" fill={OUTLINE} />
                <path d="M41 52 Q50 60 59 52" fill="none" stroke={OUTLINE} strokeWidth="2.6" strokeLinecap="round" />
                <path d="M38 40 L46 41 M54 41 L62 40" stroke={OUTLINE} strokeWidth="2.6" strokeLinecap="round" />
            </>
        ),
    },
    {
        id: 'cheerleader', label: 'Cheerleader', bg: '#c77dff',
        draw: () => (
            <>
                <path d="M24 100 C26 78 38 70 50 70 C62 70 74 78 76 100 Z" fill="#ff006e" />
                <path d="M38 76 L50 86 L62 76" fill="none" stroke="#fff" strokeWidth="3" />
                <circle cx="14" cy="80" r="12" fill="#ffd60a" />
                <circle cx="86" cy="80" r="12" fill="#ffd60a" />
                <path d="M8 74 L20 86 M8 86 L20 74 M80 74 L92 86 M80 86 L92 74" stroke="#f9a602" strokeWidth="2" />
                <path d="M70 20 C84 22 86 40 78 52 C76 40 72 32 66 28 Z" fill="#f4a261" />
                <rect x="44" y="56" width="12" height="14" rx="4" fill="#f6d7c3" />
                <circle cx="50" cy="42" r="20" fill="#f6d7c3" />
                <path d="M30 40 C28 22 42 16 52 17 C64 18 72 26 70 38 C62 28 44 28 30 40 Z" fill="#f4a261" />
                <path d="M64 22 L72 18 L70 26 Z" fill="#ff006e" />
                <circle cx="42" cy="44" r="2.5" fill={OUTLINE} />
                <circle cx="58" cy="44" r="2.5" fill={OUTLINE} />
                <path d="M40 52 Q50 62 60 52 Z" fill="#fff" stroke={OUTLINE} strokeWidth="2.2" strokeLinejoin="round" />
                <circle cx="37" cy="50" r="3" fill="#ff8fab" opacity="0.7" />
                <circle cx="63" cy="50" r="3" fill="#ff8fab" opacity="0.7" />
            </>
        ),
    },
    {
        id: 'underwear', label: 'Underwear', bg: '#a7f3d0',
        draw: () => (
            <>
                <path d="M18 32 L82 32 L82 44 C74 48 64 58 58 72 L42 72 C36 58 26 48 18 44 Z" fill="#1d4ed8" stroke={OUTLINE} strokeWidth="2.5" strokeLinejoin="round" />
                <rect x="18" y="30" width="64" height="9" rx="2" fill="#fff" stroke={OUTLINE} strokeWidth="2.2" />
                <text x="50" y="37.5" textAnchor="middle" fontSize="7" fontWeight="900" fill="#1d4ed8" fontFamily="Arial, sans-serif">TOPCAKE</text>
                <path d="M44 48 C46 56 54 56 56 48" fill="none" stroke="#fff" strokeWidth="2.2" opacity="0.7" />
                <path d="M74 54 l2 4 4 2 -4 2 -2 4 -2 -4 -4 -2 4 -2 z" fill="#fff" />
            </>
        ),
    },
    {
        id: 'twink', label: 'Twink', bg: '#ff9ebb',
        draw: () => (
            <>
                <path d="M30 100 L32 78 C36 70 44 68 50 68 C56 68 64 70 68 78 L70 100 Z" fill="#f6d7c3" />
                <path d="M32 74 C38 68 62 68 68 74 L66 86 C58 89 42 89 34 86 Z" fill="#ffe066" />
                <rect x="45" y="58" width="10" height="12" rx="4" fill="#f6d7c3" />
                <circle cx="50" cy="44" r="18" fill="#f6d7c3" />
                <path d="M31 42 C28 24 42 16 54 18 C66 20 72 30 68 40 C62 32 54 30 46 34 C40 28 34 32 31 42 Z" fill="#ffd166" />
                <path d="M46 34 C50 20 62 18 70 24 C62 24 56 28 52 36 Z" fill="#f4a261" />
                <circle cx="43" cy="46" r="2.3" fill={OUTLINE} />
                <circle cx="57" cy="46" r="2.3" fill={OUTLINE} />
                <path d="M40 43 L45 42 M55 42 L60 43" stroke={OUTLINE} strokeWidth="1.6" strokeLinecap="round" />
                <path d="M44 53 Q50 57 56 53" fill="none" stroke="#e5383b" strokeWidth="2.6" strokeLinecap="round" />
            </>
        ),
    },
    {
        id: 'cake', label: 'Cake', bg: '#ffd6e8',
        draw: () => (
            <>
                <rect x="22" y="56" width="56" height="26" rx="4" fill="#f9c74f" stroke={OUTLINE} strokeWidth="2.5" />
                <rect x="30" y="36" width="40" height="22" rx="4" fill="#ff8fab" stroke={OUTLINE} strokeWidth="2.5" />
                <path d="M22 62 C28 68 34 62 40 68 C46 62 52 68 58 62 C64 68 70 62 78 66" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
                <path d="M30 42 C36 48 42 42 48 48 C54 42 60 48 70 44" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
                <rect x="47" y="22" width="6" height="14" rx="2" fill="#4cc9f0" stroke={OUTLINE} strokeWidth="1.8" />
                <path d="M50 10 C54 15 54 19 50 21 C46 19 46 15 50 10 Z" fill="#ff9f1c" />
                <circle cx="38" cy="72" r="2" fill="#e63946" /><circle cx="56" cy="74" r="2" fill="#4361ee" /><circle cx="68" cy="70" r="2" fill="#2a9d43" />
            </>
        ),
    },
    {
        id: 'shrub', label: 'Shrub', bg: '#ffe5b4',
        draw: () => (
            <>
                <path d="M34 70 L38 86 L62 86 L66 70 Z" fill="#bc6c25" stroke={OUTLINE} strokeWidth="2.5" strokeLinejoin="round" />
                <circle cx="36" cy="54" r="15" fill="#2d6a4f" stroke={OUTLINE} strokeWidth="2.2" />
                <circle cx="64" cy="54" r="15" fill="#2d6a4f" stroke={OUTLINE} strokeWidth="2.2" />
                <circle cx="50" cy="40" r="18" fill="#40916c" stroke={OUTLINE} strokeWidth="2.2" />
                <circle cx="50" cy="60" r="15" fill="#40916c" />
                <circle cx="42" cy="36" r="4" fill="#95d5b2" opacity="0.8" />
                <circle cx="60" cy="50" r="3" fill="#95d5b2" opacity="0.8" />
                <circle cx="32" cy="56" r="3" fill="#95d5b2" opacity="0.8" />
            </>
        ),
    },
    {
        id: 'cocktail', label: 'Cocktail', bg: '#bde0fe',
        draw: () => (
            <>
                <path d="M22 26 L78 26 L50 56 Z" fill="#ff5d8f" fillOpacity="0.85" stroke={OUTLINE} strokeWidth="2.5" strokeLinejoin="round" />
                <path d="M30 32 L70 32" stroke="#fff" strokeWidth="2.4" opacity="0.7" />
                <path d="M50 56 L50 80 M38 82 L62 82" stroke={OUTLINE} strokeWidth="3" strokeLinecap="round" />
                <path d="M58 12 L46 40" stroke="#8d5524" strokeWidth="2.4" strokeLinecap="round" />
                <circle cx="48" cy="36" r="5" fill="#80b918" stroke={OUTLINE} strokeWidth="1.8" />
                <path d="M66 26 C66 16 80 12 82 22 Z" fill="#ffd60a" stroke={OUTLINE} strokeWidth="1.8" />
                <path d="M74 18 L70 26" stroke={OUTLINE} strokeWidth="1.5" />
            </>
        ),
    },
];

const BY_ID = Object.fromEntries(AVATARS.map((a) => [a.id, a]));
export const isAvatar = (id) => !!BY_ID[id];

// ---- The 3D finish: every avatar sits in the same glossy, lit "medallion" ----

// Lighten (amount > 0) or darken (amount < 0) a #rrggbb color
const shade = (hex, amount) => {
    const n = parseInt(hex.slice(1), 16);
    const mix = (c) => Math.round(amount >= 0 ? c + (255 - c) * amount : c * (1 + amount));
    const r = mix((n >> 16) & 255), g = mix((n >> 8) & 255), b = mix(n & 255);
    return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
};

/**
 * The frame every avatar is drawn in: a lit, sphere-like background, the drawing raised off it with a
 * soft shadow, a gentle shadow toward the edges, a gloss highlight across the top and a beveled rim.
 * (Gradient and filter ids are per color/avatar, so many avatars on one screen share them safely.)
 */
function Medallion({ uid, bg, label, size, className, style, children }) {
    const k = `av-${uid}`;
    return (
        <svg viewBox="0 0 100 100" width={size} height={size} className={`gt-avatar ${className}`} style={{ flexShrink: 0, display: 'inline-block', ...style }} role="img" aria-label={label}>
            <defs>
                {/* Background lit from the top left */}
                <radialGradient id={`${k}-bg`} cx="35%" cy="28%" r="80%">
                    <stop offset="0%" stopColor={shade(bg, 0.45)} />
                    <stop offset="55%" stopColor={bg} />
                    <stop offset="100%" stopColor={shade(bg, -0.35)} />
                </radialGradient>
                {/* Darker toward the edges, so it reads as round */}
                <radialGradient id={`${k}-edge`} cx="50%" cy="45%" r="55%">
                    <stop offset="70%" stopColor="#000" stopOpacity="0" />
                    <stop offset="100%" stopColor="#000" stopOpacity="0.28" />
                </radialGradient>
                {/* Gloss across the top */}
                <linearGradient id={`${k}-gloss`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fff" stopOpacity="0.75" />
                    <stop offset="100%" stopColor="#fff" stopOpacity="0" />
                </linearGradient>
                {/* Beveled rim: bright on top, darker underneath */}
                <linearGradient id={`${k}-rim`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="50%" stopColor={shade(bg, 0.6)} />
                    <stop offset="100%" stopColor={shade(bg, -0.45)} />
                </linearGradient>
                {/* The drawing floats a little above the background */}
                <filter id={`${k}-lift`} x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow dx="0" dy="2.2" stdDeviation="1.8" floodColor="#000" floodOpacity="0.35" />
                </filter>
                <clipPath id={`${k}-clip`}><circle cx="50" cy="50" r="46" /></clipPath>
            </defs>

            <circle cx="50" cy="50" r="46" fill={`url(#${k}-bg)`} />
            <g clipPath={`url(#${k}-clip)`}>
                <g filter={`url(#${k}-lift)`}>{children}</g>
                <circle cx="50" cy="50" r="46" fill={`url(#${k}-edge)`} />
                <ellipse cx="50" cy="24" rx="34" ry="18" fill={`url(#${k}-gloss)`} />
            </g>
            <circle cx="50" cy="50" r="47" fill="none" stroke={`url(#${k}-rim)`} strokeWidth="4" />
            <circle cx="50" cy="50" r="49" fill="none" stroke="#000" strokeOpacity="0.18" strokeWidth="1" />
        </svg>
    );
}

/** One avatar: a drawing in a glossy, 3D-looking circle (a player with no avatar gets their first initial) */
export function Avatar({ id, name, size = 40, className = '', style }) {
    const avatar = BY_ID[id];
    if (!avatar) {
        if (!name) return null;
        return (
            <Medallion uid="initial" bg="#9ca3af" label={name} size={size} className={className} style={style}>
                <text x="50" y="66" textAnchor="middle" fontSize="46" fontWeight="800" fill="#fff" fontFamily="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif">
                    {String(name).trim().charAt(0).toUpperCase() || '?'}
                </text>
            </Medallion>
        );
    }
    return (
        <Medallion uid={id} bg={avatar.bg} label={avatar.label} size={size} className={className} style={style}>
            {avatar.draw()}
        </Medallion>
    );
}

// ---- This phone's pick ----
const STORAGE_KEY = 'templeAvatar';

/** The avatar this phone uses (picks one at random the first time) */
export function getMyAvatar() {
    let id = null;
    try { id = localStorage.getItem(STORAGE_KEY); } catch { /* private mode */ }
    if (isAvatar(id)) return id;
    id = AVATARS[Math.floor(Math.random() * AVATARS.length)].id;
    setMyAvatar(id);
    return id;
}

export function setMyAvatar(id) {
    if (!isAvatar(id)) return;
    try { localStorage.setItem(STORAGE_KEY, id); } catch { /* private mode */ }
}

/** A grid of avatars to tap (Join Room screen) */
export function AvatarPicker({ value, onChange }) {
    return (
        <div className="gt-avatar-picker" role="radiogroup" aria-label="Pick your avatar">
            {AVATARS.map((avatar) => (
                <button
                    key={avatar.id}
                    type="button"
                    role="radio"
                    aria-checked={value === avatar.id}
                    aria-label={avatar.label}
                    className={`gt-avatar-choice ${value === avatar.id ? 'selected' : ''}`}
                    onClick={() => onChange(avatar.id)}
                >
                    <Avatar id={avatar.id} size={46} />
                </button>
            ))}
        </div>
    );
}
