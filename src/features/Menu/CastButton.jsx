import React, { useEffect, useRef, useState } from 'react';
import { useCast, startCasting, stopCasting, sendToTV, askTV } from '../../cast/castSender.js';

/**
 * 📺 The "Chromecast" button in the nav bar, whenever Chrome can cast (src/cast/castSender.js). Chrome doesn't look
 * for TVs until someone uses its Cast feature, so the button can't wait for Chrome to find one: it shows as soon as
 * Chrome's Cast library is ready, and a click opens Chrome's list of TVs, which starts the looking (the TV turns up
 * in the list a few seconds later). While casting it turns gold and becomes the TV remote: nobody can touch a TV,
 * so its buttons (Play Again, Home…) are tapped from here, along with ⏸️ Pause, a sound check, and Stop casting.
 * A ⏸️ button sits beside it whenever the TV's game can be paused.
 *
 * The first time Chrome reports a TV on this device, a hint under the button points it out. "Got it", a tap on the
 * button, casting, or 15 seconds puts it away for good.
 */

const HINT_SEEN = 'gtCastHintSeen';
const HINT_TIME = 15000;

const hintSeen = () => {
    try {
        return localStorage.getItem(HINT_SEEN) === '1';
    } catch {
        return true;   // storage is off: no way to show it only once, so don't show it
    }
};
const rememberHintSeen = () => {
    try {
        localStorage.setItem(HINT_SEEN, '1');
    } catch { /* storage is off */ }
};

const CastIcon = () => (
    <svg viewBox="0 0 24 24" className="gt-nav-icon" aria-hidden="true">
        <path d="M3 8 V6.5 A2.5 2.5 0 0 1 5.5 4 H18.5 A2.5 2.5 0 0 1 21 6.5 V17.5 A2.5 2.5 0 0 1 18.5 20 H14" />
        <path d="M3 12 A8 8 0 0 1 11 20" />
        <path d="M3 16 A4 4 0 0 1 7 20" />
        <path d="M3.5 19.6 L3.6 19.7" />
    </svg>
);

const PauseIcon = () => (
    <svg viewBox="0 0 24 24" className="gt-nav-icon" aria-hidden="true">
        <path d="M9 5 V19 M15 5 V19" />
    </svg>
);

const PlayIcon = () => (
    <svg viewBox="0 0 24 24" className="gt-nav-icon" aria-hidden="true">
        <path d="M8 5 L19 12 L8 19 Z" />
    </svg>
);

