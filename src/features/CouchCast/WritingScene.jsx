import React, { useEffect, useRef } from 'react';
import { Robot, Dog, Alien, Cat, INK, ink } from './CouchCrew.jsx';
import { Witch, HoaPresident, Vampire, Ghost } from './HalloweenCrew.jsx';
import { HolidayRobot, HolidayDog, HolidayAlien, HolidayCat } from './HolidayCrew.jsx';
import { SpringRobot, SpringDog, SpringAlien, SpringCat } from './SpringCrew.jsx';
import { DiscoDuke, MulletMitch, AerobicsAngie, Pixel } from './JeffCrew.jsx';
import { bubblePath, bubbleWidth } from './RoundCatScene.jsx';
import { makeDirector } from '../TriviaCast/QuizScenes.jsx';

// ✍️ While everyone picks an answer: the deck's crew, along the bottom of the TV under the time bar, trying
// (and failing) to come up with something themselves. One bit after another, starting where the last round stopped:
//   toss:   writes something down, hates it, and throws it at a waste bin on little legs
//   pencil: writes a whole line with a giant pencil while the cat erases it behind them
//   net:    chases an idea (a light bulb with wings) with a butterfly net
//   cards:  builds a house out of answer cards, until somebody sneezes
// In the last ten seconds an alarm clock goes off and everybody runs for it.
// Each time a player answers, an envelope drops into the box on the left and the crew jumps.
//
// Drawn in a fixed 400 × 120 strip (it scales to fit, and the crew walks on from the screen's real edges);
// the floor is at y = 114. Nobody's ever flipped: everything they do is off to their right, with the arm
// they fist-bump with in the lobby.

const FLOOR = 114;
const S = 0.72;          // the crew's size here
const PEST = 0.68;       // the cat's (or ghost's, or Pixel's)
const HAND_UP = { x: 40 * S, y: -69 * S };     // where the right hand is, from the feet, with the arm raised...
const HAND_DOWN = { x: 21 * S, y: -35 * S };   // ...and hanging down
const CARD = 23;         // the length of a playing card, seen edge-on

const CASTS = {
    core: { heroes: [Robot, Dog, Alien], pest: Cat },
    holiday: { heroes: [HolidayRobot, HolidayDog, HolidayAlien], pest: HolidayCat },
    spring: { heroes: [SpringRobot, SpringDog, SpringAlien], pest: SpringCat },
    halloween: { heroes: [HoaPresident, Vampire, Witch], pest: Ghost },
    jeffinitely: { heroes: [DiscoDuke, AerobicsAngie, MulletMitch], pest: Pixel },
};
// How tall each hero stands (in their drawing's units), so bubbles and light bulbs clear the hats and the hair
const HEIGHTS = {
    core: [106, 98, 110], holiday: [118, 112, 118], spring: [129, 101, 119], halloween: [126, 106, 118], jeffinitely: [119, 128, 110],
};
const COLORS = {
    core: { bin: '#8fa0b5', ball: '#fff', box: '#e2483d' },
    holiday: { bin: '#2f8f4e', ball: '#fff', box: '#c8202f' },
    spring: { bin: '#2fa4a8', ball: '#fffaf0', box: '#ff5fa2' },
    halloween: { bin: '#3b3347', ball: '#f4e9c8', box: '#e8741e' },
    jeffinitely: { bin: '#18b6c9', ball: '#fff6d8', box: '#ff4f9a' },
};

const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const easeOut = (t) => 1 - (1 - t) ** 3;
const easeIn = (t) => t * t;
const linear = (t) => t;
const rand = (min, max) => min + Math.random() * (max - min);

// 🃏 The house of cards, in the order it's built: [x, y of the card's middle, tilt]
const HOUSE = (() => {
    const lean = (16 * Math.PI) / 180;
    const half = (Math.sin(lean) * CARD) / 2;
    const tall = Math.cos(lean) * CARD;
    const cards = [];
    const tent = (x, y) => cards.push([x - half, y - tall / 2, 16], [x + half, y - tall / 2, -16]);
    const flat = (x, y) => cards.push([x, y - 1.2, 90]);
    [-16, 0, 16].forEach((x) => tent(x, 0));
    [-9, 9].forEach((x) => flat(x, -tall));
    [-8, 8].forEach((x) => tent(x, -tall - 2.4));
    flat(0, -2 * tall - 2.4);
    tent(0, -2 * tall - 4.8);
    return cards;
})();

// ✏️ A line of joined-up scribble, in loops 10 wide
const SCRIBBLE_FROM = 92;
const SCRIBBLE_TO = 312;
const SCRIBBLE = `M ${SCRIBBLE_FROM} ${FLOOR - 3} ${Array.from({ length: (SCRIBBLE_TO - SCRIBBLE_FROM) / 10 }, (_, i) => {
    const h = [13, 9, 9, 16, 9, 12][i % 6];
    return `c 11 0 9 ${-h} 4 ${-h} c -5 0 -5 ${h} 6 ${h}`;
}).join(' ')}`;

