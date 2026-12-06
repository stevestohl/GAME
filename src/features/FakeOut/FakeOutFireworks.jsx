import React, { useEffect, useRef } from 'react';
import { playFireworkBurst, playRocket } from './fakeOutSounds.js';

// 🎆 Fake Out's finale fireworks: a better show than the shared ones (CouchCastFinale.jsx). Glowing sparks (each
// drawn from a soft pre-made glow, added together so they bloom where they cross), rockets with sparkling trails, and
// six kinds of burst: peony (a ball of color), chrysanthemum (trailing sparks), ring, willow (long gold strands that
// droop and glitter), crossette (sparks that split in four) and crackle (white sparks that flicker and pop). An
// opening volley of three, a flash of light in the sky for each big one, and a bang for each (fakeOutSounds.js) when
// `sound` is on. It sizes itself to the screen, keeps the spark count in check on slow TVs, and fades away at the end.

const COLORS = ['#ffd23f', '#ff4f5e', '#4dabf7', '#69db7c', '#f783ac', '#ffa94d', '#b197fc', '#ffffff', '#3ddcff'];
const GOLD = '#ffcf6b';
const KINDS = ['peony', 'chrysanthemum', 'ring', 'willow', 'crossette', 'crackle', 'peony', 'chrysanthemum'];
const MAX_SPARKS = 1700;
const rand = (min, max) => min + Math.random() * (max - min);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

// A soft round glow in one color, drawn once and stamped for every spark
const glows = new Map();
const glowFor = (color) => {
    if (glows.has(color)) return glows.get(color);
    const size = 64;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.18, color);
    grad.addColorStop(0.45, `${color}55`);
    grad.addColorStop(1, `${color}00`);
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    glows.set(color, c);
    return c;
};

