import React from 'react';

/**
 * 🃏 One card deck (expansion), drawn as a tall glass playing card.
 * Used on the Couch Cast deck page and the Prompt 2 and Trivia create screens.
 *
 * Pass `selected` (true/false) to use it as a pick-one toggle;
 * leave it undefined for a plain "tap to go" button.
 */

// Glass artwork, keyed by the deck's `icon` in cardDecks.js
const ICONS = {
    // Two fanned cards with a sparkle
    core: (
        <>
            <g transform="rotate(14 50 82)">
                <rect x="28" y="16" width="44" height="62" rx="8" className="deck-glass" />
            </g>
            <g transform="rotate(-9 50 82)">
                <rect x="28" y="16" width="44" height="62" rx="8" className="deck-glass" />
                <path d="M35 34 V27 a4 4 0 0 1 4 -4 H47" className="deck-shine" />
                <path d="M50 31 Q52 45 66 47 Q52 49 50 63 Q48 49 34 47 Q48 45 50 31 Z" className="deck-solid" />
            </g>
        </>
    ),
    // Lipstick: glass tube, bullet slanted and glossy
    lipstick: (
        <>
            <rect x="34" y="56" width="32" height="34" rx="5" className="deck-glass" />
            <path d="M39 61 V70" className="deck-shine" />
            <rect x="37" y="44" width="26" height="12" rx="2" className="deck-glass" />
            <path d="M40 44 V26 L60 14 V44 Z" className="deck-solid" />
            <path d="M34 66 H66" className="deck-shine" />
        </>
    ),
    // Spooky Bottoms: a flexing muscle hero and a glamorous skeleton diva in a feather boa
    spookyPair: (
        <>
            {/* Hero: double-biceps flex, quiff, tiny loincloth */}
            <circle cx="27" cy="20" r="7" className="deck-glass" />
            <path d="M21 16 q2 -9 11 -6 q-3 1 -2 4 z" className="deck-solid" />
            <path d="M13 30 Q27 26 41 30 L34 55 H20 Z" className="deck-glass" />
            <path d="M19 36 q4 3 8 0 q4 3 8 0" className="deck-shine" />
            <path d="M25 43 h4 M25 48 h4" className="deck-shine" />
            <path d="M14 31 Q5 31 6 23 L8 13" className="deck-line" />
            <path d="M40 31 Q49 31 48 23 L46 13" className="deck-line" />
            <ellipse cx="9" cy="25" rx="4.5" ry="3.5" className="deck-solid" />
            <ellipse cx="45" cy="25" rx="4.5" ry="3.5" className="deck-solid" />
            <path d="M19 55 H35 L33 67 Q27 62 21 67 Z" className="deck-glass" />
            <path d="M23 68 L21 91 M31 68 L33 91" className="deck-line" />
            <path d="M49 72 c-4 -4 -10 0 -6 5 l6 6 l6 -6 c4 -5 -2 -9 -6 -5 z" className="deck-solid" />
            {/* Skeleton diva: lashes, boa, hand on hip */}
            <circle cx="73" cy="20" r="9" className="deck-glass" />
            <circle cx="69.5" cy="19" r="2.2" className="deck-solid" />
            <circle cx="76.5" cy="19" r="2.2" className="deck-solid" />
            <path d="M67 15.5 l-2 -2 M69 14.5 l-1 -2.5 M79 15.5 l2 -2 M77 14.5 l1 -2.5" className="deck-shine" />
            <path d="M70 25 q3 2 6 0" className="deck-shine" />
            <path d="M73 29 V58" className="deck-shine" />
            <path d="M66 36 q7 3 14 0 M66 42 q7 3 14 0 M67 48 q6 3 12 0" className="deck-shine" />
            <path d="M66 58 q7 -5 14 0 q-7 6 -14 0 z" className="deck-glass" />
            <path d="M80 34 L88 44 L80 54" className="deck-shine" />
            <path d="M65 35 Q58 33 57 24 q1 -4 5 -3" className="deck-shine" />
            <path d="M69 61 L64 90 M77 61 L82 90" className="deck-shine" />
            <g className="deck-solid">
            <circle cx="62" cy="31" r="3.2" /><circle cx="66" cy="29" r="3.2" /><circle cx="70" cy="30" r="3.2" /><circle cx="74" cy="30" r="3.2" /><circle cx="78" cy="29" r="3.2" /><circle cx="82" cy="31" r="3.2" />
            <circle cx="85" cy="35" r="3" /><circle cx="87" cy="40" r="2.8" /><circle cx="88" cy="45" r="2.6" /><circle cx="59" cy="34" r="3" /><circle cx="58" cy="39" r="2.8" /><circle cx="58" cy="44" r="2.6" />
            </g>
        </>
    ),
    // Spooky Bottoms: a pumpkin with a hole in it, white paint dripping out
    spookyPumpkin: (
        <>
            <path d="M46 29 q1 -13 12 -16 l4 6 q-7 3 -7 10 z" className="deck-glass" />
            <ellipse cx="33" cy="58" rx="21" ry="27" className="deck-glass" />
            <ellipse cx="67" cy="58" rx="21" ry="27" className="deck-glass" />
            <ellipse cx="50" cy="58" rx="19" ry="30" className="deck-glass" />
            <path d="M19 48 q4 -13 13 -16" className="deck-shine" />
            <ellipse cx="50" cy="52" rx="8.5" ry="7.5" className="deck-hole" />
            <path d="M41.5 52.5 A8.5 7.5 0 0 0 58.5 52.5 C59.6 55.5 58.6 58 58.6 60 V65 C58.6 69 54 69 54 65 V63.5 C54 62 52.5 62 52.5 63.5 V83 C52.5 88 46.5 88 46.5 83 V64 C46.5 62.5 45 62.5 45 64 V70 C45 73.8 41.4 73.8 41.4 70 V59 C41.4 57 41 55 41.5 52.5 Z" className="deck-solid" />
            <path d="M49.5 91 q-2.4 3.2 -2.4 5 a2.4 2.4 0 0 0 4.8 0 q0 -1.8 -2.4 -5 z" className="deck-solid" />
        </>
    ),
    // Jack-o'-lantern
    halloween: (
        <>
            <path d="M46 27 q1 -13 12 -16 l4 6 q-7 3 -7 10 z" className="deck-glass" />
            <ellipse cx="33" cy="58" rx="21" ry="27" className="deck-glass" />
            <ellipse cx="67" cy="58" rx="21" ry="27" className="deck-glass" />
            <ellipse cx="50" cy="58" rx="19" ry="30" className="deck-glass" />
            <path d="M19 48 q4 -13 13 -16" className="deck-shine" />
            <path d="M30 52 l9 -11 l6 12 z" className="deck-solid" />
            <path d="M70 52 l-9 -11 l-6 12 z" className="deck-solid" />
            <path d="M50 55 l-4 7 h8 z" className="deck-solid" />
            <path d="M29 66 l7 4 l5 -5 l9 6 l9 -6 l5 5 l7 -4 q-5 16 -21 16 q-16 0 -21 -16 z" className="deck-solid" />
        </>
    ),
    // Speech bubble with a question mark
    trivia: (
        <>
            <path d="M16 14 H84 a10 10 0 0 1 10 10 V62 a10 10 0 0 1 -10 10 H50 L30 90 V72 H16 a10 10 0 0 1 -10 -10 V24 a10 10 0 0 1 10 -10 z" className="deck-glass" />
            <path d="M16 30 V26 a4 4 0 0 1 4 -4 H30" className="deck-shine" />
            <path d="M39 36 a11 11 0 1 1 16 9.5 q-5 3 -5 9" className="deck-line" />
            <circle cx="50" cy="63" r="3.5" className="deck-solid" />
        </>
    ),
    // A list with one answer crossed out
    list: (
        <>
            <rect x="22" y="10" width="56" height="80" rx="9" className="deck-glass" />
            <path d="M29 22 V18 a4 4 0 0 1 4 -4 H43" className="deck-shine" />
            <path d="M34 34 H66 M34 50 H66 M34 66 H56" className="deck-line" />
            <path d="M28 50 H72" className="deck-line" style={{ stroke: '#ffd166' }} />
        </>
    ),
    // Paw print
    animals: (
        <>
            <ellipse cx="24" cy="46" rx="9" ry="12" transform="rotate(-18 24 46)" className="deck-glass" />
            <ellipse cx="41" cy="27" rx="9" ry="12" transform="rotate(-6 41 27)" className="deck-glass" />
            <ellipse cx="60" cy="27" rx="9" ry="12" transform="rotate(6 60 27)" className="deck-glass" />
            <ellipse cx="77" cy="46" rx="9" ry="12" transform="rotate(18 77 46)" className="deck-glass" />
            <path d="M50 48 c-14 0 -25 13 -25 25 c0 9 7 14 14 14 c5 0 7 -3 11 -3 c4 0 6 3 11 3 c7 0 14 -5 14 -14 c0 -12 -11 -25 -25 -25 z" className="deck-solid" />
        </>
    ),
};

export default function DeckCard({ deck, index = 0, selected, disabled, onClick, ariaLabel, compact }) {
    const isToggle = selected !== undefined;

    return (
        <button
            type="button"
            className={`glass-btn cc-deck-card ${selected ? 'selected' : ''} ${compact ? 'compact' : ''}`}
            disabled={disabled}
            onClick={onClick}
            aria-label={ariaLabel || `${deck.title} deck`}
            aria-pressed={isToggle ? selected : undefined}
            style={{
                '--deck-from': deck.colors[0],
                '--deck-to': deck.colors[1],
                '--shimmer-delay': `${index * 0.4}s`,
            }}
        >
            <span className="cc-deck-tag">{selected ? '✓ Selected' : deck.tag}</span>
            {deck.hidden && <span className="gt-hidden-badge cc-deck-hidden">Hidden</span>}
            <svg viewBox="0 0 100 100" className="cc-deck-icon" aria-hidden="true">
                {ICONS[deck.icon] || ICONS.core}
            </svg>
            <span className="cc-deck-title">{deck.title}</span>
            <span className="cc-deck-desc">{deck.description}</span>
        </button>
    );
}