export default function CastButton() {
    const cast = useCast();
    const [open, setOpen] = useState(false);
    const [buttons, setButtons] = useState(null);   // the TV's buttons, once it has answered
    const [soundCheck, setSoundCheck] = useState('');
    const [hint, setHint] = useState(false);
    const boxRef = useRef(null);

    const putHintAway = () => {
        rememberHintSeen();
        setHint(false);
    };

    // The first time a TV turns up on this device, point out the button
    useEffect(() => {
        if (cast.available && !cast.connected && !hintSeen()) setHint(true);
        if (cast.connected && hint) putHintAway();
    }, [cast.available, cast.connected]);
    useEffect(() => {
        if (!hint) return undefined;
        const timer = setTimeout(putHintAway, HINT_TIME);
        return () => clearTimeout(timer);
    }, [hint]);

    // A tap anywhere else closes the menu
    useEffect(() => {
        if (!open) return undefined;
        const close = (e) => { if (!boxRef.current?.contains(e.target)) setOpen(false); };
        document.addEventListener('pointerdown', close);
        return () => document.removeEventListener('pointerdown', close);
    }, [open]);

    // Casting stopped: nothing to show
    useEffect(() => { if (!cast.connected) setOpen(false); }, [cast.connected]);

    const listTVButtons = async () => {
        const answer = await askTV({ type: 'listButtons' }, 'buttons');
        setButtons(answer ? answer.buttons || [] : []);
    };

    // The TV's buttons change as the game moves on: ask again whenever the menu opens or the TV changes pages
    useEffect(() => {
        if (open && cast.connected) listTVButtons();
    }, [open, cast.connected, cast.tv.page, cast.tv.showing]);

    if (!cast.canCast && !cast.connected) return null;

    const pause = cast.connected ? cast.tv.pause : '';
    const isPaused = pause.startsWith('Resume');
    const tapPause = () => sendToTV({ type: 'tapPause' });
    const tapTVButton = (id) => {
        sendToTV({ type: 'tap', id });
        setTimeout(listTVButtons, 700);
    };
    const runSoundCheck = async () => {
        setSoundCheck('Listen to the TV: a beep, then a few seconds of music…');
        const answer = await askTV({ type: 'soundCheck' }, 'soundCheck', 10000);
        const r = answer && answer.result;
        setSoundCheck(r ? `Beep: ${r.beep}. Music: ${r.music}. The TV's music button: ${r.musicSwitch}.` : "The TV didn't answer.");
    };
    const onCastButton = () => {
        if (hint) putHintAway();
        if (!cast.connected) {
            startCasting();
            return;
        }
        if (!open) {
            setButtons(null);
            setSoundCheck('');
        }
        setOpen(!open);
    };

    let castLabel = 'Cast to a Chromecast or Google TV';
    if (cast.connecting) castLabel = 'Connecting to the TV…';
    else if (cast.connected) castLabel = `Casting to ${cast.deviceName}: the TV remote`;

    return (
        <>
            {pause && (
                <button type="button" className={`gt-key gt-cast-pause ${isPaused ? 'is-on' : ''}`} onClick={tapPause} aria-label={pause} title={pause}>
                    {isPaused ? <PlayIcon /> : <PauseIcon />}
                </button>
            )}
            <div className="gt-key-box" ref={boxRef}>
                <button
                    type="button"
                    className={`gt-key gt-cast is-labelled ${cast.connected ? 'is-on' : ''} ${cast.connecting ? 'is-connecting' : ''}`}
                    onClick={onCastButton}
                    aria-expanded={cast.connected ? open : undefined}
                    aria-label={castLabel}
                    title={castLabel}
                >
                    <CastIcon />
                    <span className="gt-cast-label">Chromecast</span>
                </button>
                {hint && !cast.connected && (
                    <div className="gt-cast-hint" role="status">
                        <div className="gt-cast-hint-title">📺 Found your TV</div>
                        <div className="gt-cast-hint-text">Cast games to your Chromecast or Google TV with this button.</div>
                        <button type="button" onClick={putHintAway}>Got it</button>
                    </div>
                )}
                {open && cast.connected && (
                    <div className="gt-key-menu gt-cast-menu">
                        <div className="gt-key-name">📺 Casting to {cast.deviceName}</div>
                        {pause && <button type="button" onClick={tapPause}>{isPaused ? '▶️ Resume the game' : '⏸️ Pause the game'}</button>}
                        {cast.tv.showing === 'game' && (
                            <>
                                <div className="gt-cast-heading">The TV&apos;s buttons</div>
                                {buttons === null && <div className="gt-cast-note">Asking the TV…</div>}
                                {buttons && buttons.length === 0 && <div className="gt-cast-note">None on the TV right now</div>}
                                {buttons && buttons.map((b) => (
                                    <button type="button" key={b.id} onClick={() => tapTVButton(b.id)}>{b.label}</button>
                                ))}
                                <div className="gt-cast-divider" />
                            </>
                        )}
                        <button type="button" onClick={runSoundCheck}>🔊 Sound check</button>
                        {soundCheck && <div className="gt-cast-note">{soundCheck}</div>}
                        <button type="button" onClick={() => { setOpen(false); stopCasting(); }}>Stop casting</button>
                    </div>
                )}
            </div>
        </>
    );
}
