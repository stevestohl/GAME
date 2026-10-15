import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import burglarImg from '../../assets/logos/Burglar_Pink.png';
import { SNEAK_START_MS, SNEAK_MS } from './SneakyBurglar.jsx';

// 🥷 The Button Burglar: shortly after the home page loads he sprints in from
// the left, grabs the "OR / Create New Room" pill and runs off the right edge
// of the screen with it.
//
// targetRef -> the element he steals (used to find where to stop)
// onSteal   -> called the moment he grabs it, so the page can show the empty slot

const START_DELAY_MS = SNEAK_START_MS + SNEAK_MS + 300; // after he's done lurking behind the logo
const RUN_MS = 3400;          // whole run, entrance to exit
const STEAL_AT = 0.4;         // fraction of the run when he grabs the pill
const WIDTH = 130;            // burglar width in px
const HEIGHT = Math.round(WIDTH * 427 / 360); // image aspect ratio
const FIST_X = 0.9;           // where his front fist sits inside the image
const FIST_Y = 0.49;

export default function ButtonBurglar({ targetRef, onSteal }) {
    const [run, setRun] = useState(null);       // { left, top, from, to }
    const [hasLoot, setHasLoot] = useState(false);
    const runnerRef = useRef(null);

    // Drive the run with the Web Animations API using plain pixel values
    // (no CSS variables inside keyframes, which older iOS WebKit mishandles).
    useLayoutEffect(() => {
        const el = runnerRef.current;
        if (!run || !el || typeof el.animate !== 'function') return;
        const anim = el.animate(
            [
                { transform: `translateX(${run.from}px)`, offset: 0 },
                { transform: 'translateX(0px)', offset: 0.35 },
                { transform: 'translateX(0px)', offset: 0.48 },
                { transform: `translateX(${run.to}px)`, offset: 1 },
            ],
            { duration: RUN_MS, easing: 'ease-in-out', fill: 'forwards' }
        );
        return () => anim.cancel();
    }, [run]);

    useEffect(() => {
        // Respect people who have reduced motion turned on
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        let stealTimer;
        let doneTimer;
        const startTimer = setTimeout(() => {
            const el = targetRef.current;
            if (!el) return;
            const r = el.getBoundingClientRect();
            if (r.bottom < 0 || r.top > window.innerHeight) return; // scrolled away: skip the heist

            // Stop so his front fist lands on the middle of the pill
            const left = r.left + r.width / 2 - WIDTH * FIST_X;
            const top = r.top + r.height / 2 - HEIGHT * FIST_Y;
            setRun({
                left,
                top,
                from: -(left + WIDTH + 20),                // fully off the left edge
                to: window.innerWidth - left + 20,         // fully off the right edge
            });

            stealTimer = setTimeout(() => {
                setHasLoot(true);
                if (onSteal) onSteal();
            }, RUN_MS * STEAL_AT);
            doneTimer = setTimeout(() => setRun(null), RUN_MS + 100);
        }, START_DELAY_MS);

        return () => {
            clearTimeout(startTimer);
            clearTimeout(stealTimer);
            clearTimeout(doneTimer);
        };
    }, []);

    if (!run) return null;

    return (
        <div className="bb-stage" aria-hidden="true">
            <div
                className="bb-runner"
                ref={runnerRef}
                style={{
                    left: `${run.left}px`,
                    top: `${run.top}px`,
                    width: `${WIDTH}px`,
                    height: `${HEIGHT}px`,
                }}
            >
                <div className="bb-bob">
                    <img src={burglarImg} alt="" className="bb-img" />
                    {hasLoot && (
                        <span
                            className="gt-loot bb-loot small fw-bold text-center"
                            style={{ left: `${FIST_X * 100}%`, top: `${FIST_Y * 100}%` }}
                        >
                            OR <br />
                            Create New Room
                        </span>
                    )}
                </div>
            </div>
        </div>
    );
}
