import React, { useState } from 'react';
import { SITE_NAME, MINIMUM_AGE } from '../../siteConfig.js';
import HeroLogo from './HeroLogo.jsx';

const STORAGE_KEY = 'topcakeAdultConfirmed';

// Has this device already confirmed? (Private windows can block storage; then we just ask again.)
export function hasConfirmedAge() {
    try {
        return localStorage.getItem(STORAGE_KEY) === 'yes';
    } catch (err) {
        return false;
    }
}

/**
 * 🔞 Full-screen adult content warning.
 * Shown before anything else on the site, including game join links.
 * "Enter" is remembered on this device; "Leave" sends the visitor away.
 */
export default function AgeGate({ onConfirm }) {
    const [isLeaving, setIsLeaving] = useState(false);

    const handleEnter = () => {
        try {
            localStorage.setItem(STORAGE_KEY, 'yes');
        } catch (err) {
            // Storage blocked: let them in for this visit
        }
        onConfirm();
    };

    const handleLeave = () => {
        setIsLeaving(true);
        window.location.replace('https://www.google.com');
    };

    return (
        <div className="age-gate" role="dialog" aria-modal="true" aria-labelledby="age-gate-title">
            <div className="age-gate-card">
                <HeroLogo size={200} />

                <div className="age-gate-badge">{MINIMUM_AGE}+</div>

                <h1 id="age-gate-title" className="age-gate-title">Adults Only</h1>

                <p className="age-gate-text">
                    {SITE_NAME} is a party game site with <strong>adult humor and mature content</strong>.
                    It's meant for adults only.
                </p>
                <p className="age-gate-question">Are you {MINIMUM_AGE} or older?</p>

                <div className="age-gate-actions">
                    <button type="button" className="age-gate-enter" onClick={handleEnter} disabled={isLeaving}>
                        Yes, I'm {MINIMUM_AGE}+ &nbsp;·&nbsp; Enter
                    </button>
                    <button type="button" className="age-gate-leave" onClick={handleLeave} disabled={isLeaving}>
                        No, take me out of here
                    </button>
                </div>

                <p className="age-gate-fine">
                    By entering you confirm you are at least {MINIMUM_AGE} years old and that adult content
                    is legal to view where you are.
                </p>
            </div>
        </div>
    );
}
