import React from 'react';
import { Link } from 'react-router-dom';
import { MINIMUM_AGE } from '../../siteConfig.js';

/**
 * 🧭 Frosted-glass navigation bar.
 * Brand on the left (takes you home), adults-only badge on the right.
 */

export const CakeIcon = () => (
    <svg viewBox="0 0 24 24" className="gt-nav-icon" aria-hidden="true">
        <path d="M12 2.5 V6" />
        <path d="M7 9.5 a2 2 0 0 1 2 -2 H15 a2 2 0 0 1 2 2 V12 H7 Z" />
        <path d="M4 14.5 a2.5 2.5 0 0 1 2.5 -2.5 H17.5 a2.5 2.5 0 0 1 2.5 2.5 V20 H4 Z" />
        <path d="M4 16.5 q2 1.8 4 0 t4 0 t4 0 t4 0" />
    </svg>
);

export default function NavBar() {
    return (
        <header className="gt-nav">
            <div className="gt-nav-inner">
                <Link to="/home" className="gt-brand" aria-label="TopCake home">
                    <span className="gt-brand-mark">
                        <CakeIcon />
                    </span>
                    <span className="gt-brand-text">
                        Top<span>Cake</span>
                    </span>
                </Link>

                <span className="gt-adult-chip" title="Adults only">{MINIMUM_AGE}+</span>
            </div>
        </header>
    );
}
