import React, { memo, useEffect, useRef, useState } from 'react';
import { Avatar } from '../../avatars.jsx';
import '../../styles/letterdrop.css';

// 🔤 Letter Drop: Word Weave's lobby game on the players' phones (the server side is sockets/letterDropGame.js).
// Letters fall into a pile, six columns wide. Swipe through letters that touch (diagonals too) to spell a word of
// three letters or more, and they pop; the letters above fall into the gap. If the pile fills right up, you're
// buried and start again. Every word you make drops a gold letter with your face on it onto a friend's pile: if
// they use it in a word, you both get a bonus. The pile lives on this phone, so swiping never lags; the server
// checks each word against Word Weave's list and keeps the score.

const COLS = 6;
const ROWS = 7;
const MAX_CELL = 44;            // px
const START_LETTERS = 12;       // two rows to start with
const MIN_LENGTH = 3;
const MAX_LENGTH = 12;
const DROP_MS = 2200;           // a new letter this often to start with...
const DROP_FASTER_MS = 60;      // ...this much sooner for every word you make...
const DROP_MIN_MS = 1000;       // ...down to this
const GRAVITY = 40;             // rows per second², for letters falling into place
const HIT_RADIUS = 0.42;        // of a cell, from its middle: a finger has to be this close to pick a letter (diagonals are easy)
const ANSWER_MS = 4000;         // a word that hears nothing back from the server is given up on
const BURIED_MS = 1600;
const TOAST_MS = 1800;
const FLOAT_MS = 900;
const POP_MS = 260;
const SHAKE_MS = 380;

// Word Weave's own letters (no Q), drawn by how often each turns up in everyday words
const VOWELS = { E: 12, A: 9, I: 8, O: 8, U: 4 };
const CONSONANTS = { S: 7, T: 7, R: 7, N: 7, L: 5, D: 4, C: 4, H: 3, M: 3, P: 3, G: 3, B: 2, F: 2, Y: 2, W: 2, K: 1.2, V: 1, X: 0.5, Z: 0.5, J: 0.4 };
const HARD = new Set(['J', 'K', 'V', 'X', 'Z']);
const MAX_HARD = 2;             // on the pile at once

const REASONS = {
    short: `Words need ${MIN_LENGTH} letters or more`,
    long: 'That one’s too long',
    word: 'That’s not in our word list',
    blocked: 'That word’s off the list',
};

const buzz = (pattern) => { if (navigator.vibrate) navigator.vibrate(pattern); };
const weighted = (weights, allowed) => {
    const entries = Object.entries(weights).filter(([letter]) => allowed(letter));
    let roll = Math.random() * entries.reduce((sum, [, w]) => sum + w, 0);
    for (const [letter, w] of entries) {
        roll -= w;
        if (roll <= 0) return letter;
    }
    return entries[entries.length - 1][0];
};

const Face = memo(({ avatar, name, size }) => <Avatar id={avatar} name={name} size={size} />);

let nextId = 1;

