import React, { useEffect, useRef } from 'react';
import { getAudioContext } from '../../chime.js';
import { duckCreditsMarch } from '../../celebrationSounds.js';
import { Robot, Dog, Alien, Cat, INK } from './CouchCrew.jsx';
import { Witch, HoaPresident, Vampire, Ghost } from './HalloweenCrew.jsx';
import { HolidayRobot, HolidayDog, HolidayAlien, HolidayCat } from './HolidayCrew.jsx';
import { SpringRobot, SpringDog, SpringAlien, SpringCat } from './SpringCrew.jsx';
import { DiscoDuke, MulletMitch, AerobicsAngie, Pixel } from './JeffCrew.jsx';
import { bubblePath, bubbleWidth } from './RoundCatScene.jsx';

// 🐈 The crew's last bit, along the bottom of the end credits (Core deck, on the TV): the cat strolls
// on, and all three chase it off the screen. Now and then the cat comes back with backup: a giant cat,
// little cat riding on its head, chases the whole crew off the other way.
// 👻 The Halloween deck plays it with its own crew and a tiny ghost. They always chase it off the
// screen, then come running back with a giant ghost after them, tiny ghost on its head, yelling BOO!
// 🎄 The Holiday deck plays the Core deck's version, in holiday clothes (the cat wears its scarf).
// 🌷 The Full Bloom deck does too, in garden clothes (the cat has a flower behind its ear).
// 📼 The Jeffinitely deck plays it with Disco Duke, Mullet Mitch and Aerobics Angie chasing Pixel, the keychain
// pet ("GET DOWN!"), and now and then a giant Pixel comes back for them, beeping, little Pixel riding on top.
//
// Drawn in a fixed 400 × 100 strip (it scales to fit); the floor is at y = 96.

const FLOOR = 96;
const S = 0.72;          // the crew's size here
const CAT = 0.7;         // the cat's size
const GIANT = 4.5;       // the giant cat's size: about half the screen high
const GIANT_PIXEL = 4;   // (Pixel's taller than the cat, so a little less)
const GIANT_CHANCE = 1 / 3;
const START_MS = 1500;   // let the credits get going first

/** 👻 One long, wavering BOOOO from the giant ghost, made in the browser like the meow */
function playBoo() {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    duckCreditsMarch(1.7);
    const t0 = ctx.currentTime + 0.02;
    const at = (seconds) => t0 + seconds;

    const volume = ctx.createGain();
    volume.gain.setValueAtTime(0.0001, at(0));
    volume.gain.exponentialRampToValueAtTime(0.8, at(0.3));
    volume.gain.setValueAtTime(0.8, at(0.9));
    volume.gain.exponentialRampToValueAtTime(0.0001, at(1.55));
    const muffle = ctx.createBiquadFilter();
    muffle.type = 'lowpass';
    muffle.frequency.value = 1100;
    muffle.connect(volume);
    volume.connect(ctx.destination);

    // A wobble in the pitch: up into the "OOO", then sinking away
    const wobble = ctx.createOscillator();
    const wobbleDepth = ctx.createGain();
    wobble.frequency.value = 5;
    wobbleDepth.gain.value = 16;
    wobble.connect(wobbleDepth);

    const voices = [['sine', 1, 0.7], ['triangle', 2, 0.25]].map(([type, octave, level]) => {
        const voice = ctx.createOscillator();
        const gain = ctx.createGain();
        voice.type = type;
        gain.gain.value = level;
        voice.frequency.setValueAtTime(170 * octave, at(0));
        voice.frequency.exponentialRampToValueAtTime(320 * octave, at(0.5));
        voice.frequency.exponentialRampToValueAtTime(130 * octave, at(1.55));
        wobbleDepth.connect(voice.frequency);
        voice.connect(gain);
        gain.connect(muffle);
        return voice;
    });
    [wobble, ...voices].forEach((osc) => {
        osc.start(at(0));
        osc.stop(at(1.6));
    });
}

