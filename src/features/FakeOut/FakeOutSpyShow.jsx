import React, { useEffect, useRef } from 'react';
import { makeDirector } from '../TriviaCast/QuizScenes.jsx';
import { AgentTall, AgentShort, TrenchKids, FallenStache, Dust, wear } from './FakeOutSpies.jsx';

// 🕵️ Fake Out's lobby show, in the space under the players card: two very bad spies, and two kids in a trench coat
// who are definitely one grown-up. Agent Tall lives behind the QR card, Agent Short off to the right, and the kids
// wander through from either side. They take turns at:
//   bump:    the two agents tiptoe in backwards, looking the wrong way, and back into each other. Short's mustache
//            falls off and goes back on upside down.
//   paper:   both agents "read" THE DAILY FAKE, eyes through the holes, while the kids stroll past between them
//   inspect: Agent Tall gives the trench coat the magnifying glass. "Good evening, fellow adult." "Carry on, sir."
//            Sometimes the coat wobbles off and falls over.
//   lolly:   a hand with a lollipop pokes out between the buttons and gets slapped back in; Agent Short strolls up
//            on his walkie-talkie and makes small talk
// Like the Couch Cast crew it's one SVG laid over the lobby *behind* the cards, so it can't cover the QR code.
// Drawing units: the agents are ~100 units tall with their feet at (0, 0), and the coat ~158.

const linear = (t) => t;
const easeIn = (t) => t * t;
const easeOut = (t) => 1 - (1 - t) ** 3;
const rand = (min, max) => min + Math.random() * (max - min);

// Where each one's words come out: [beside the face, mouth height], in drawing units from the feet, facing right
const MOUTH = { tall: [13, -79], short: [16, -61], kids: [14, -123], gap: [12, -47] };
const BUBBLE_FONT = 12.5;

/** A speech bubble beside a face: its geometry is set when it's used (FakeOutSpyShow's say) */
function Bubble({ elRef }) {
    return (
        <g ref={elRef} className="crew-bark">
            <rect y={-12.5} height={25} rx={8} fill="#fff" stroke="#16161d" strokeWidth={2.2} />
            <path fill="#fff" stroke="#16161d" strokeWidth={2.2} strokeLinejoin="round" />
            <text y={4.4} textAnchor="middle" fontSize={BUBBLE_FONT} fontWeight={900} fill="#16161d" fontFamily="system-ui, sans-serif" />
        </g>
    );
}

