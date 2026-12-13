import React, { useEffect, useRef, useState } from 'react';
import { playDiceRattle } from '../DiceCast/diceSound.js';

/**
 * 🎲 Word Weave's rules, on one big die (the TV's How to Play): a face for each line the narrator reads. When a line
 * ends the die turns to the next face, flipped over one time and tossed into a roll the next, with a rattle as it
 * lands. `face` is the face to show (0 to 5); `faces` is what's written on each one.
 *
 * The cube turns with rotateX then rotateY. Each face is laid on the cube with the opposite turn, so when the cube's
 * turn matches a face's (give or take whole turns) that face is square to the screen and the right way up.
 */
const FACE_TURNS = [[0, 0], [0, -90], [-90, 0], [0, 180], [90, 0], [0, 90]];
const PIPS = [['c'], ['tl', 'br'], ['tl', 'c', 'br'], ['tl', 'tr', 'bl', 'br'], ['tl', 'tr', 'c', 'bl', 'br'], ['tl', 'tr', 'ml', 'mr', 'bl', 'br']];
const FLIP_MS = 850;
const ROLL_MS = 1400;

// The same turn as `base`, give or take whole turns, nearest to where the cube is now
const nearest = (current, base) => base + 360 * Math.round((current - base) / 360);
const either = () => (Math.random() < 0.5 ? -1 : 1);

export default function RulesDie({ face, faces }) {
    const [turn, setTurn] = useState(() => ({ x: 360 * either() + 35, y: -360 * either() - 40, ms: 0, roll: true, step: 0 }));
    const lastFace = useRef(null);

    useEffect(() => {
        const target = Math.max(0, Math.min(FACE_TURNS.length - 1, face));
        if (lastFace.current === target) return undefined;
        const isFirst = lastFace.current === null;
        lastFace.current = target;
        // The first face rolls in; after that a flip, then a roll, then a flip...
        const roll = isFirst || target % 2 === 0;
        const [fx, fy] = FACE_TURNS[target];
        const timers = [];
        // A frame first, so the die's starting tilt is on screen before it turns
        timers.push(setTimeout(() => {
            setTurn((t) => {
                let x = nearest(t.x, fx);
                let y = nearest(t.y, fy);
                if (roll) {
                    x += 360 * either();
                    y += 360 * either();
                }
                return { x, y, ms: roll ? ROLL_MS : FLIP_MS, roll, step: t.step + 1 };
            });
        }, isFirst ? 60 : 0));
        // The rattle as it comes down on the table
        const landing = (roll ? ROLL_MS * 0.45 : FLIP_MS * 0.5) + (isFirst ? 60 : 0);
        timers.push(setTimeout(() => playDiceRattle(roll ? 3 : 1), landing));
        return () => timers.forEach(clearTimeout);
    }, [face]);

    return (
        <div className="ww-die-stage" aria-live="polite">
            {/* The hop restarts by swapping between two copies of its animation (a new key would remount the cube mid-turn) */}
            <div className={`ww-die-hop ${turn.step ? `is-${turn.roll ? 'roll' : 'flip'}-${turn.step % 2}` : ''}`} style={{ '--ww-die-ms': `${turn.ms || ROLL_MS}ms` }}>
                <div
                    className="ww-die-cube"
                    style={{ transform: `rotateX(${turn.x}deg) rotateY(${turn.y}deg)`, transitionDuration: `${turn.ms}ms` }}
                >
                    {faces.slice(0, 6).map((content, i) => {
                        const [fx, fy] = FACE_TURNS[i];
                        return (
                            <div
                                key={content.title}
                                className={`ww-die-face ${i === face ? 'is-up' : ''}`}
                                style={{ transform: `rotateY(${-fy}deg) rotateX(${-fx}deg) translateZ(calc(var(--ww-die) / 2))` }}
                                aria-hidden={i !== face}
                            >
                                <span className="ww-die-pips" aria-hidden="true">
                                    {PIPS[i].map((spot) => <span key={spot} className={`ww-die-pip is-${spot}`} />)}
                                </span>
                                {content.icon && <div className="ww-die-icon">{content.icon}</div>}
                                <div className="ww-die-title">{content.title}</div>
                                {content.text && <div className="ww-die-text">{content.text}</div>}
                                {content.extra}
                            </div>
                        );
                    })}
                </div>
            </div>
            <div key={`shadow-${turn.step}`} className={`ww-die-shadow ${turn.step ? `is-${turn.roll ? 'roll' : 'flip'}` : ''}`} style={{ '--ww-die-ms': `${turn.ms || ROLL_MS}ms` }} />
        </div>
    );
}