/** 📟 BEEP-BEEP from the giant Pixel: two big, buzzy square-wave beeps, made in the browser like the meow */
function playBeep() {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    duckCreditsMarch(1.1);
    const t0 = ctx.currentTime + 0.02;
    const soften = ctx.createBiquadFilter();
    soften.type = 'lowpass';
    soften.frequency.value = 2600;
    soften.connect(ctx.destination);
    [0, 0.28].forEach((start) => {
        const at = (seconds) => t0 + start + seconds;
        const volume = ctx.createGain();
        volume.gain.setValueAtTime(0.0001, at(0));
        volume.gain.exponentialRampToValueAtTime(0.16, at(0.012));
        volume.gain.setValueAtTime(0.16, at(0.18));
        volume.gain.exponentialRampToValueAtTime(0.0001, at(0.21));
        volume.connect(soften);
        // Two square waves a hair apart: a cheap little speaker, only enormous
        [440, 443].forEach((hz) => {
            const osc = ctx.createOscillator();
            osc.type = 'square';
            osc.frequency.value = hz;
            osc.connect(volume);
            osc.start(at(0));
            osc.stop(at(0.23));
        });
    });
}

/** 😾 One long, low MEOW from the giant cat, made in the browser (no audio file needed) */
function playMeow() {
    duckCreditsMarch(1.3);
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const t0 = ctx.currentTime + 0.02;
    const at = (seconds) => t0 + seconds;

    // The voice: up into the "ee", then a long slide down through the "ow"
    const voice = ctx.createOscillator();
    voice.type = 'sawtooth';
    voice.frequency.setValueAtTime(190, at(0));
    voice.frequency.exponentialRampToValueAtTime(340, at(0.28));
    voice.frequency.setValueAtTime(340, at(0.42));
    voice.frequency.exponentialRampToValueAtTime(150, at(1.25));

    // A wobble in the pitch and a rasp in the throat: this is a big animal
    const wobble = ctx.createOscillator();
    const wobbleDepth = ctx.createGain();
    wobble.frequency.value = 6;
    wobbleDepth.gain.value = 7;
    wobble.connect(wobbleDepth);
    wobbleDepth.connect(voice.frequency);

    const rasp = ctx.createOscillator();
    const raspDepth = ctx.createGain();
    const throat = ctx.createGain();
    rasp.frequency.value = 31;
    raspDepth.gain.value = 0.22;
    throat.gain.value = 0.78;
    rasp.connect(raspDepth);
    raspDepth.connect(throat.gain);

    // The mouth opening and closing: "m" to "ee" to "ow", shaped by two resonances
    const volume = ctx.createGain();
    [
        { hz: [[500, 0], [850, 0.3], [950, 0.5], [420, 1.25]], gain: 1 },
        { hz: [[1100, 0], [2300, 0.3], [2000, 0.55], [800, 1.25]], gain: 0.55 },
    ].forEach(({ hz, gain }) => {
        const mouth = ctx.createBiquadFilter();
        const level = ctx.createGain();
        mouth.type = 'bandpass';
        mouth.Q.value = 5;
        level.gain.value = gain;
        hz.forEach(([value, when], i) => {
            if (i === 0) mouth.frequency.setValueAtTime(value, at(when));
            else mouth.frequency.linearRampToValueAtTime(value, at(when));
        });
        throat.connect(mouth);
        mouth.connect(level);
        level.connect(volume);
    });

    volume.gain.setValueAtTime(0.0001, at(0));
    volume.gain.exponentialRampToValueAtTime(1.1, at(0.12));
    volume.gain.setValueAtTime(1.1, at(0.75));
    volume.gain.exponentialRampToValueAtTime(0.0001, at(1.3));

    voice.connect(throat);
    volume.connect(ctx.destination);
    [voice, wobble, rasp].forEach((osc) => {
        osc.start(at(0));
        osc.stop(at(1.35));
    });
}

