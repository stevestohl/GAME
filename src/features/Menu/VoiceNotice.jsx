import React, { useEffect, useState } from 'react';
import { onVoiceStatus, onVoiceChange } from '../../voice.js';

/**
 * 🪧 Why the narrator isn't the AI voice. Only the screen that talks ever shows it (the TV, or on just phones the
 * leader's phone): after a line the device's own voice had to read, a small note says why, and it goes as soon as
 * the AI voice is back. Without it, a room with one player's switch off just heard the narrator change voices.
 * (A local server with no ElevenLabs key, or a room that has closed, shows nothing.)
 */
const MESSAGES = {
    off: 'AI voice off in this room. It plays when every player turns it on (the flag button on their phone).',
    limit: "The AI voice is used up for today, so this device's own voice is reading.",
    error: "The AI voice didn't load, so this device's own voice is reading.",
};
const SHOW_FOR = 10000;   // after the device's voice stops (a long line read a sentence at a time keeps it up)

const STYLE = {
    position: 'fixed',
    left: '0.75rem',
    bottom: '0.5rem',
    zIndex: 9999,
    maxWidth: 'min(34rem, calc(100vw - 9rem))',
    padding: '0.3rem 0.8rem',
    borderRadius: '1rem',
    color: '#fff',
    fontSize: 'clamp(0.7rem, 2.2vh, 1rem)',
    lineHeight: 1.3,
    background: 'rgba(0, 0, 0, 0.55)',
    border: '1px solid rgba(255, 255, 255, 0.4)',
    backdropFilter: 'blur(10px)',
    WebkitBackdropFilter: 'blur(10px)',
    pointerEvents: 'none',
};

export default function VoiceNotice() {
    const [reason, setReason] = useState(null);

    useEffect(() => {
        let timer = null;
        let showing = false;
        const hideLater = () => {
            clearTimeout(timer);
            timer = setTimeout(() => { showing = false; setReason(null); }, SHOW_FOR);
        };
        const stopStatus = onVoiceStatus((status) => {
            clearTimeout(timer);
            showing = !!MESSAGES[status];
            setReason(showing ? status : null);
            // (in case this device has no voice of its own to say when it's done)
            if (showing) hideLater();
        });
        // While the device's voice is talking the note stays; it goes a while after it stops
        const stopVoice = onVoiceChange((speaking) => {
            if (!showing) return;
            if (speaking) clearTimeout(timer);
            else hideLater();
        });
        return () => {
            clearTimeout(timer);
            stopStatus();
            stopVoice();
        };
    }, []);

    if (!reason) return null;
    return (
        <div className="gt-voice-notice" role="status" aria-live="polite" style={STYLE}>
            🎙️ {MESSAGES[reason]}
        </div>
    );
}
