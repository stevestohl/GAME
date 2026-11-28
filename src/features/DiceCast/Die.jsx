import React, { useEffect, useRef, useState } from 'react';

/**
 * 🎲 One die, drawn as a little 3D cube in CSS. Each new roll (`rollKey` changes) it tumbles a couple of turns and
 * lands showing `value`; a held die stays put, lifted, with a gold ring. `value` null: a blank die (no roll yet).
 *
 * Faces sit like a real die: opposite sides add up to 7 (1 front, 6 back, 2 right, 5 left, 3 top, 4 bottom).
 */
const PIPS = {
    1: ['c'],
    2: ['tl', 'br'],
    3: ['tl', 'c', 'br'],
    4: ['tl', 'tr', 'bl', 'br'],
    5: ['tl', 'tr', 'c', 'bl', 'br'],
    6: ['tl', 'tr', 'ml', 'mr', 'bl', 'br'],
};
// The turn that brings each face to the front
const FACING = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };
const FACES = [1, 2, 3, 4, 5, 6];
const spin = () => (Math.random() < 0.5 ? -1 : 1) * 360 * (1 + Math.floor(Math.random() * 2));

export default function Die({ value, held = false, rollKey = 0, size = 64, onClick, disabled = false, label, still = false }) {
    // Whole turns added at every roll, so the cube tumbles on the way to its new face
    const [turns, setTurns] = useState({ x: 0, y: 0, z: 0 });
    const [isTumbling, setIsTumbling] = useState(false);
    const lastRoll = useRef(rollKey);
    useEffect(() => {
        if (rollKey === lastRoll.current) return undefined;
        lastRoll.current = rollKey;
        if (held || still || !value) return undefined;
        setTurns((t) => ({ x: t.x + spin(), y: t.y + spin(), z: (Math.random() - 0.5) * 24 }));
        setIsTumbling(true);
        const timer = setTimeout(() => setIsTumbling(false), 1100);
        return () => clearTimeout(timer);
    }, [rollKey]);

    const [fx, fy] = FACING[value] || FACING[1];
    // The little tilt goes first, so it turns the die on the table whichever face is up
    const transform = `rotateZ(${value ? turns.z : 0}deg) rotateX(${fx + turns.x}deg) rotateY(${fy + turns.y}deg)`;
    const Tag = onClick ? 'button' : 'div';
    return (
        <Tag
            type={onClick ? 'button' : undefined}
            className={`dc-die ${held ? 'is-held' : ''} ${value ? '' : 'is-blank'} ${isTumbling ? 'is-tumbling' : ''} ${onClick ? 'is-tappable' : ''}`}
            style={{ '--dc-size': typeof size === 'number' ? `${size}px` : size }}
            onClick={onClick}
            disabled={onClick ? disabled : undefined}
            aria-pressed={onClick ? held : undefined}
            aria-label={label || (value ? `Die showing ${value}${held ? ', held' : ''}` : 'Die, not rolled yet')}
        >
            <span className="dc-die-hop">
                <span className="dc-cube" style={{ transform }}>
                    {FACES.map((face) => (
                        <span key={face} className={`dc-face dc-face-${face}`}>
                            {value && PIPS[face].map((spot) => <span key={spot} className={`dc-pip dc-pip-${spot}`} />)}
                        </span>
                    ))}
                </span>
            </span>
            {held && <span className="dc-held-tag">Held</span>}
        </Tag>
    );
}

/** A flat die face, for the card and the rules (no 3D) */
export function FlatDie({ value, size = 28, className = '' }) {
    return (
        <span className={`dc-flat ${className}`} style={{ '--dc-size': typeof size === 'number' ? `${size}px` : size }} aria-label={value ? `${value}` : undefined}>
            {value && PIPS[value].map((spot) => <span key={spot} className={`dc-pip dc-pip-${spot}`} />)}
        </span>
    );
}
