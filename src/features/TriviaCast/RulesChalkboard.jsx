import React, { useEffect, useRef } from 'react';
import { playBoardFlip } from '../../rulesSounds.js';

// 🧽 Trivia's rules on a classroom chalkboard that swings over on its pivots for each rule, the way the old
// two-sided boards did, and the rule being read is chalked on the clean side as it comes round.
// Used by Trivia Cast's TV (in step with the narrator) and by phones-only Trivia (on a timer).
// `rules`: [{ icon, title, text }]. `index`: the rule that's up (from 0). It can keep counting past the last rule, to go
// round again with the board still swinging the same way. `onTap`: the board was tapped.
// Looks: .tq-chalk in styles/rulesscreens.css.

function Face({ rules, turn, side }) {
    if (turn < 0) return <div className={`tq-chalk-face is-${side}`} />;
    const number = (turn % rules.length) + 1;
    const rule = rules[number - 1];
    const total = rules.length;
    return (
        <div className={`tq-chalk-face is-${side}`}>
            {/* Keyed by the turn, so the chalk writes itself out again each time a rule goes on this side */}
            <div className="tq-chalk-writing" key={turn}>
                <div className="tq-chalk-count">Rule {number} of {total}</div>
                <div className="tq-chalk-title"><span aria-hidden="true">{rule.icon}</span> {rule.title}</div>
                <div className="tq-chalk-text">{rule.text}</div>
            </div>
        </div>
    );
}

export default function RulesChalkboard({ rules, index, onTap }) {
    const isFirst = useRef(true);
    useEffect(() => {
        if (isFirst.current) {
            isFirst.current = false;
            return;
        }
        playBoardFlip();
    }, [index]);

    // Even rules go on the front, odd ones on the back. The side turned away keeps the rule before, so it's still
    // there as the board swings over; the side coming round is clean, and the new rule is chalked on once it lands.
    const frontTurn = index % 2 === 0 ? index : index - 1;
    const backTurn = index % 2 === 1 ? index : index - 1;
    const number = (index % rules.length) + 1;

    return (
        <div className="tq-chalk-fit">
            <div
                className={`tq-chalk ${onTap ? 'is-tappable' : ''}`}
                role="group"
                aria-label={`Rule ${number} of ${rules.length}`}
                onClick={onTap}
            >
                <div className="tq-chalk-stand" aria-hidden="true"><span /><span /></div>
                <div className="tq-chalk-swing">
                    <div
                        className={`tq-chalk-board ${index % 2 === 0 ? 'is-front-up' : 'is-back-up'}`}
                        style={{ transform: `rotateX(${index * 180}deg)` }}
                        aria-live="polite"
                    >
                        <Face rules={rules} turn={frontTurn} side="front" />
                        <Face rules={rules} turn={backTurn} side="back" />
                    </div>
                    <span className="tq-chalk-pivot is-left" aria-hidden="true" />
                    <span className="tq-chalk-pivot is-right" aria-hidden="true" />
                </div>
                <div className="tq-chalk-tray" aria-hidden="true">
                    <span className="tq-chalk-stick" />
                    <span className="tq-chalk-stick is-short" />
                    <span className="tq-chalk-eraser" />
                </div>
            </div>
        </div>
    );
}
