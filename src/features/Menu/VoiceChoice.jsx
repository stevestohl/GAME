import React, { useState } from 'react';
import { getVoiceAnswer, setVoiceAnswer } from '../../playerAgreement.js';

/** 🎙️ On the privacy page: what this phone said about the AI voice, and a way to change it */
export default function VoiceChoice() {
    const [answer, setAnswer] = useState(getVoiceAnswer);
    if (!answer) return <p>You haven't been asked on this phone yet. We ask before your first game.</p>;

    const change = (voice) => { setVoiceAnswer(voice); setAnswer(voice); };
    return (
        <>
            <p className="mb-2">Your answer on this phone. A change here counts the next time you join a room.</p>
            <div className="gt-voice-choice" role="radiogroup" aria-label="AI voice">
                {[['yes', 'Allow the AI voice'], ['no', 'No AI voice']].map(([value, label]) => (
                    <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={answer === value}
                        className={answer === value ? 'is-picked' : ''}
                        onClick={() => change(value)}
                    >
                        {answer === value ? '✓ ' : ''}{label}
                    </button>
                ))}
            </div>
        </>
    );
}
