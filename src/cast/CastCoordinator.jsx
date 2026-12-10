import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useCast, getCastState, onTVMessage, sendToTV, startLookingForTVs, takeStoppedOnPurpose } from './castSender.js';
import { tvRoomCode, tvRoomCodeOf } from './tvPages.js';

/** Casting again within this long after it stopped mid-game puts that game back on the TV */
const COME_BACK_WINDOW = 30 * 60 * 1000;

/**
 * 🔀 Decides what the TV shows while this browser casts: the website's version of the apps' CastCoordinator.
 * Starting a cast game sends this device to the game's TV page (for example /spades?room=CABC&role=caster). While
 * casting, that page goes to the TV instead, and this device opens the join page for the same room, so the host
 * plays from here. The TV page rejoins the room as its TV, the same way it does after a refresh. It doesn't draw
 * anything (CastButton.jsx is the button and the TV remote).
 */
export default function CastCoordinator() {
    const { pathname, search } = useLocation();
    const { connected } = useCast();
    /** The game on the TV: { path, at }. Kept for a while after casting stops, so casting again brings it back. */
    const tvGame = useRef(null);
    const wasConnected = useRef(false);
    /** Casting just started: the TV's first status decides whether a game goes back on it */
    const justConnected = useRef(false);

    useEffect(() => { startLookingForTVs(); }, []);

    // Casting started or stopped (before the move below, which can clear justConnected)
    useEffect(() => {
        if (connected) {
            if (!wasConnected.current) justConnected.current = true;
            wasConnected.current = true;
            return undefined;
        }
        if (!wasConnected.current) return undefined;
        wasConnected.current = false;
        justConnected.current = false;
        // The host tapped Stop casting: no need to say so (casting again still brings the game back)
        if (takeStoppedOnPurpose() || !tvGame.current) return undefined;
        // Casting stopped mid-game. It often comes straight back (a page reload, a phone waking up), so wait a moment.
        const timer = setTimeout(() => {
            if (getCastState().connected) return;
            toast('📺 The TV stopped showing the game. Tap the cast button at the top to put it back on the TV.');
        }, 5000);
        return () => clearTimeout(timer);
    }, [connected]);

    // A game's TV page here while casting: the game goes to the TV, and this device to the join page
    useEffect(() => {
        if (!connected) return undefined;
        const room = tvRoomCode(pathname, search);
        if (!room) return undefined;
        const page = pathname + search;
        justConnected.current = false;
        tvGame.current = { path: page, at: Date.now() };
        let cancelled = false;
        const sent = sendToTV({ type: 'show', path: page });
        const waited = new Promise((resolve) => { setTimeout(resolve, 1500); });
        // A fresh page, not a jump within the site: this page's connection to the game server holds the room's TV seat
        // (until the TV takes it over), and the host joins as a player on a new connection. The apps load the join
        // page the same way. Casting carries on across the reload.
        Promise.race([sent, waited]).then(() => {
            if (!cancelled) window.location.replace(`/join?room=${encodeURIComponent(room)}`);
        });
        return () => { cancelled = true; };
    }, [connected, pathname, search]);

    // What the TV says it's showing
    useEffect(() => onTVMessage((message) => {
        if (message.type !== 'status') return;
        const remembered = tvGame.current;
        if (justConnected.current) {
            justConnected.current = false;
            // Casting again after it stopped mid-game (the TV starts out waiting): the game goes back on the TV
            if (message.showing === 'waiting' && remembered && Date.now() - remembered.at < COME_BACK_WINDOW) {
                sendToTV({ type: 'show', path: remembered.path });
                return;
            }
        }
        if (message.showing === 'game' && tvRoomCodeOf(message.page)) {
            tvGame.current = { path: message.page, at: Date.now() };
        } else if (message.showing === 'waiting') {
            tvGame.current = null;
        }
    }), []);

    return null;
}