export default function FakeOutSpyShow({ stageRef, screenRef }) {
    const svgRef = useRef(null);
    const tallRef = useRef(null);
    const shortRef = useRef(null);
    const kidsRef = useRef(null);
    const stacheRef = useRef(null);
    const dustRef = useRef(null);
    const bubbleRefs = [useRef(null), useRef(null)];

    useEffect(() => {
        const svg = svgRef.current;
        if (!svg || !stageRef.current || !screenRef.current) return undefined;
        const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

        // --- Where everything goes, measured from the page (redone when the screen changes size) ---
        let L = null;
        const measure = () => {
            const root = svg.parentElement.getBoundingClientRect();
            const stage = stageRef.current.getBoundingClientRect();
            const screen = screenRef.current.getBoundingClientRect();
            // Keep clear of the room code pill in the bottom corner
            const pill = document.querySelector('.cc-room-code')?.getBoundingClientRect();
            const usable = stage.width - (pill ? Math.min(pill.width * 0.75, stage.width * 0.2) : 0);
            const s = Math.max(0.3, Math.min(stage.height / 165, usable / 300));
            L = {
                width: root.width,
                s,
                left: stage.left - root.left,
                usable,
                floorY: stage.bottom - root.top - 2,
                stageTop: stage.top - root.top,
                offLeft: screen.right - root.left - 70 * s,   // all the way behind the QR card
                offRight: root.width + 90 * s,
            };
            svg.setAttribute('viewBox', `0 0 ${root.width} ${root.height}`);
        };
        const at = (share) => L.left + L.usable * share;

        // --- The cast ---
        const actor = (name, el, side) => ({ name, el, side, x: 0, y: 0, rot: 0, lift: 0, flip: 1, on: false, still: false });
        const tall = actor('tall', tallRef.current, 'left');
        const short = actor('short', shortRef.current, 'right');
        const kids = actor('kids', kidsRef.current, 'right');
        const cast = [tall, short, kids];
        const bubbles = bubbleRefs.map((r) => r.current);
        const stache = { el: stacheRef.current };
        const dust = dustRef.current;

        // `still`: holding a newspaper, which mustn't be mirrored (its headline would read backwards)
        const draw = (a) => a.el.setAttribute('transform',
            `translate(${a.x} ${a.y - a.lift * L.s}) rotate(${a.rot}) scale(${(a.still ? 1 : a.flip) * L.s} ${L.s})`);
        const offX = (side) => (side === 'left' ? L.offLeft : L.offRight);
        const across = (side) => (side === 'left' ? 'right' : 'left');
        const snap = () => cast.forEach((a) => {
            a.y = L.floorY;
            if (!a.on) a.x = offX(a.side);
            draw(a);
        });
        const look = (a, where) => a.el.setAttribute('data-look', where);
        const pose = (a, name, on) => a.el.classList.toggle(name, on);
        const face = (a, dir) => { a.flip = dir; draw(a); };

        measure();
        wear(tall.el, []);
        wear(short.el, ['stache']);
        wear(kids.el, []);
        if (reduceMotion) {
            [[tall, 0.18, 1], [short, 0.42, -1], [kids, 0.74, -1]].forEach(([a, share, flip]) => {
                a.on = true;
                a.x = at(share);
                a.flip = flip;
            });
        }
        snap();
        svg.classList.add('is-ready');   // everyone's in place: show the scene (.cc-crew stays hidden till then)

        const d = makeDirector();
        const observer = new ResizeObserver(() => { measure(); snap(); });
        observer.observe(svg.parentElement);
        observer.observe(stageRef.current);
        if (reduceMotion) {
            return () => { d.stop(); observer.disconnect(); };
        }

        // --- Moves ---
        // Walk to x. `backwards`: facing the other way (looking where they've been, not where they're going)
        const walk = async (a, x, { speed = 60, gait = 'crew-walking', backwards = false } = {}) => {
            const from = a.x;
            if (Math.abs(x - from) < 1) return;
            a.on = true;
            const dir = x < from ? -1 : 1;
            a.flip = backwards ? -dir : dir;
            look(a, 'right');
            a.el.classList.add(gait);
            await d.tween((Math.abs(x - from) / (speed * L.s)) * 1000, linear, (t) => { a.x = from + (x - from) * t; draw(a); });
            a.el.classList.remove(gait);
            look(a, 'front');
        };
        const enter = (a) => {
            a.x = offX(a.side);
            a.y = L.floorY;
            a.rot = 0;
            draw(a);
        };
        const leave = async (a, side, options) => {
            await walk(a, offX(side), options);
            a.side = side;
            a.on = false;
        };
        const hop = (a, height = 12, ms = 360) => d.tween(ms, linear, (t) => { a.lift = Math.sin(Math.PI * t) * height; draw(a); });

        // A bubble beside the face: on the side they're facing if it fits on the stage without covering anyone else,
        // else the other side if that does, else over their head, else whichever side fits
        const HALF_WIDTH = { tall: 24, short: 27, kids: 34 };
        const HEAD_TOP = { tall: -106, short: -94, kids: -159 };
        const say = async (a, text, ms = 1500, { from = a.name, bubble = 0 } = {}) => {
            const el = bubbles[bubble];
            if (!el) return;
            const [mx, my] = MOUTH[from];
            const k = Math.max(0.6, L.s);
            const w = Math.round(text.length * BUBBLE_FONT * 0.6 + 18);
            const span = (dir) => {
                const ax = a.x + mx * dir * L.s;
                const far = ax + dir * (w + 12) * k;
                return [Math.min(ax, far), Math.max(ax, far)];
            };
            const fits = (dir) => {
                const [lo, hi] = span(dir);
                return lo >= L.left && hi <= L.width - 6;
            };
            // Clear: nobody else on stage is under it (a bubble above someone's hat is fine)
            const sideY = a.y - a.lift * L.s + my * L.s;
            const isClear = (dir) => {
                const [lo, hi] = span(dir);
                return cast.every((other) => other === a || !other.on
                    || other.x + HALF_WIDTH[other.name] * L.s < lo || other.x - HALF_WIDTH[other.name] * L.s > hi
                    || other.y - other.lift * L.s + HEAD_TOP[other.name] * L.s > sideY + 13 * k);
            };
            const facing = a.still ? 1 : a.flip;
            const choices = [facing, -facing];
            // Neither side clear (two of them face to face): over their head instead, if it fits under the players card
            const overY = a.y - a.lift * L.s + HEAD_TOP[a.name] * L.s - 24 * k;
            const overLeft = a.x - (w / 2) * k;
            const overRight = a.x + (w / 2) * k;
            const fitsOver = overY - 13 * k >= L.stageTop && overLeft >= L.left && overRight <= L.width - 6
                && cast.every((other) => {
                    if (other === a || !other.on) return true;
                    const headTop = other.y + HEAD_TOP[other.name] * L.s;
                    const apart = other.x + 16 * L.s < overLeft || other.x - 16 * L.s > overRight;
                    return apart || headTop + 34 * L.s < overY - 13 * k || headTop > overY + 13 * k;
                });
            const dir = choices.find((c) => fits(c) && isClear(c)) ?? (fitsOver ? 0 : null) ?? choices.find(fits) ?? facing;
            const x0 = dir > 0 ? 11 : dir < 0 ? -11 - w : -w / 2;
            el.querySelector('rect').setAttribute('x', x0);
            el.querySelector('rect').setAttribute('width', w);
            el.querySelector('path').setAttribute('d', dir > 0 ? 'M 0 1 L 12.5 -5 L 12.5 6 Z' : dir < 0 ? 'M 0 1 L -12.5 -5 L -12.5 6 Z' : 'M -6 11.5 L 0 22 L 6 11.5 Z');
            const label = el.querySelector('text');
            label.setAttribute('x', x0 + w / 2);
            label.textContent = text;
            const [bx, by] = dir === 0 ? [a.x, overY] : [a.x + mx * dir * L.s, sideY];
            el.setAttribute('transform', `translate(${bx} ${by}) scale(${k})`);
            el.classList.add('is-on');
            await d.wait(ms);
            el.classList.remove('is-on');
        };

        // Agent Short's mustache falls off and lands at his feet
        const dropStache = (a) => {
            const x = a.x + 4 * a.flip * L.s;
            const y0 = a.y + MOUTH.short[1] * L.s;
            const spin = a.flip * 160;
            wear(a.el, ['gasp']);
            stache.el.style.display = '';
            return d.tween(520, easeIn, (t) => {
                stache.el.setAttribute('transform', `translate(${x + a.flip * 14 * L.s * t} ${y0 + (L.floorY - 2 * L.s - y0) * t}) rotate(${spin * t}) scale(${L.s})`);
            });
        };
        const puff = (x) => {
            dust.style.display = '';
            dust.setAttribute('transform', `translate(${x} ${L.floorY}) scale(${L.s})`);
            dust.classList.remove('is-on');
            void dust.getBoundingClientRect();   // so the animation starts again
            dust.classList.add('is-on');
            d.wait(750).then(() => { dust.style.display = 'none'; dust.classList.remove('is-on'); });
        };

        // The coat wobbles, tips over (away from Agent Tall, so it lands on clear floor), lies there a moment and
        // springs back up
        const topple = async (a) => {
            const dir = tall.on ? (tall.x < a.x ? 1 : -1) : (a.x > at(0.5) ? -1 : 1);
            face(a, dir);
            say(a, 'Whoa!', 1100, { bubble: 1 });
            await d.tween(800, linear, (t) => { a.rot = Math.sin(t * Math.PI * 4) * 9 * (1 - t * 0.4); draw(a); });
            await d.tween(360, easeIn, (t) => { a.rot = dir * 86 * t; draw(a); });
            puff(a.x + dir * 105 * L.s);
            wear(a.el, ['gasp']);
            await d.wait(800);
            await d.tween(460, easeOut, (t) => { a.rot = dir * 86 * (1 - t); draw(a); });
            wear(a.el, []);
            await say(a, 'Nailed it.', 1200, { bubble: 1 });
        };

        // --- The scenes ---
        const bump = async () => {
            // Both tiptoe in backwards, looking the wrong way...
            enter(tall);
            enter(short);
            wear(tall.el, []);
            wear(short.el, ['stache']);
            const middle = at(0.48);
            await Promise.all([
                walk(tall, middle - 14 * L.s, { gait: 'fo-tiptoe', speed: 30, backwards: true }),
                walk(short, middle + 16 * L.s, { gait: 'fo-tiptoe', speed: 30, backwards: true }),
            ]);
            // ...BUMP. Up they jump, and off comes the mustache
            wear(tall.el, ['gasp']);
            await Promise.all([hop(tall, 14), hop(short, 16), dropStache(short), say(tall, 'AAH!', 1000), say(short, 'EEK!', 1000, { bubble: 1 })]);
            face(tall, 1);
            face(short, -1);
            wear(tall.el, []);
            await d.wait(600);
            await say(short, 'My mustache!', 1400, { bubble: 1 });
            // He bends down for it and sticks it back on (upside down)
            await d.tween(300, easeOut, (t) => { short.rot = -short.flip * 22 * t; draw(short); });
            stache.el.style.display = 'none';
            await d.tween(300, easeOut, (t) => { short.rot = -short.flip * 22 * (1 - t); draw(short); });
            wear(short.el, ['upside']);
            await d.wait(500);
            await say(tall, 'Perfect disguise.', 1600);
            wear(tall.el, ['shh']);
            await say(tall, 'Shh!', 1000);
            wear(tall.el, []);
            // Off they creep, their separate ways
            await Promise.all([leave(tall, 'left', { gait: 'fo-tiptoe', speed: 38 }), leave(short, 'right', { gait: 'fo-tiptoe', speed: 38 })]);
            wear(short.el, ['stache']);
        };

        const paper = async () => {
            // Two agents reading THE DAILY FAKE, eyes through the holes
            enter(tall);
            enter(short);
            wear(tall.el, ['paper']);
            wear(short.el, ['paper']);
            tall.still = true;
            short.still = true;
            await Promise.all([walk(tall, at(0.22), { speed: 45 }), walk(short, at(0.56), { speed: 45 })]);
            await d.wait(900);
            // The kids stroll past, right between them
            enter(kids);
            const goingTo = across(kids.side);
            const eyesOn = kids.side === 'right' ? 'right' : 'left';
            look(tall, eyesOn);
            look(short, eyesOn);
            await walk(kids, at(0.39), { speed: 38 });
            look(tall, 'right');
            look(short, 'left');
            await say(kids, 'Nothing to see here.', 1800, { bubble: 1 });
            const exit = leave(kids, goingTo, { speed: 40 });
            await d.wait(500);
            look(tall, goingTo === 'left' ? 'left' : 'right');
            look(short, goingTo === 'left' ? 'left' : 'right');
            await exit;
            // Down come the papers
            tall.still = false;
            short.still = false;
            wear(tall.el, []);
            wear(short.el, ['stache']);
            face(tall, 1);
            face(short, -1);
            await d.wait(400);
            await say(tall, 'Did you see that?', 1600);
            await say(short, 'See what?', 1300, { bubble: 1 });
            await d.wait(300);
            await Promise.all([leave(tall, 'left', { speed: 55 }), leave(short, 'right', { speed: 55 })]);
        };

        const inspect = async () => {
            // The coat waddles in...
            enter(kids);
            const goingTo = across(kids.side);
            await walk(kids, at(kids.side === 'right' ? 0.62 : 0.42), { speed: 38 });
            // ...and Agent Tall creeps up with his magnifying glass
            enter(tall);
            wear(tall.el, ['glass']);
            await walk(tall, kids.x - 58 * L.s, { gait: 'fo-tiptoe', speed: 36 });
            face(tall, 1);
            face(kids, -1);
            pose(tall, 'fo-scanning', true);
            await say(tall, 'Hmm...', 1800);
            pose(tall, 'fo-scanning', false);
            await say(kids, 'Good evening, fellow adult.', 2100, { bubble: 1 });
            wear(kids.el, ['peek']);
            look(kids, 'right');
            await d.wait(800);
            wear(kids.el, []);
            await say(tall, 'Carry on, sir.', 1500);
            wear(tall.el, []);
            // He goes home; they head off (and sometimes don't get far)
            const tallHome = leave(tall, 'left', { speed: 55 });
            if (Math.random() < 0.6) {
                await walk(kids, kids.x + (goingTo === 'right' ? 1 : -1) * 40 * L.s, { speed: 44 });
                await topple(kids);
            }
            await Promise.all([tallHome, leave(kids, goingTo, { speed: 44 })]);
        };

        const lolly = async () => {
            enter(kids);
            const goingTo = across(kids.side);
            await walk(kids, at(kids.side === 'right' ? 0.46 : 0.34), { speed: 38 });
            face(kids, 1);
            await d.wait(700);
            // A pair of eyes in the gap looks round, then out comes a lollipop
            wear(kids.el, ['peek']);
            look(kids, 'left');
            await d.wait(600);
            look(kids, 'right');
            await d.wait(600);
            look(kids, 'front');
            wear(kids.el, ['peek', 'lolly']);
            await say(kids, "I'm hungry.", 1500, { from: 'gap', bubble: 1 });
            pose(kids, 'fo-slap', true);
            await d.wait(140);
            wear(kids.el, ['peek']);
            await d.wait(160);
            pose(kids, 'fo-slap', false);
            await say(kids, 'SHH!', 1000, { bubble: 1 });
            wear(kids.el, []);
            // Agent Short strolls up on his walkie-talkie
            enter(short);
            wear(short.el, ['stache', 'radio']);
            await walk(short, kids.x + 72 * L.s, { speed: 42 });
            face(short, -1);
            face(kids, 1);
            await say(short, 'Agent Short here.', 1500);
            await say(short, 'All quiet here.', 1600);
            wear(short.el, ['stache']);
            await say(short, 'Lovely weather.', 1400);
            await say(kids, 'Indeed it is.', 1500, { bubble: 1 });
            await Promise.all([leave(short, 'right', { speed: 50 }), d.wait(500).then(() => leave(kids, goingTo, { speed: 42 }))]);
        };

        // --- Showtime: every scene once in a shuffled order, then shuffle again (never the same one twice running) ---
        const SCENES = [bump, paper, inspect, lolly];
        const run = async () => {
            await d.wait(1200);
            let last = null;
            while (!d.isDead()) {
                const order = [...SCENES].sort(() => Math.random() - 0.5);
                if (order[0] === last) order.push(order.shift());
                for (const scene of order) {
                    if (d.isDead()) return;
                    await scene();
                    last = scene;
                    await d.wait(rand(2500, 4500));
                }
            }
        };
        run();

        return () => {
            d.stop();
            observer.disconnect();
        };
    }, []);

    return (
        <svg ref={svgRef} className="cc-crew fo-spy-show" aria-hidden="true" preserveAspectRatio="none">
            <g className="crew-world">
                <TrenchKids elRef={kidsRef} />
                <AgentTall elRef={tallRef} />
                <AgentShort elRef={shortRef} />
                <FallenStache elRef={stacheRef} />
                <Dust elRef={dustRef} />
            </g>
            <Bubble elRef={bubbleRefs[0]} />
            <Bubble elRef={bubbleRefs[1]} />
        </svg>
    );
}
