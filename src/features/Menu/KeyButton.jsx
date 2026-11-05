import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getToken, setToken, onAuthChange } from '../../auth.js';

const KeyIcon = () => (
    <svg viewBox="0 0 24 24" className="gt-nav-icon" aria-hidden="true">
        <circle cx="8" cy="15" r="4.5" />
        <path d="M11.5 11.5 L20 3 M16 7 L19 10 M13.5 9.5 L16 12" />
    </svg>
);

/**
 * 🔑 The key at the end of the nav bar, for the owner: signed in, the games and decks hidden from the
 * public still show. Regular players can ignore it: nothing needs a login to play.
 */
export default function KeyButton() {
    const navigate = useNavigate();
    const [signedIn, setSignedIn] = useState(!!getToken());
    const [open, setOpen] = useState(false);
    const boxRef = useRef(null);

    useEffect(() => onAuthChange(() => setSignedIn(!!getToken())), []);

    // A tap anywhere else closes the menu
    useEffect(() => {
        if (!open) return undefined;
        const close = (e) => { if (!boxRef.current?.contains(e.target)) setOpen(false); };
        document.addEventListener('pointerdown', close);
        return () => document.removeEventListener('pointerdown', close);
    }, [open]);

    if (!signedIn) {
        return (
            <button type="button" className="gt-key" onClick={() => navigate('/signin')} aria-label="Sign in" title="Sign in">
                <KeyIcon />
            </button>
        );
    }

    return (
        <div className="gt-key-box" ref={boxRef}>
            <button type="button" className="gt-key is-on" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Signed in" title="Signed in">
                <KeyIcon />
            </button>
            {open && (
                <div className="gt-key-menu">
                    <div className="gt-key-name">Owner</div>
                    <button type="button" onClick={() => { setOpen(false); setToken(null); }}>Sign out</button>
                </div>
            )}
        </div>
    );
}