export default function FakeOutFireworks({ durationMs = 15000, sound = false, className = '' }) {
    const canvasRef = useRef(null);
    const flashRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
        const ctx = canvas.getContext('2d');
        let width = 0;
        let height = 0;
        let unit = 1;   // one "spark size", from the screen's size
        const resize = () => {
            const scale = Math.min(2, window.devicePixelRatio || 1);
            width = canvas.clientWidth || window.innerWidth;
            height = canvas.clientHeight || window.innerHeight;
            canvas.width = width * scale;
            canvas.height = height * scale;
            ctx.setTransform(scale, 0, 0, scale, 0, 0);
            unit = Math.max(0.6, Math.min(width, height) / 700);
        };
        resize();
        window.addEventListener('resize', resize);

        const rockets = [];
        const sparks = [];
        const started = performance.now();
        let last = started;
        let nextLaunch = 0;
        let frame = null;
        let volleyDone = false;

        const flash = (strength) => {
            const el = flashRef.current;
            if (!el) return;
            el.style.transition = 'none';
            el.style.opacity = String(Math.min(0.35, strength));
            void el.offsetWidth;
            el.style.transition = 'opacity 0.6s ease-out';
            el.style.opacity = '0';
        };

        const launch = (x = width * rand(0.12, 0.88), kind = pick(KINDS)) => {
            const apex = height * rand(0.12, 0.42);
            const vy = -Math.sqrt(2 * height * 0.9 * (height - apex));
            rockets.push({ x, y: height + 10, vx: rand(-30, 30), vy, kind, color: pick(COLORS), trail: [] });
            if (sound && Math.random() < 0.6) playRocket({ pan: x / width * 2 - 1 });
        };

        const spark = (props) => {
            if (sparks.length >= MAX_SPARKS) return;
            sparks.push({ age: 0, drag: 0.985, gravity: 0.25, size: 2.6, flicker: false, trail: false, split: 0, ...props });
        };

        const burst = (r) => {
            const big = r.kind === 'willow' || r.kind === 'chrysanthemum' || Math.random() < 0.3;
            const speed = Math.min(width, height) * rand(0.36, 0.5) * (big ? 1.15 : 1);
            const second = Math.random() < 0.45 ? pick(COLORS) : r.color;
            const count = Math.round(({ ring: 60, crossette: 26, willow: 110, crackle: 90 }[r.kind] || 120) * Math.min(1.3, unit));
            const tilt = rand(0, Math.PI);
            for (let i = 0; i < count; i++) {
                const angle = (i / count) * Math.PI * 2 + rand(-0.04, 0.04);
                let vx = Math.cos(angle);
                let vy = Math.sin(angle);
                let v = speed * rand(0.55, 1);
                const base = { x: r.x, y: r.y, color: i % 2 ? r.color : second, life: rand(1.2, 1.9) };
                if (r.kind === 'ring') {
                    // A circle seen at a tilt
                    v = speed * 0.85;
                    const ex = Math.cos(angle);
                    const ey = Math.sin(angle) * 0.45;
                    vx = ex * Math.cos(tilt) - ey * Math.sin(tilt);
                    vy = ex * Math.sin(tilt) + ey * Math.cos(tilt);
                    spark({ ...base, vx: vx * v, vy: vy * v, life: rand(1.3, 1.6), size: 3 });
                } else if (r.kind === 'willow') {
                    spark({ ...base, color: GOLD, vx: vx * v * 0.75, vy: vy * v * 0.75, life: rand(2.4, 3.3), drag: 0.965, gravity: 0.18, size: 2.2, trail: true, flicker: true });
                } else if (r.kind === 'crossette') {
                    spark({ ...base, vx: vx * v * 0.8, vy: vy * v * 0.8, life: 0.75, size: 3.4, split: 4 });
                } else if (r.kind === 'crackle') {
                    spark({ ...base, color: '#ffffff', vx: vx * v, vy: vy * v, life: rand(1, 1.6), flicker: true, size: 2.4 });
                } else {
                    spark({ ...base, vx: vx * v, vy: vy * v, trail: r.kind === 'chrysanthemum', size: r.kind === 'chrysanthemum' ? 2.4 : 3 });
                }
            }
            // A glowing heart to every burst, and the sky lights up
            spark({ x: r.x, y: r.y, vx: 0, vy: 0, color: '#ffffff', life: 0.35, size: 26, gravity: 0, drag: 1 });
            flash(big ? 0.22 : 0.1);
            if (sound) playFireworkBurst({ pan: r.x / width * 2 - 1, size: big ? 1 : 0.6, crackle: r.kind === 'crackle' || r.kind === 'willow' });
        };

        const drawGlow = (x, y, color, size, alpha) => {
            const s = size * unit * 4;
            ctx.globalAlpha = alpha;
            ctx.drawImage(glowFor(color), x - s / 2, y - s / 2, s, s);
        };

        const tick = (now) => {
            const dt = Math.min(0.05, (now - last) / 1000);
            last = now;
            const elapsed = now - started;

            // Fade the last frame a little, for trails (on a see-through canvas)
            ctx.globalCompositeOperation = 'destination-out';
            ctx.globalAlpha = 1;
            ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
            ctx.fillRect(0, 0, width, height);
            ctx.globalCompositeOperation = 'lighter';

            // An opening volley of three, then a steady show that thins out
            if (!volleyDone) {
                volleyDone = true;
                [0.25, 0.5, 0.75].forEach((x, i) => setTimeout(() => launch(width * x, ['chrysanthemum', 'willow', 'peony'][i]), i * 160));
                nextLaunch = 1400;
            }
            if (elapsed < durationMs && elapsed >= nextLaunch) {
                launch();
                if (elapsed < 5000 && Math.random() < 0.45) launch();
                nextLaunch = elapsed + (elapsed < 6000 ? 380 : 700) + rand(0, 380);
            }

            for (let i = rockets.length - 1; i >= 0; i--) {
                const r = rockets[i];
                r.vy += height * 0.9 * dt;
                r.x += r.vx * dt + Math.sin(elapsed / 60 + i) * 0.3;
                r.y += r.vy * dt;
                // A sparkling trail
                if (Math.random() < 0.7) spark({ x: r.x, y: r.y, vx: rand(-20, 20), vy: rand(10, 40), color: GOLD, life: rand(0.3, 0.6), size: 1.6, gravity: 0.1 });
                drawGlow(r.x, r.y, '#fff1c2', 3.4, 1);
                if (r.vy >= -height * 0.05) {
                    burst(r);
                    rockets.splice(i, 1);
                }
            }

            for (let i = sparks.length - 1; i >= 0; i--) {
                const s = sparks[i];
                s.age += dt;
                if (s.age >= s.life) {
                    // A crossette's spark splits in four as it dies
                    if (s.split) {
                        const v = Math.min(width, height) * 0.14;
                        for (let k = 0; k < s.split; k++) {
                            const a = (k / s.split) * Math.PI * 2 + Math.PI / 4;
                            spark({ x: s.x, y: s.y, vx: Math.cos(a) * v + s.vx * 0.3, vy: Math.sin(a) * v + s.vy * 0.3, color: s.color, life: rand(0.7, 1), size: 2.4 });
                        }
                    }
                    sparks.splice(i, 1);
                    continue;
                }
                const px = s.x;
                const py = s.y;
                s.vx *= s.drag;
                s.vy = s.vy * s.drag + height * s.gravity * dt;
                s.x += s.vx * dt;
                s.y += s.vy * dt;
                const fade = 1 - s.age / s.life;
                let alpha = fade < 0.3 ? fade / 0.3 : 1;
                if (s.flicker) alpha *= Math.random() < 0.35 ? 0.15 : 1;
                if (s.trail) {
                    ctx.globalAlpha = alpha * 0.5;
                    ctx.strokeStyle = s.color;
                    ctx.lineWidth = 1.2 * unit;
                    ctx.beginPath();
                    ctx.moveTo(px, py);
                    ctx.lineTo(s.x, s.y);
                    ctx.stroke();
                }
                drawGlow(s.x, s.y, s.color, s.size * (0.6 + fade * 0.4), alpha);
            }
            ctx.globalAlpha = 1;

            if (elapsed < durationMs || rockets.length || sparks.length) frame = requestAnimationFrame(tick);
            else ctx.clearRect(0, 0, width, height);
        };
        frame = requestAnimationFrame(tick);

        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener('resize', resize);
        };
    }, [durationMs, sound]);

    return (
        <>
            <div ref={flashRef} className="fo-fireworks-flash" aria-hidden="true" />
            <canvas ref={canvasRef} className={`fo-fireworks ${className}`} aria-hidden="true" />
        </>
    );
}
