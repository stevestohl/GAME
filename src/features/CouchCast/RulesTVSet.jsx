import React, { useEffect, useRef, useState } from 'react';
import { playChannelChange } from '../../rulesSounds.js';

// 📺 Couch Cast's rules on an old TV set, one rule per channel. As the narrator gets to the next rule, the dial
// clicks round, the screen fizzes with static, "CH 2" flashes up in the corner and the next rule tunes in.
// `rules`: [{ icon, title, text }], one per channel. `channel`: the one that's on (from 0).
// Looks: .cc-tvset in styles/rulesscreens.css.

const STATIC_MS = 380;   // keep in step with cc-tv-static in rulesscreens.css

export default function RulesTVSet({ rules, channel }) {
    const [isSwitching, setIsSwitching] = useState(false);
    const isFirst = useRef(true);

    // A new channel: click, hiss, static (not for the first one, which just warms up)
    useEffect(() => {
        if (isFirst.current) {
            isFirst.current = false;
            return undefined;
        }
        playChannelChange();
        setIsSwitching(true);
        const timer = setTimeout(() => setIsSwitching(false), STATIC_MS);
        return () => clearTimeout(timer);
    }, [channel]);

    const rule = rules[channel] || rules[0];
    // The dial's pointer: from the left of its arc to the right, a notch per channel
    const span = 120;
    const turn = rules.length > 1 ? -span / 2 + (span * channel) / (rules.length - 1) : 0;

    return (
        <div className="cc-tvset-fit">
            <div className="cc-tvset" role="group" aria-label={`Rule ${channel + 1} of ${rules.length}`}>
                <div className="cc-tvset-ears" aria-hidden="true"><span /><span /></div>
                <div className="cc-tvset-cabinet">
                    <div className="cc-tvset-bezel">
                        <div className={`cc-tvset-screen cc-tvset-ch${channel % 3} ${isSwitching ? 'is-switching' : ''}`}>
                            <div className="cc-tvset-show" key={channel} aria-live="polite">
                                <div className="cc-tvset-icon" aria-hidden="true">{rule.icon}</div>
                                <div className="cc-tvset-title">{rule.title}</div>
                                <div className="cc-tvset-text">{rule.text}</div>
                            </div>
                            <div className="cc-tvset-osd" key={`osd-${channel}`} aria-hidden="true">CH {channel + 1}</div>
                            <div className="cc-tvset-static" aria-hidden="true" />
                            <div className="cc-tvset-glass" aria-hidden="true" />
                        </div>
                    </div>
                    <div className="cc-tvset-panel" aria-hidden="true">
                        <div className="cc-tvset-dial-wrap">
                            <div className="cc-tvset-dial-numbers">
                                {rules.map((r, i) => (
                                    <span
                                        key={r.title}
                                        className={i === channel ? 'is-on' : ''}
                                        style={{ '--at': `${rules.length > 1 ? -span / 2 + (span * i) / (rules.length - 1) : 0}deg` }}
                                    >
                                        {i + 1}
                                    </span>
                                ))}
                            </div>
                            <div className="cc-tvset-dial" style={{ '--turn': `${turn}deg` }}><span /></div>
                        </div>
                        <div className="cc-tvset-knob" />
                        <div className="cc-tvset-grille" />
                    </div>
                </div>
                <div className="cc-tvset-legs" aria-hidden="true"><span /><span /></div>
            </div>
        </div>
    );
}
