import KeyButton from './KeyButton.jsx';
import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { MINIMUM_AGE } from '../../siteConfig.js';

/**
 * 🧭 Frosted-glass navigation bar.
 * Brand on the left (takes you to Top Cast), section switcher and adults-only badge on the right.
 * Links: /topcast (Top Cast, TV games), /home (Games, phone-only games) and /bar (Bar Training).
 */

export const CakeIcon = () => (
    <svg viewBox="0 0 24 24" className="gt-nav-icon" aria-hidden="true">
        <path d="M12 2.5 V6" />
        <path d="M7 9.5 a2 2 0 0 1 2 -2 H15 a2 2 0 0 1 2 2 V12 H7 Z" />
        <path d="M4 14.5 a2.5 2.5 0 0 1 2.5 -2.5 H17.5 a2.5 2.5 0 0 1 2.5 2.5 V20 H4 Z" />
        <path d="M4 16.5 q2 1.8 4 0 t4 0 t4 0 t4 0" />
    </svg>
);

const CastIcon = () => (
    <svg viewBox="0 0 24 24" className="gt-nav-icon" aria-hidden="true">
        <path d="M3 8 V6 a2 2 0 0 1 2 -2 H19 a2 2 0 0 1 2 2 V16 a2 2 0 0 1 -2 2 H14" />
        <path d="M3 13 a6 6 0 0 1 6 6" />
        <path d="M3 17 a2 2 0 0 1 2 2" />
    </svg>
);

const MartiniIcon = () => (
    <svg viewBox="0 0 24 24" className="gt-nav-icon" aria-hidden="true">
        <path d="M4 4 H20 L12 13 Z M12 13 V20 M8 20 H16" />
    </svg>
);

const LINKS = [
    { to: '/topcast', label: 'Top Cast', Icon: CastIcon },
    { to: '/home', label: 'Games', Icon: CakeIcon },
    { to: '/bar', label: 'Bar', Icon: MartiniIcon },
];

export default function NavBar() {
    return (
        <header className="gt-nav">
            <div className="gt-nav-inner">
                <Link to="/topcast" className="gt-brand" aria-label="TopCake home">
                    <span className="gt-brand-mark">
                        <CakeIcon />
                    </span>
                    <span className="gt-brand-text">
                        Top<span>Cake</span>
                    </span>
                </Link>

                <div className="d-flex align-items-center gap-2">
                    <nav className="gt-nav-pills" aria-label="Main">
                        {LINKS.map(({ to, label, Icon }) => (
                            <NavLink
                                key={to}
                                to={to}
                                aria-label={label}
                                className={({ isActive }) => `gt-pill ${isActive ? 'active' : ''}`}
                            >
                                <Icon />
                                <span className="gt-pill-label">{label}</span>
                            </NavLink>
                        ))}
                    </nav>
                    <span className="gt-adult-chip" title="Adults only">{MINIMUM_AGE}+</span>
                    <KeyButton />
                </div>
            </div>
        </header>
    );
}