let nextScene = 0;   // carries on from round to round, so a game doesn't start with the same bit every time
let nextHero = 0;

export default function WritingScene({ theme = 'core', answered = 0, hurry = false, paused = false }) {
    const cast = CASTS[theme] || CASTS.core;
    const heights = HEIGHTS[theme] || HEIGHTS.core;
    const colors = COLORS[theme] || COLORS.core;
    const svgRef = useRef(null);
    const heroEls = [useRef(null), useRef(null), useRef(null)];
    const pestEl = useRef(null);
    const mode = paused ? 'paused' : hurry ? 'hurry' : 'calm';

    useEffect(() => {
        const svg = svgRef.current;
        if (!svg || mode === 'paused') return undefined;   // everybody stops where they are
        const d = makeDirector();
        const part = (name) => svg.querySelector(`[data-part="${name}"]`);
        const parts = (name) => [...svg.querySelectorAll(`[data-part="${name}"]`)];

        // Just past the screen's real edges: the strip is usually wider than its 400 units
        let edgeL = 0;
        let edgeR = 400;
        const measure = () => {
            const box = svg.getBoundingClientRect();
            const scale = Math.min(box.width / 400, box.height / 120) || 1;
            const extra = Math.max(0, (box.width / scale - 400) / 2);
            edgeL = -extra;
            edgeR = 400 + extra;
            part('box').setAttribute('transform', `translate(${edgeL + 26} ${FLOOR})`);
        };
        measure();
        window.addEventListener('resize', measure);
        const offL = () => edgeL - 40;
        const offR = () => edgeR + 40;

        const actor = (el, size, tall) => ({ el, size, tall, x: -999, y: FLOOR, lift: 0, rot: 0, flip: 1, squash: 1 });
        const heroes = heroEls.map((ref, i) => actor(ref.current, S, heights[i] * S));
        const pest = actor(pestEl.current, PEST, 44 * PEST);
        const bin = actor(part('bin'), 1, 34);
        const clock = actor(part('clock'), 1, 40);
        const place = (a) => a.el.setAttribute('transform',
            `translate(${a.x} ${a.y - a.lift}) rotate(${a.rot}) scale(${a.flip * a.size} ${a.size * a.squash})`);
        const put = (el, x, y, rot = 0, size = 1) => el.setAttribute('transform', `translate(${x} ${y}) rotate(${rot}) scale(${size})`);
        const show = (el, on = true) => { el.style.display = on ? '' : 'none'; };
        const look = (a, where) => a.el.setAttribute('data-look', where);

        // Everybody off, and every prop put away
        const card = part('card');
        const balls = parts('ball');
        const pencil = part('pencil');
        const eraser = part('eraser');
        const scribble = part('scribble');
        const wipe = part('wipe');
        const bulb = part('bulb');
        const net = part('net');
        const houseCards = parts('house');
        const thought = part('thought');
        const speech = part('speech');
        const papers = parts('paper');
        const clear = () => {
            [...heroes, pest, bin, clock].forEach((a) => {
                Object.assign(a, { x: -999, y: FLOOR, lift: 0, rot: 0, flip: 1, squash: 1 });
                a.el.classList.remove('crew-walking', 'crew-running', 'crew-bumping', 'is-gulping', 'is-ringing');
                place(a);
            });
            [card, ...balls, pencil, eraser, scribble, bulb, net, ...houseCards, ...papers].forEach((el) => show(el, false));
            bulb.classList.remove('is-lit');
            [thought, speech].forEach((el) => el.classList.remove('is-on'));
        };

        // --- Little helpers for the choreography ---
        const { wait, tween } = d;
        const walk = async (a, x, ms, gait = 'crew-walking', each = null) => {
            const from = a.x;
            if (a === pest) a.flip = x < from ? 1 : -1;   // drawn side-on, facing left
            else if (heroes.includes(a)) look(a, x < from ? 'left' : 'right');
            a.el.classList.add(gait);
            await tween(ms, linear, (t) => { a.x = from + (x - from) * t; place(a); each?.(a.x); });
            a.el.classList.remove(gait);
        };
        const hop = (a, height = 12, ms = 340) => tween(ms, linear, (t) => { a.lift = Math.sin(Math.PI * t) * height; place(a); });
        const cheer = async (a, times = 2) => {
            a.el.classList.add('crew-bumping');
            for (let i = 0; i < times; i++) await hop(a);
            a.el.classList.remove('crew-bumping');
        };
        const hand = (a, up = false) => {
            const at = up ? HAND_UP : HAND_DOWN;
            return { x: a.x + at.x, y: a.y - a.lift + at.y };
        };
        // 💭 "?" in a cloud over their head
        const think = async (a, text, ms) => {
            thought.querySelector('text').textContent = text;
            put(thought, a.x + 10, a.y - a.tall - 12, 0, 0.8);
            thought.classList.add('is-on');
            await wait(ms);
            thought.classList.remove('is-on');
        };
        const say = async (a, text, ms) => {
            const width = bubbleWidth(text);
            speech.querySelector('path').setAttribute('d', bubblePath(width));
            const words = speech.querySelector('text');
            words.setAttribute('x', (width - 4) / 2);
            words.textContent = text;
            put(speech, a.x + 12, a.y - a.tall - 9, 0, 0.62);
            speech.classList.add('is-on');
            await wait(ms);
            speech.classList.remove('is-on');
        };
        const arc = (el, from, to, height, ms, spin = 540) => tween(ms, linear, (t) => put(el,
            from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t - Math.sin(Math.PI * t) * height, spin * t));

        // 🗑️ Writes it, hates it, throws it at the bin
        const toss = async (hero) => {
            hero.x = offL();
            bin.x = offR();
            await Promise.all([walk(hero, 120, 1900), wait(250).then(() => walk(bin, 282, 1900))]);
            look(hero, 'front');
            await think(hero, '?', 1300);
            const floorBall = FLOOR - 4;
            const rim = FLOOR - 32;
            const throws = [
                async (ball, from) => {   // off the rim, and back towards them
                    await arc(ball, from, { x: bin.x - 15, y: rim }, 34, 620);
                    await arc(ball, { x: bin.x - 15, y: rim }, { x: bin.x - 46, y: floorBall }, 12, 420, -300);
                    await tween(360, easeOut, (t) => put(ball, bin.x - 46 - 12 * t, floorBall, -300 - 160 * t));
                    look(hero, 'front');
                },
                async (ball, from) => {   // clean over the top
                    await arc(ball, from, { x: bin.x + 40, y: floorBall }, 62, 820);
                    await tween(360, easeOut, (t) => put(ball, bin.x + 40 + 14 * t, floorBall, 540 + 160 * t));
                    look(hero, 'front');
                },
                async (ball, from) => {   // in!
                    await arc(ball, from, { x: bin.x, y: rim + 4 }, 48, 760);
                    show(ball, false);
                    bin.el.classList.add('is-gulping');
                    hop(bin, 8);
                    say(hero, 'YES!', 1000);
                    await cheer(hero, 3);
                    bin.el.classList.remove('is-gulping');
                },
            ];
            for (let i = 0; i < throws.length; i++) {
                // Scribble, scribble...
                look(hero, 'right');
                const at = hand(hero);
                show(card);
                await tween(620, linear, (t) => put(card, at.x + 7, at.y - 3, 8 + Math.sin(t * 40) * 7));
                await wait(160);
                // ...no. Scrunch, wind up and throw
                show(card, false);
                const ball = balls[i];
                show(ball);
                hero.el.classList.add('crew-bumping');
                const up = hand(hero, true);
                await tween(260, easeOut, (t) => put(ball, at.x + (up.x - at.x) * t, at.y + (up.y - at.y) * t, 0, 0.4 + 0.6 * t));
                await wait(140);
                hero.el.classList.remove('crew-bumping');
                await throws[i](ball, up);
                if (i < 2) await wait(380);
            }
            // The cat knocks the misses about, all the way off the screen
            const loose = [{ el: balls[1], x: bin.x + 54 }, { el: balls[0], x: bin.x - 58 }];
            pest.x = offR();
            look(hero, 'right');
            await Promise.all([
                walk(pest, offL() - 20, 1900, 'crew-running', (x) => loose.forEach((b, i) => {
                    const nose = x - 22 * PEST - 9 * i;
                    if (nose < b.x) put(b.el, nose, floorBall - Math.abs(Math.sin(nose / 11)) * 7, nose * 9);
                })),
                wait(950).then(() => hop(hero, 16, 420)),
            ]);
            await Promise.all([walk(hero, offL(), 1500), walk(bin, offR(), 1700)]);
        };

        // ✏️ A whole line of writing, and the cat right behind it with an eraser
        const write = async (hero) => {
            let tip = SCRIBBLE_FROM;
            let wiped = SCRIBBLE_FROM;
            const ink_ = () => { wipe.setAttribute('x', wiped - 3); wipe.setAttribute('width', Math.max(0, tip - wiped)); };
            ink_();
            show(pencil);
            show(scribble);
            hero.x = offL();
            hero.el.classList.add('crew-bumping');
            const PENCIL_FROM_HERO = 30;
            const carry = (x) => put(pencil, x + PENCIL_FROM_HERO, FLOOR - 6 - Math.abs(Math.sin(x / 9)) * 3, 6);
            await walk(hero, SCRIBBLE_FROM - PENCIL_FROM_HERO, 1700, 'crew-walking', carry);
            await wait(250);
            const rubbing = (async () => {
                await wait(2100);
                pest.x = offL();
                show(eraser);
                const push = (x) => {
                    put(eraser, x + 24 * PEST + 5, FLOOR, Math.sin(x / 3) * 4);
                    wiped = Math.max(wiped, Math.min(SCRIBBLE_TO + 8, x + 24 * PEST + 14));
                    ink_();
                };
                await walk(pest, 236, 4300, 'crew-walking', push);
            })();
            await walk(hero, SCRIBBLE_TO - PENCIL_FROM_HERO, 4300, 'crew-walking', (x) => {
                tip = x + PENCIL_FROM_HERO;
                ink_();
                put(pencil, tip, FLOOR - 2 - Math.abs(Math.sin(x / 2.6)) * 5, 6 + Math.sin(x / 2.6) * 7);
            });
            look(hero, 'front');
            say(hero, 'PERFECT!', 1500);
            await rubbing;
            await wait(250);
            // The last of it goes while they admire the view
            show(scribble, false);
            look(hero, 'left');
            await wait(450);
            say(hero, '?!', 800);
            await hop(hero, 12);
            await wait(450);
            await Promise.all([
                walk(pest, offL() - 20, 1150, 'crew-running', (x) => put(eraser, x - 24 * PEST - 5, FLOOR, 0)),
                wait(160).then(() => walk(hero, offL() - 20, 1650, 'crew-running', carry)),
            ]);
        };

        // 💡 An idea flutters past: after it!
        const catchIdea = async (hero) => {
            const b = { x: offL(), y: 46 };
            let flutter = 0;
            const drawBulb = () => put(bulb, b.x, b.y + Math.sin(flutter) * 3);
            const fly = (x, y, ms, ease = easeInOut) => {
                const from = { ...b };
                return tween(ms, ease, (t) => {
                    flutter = (ms / 130) * t;
                    b.x = from.x + (x - from.x) * t;
                    b.y = from.y + (y - from.y) * t;
                    drawBulb();
                });
            };
            let swing = -18;
            const hold = () => { const at = hand(hero, true); put(net, at.x, at.y, swing); };
            const swingTo = (rot, ms, ease = easeIn) => {
                const from = swing;
                return tween(ms, ease, (t) => { swing = from + (rot - from) * t; hold(); });
            };
            show(bulb);
            show(net);
            hero.x = offL() - 20;
            hero.el.classList.add('crew-bumping');
            await Promise.all([fly(176, 48, 2300), wait(500).then(() => walk(hero, 104, 2000, 'crew-running', hold))]);
            // A swipe, and a miss
            await Promise.all([fly(184, 42, 500), swingTo(-34, 420, easeOut)]);
            swingTo(112, 210);
            await fly(240, 34, 380, easeOut);
            look(hero, 'front');
            await Promise.all([fly(268, 44, 900), wait(500)]);
            // Here comes the cat, right underneath it
            pest.x = offR();
            await Promise.all([
                walk(pest, 256, 1700),
                fly(252, 58, 1700),
                swingTo(-24, 600, easeInOut),
                wait(300).then(() => walk(hero, 176, 1900, 'crew-walking', hold)),
            ]);
            await wait(250);
            fly(232, 34, 420, easeOut);
            await swingTo(114, 230);
            say(hero, 'GOT IT!', 1000);
            // ...got the cat
            const trapped = () => put(net, pest.x - 40, FLOOR - 30 + Math.sin(pest.x) * 2, 112);
            pest.el.classList.add('crew-running');
            await tween(1000, linear, (t) => put(net, hand(hero, true).x, hand(hero, true).y, 112 + Math.sin(t * 60) * 4));
            hero.el.classList.remove('crew-bumping');
            look(hero, 'right');
            await walk(pest, offR() + 40, 1000, 'crew-running', trapped);
            look(hero, 'front');
            // And the idea lands on their head all by itself
            const perch = () => ({ x: hero.x, y: hero.y - hero.lift - hero.tall - 6 });
            await fly(perch().x, perch().y, 1300);
            put(bulb, perch().x, perch().y);
            bulb.classList.add('is-lit');
            hero.el.classList.add('crew-bumping');
            for (let i = 0; i < 2; i++) {
                await tween(340, linear, (t) => {
                    hero.lift = Math.sin(Math.PI * t) * 12;
                    place(hero);
                    put(bulb, perch().x, perch().y);
                });
            }
            hero.el.classList.remove('crew-bumping');
            await wait(400);
            await walk(hero, offL(), 1900, 'crew-walking', () => put(bulb, perch().x, perch().y));
        };

        // 🃏 A house of answer cards, built very, very carefully
        const build = async (hero, sneezer) => {
            const baseX = 226;
            hero.x = offL();
            await walk(hero, baseX - 70, 2000);
            look(hero, 'right');
            for (let i = 0; i < HOUSE.length; i++) {
                const [x, y, rot] = HOUSE[i];
                const el = houseCards[i];
                const isTop = i >= HOUSE.length - 2;
                const from = hand(hero, true);
                show(el);
                hero.el.classList.toggle('crew-bumping', i % 2 === 0 || isTop);
                // The last two go on slowly, and shakily
                await tween(isTop ? 620 : 170, easeOut, (t) => {
                    const shake = isTop ? Math.sin(t * 50) * 1.2 * (1 - t) : 0;
                    put(el, from.x + (baseX + x - from.x) * t + shake, from.y + (FLOOR + y - from.y) * t, rot * t);
                });
            }
            hero.el.classList.remove('crew-bumping');
            look(hero, 'front');
            say(hero, 'TA-DA!', 1100);
            sneezer.x = offR();
            await walk(sneezer, 322, 1500);
            look(hero, 'right');
            look(sneezer, 'front');
            await say(sneezer, 'AH... AH...', 900);
            await tween(350, easeOut, (t) => { sneezer.rot = 10 * t; place(sneezer); });
            // ACHOO!
            say(sneezer, 'ACHOO!', 900);
            look(sneezer, 'left');
            tween(160, easeOut, (t) => { sneezer.rot = 10 - 26 * t; place(sneezer); })
                .then(() => tween(500, easeInOut, (t) => { sneezer.rot = -16 * (1 - t); place(sneezer); }));
            const flights = HOUSE.map(([x, y, rot]) => ({
                x: baseX + x, y: FLOOR + y, rot, vx: rand(-190, -70), vy: rand(-150, -30), spin: rand(-700, 700),
            }));
            const heroFrom = hero.x;
            await tween(1300, linear, (t) => {
                const s = t * 1.3;
                flights.forEach((f, i) => put(houseCards[i], f.x + f.vx * s, Math.min(FLOOR - 1, f.y + f.vy * s + 170 * s * s),
                    f.y + f.vy * s + 170 * s * s >= FLOOR - 1 ? 90 : f.rot + f.spin * s));
                const back = Math.min(1, t * 2.5);
                hero.x = heroFrom - 20 * easeOut(back);
                hero.rot = -14 * Math.sin(Math.PI * back);
                place(hero);
            });
            look(hero, 'front');
            await wait(700);
            await say(sneezer, 'OOPS.', 900);
            houseCards.forEach((el) => { el.style.display = 'none'; });
            await Promise.all([walk(sneezer, offR(), 1300), wait(400).then(() => walk(hero, offL(), 1700))]);
        };

        // ⏰ Ten seconds left: the clock's ringing, there's paper everywhere, and nobody can find the door
        const panic = () => {
            clock.x = offL();
            (async () => {
                await walk(clock, 200, 900, 'crew-running');
                clock.el.classList.add('is-ringing');
                while (!d.isDead()) await hop(clock, 9, 300);
            })();
            heroes.forEach(async (hero, i) => {
                let side = i % 2;
                hero.x = side ? offR() : offL();
                place(hero);
                await wait(i * 420);
                while (!d.isDead()) {
                    side = 1 - side;
                    hero.rot = side ? 7 : -7;
                    await walk(hero, side ? offR() : offL(), rand(1250, 1700), 'crew-running');
                    await wait(rand(80, 350));
                }
            });
            (async () => {
                await wait(1300);
                pest.x = offR();
                while (!d.isDead()) {
                    await walk(pest, pest.x > 200 ? offL() : offR(), 1150, 'crew-running');
                    await wait(rand(200, 700));
                }
            })();
            papers.forEach(async (el, i) => {
                await wait(300 + i * 260);
                while (!d.isDead()) {
                    const x = rand(edgeL + 20, edgeR - 20);
                    const drift = rand(-50, 50);
                    const spin = rand(-260, 260);
                    show(el);
                    await tween(rand(1700, 2600), linear, (t) => put(el, x + drift * t + Math.sin(t * 9) * 8, -14 + (FLOOR + 18) * t, spin * t));
                }
            });
        };

        clear();
        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
            // Nothing moving: just the crew, standing around
            heroes.forEach((hero, i) => { hero.x = 120 + i * 80; look(hero, 'front'); place(hero); });
        } else if (mode === 'hurry') {
            panic();
        } else {
            const scenes = [toss, write, catchIdea, build];
            (async () => {
                await wait(300);
                while (!d.isDead()) {
                    const scene = scenes[nextScene % scenes.length];
                    nextHero += 1;
                    await scene(heroes[nextHero % heroes.length], heroes[(nextHero + 1) % heroes.length]);
                    if (d.isDead()) return;
                    nextScene += 1;   // (one that was cut short gets another go next round)
                    clear();
                    await wait(500);
                }
            })();
        }
        return () => {
            window.removeEventListener('resize', measure);
            d.stop();
        };
    }, [mode, theme]);

    // ✉️ Somebody answered: an envelope drops into the box, and the crew jumps
    const lastAnswered = useRef(answered);
    useEffect(() => {
        const arrived = answered - lastAnswered.current;
        lastAnswered.current = answered;
        const svg = svgRef.current;
        if (arrived <= 0 || !svg || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
        const box = svg.querySelector('[data-part="box"]');
        const template = svg.querySelector('[data-part="envelope"]');
        for (let i = 0; i < Math.min(arrived, 3); i++) {
            const envelope = template.cloneNode(true);
            envelope.removeAttribute('data-part');
            envelope.style.display = '';
            envelope.style.animationDelay = `${i * 0.22}s`;
            envelope.classList.add('is-dropping');
            box.insertBefore(envelope, box.firstChild);   // behind the box, so it goes in through the top
            envelope.addEventListener('animationend', () => envelope.remove());
        }
        const restart = (el, name) => { el.classList.remove(name); void el.getBoundingClientRect(); el.classList.add(name); };
        restart(box, 'is-posted');
        [...svg.querySelectorAll('.ws-cast')].forEach((el) => restart(el, 'is-jumping'));
    }, [answered]);

    const [HeroA, HeroB, HeroC] = cast.heroes;
    const Pest = cast.pest;
    const isHalloween = theme === 'halloween';
    const hidden = { display: 'none' };
    return (
        <svg ref={svgRef} className={`cc-crew cc-writing-scene-art ${isHalloween ? 'cc-crew-halloween' : ''}`} viewBox="0 0 400 120" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
            <defs>
                <clipPath id="ws-wipe"><rect data-part="wipe" x={0} y={-40} width={0} height={200} /></clipPath>
            </defs>

            {/* 📮 The answer box, at the left edge of the screen */}
            <g data-part="box" className="ws-box" transform={`translate(26 ${FLOOR})`}>
                <g data-part="envelope" className="ws-envelope" style={hidden}>
                    <rect x={-9} y={-6} width={18} height={12} rx={1.2} fill="#fff" stroke={INK} strokeWidth={1.4} />
                    <path d="M -9 -5.5 L 0 1.5 L 9 -5.5" fill="none" stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
                </g>
                <g className="ws-box-body">
                    <path d="M -16 -28 H 16 L 15 0 H -15 Z" fill={colors.box} {...ink} strokeWidth={2} />
                    <path d="M -16 -28 H 16 L 15.6 -18 H -15.6 Z" fill="rgba(255, 255, 255, 0.25)" />
                    <rect x={-18} y={-32} width={36} height={6} rx={2} fill={colors.box} {...ink} strokeWidth={2} />
                    <rect x={-10} y={-30.4} width={20} height={2.6} rx={1.2} fill={INK} />
                    <rect x={-12.5} y={-18} width={25} height={11} rx={1.5} fill="#fff" stroke={INK} strokeWidth={1.2} />
                    <text x={0} y={-9.8} textAnchor="middle" fontSize={5.4} fontWeight={900} fill={INK} fontFamily="system-ui, sans-serif" textLength={21} lengthAdjust="spacingAndGlyphs">ANSWERS</text>
                </g>
            </g>

            {/* ✏️ The line of writing, uncovered by the pencil and covered up again by the eraser */}
            <g data-part="scribble" clipPath="url(#ws-wipe)" style={hidden}>
                <path d={SCRIBBLE} fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" opacity={0.45} />
                <path d={SCRIBBLE} fill="none" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
            </g>

            {HOUSE.map((_, i) => (
                <g key={i} data-part="house" style={hidden}>
                    <rect x={-1.5} y={-CARD / 2} width={3} height={CARD} rx={0.8} fill={i % 3 ? '#fff' : '#ffe9a8'} stroke={INK} strokeWidth={1.1} />
                </g>
            ))}

            {/* 🗑️ The bin, on the same little legs as the couch */}
            <g data-part="bin" className="crew-actor ws-bin">
                <g className="crew-fig">
                    <g className="crew-leg crew-leg-l"><rect x={-9} y={-8} width={5} height={8} rx={1.5} fill="#6b4a2f" {...ink} strokeWidth={1.6} /></g>
                    <g className="crew-leg crew-leg-r"><rect x={4} y={-8} width={5} height={8} rx={1.5} fill="#6b4a2f" {...ink} strokeWidth={1.6} /></g>
                    <g className="ws-bin-body">
                        <ellipse cx={0} cy={-33} rx={16} ry={3.6} fill="#2a2a32" {...ink} strokeWidth={1.8} />
                        <path d="M -16 -33 L -12 -6 H 12 L 16 -33 Q 0 -27 -16 -33 Z" fill={colors.bin} {...ink} strokeWidth={2} />
                        <path d="M -13.2 -24 Q 0 -19 13.2 -24 M -12.2 -16 Q 0 -11.5 12.2 -16" fill="none" stroke={INK} strokeWidth={1.1} opacity={0.5} />
                        <path d="M -12 -29 L -9.4 -9" stroke="#fff" strokeWidth={2} strokeLinecap="round" opacity={0.4} />
                    </g>
                </g>
            </g>

            {/* ⏰ The alarm clock */}
            <g data-part="clock" className="crew-actor ws-clock">
                <g className="crew-fig">
                    <g className="crew-leg crew-leg-l"><path d="M -7 -9 L -11 0" stroke={INK} strokeWidth={4} strokeLinecap="round" /></g>
                    <g className="crew-leg crew-leg-r"><path d="M 7 -9 L 11 0" stroke={INK} strokeWidth={4} strokeLinecap="round" /></g>
                    <path d="M -13 -37 A 7 7 0 0 1 -2 -41 Z M 13 -37 A 7 7 0 0 0 2 -41 Z" fill="#ffd23f" {...ink} strokeWidth={1.8} />
                    <path className="ws-clock-hammer" d="M 0 -36 V -44" stroke={INK} strokeWidth={2.6} strokeLinecap="round" />
                    <circle cx={0} cy={-21} r={16} fill="#e2343c" {...ink} strokeWidth={2.2} />
                    <circle cx={0} cy={-21} r={11.5} fill="#fff" stroke={INK} strokeWidth={1.6} />
                    <path d="M 0 -30 v 2 M 0 -14 v 2 M -9 -21 h 2 M 7 -21 h 2" stroke={INK} strokeWidth={1.2} />
                    <path d="M 0 -21 V -28 M 0 -21 L -4 -24.5" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
                    <g className="ws-clock-rings" fill="none" stroke="#ffd23f" strokeWidth={2.2} strokeLinecap="round">
                        <path d="M -22 -36 q -5 -4 -4 -10 M 22 -36 q 5 -4 4 -10 M -27 -30 q -6 -2 -9 -7 M 27 -30 q 6 -2 9 -7" />
                    </g>
                </g>
            </g>

            <g className="ws-cast"><Pest elRef={pestEl} /></g>
            <g className="ws-cast">
                <HeroA elRef={heroEls[0]} />
                <HeroB elRef={heroEls[1]} />
                <HeroC elRef={heroEls[2]} />
            </g>

            <g data-part="eraser" style={hidden}>
                <path d="M -7 0 L -5 -12 H 9 L 7 0 Z" fill="#ff9db5" {...ink} strokeWidth={1.6} />
                <path d="M 1 0 L 3 -12 H 9 L 7 0 Z" fill="#4a7fd6" stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
            </g>
            {/* (the pencil's tip is at 0, 0) */}
            <g data-part="pencil" style={hidden}>
                <path d="M 0 0 L -5 -12 H 5 Z" fill="#f3d9b1" {...ink} strokeWidth={1.8} />
                <path d="M 0 0 L -1.9 -4.6 H 1.9 Z" fill={INK} />
                <rect x={-5} y={-66} width={10} height={54} fill="#ffc93c" {...ink} strokeWidth={1.8} />
                <path d="M -1.6 -12 V -66 M 1.8 -12 V -66" stroke="#d99a1c" strokeWidth={1.4} />
                <rect x={-5} y={-72} width={10} height={6} fill="#c3c9d2" {...ink} strokeWidth={1.6} />
                <path d="M -5 -72 V -77 Q -5 -81 0 -81 Q 5 -81 5 -77 V -72 Z" fill="#ff8fab" {...ink} strokeWidth={1.6} />
            </g>
            {/* (the net's grip is at 0, 0, with the hoop at the top) */}
            <g data-part="net" style={hidden}>
                <path d="M 0 8 V -30" stroke={INK} strokeWidth={4.4} strokeLinecap="round" />
                <path d="M 0 8 V -30" stroke="#c98f4e" strokeWidth={2} strokeLinecap="round" />
                <path d="M -15 -43 Q -10 -66 0 -70 Q 12 -64 15 -43 Z" transform="rotate(90 0 -43)" fill="rgba(255, 255, 255, 0.4)" stroke="#fff" strokeWidth={1.2} strokeDasharray="2.5 1.8" />
                <ellipse cx={0} cy={-43} rx={5} ry={15} fill="rgba(255, 255, 255, 0.25)" stroke={INK} strokeWidth={2.6} />
            </g>
            {/* 💡 An idea, with wings */}
            <g data-part="bulb" className="ws-bulb" style={hidden}>
                <g className="ws-bulb-rays" stroke="#ffe066" strokeWidth={2.4} strokeLinecap="round">
                    <path d="M 0 -27 V -34 M -13 -22 L -18 -27 M 13 -22 L 18 -27 M -18 -11 H -25 M 18 -11 H 25" />
                </g>
                <path className="ws-wing ws-wing-l" d={isHalloween ? 'M -7 -10 Q -20 -24 -27 -13 Q -22 -13 -20 -8 Q -16 -10 -14 -5 Q -11 -8 -7 -6 Z' : 'M -7 -10 Q -18 -26 -26 -16 Q -28 -8 -7 -7 Z'} fill={isHalloween ? '#2a2133' : '#eaf6ff'} {...ink} strokeWidth={1.5} />
                <path className="ws-wing ws-wing-r" d={isHalloween ? 'M 7 -10 Q 20 -24 27 -13 Q 22 -13 20 -8 Q 16 -10 14 -5 Q 11 -8 7 -6 Z' : 'M 7 -10 Q 18 -26 26 -16 Q 28 -8 7 -7 Z'} fill={isHalloween ? '#2a2133' : '#eaf6ff'} {...ink} strokeWidth={1.5} />
                <path className="ws-bulb-glass" d="M 0 -22 A 10.5 10.5 0 0 0 -5.5 -2.5 L -4.5 1 H 4.5 L 5.5 -2.5 A 10.5 10.5 0 0 0 0 -22 Z" {...ink} strokeWidth={1.8} />
                <path d="M -2.5 -1 V -8 L 0 -11 L 2.5 -8 V -1" fill="none" stroke="#c9821c" strokeWidth={1.3} />
                <rect x={-4.5} y={1} width={9} height={5} rx={1.4} fill="#9aa5b1" {...ink} strokeWidth={1.4} />
            </g>
            <g data-part="card" style={hidden}>
                <rect x={-6} y={-8} width={12} height={16} rx={1.4} fill="#fff" stroke={INK} strokeWidth={1.4} />
                <path d="M -3.5 -4 h 7 M -3.5 -0.5 h 7 M -3.5 3 h 4" stroke="#4a7fd6" strokeWidth={1.1} strokeLinecap="round" />
            </g>
            {[0, 1, 2].map((i) => (
                <g key={i} data-part="ball" style={hidden}>
                    <path d="M -5 -1 L -3 -5 L 2 -5.4 L 5.4 -2 L 4.6 3 L 0.6 5.4 L -4 4.2 Z" fill={colors.ball} stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
                    <path d="M -3 -2 L 0 0.6 L 3 -2 M 0 0.6 L -1 3.6" fill="none" stroke={INK} strokeWidth={0.8} opacity={0.6} />
                </g>
            ))}
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                <g key={i} data-part="paper" style={hidden}>
                    <rect x={-6} y={-8} width={12} height={16} rx={1.2} fill={i % 2 ? '#fff' : '#ffe9a8'} stroke={INK} strokeWidth={1.2} />
                    <path d="M -3.5 -4 h 7 M -3.5 -0.5 h 7 M -3.5 3 h 4" stroke="#8a93a6" strokeWidth={1} strokeLinecap="round" />
                </g>
            ))}

            <g data-part="thought" className="crew-bark">
                <circle cx={-9} cy={10} r={2.2} fill="#fff" stroke={INK} strokeWidth={1.6} />
                <circle cx={-4} cy={4} r={3.4} fill="#fff" stroke={INK} strokeWidth={1.6} />
                <path d="M 0 -2 a 8 8 0 0 1 -1 -14 a 9 9 0 0 1 13 -8 a 9 9 0 0 1 15 4 a 8.5 8.5 0 0 1 1 15 a 8 8 0 0 1 -12 5 a 9 9 0 0 1 -16 -2 Z" fill="#fff" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
                <text x={14} y={-4} textAnchor="middle" fontSize={19} fontWeight={900} fill={INK} fontFamily="system-ui, sans-serif" />
            </g>
            <g data-part="speech" className="crew-bark">
                <path d={bubblePath(40)} fill="#fff" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
                <text x={18} y={4} textAnchor="middle" fontSize={13} fontWeight={900} fill={INK} fontFamily="system-ui, sans-serif" />
            </g>
        </svg>
    );
}
