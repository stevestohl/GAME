import React from 'react';
import { Link } from 'react-router-dom';
import KeyButton from './KeyButton.jsx';
import SafetyButton from './SafetyButton.jsx';

/**
 * 🧭 Frosted-glass navigation bar.
 * The brand on the left goes home (/home: every game, on a TV or just phones).
 * The key at the far right is for signing in (managers and content creators).
 * During a game, the flag beside it reports or removes a player.
 */

const TempleIcon = () => (
    <svg viewBox="0 0 24 24" className="gt-nav-icon" aria-hidden="true">
        <path d="M3 9 L12 4 L21 9 Z" />
        <path d="M3 9.5 H21" />
        <path d="M6 12 V17 M10 12 V17 M14 12 V17 M18 12 V17" />
        <path d="M3.5 19.5 H20.5" />
    </svg>
);

export default function NavBar() {
    return (
        <header className="gt-nav">
            <div className="gt-nav-inner">
                <Link to="/home" className="gt-brand" aria-label="Game Temple home">
                    <span className="gt-brand-mark">
                        <TempleIcon />
                    </span>
                    <span className="gt-brand-text">
                        Game<span>Temple</span>
                    </span>
                </Link>

                <span className="gt-nav-buttons">
                    <SafetyButton />
                    <KeyButton />
                </span>
            </div>
        </header>
    );
}
