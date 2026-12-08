import React, { useState } from 'react';
import { isCountingOn, setCounting } from '../../analytics.js';

/** 📊 On the privacy page: whether Google Analytics counts visits from this device, and a way to change it */
export default function AnalyticsChoice() {
    const [on, setOn] = useState(isCountingOn);
    const change = (value) => { setCounting(value); setOn(value); };
    return (
        <div className="gt-voice-choice" role="radiogroup" aria-label="Visit counting">
            {[[true, 'Count visits from this device'], [false, "Don't count this device"]].map(([value, label]) => (
                <button
                    key={label}
                    type="button"
                    role="radio"
                    aria-checked={on === value}
                    className={on === value ? 'is-picked' : ''}
                    onClick={() => change(value)}
                >
                    {on === value ? '✓ ' : ''}{label}
                </button>
            ))}
        </div>
    );
}
