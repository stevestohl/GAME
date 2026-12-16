import React, { useEffect, useRef, useState } from 'react';
import burglarImg from '../../assets/logos/Burglar_Pink.png';

// 🥷 Before the heist, the Button Burglar lurks behind the TopCake logo:
// he peeks out the right side, pops up over the top for a look around,
// then peeks out the left side and ducks out of sight.
// Wrap the logo with this component; he stays hidden behind it.

export const SNEAK_START_MS = 800;   // wait after page load
export const SNEAK_MS = 4200;        // how long the lurking lasts
const WIDTH = 90;                    // burglar width in px
const HEIGHT = Math.round(WIDTH * 427 / 360);

export default function SneakyBurglar({ children }) {
    const wrapRef = useRef(null);
    const [vars, setVars] = useState(null);

    useEffect(() => {
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        let doneTimer;
        const startTimer = setTimeout(() => {
            const el = wrapRef.current;
            if (!el) return;
            const { width: w, height: h } = el.getBoundingClientRect();
            setVars({
                '--bs-right': `${w / 2 - WIDTH * 0.1}px`,   // peek out the right edge
                '--bs-left': `${-(w / 2 - WIDTH * 0.1)}px`, // peek out the left edge
                '--bs-top': `${-(h / 2 + HEIGHT * 0.02)}px`, // pop up over the top edge
                '--bs-ms': `${SNEAK_MS}ms`,
            });
            doneTimer = setTimeout(() => setVars(null), SNEAK_MS + 100);
        }, SNEAK_START_MS);
        return () => {
            clearTimeout(startTimer);
            clearTimeout(doneTimer);
        };
    }, []);

    return (
        <div ref={wrapRef} className="bs-wrap">
            {vars && (
                <img
                    src={burglarImg}
                    alt=""
                    aria-hidden="true"
                    className="bs-sneaker"
                    style={{ ...vars, width: `${WIDTH}px`, height: `${HEIGHT}px`, marginLeft: `${-WIDTH / 2}px`, marginTop: `${-HEIGHT / 2}px` }}
                />
            )}
            <div className="bs-front">{children}</div>
        </div>
    );
}
