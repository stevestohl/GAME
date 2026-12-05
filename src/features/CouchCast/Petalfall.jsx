import React, { useMemo } from 'react';

// 🌸 Petals drifting down behind the Full Bloom deck's lobby (the spring version of Snowfall.jsx).
// It sits under the cards, so it never covers the QR code. Colours and motion: styles/springdeck.css.
const PETALS = 46;
const COLORS = ['#ff9cc8', '#ff5fa2', '#c39bff', '#fffaf0', '#ffd23f', '#ffb07a'];
const rand = (min, max) => min + Math.random() * (max - min);

export default function Petalfall() {
    const petals = useMemo(() => Array.from({ length: PETALS }, (_, i) => {
        const size = rand(10, 22);
        const dur = rand(11, 22);
        return {
            left: `${rand(-2, 100)}%`,
            width: size,
            height: size * 0.62,
            background: COLORS[i % COLORS.length],
            opacity: rand(0.7, 0.95),
            animationDuration: `${dur}s, ${rand(1.6, 3.2)}s`,
            animationDelay: `${-rand(0, dur)}s, ${-rand(0, 3)}s`,   // already falling when the lobby appears
            '--sway': `${rand(-70, 70)}px`,
            '--spin': `${rand(-540, 540)}deg`,
        };
    }), []);

    return (
        <div className="cc-petals" aria-hidden="true">
            {petals.map((style, i) => <span key={i} className="cc-petal" style={style} />)}
        </div>
    );
}