export default function LetterDrop({ socket, roomCode, room }) {
    const players = Object.values(room.players).filter((p) => !p.isCaster && p.isConnected !== false);
    const me = room.players[socket.id];
    const scores = room.drop?.scores || {};
    const myPoints = scores[me?.name]?.points || 0;
    const leaders = Object.values(scores).filter((s) => s.points > 0).sort((a, b) => b.points - a.points).slice(0, 3);
    const isAlone = players.length < 2;

    const stageRef = useRef(null);
    const boardRef = useRef(null);
    const [, setFrame] = useState(0);
    const [cell, setCell] = useState(MAX_CELL);

    // The game lives in here, not in React state: letters fall 60 times a second
    const g = useRef({
        cols: Array.from({ length: COLS }, () => []),   // each column, bottom up: { id, letter, y, vy, gift, checking }
        path: [],             // the letters being traced, by id
        tracing: false,
        gifts: [],            // gold letters from friends, waiting to drop
        nextDropAt: 0,
        words: 0,
        buriedUntil: 0,
        pops: [],             // letters that just made a word, fading out where they were
        floats: [],           // "+3" rising off the board
        shake: null,          // { ids, until }
        toast: null,
        lastAt: 0,
        hasTraced: false,
        flash: null,          // the word just made, or why it wasn't one: { text, kind, until }
    }).current;

    const toast = (text, kind = 'meh') => { g.toast = { text, kind, until: performance.now() + TOAST_MS, id: nextId++ }; };
    const allTiles = () => g.cols.flat();
    const tileById = (id) => allTiles().find((t) => t.id === id);
    const where = (id) => {
        for (let c = 0; c < COLS; c++) {
            const i = g.cols[c].findIndex((t) => t.id === id);
            if (i >= 0) return { c, i };
        }
        return null;
    };

    // The next letter: enough vowels to make words with, and not too many hard letters at once
    const newLetter = () => {
        const tiles = allTiles();
        const vowels = tiles.filter((t) => VOWELS[t.letter]).length;
        const hard = tiles.filter((t) => HARD.has(t.letter)).length;
        const wantVowel = Math.random() < (tiles.length && vowels / tiles.length < 0.38 ? 0.55 : 0.3);
        return wantVowel ? weighted(VOWELS, () => true) : weighted(CONSONANTS, (l) => hard < MAX_HARD || !HARD.has(l));
    };

    const dropInto = (c, letter, gift = null, from = ROWS + 0.3) => {
        g.cols[c].push({ id: nextId++, letter, y: from + g.cols[c].length * 0.4, vy: 0, gift, checking: false });
    };

    const freshPile = (now) => {
        g.cols = Array.from({ length: COLS }, () => []);
        g.path = [];
        g.tracing = false;
        for (let k = 0; k < START_LETTERS; k++) dropInto(k % COLS, newLetter(), null, ROWS + Math.floor(k / COLS) * 1.2);
        g.nextDropAt = now + DROP_MS;
    };

    const dropMs = () => Math.max(DROP_MIN_MS, DROP_MS - g.words * DROP_FASTER_MS);

    // A new letter falls: into the shorter of two columns picked at random, so the pile stays fairly level
    const dropNext = (now) => {
        const open = g.cols.map((col, c) => ({ c, n: col.length })).filter(({ n }) => n < ROWS);
        if (!open.length) {
            g.buriedUntil = now + BURIED_MS;
            g.path = [];
            g.tracing = false;
            toast('🪦 Buried! Here’s a fresh pile.', 'bad');
            buzz([80, 40, 80]);
            return;
        }
        const a = open[Math.floor(Math.random() * open.length)];
        const b = open[Math.floor(Math.random() * open.length)];
        const { c } = a.n <= b.n ? a : b;
        const gift = g.gifts.shift();
        if (gift) dropInto(c, gift.letter, gift);
        else dropInto(c, newLetter());
        g.nextDropAt = now + (g.gifts.length ? 500 : dropMs());
    };

    useEffect(() => {
        const measure = () => {
            const width = stageRef.current?.clientWidth || 300;
            setCell(Math.floor(Math.min(MAX_CELL, (width - 16) / COLS)));
        };
        measure();
        window.addEventListener('resize', measure);
        return () => window.removeEventListener('resize', measure);
    }, []);

    useEffect(() => {
        let frame;
        freshPile(performance.now());
        const tick = (now) => {
            const dt = Math.min(0.05, (now - (g.lastAt || now)) / 1000);
            g.lastAt = now;
            if (g.buriedUntil) {
                if (now >= g.buriedUntil) {
                    g.buriedUntil = 0;
                    freshPile(now);
                }
            } else if (now >= g.nextDropAt) {
                dropNext(now);
            }
            // Gravity: every letter falls until it sits on the one below
            g.cols.forEach((col) => col.forEach((t, i) => {
                if (t.y > i) {
                    t.vy += GRAVITY * dt;
                    t.y = Math.max(i, t.y - t.vy * dt);
                }
                if (t.y <= i) {
                    t.y = i;
                    t.vy = 0;
                }
            }));
            g.pops = g.pops.filter((p) => now - p.born < POP_MS);
            g.floats = g.floats.filter((f) => now - f.born < FLOAT_MS);
            setFrame(now);
            frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [roomCode]);

    // A friend's word dropped a gold letter on you, or a friend used yours
    useEffect(() => {
        const onGift = (gift = {}) => {
            if (!/^[A-Z]$/.test(gift.letter || '')) return;
            g.gifts.push(gift);
            g.nextDropAt = Math.min(g.nextDropAt, performance.now() + 400);
            toast(`🎁 ${gift.fromName || 'A friend'} sent you a gold ${gift.letter}! Use it for a bonus.`, 'gold');
            buzz(15);
        };
        const onThanks = ({ name, letter } = {}) => {
            toast(`✨ ${name || 'A friend'} used your gold ${letter || 'letter'}! +2`, 'good');
            buzz([15, 30, 15]);
        };
        socket.on('drop_gift', onGift);
        socket.on('drop_thanks', onThanks);
        return () => {
            socket.off('drop_gift', onGift);
            socket.off('drop_thanks', onThanks);
        };
    }, []);

    // Where a letter sits on the board, in px
    const xOf = (c) => c * cell;
    const topOf = (y) => (ROWS - 1 - y) * cell;

    // ---------- ☝️ Tracing ----------
    const tileAt = (e) => {
        const box = boardRef.current?.getBoundingClientRect();
        if (!box) return null;
        const px = e.clientX - box.left;
        const py = e.clientY - box.top;
        const c = Math.floor(px / cell);
        const rowFromTop = Math.floor(py / cell);
        if (c < 0 || c >= COLS || rowFromTop < 0 || rowFromTop >= ROWS) return null;
        if (Math.hypot(px - (c + 0.5) * cell, py - (rowFromTop + 0.5) * cell) > cell * HIT_RADIUS) return null;
        const t = g.cols[c][ROWS - 1 - rowFromTop];
        // Only letters that have landed, and aren't already being checked
        return t && Math.abs(t.y - (ROWS - 1 - rowFromTop)) < 0.3 && !t.checking ? t : null;
    };

    const touching = (a, b) => {
        const pa = where(a);
        const pb = where(b);
        return pa && pb && Math.max(Math.abs(pa.c - pb.c), Math.abs(pa.i - pb.i)) === 1;
    };

    const extend = (t) => {
        const { path } = g;
        if (!t || path[path.length - 1] === t.id) return;
        if (path[path.length - 2] === t.id) {
            path.pop();   // back the way you came
            return;
        }
        if (path.includes(t.id) || path.length >= MAX_LENGTH || !touching(path[path.length - 1], t.id)) return;
        path.push(t.id);
        buzz(6);
    };

    const onPointerDown = (e) => {
        if (g.buriedUntil) return;
        const t = tileAt(e);
        if (!t) return;
        e.preventDefault();
        try { boardRef.current?.setPointerCapture(e.pointerId); } catch { /* the finger's already gone */ }
        g.tracing = true;
        g.hasTraced = true;
        g.path = [t.id];
        buzz(6);
    };
    const onPointerMove = (e) => {
        if (!g.tracing) return;
        e.preventDefault();
        extend(tileAt(e));
    };
    const onPointerUp = () => {
        if (!g.tracing) return;
        g.tracing = false;
        const tiles = g.path.map(tileById).filter(Boolean);
        g.path = [];
        if (tiles.length >= MIN_LENGTH) submit(tiles);
    };

    // ---------- The word goes to the server to be checked ----------
    const submit = (tiles) => {
        const word = tiles.map((t) => t.letter).join('');
        const ids = tiles.map((t) => t.id);
        tiles.forEach((t) => { t.checking = true; });
        let answered = false;
        const giveUp = setTimeout(() => {
            if (answered) return;
            answered = true;
            tiles.forEach((t) => { t.checking = false; });
        }, ANSWER_MS);
        socket.emit('drop_word', { roomCode, word, giftIds: tiles.filter((t) => t.gift).map((t) => t.gift.id) }, (answer = {}) => {
            if (answered) return;
            answered = true;
            clearTimeout(giveUp);
            const now = performance.now();
            const still = ids.map(tileById).filter(Boolean);
            if (answer.ok) {
                // Pop! The letters go, and the ones above fall into the gap
                const spots = still.map((t) => ({ ...where(t.id), letter: t.letter, gold: !!t.gift }));
                g.cols = g.cols.map((col) => col.filter((t) => !ids.includes(t.id)));
                spots.forEach((s) => g.pops.push({ id: nextId++, x: xOf(s.c), top: topOf(s.i), letter: s.letter, gold: s.gold, born: now }));
                const mid = spots[Math.floor(spots.length / 2)] || { c: 2, i: 2 };
                g.floats.push({ id: nextId++, x: xOf(mid.c), top: topOf(mid.i), text: `+${(answer.points || 0) + (answer.bonus || 0)}`, born: now });
                g.flash = { text: `${answer.word?.toUpperCase() || word}${answer.bonus ? ' 🎁' : ''}`, kind: 'ok', until: now + 1200 };
                g.words += 1;
                buzz(answer.bonus ? [20, 30, 20] : 15);
            } else {
                still.forEach((t) => { t.checking = false; });
                if (answer.reason === 'closed') return;
                g.shake = { ids, until: now + SHAKE_MS };
                g.flash = { text: REASONS[answer.reason] || 'Not that one', kind: 'bad', until: now + 1400 };
                buzz(40);
            }
        });
    };

    // ---------- Drawing it ----------
    const now = performance.now();
    const pathSet = new Set(g.path);
    const shaking = g.shake && now < g.shake.until ? new Set(g.shake.ids) : null;
    const tracedWord = g.path.map((id) => tileById(id)?.letter || '').join('');
    const flash = g.flash && now < g.flash.until ? g.flash : null;
    const showToast = g.toast && now < g.toast.until;
    const tileCount = allTiles().length;
    const isCrowded = tileCount >= COLS * ROWS - 5;
    const boardWidth = cell * COLS;
    const boardHeight = cell * ROWS;

    // The yarn through the word being traced
    const thread = g.path.map((id) => {
        const t = tileById(id);
        const at = where(id);
        return t && at ? `${xOf(at.c) + cell / 2},${topOf(t.y) + cell / 2}` : null;
    }).filter(Boolean).join(' ');

    let wordBar;
    if (tracedWord) wordBar = <span className={`ld-word-text ${tracedWord.length >= MIN_LENGTH ? 'is-ready' : ''}`}>{tracedWord}</span>;
    else if (flash) wordBar = <span className={`ld-word-text is-${flash.kind}`}>{flash.text}</span>;
    else wordBar = <span className="ld-word-hint">{!g.hasTraced ? 'Swipe letters that touch to make words' : isAlone ? 'Keep going!' : 'Use a friend’s gold letter: +2 each'}</span>;

    return (
        <div className="aa-card">
            <div className="aa-header">
                <span className="aa-title">🔤 Letter Drop</span>
                <span className="aa-score">{myPoints} {myPoints === 1 ? 'point' : 'points'}</span>
            </div>

            <div className={`ld-stage ${isCrowded ? 'is-crowded' : ''}`} ref={stageRef}>
                <div className="ld-word">{wordBar}</div>
                <div
                    className="ld-board"
                    ref={boardRef}
                    style={{ width: boardWidth, height: boardHeight }}
                    onPointerDown={onPointerDown}
                    onPointerMove={onPointerMove}
                    onPointerUp={onPointerUp}
                    onPointerCancel={onPointerUp}
                    onContextMenu={(e) => e.preventDefault()}
                >
                    {g.cols.map((col, c) => col.map((t) => (
                        <div
                            key={t.id}
                            className={`ld-tile ${pathSet.has(t.id) ? 'is-on' : ''} ${t.checking ? 'is-checking' : ''} ${t.gift ? 'is-gold' : ''} ${shaking?.has(t.id) ? 'is-shaking' : ''}`}
                            style={{ width: cell, height: cell, transform: `translate(${xOf(c)}px, ${topOf(t.y)}px)`, fontSize: cell * 0.5 }}
                        >
                            <span className="ld-letter">{t.letter}</span>
                            {t.gift && (
                                <span className="ld-gift-face" title={`From ${t.gift.fromName}`}>
                                    <Face avatar={t.gift.fromAvatar} name={t.gift.fromName} size={Math.round(cell * 0.36)} />
                                </span>
                            )}
                        </div>
                    )))}
                    {thread && g.path.length > 1 && (
                        <svg className="ld-thread" width={boardWidth} height={boardHeight} aria-hidden="true">
                            <polyline points={thread} />
                        </svg>
                    )}
                    {g.pops.map((p) => (
                        <div key={p.id} className={`ld-tile is-popping ${p.gold ? 'is-gold' : ''}`} style={{ width: cell, height: cell, transform: `translate(${p.x}px, ${p.top}px)`, fontSize: cell * 0.5 }}>
                            <span className="ld-letter">{p.letter}</span>
                        </div>
                    ))}
                    {g.floats.map((f) => (
                        <span key={f.id} className="ld-float" style={{ left: f.x, top: f.top }}>{f.text}</span>
                    ))}
                    {g.buriedUntil > 0 && <div className="ld-buried">🪦 Buried!</div>}
                </div>
                {showToast && <div key={g.toast.id} className={`ld-toast is-${g.toast.kind}`}>{g.toast.text}</div>}
                {!showToast && isAlone && g.hasTraced && <div className="ld-toast is-hint">Practice round! When friends join, every word you make drops a gold letter on one of them.</div>}
            </div>

            {leaders.length > 0 && (
                <div className="aa-leaders">
                    {leaders.map((s, i) => (
                        <div key={s.name} className={`aa-leader ${s.name === me?.name ? 'is-me' : ''}`}>
                            <span>{['🥇', '🥈', '🥉'][i]}</span>
                            <Face avatar={s.avatar} name={s.name} size={24} />
                            <span className="aa-leader-name">{s.name}</span>
                            <strong>{s.points}</strong>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