export default function CreditsChase({ theme = 'core' }) {
    const isHalloween = theme === 'halloween';
    const isJeff = theme === 'jeffinitely';
    const svgRef = useRef(null);
    const robotRef = useRef(null);
    const dogRef = useRef(null);
    const alienRef = useRef(null);
    const catRef = useRef(null);
    const giantRef = useRef(null);
    const barkRef = useRef(null);
    const meowRef = useRef(null);

    useEffect(() => {
        const frames = new Set();
        const timers = new Set();
        let dead = false;

        // Just past the screen's real edges: the strip is wider than 400 units on a widescreen TV
        const box = svgRef.current.getBoundingClientRect();
        const extra = box.height ? Math.max(0, (box.width / (box.height / 100) - 400) / 2) : 0;
        const OFF_L = -extra - 45;
        const OFF_R = 400 + extra + 45;

        const actor = (el, x, size, flip = 1) => ({ x, y: FLOOR, rot: 0, lift: 0, size, flip, el });
        const dog = actor(dogRef.current, OFF_R, S);
        const robot = actor(robotRef.current, OFF_R + 60, S);
        const alien = actor(alienRef.current, OFF_R + 120, S);
        const crew = [dog, robot, alien];
        const cat = actor(catRef.current, OFF_R, CAT);
        // Faces right, and starts with its nose just out of sight
        const giant = actor(giantRef.current, OFF_L - 110, isJeff ? GIANT_PIXEL : GIANT, -1);
        if (isJeff) giant.el.classList.add('is-giant');   // a heavier step (cards.css)

        const draw = (a) => a.el.setAttribute('transform',
            `translate(${a.x} ${a.y - a.lift}) rotate(${a.rot}) scale(${a.flip * a.size} ${a.size})`);

        const wait = (ms) => new Promise((resolve) => {
            const id = setTimeout(() => { timers.delete(id); resolve(); }, ms);
            timers.add(id);
        });
        const tween = (ms, step) => new Promise((resolve) => {
            const start = performance.now();
            let id = requestAnimationFrame(function tick(now) {
                frames.delete(id);
                if (dead) return;
                const t = Math.min(1, (now - start) / ms);
                step(t);
                if (t < 1) { id = requestAnimationFrame(tick); frames.add(id); } else resolve();
            });
            frames.add(id);
        });
        const walk = async (a, x, ms, gait = 'crew-running') => {
            const from = a.x;
            a.el.setAttribute('data-look', x < from ? 'left' : 'right');
            a.el.classList.add(gait);
            await tween(ms, (t) => { a.x = from + (x - from) * t; draw(a); });
            a.el.classList.remove(gait);
        };
        const hop = (a, ms = 260, height = 12) => tween(ms, (t) => { a.lift = Math.sin(Math.PI * t) * height; draw(a); });
        const crewRun = (xs, ms, gap) => Promise.all(crew.map((a, i) => wait(i * gap).then(() => walk(a, xs[i], ms))));

        // The cat strolls on and stops for a swat at nothing, then the crew comes running and it bolts
        const opening = async () => {
            await walk(cat, 215, 1200, 'crew-walking');
            cat.el.classList.add('crew-cat-swat');
            await Promise.all([wait(700), crewRun([310, 365, 420], 900, 90)]);
            cat.el.classList.remove('crew-cat-swat');
            const bark = barkRef.current;
            // (clear of the HOA president's clipboard, and of Duke's afro)
            const [dx, dy] = isHalloween ? [30, 104] : isJeff ? [24, 130] : [16, 104];
            bark.setAttribute('transform', `translate(${dog.x + dx * S} ${dog.y - dy * S}) scale(${S})`);
            bark.classList.add('is-on');
            if (isJeff) dog.el.classList.add('crew-bumping');   // 🕺 pointing at the sky
            await wait(550);
            bark.classList.remove('is-on');
            dog.el.classList.remove('crew-bumping');
            await hop(cat);
        };

        // 🐕🤖👽 Off they all go, and that's the end of that
        const chaseScene = async () => {
            await opening();
            await Promise.all([walk(cat, OFF_L, 900), crewRun([OFF_L, OFF_L, OFF_L], 1700, 120)]);
        };

        // 🐈‍⬛ ...until the floor starts shaking, and the cat comes back with a much bigger cat
        const giantScene = async () => {
            await opening();
            await Promise.all([walk(cat, OFF_L, 900), crewRun([140, 195, 250], 1000, 100)]);
            svgRef.current.classList.add('is-rumbling');
            crew.forEach((a) => a.el.setAttribute('data-look', 'left'));
            await wait(800);

            // The little cat rides on top of the giant's head (little Pixel, on the giant's key ring)
            cat.flip = -1;
            cat.size = 0.55;
            const ride = () => {
                cat.x = giant.x + (isJeff ? 0 : 16 * giant.size);
                cat.y = giant.y - giant.lift - (isJeff ? 43 : 38) * giant.size;
                draw(cat);
            };
            const from = giant.x;
            // (Pixel's drawn round its middle, so it comes further on to show its face)
            const stopAt = isJeff ? 40 : -20;
            giant.el.classList.add('crew-walking');
            await tween(1100, (t) => { giant.x = from + (stopAt - from) * t; draw(giant); ride(); });
            giant.el.classList.remove('crew-walking');
            svgRef.current.classList.remove('is-rumbling');

            meowRef.current.classList.add('is-on');
            (isJeff ? playBeep : playMeow)();
            await Promise.all(crew.map((a) => hop(a, 300, 22)));
            await wait(250);
            meowRef.current.classList.remove('is-on');

            // Run! The dog was closest, so it's last out
            const away = giant.x;
            giant.el.classList.add('crew-running');
            await Promise.all([
                walk(alien, OFF_R + 30, 1100),
                wait(80).then(() => walk(robot, OFF_R + 30, 1200)),
                wait(160).then(() => walk(dog, OFF_R + 30, 1300)),
                wait(350).then(() => tween(1700, (t) => {
                    giant.x = away + (OFF_R + 170 - away) * t;
                    draw(giant);
                    ride();
                })),
            ]);
        };

        // 👻 They chase the tiny ghost off the screen... and back they come, with a giant one after them
        const ghostScene = async () => {
            await chaseScene();
            await wait(900);

            // The tiny ghost has fetched help, and rides on top of it
            cat.flip = -1;
            cat.size = 0.55;
            const ride = () => {
                cat.x = giant.x;
                cat.y = giant.y - 44 * GIANT;   // the giant bobs up and down, so a little above its head
                draw(cat);
            };
            ride();
            const bubble = meowRef.current;
            const follow = () => bubble.setAttribute('transform', `translate(${giant.x + 72} -62) scale(1.6)`);
            let yelled = false;
            const fromX = giant.x;
            const toX = OFF_R + 170;
            await Promise.all([
                walk(alien, OFF_R + 30, 2100),
                wait(170).then(() => walk(robot, OFF_R + 30, 2200)),
                wait(340).then(() => walk(dog, OFF_R + 30, 2300)),
                wait(800).then(() => tween(3000, (t) => {
                    giant.x = fromX + (toX - fromX) * t;
                    draw(giant);
                    ride();
                    follow();
                    // Well on screen, and right behind them
                    if (!yelled && giant.x > 30) {
                        yelled = true;
                        bubble.classList.add('is-on');
                        playBoo();
                        const id = setTimeout(() => { timers.delete(id); bubble.classList.remove('is-on'); }, 1200);
                        timers.add(id);
                    }
                })),
            ]);
        };

        [...crew, cat, giant].forEach(draw);
        wait(START_MS).then(() => {
            if (dead) return;
            if (isHalloween) ghostScene();
            else (Math.random() < GIANT_CHANCE ? giantScene : chaseScene)();
        });

        return () => {
            dead = true;
            frames.forEach((id) => cancelAnimationFrame(id));
            timers.forEach((id) => clearTimeout(id));
        };
    }, []);

    let cast = [Dog, Robot, Alien, Cat];
    if (isHalloween) cast = [HoaPresident, Witch, Vampire, Ghost];
    if (theme === 'holiday') cast = [HolidayDog, HolidayRobot, HolidayAlien, HolidayCat];
    if (theme === 'spring') cast = [SpringDog, SpringRobot, SpringAlien, SpringCat];
    if (isJeff) cast = [DiscoDuke, MulletMitch, AerobicsAngie, Pixel];
    const [First, Second, Third, Pest] = cast;
    const bark = isHalloween ? 'VIOLATION!' : isJeff ? 'GET DOWN!' : 'WOOF!';
    const barkWidth = bubbleWidth(bark);
    const yell = isHalloween ? 'BOO!' : isJeff ? 'BEEP!' : 'MEOW.';
    return (
        <svg ref={svgRef} className={`cc-crew cc-round-scene-art ${isHalloween ? 'cc-crew-halloween' : ''}`} viewBox="0 0 400 100" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
            <g className="crew-world">
                <Third elRef={alienRef} />
                <Second elRef={robotRef} />
                <First elRef={dogRef} />
                <Pest elRef={giantRef} />
                <Pest elRef={catRef} />
            </g>
            <g ref={barkRef} className="crew-bark">
                <path d={bubblePath(barkWidth)} fill="#fff" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
                <text x={(barkWidth - 4) / 2} y={4} textAnchor="middle" fontSize={13} fontWeight={900} fill={INK} fontFamily="system-ui, sans-serif">{bark}</text>
            </g>
            {/* The giant's yell, by its face (the giant Pixel's screen is a little further right and lower) */}
            <g ref={meowRef} className="crew-bark" transform={isJeff ? 'translate(105 -45) scale(1.6)' : 'translate(112 -62) scale(1.6)'}>
                <path d={bubblePath()} fill="#fff" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
                <text x={18} y={4} textAnchor="middle" fontSize={13} fontWeight={900} fill={INK} fontFamily="system-ui, sans-serif">{yell}</text>
            </g>
        </svg>
    );
}
