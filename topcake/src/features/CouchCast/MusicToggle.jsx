import React, { useEffect, useState } from 'react';
import { isMusicMuted, setMusicMuted, onMusicMuteChange } from '../../musicMute.js';

/** 🎵🔇 Music on/off, pinned to the top right of the TV screen (the lobby song and the timer music) */
export default function MusicToggle() {
    const [muted, setMuted] = useState(isMusicMuted());
    useEffect(() => onMusicMuteChange(setMuted), []);

    return (
        <div className="cc-caster-controls">
            <button
                type="button"
                className={`cc-caster-button ${muted ? 'is-on' : ''}`}
                onClick={() => setMusicMuted(!muted)}
                aria-label={muted ? 'Turn the music on' : 'Mute the music'}
                aria-pressed={muted}
                title={muted ? 'Turn the music on' : 'Mute the music'}
            >
                {muted ? '🔇' : '🎵'}
            </button>
        </div>
    );
}
