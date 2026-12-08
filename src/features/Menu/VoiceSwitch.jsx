import React, { useRef, useState } from 'react';
import { getVoiceAnswer, setVoiceAnswer } from '../../playerAgreement.js';

/**
 * 🎙️ The AI voice on/off switch: on the home page, and in the flag menu during a game.
 * `tellGame(isOn)`: tells the game being played, so the change counts right away. Resolves true if the game heard it.
 * It's hidden until this phone has been asked (BeforeYouPlay.jsx), so nobody says yes without agreeing to the rules.
 */
export default function VoiceSwitch({ tellGame = null }) {
    const [answer, setAnswer] = useState(getVoiceAnswer);
    const [problem, setProblem] = useState(false);
    const changes = useRef(0);
    if (!answer) return null;

    const isOn = answer === 'yes';
    const change = async () => {
        const next = isOn ? 'no' : 'yes';
        setVoiceAnswer(next);
        setAnswer(next);
        setProblem(false);
        changes.current += 1;
        if (!tellGame) return;
        const mine = changes.current;
        const heard = await tellGame(next === 'yes');
        if (mine === changes.current) setProblem(!heard);
    };

    return (
        <div className="gt-voice-switch">
            <button type="button" role="switch" aria-checked={isOn} aria-describedby="gt-voice-about" className={isOn ? 'is-on' : ''} onClick={change}>
                <span className="gt-voice-name">🎙️ AI voice</span>
                <span className="gt-voice-state">{isOn ? 'On' : 'Off'}</span>
                <span className="gt-voice-track" aria-hidden="true"><i /></span>
            </button>
            <p id="gt-voice-about">
                Reads your nickname and answers out loud on the TV (or the leader's phone), using ElevenLabs. It plays only if everyone in the room turns it on.
            </p>
            {problem && <p className="gt-voice-problem" role="status">Saved, but this game didn't get the change. Leave and join again.</p>}
        </div>
    );
}
