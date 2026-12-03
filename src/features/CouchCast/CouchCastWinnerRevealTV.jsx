import React, { useState, useEffect, useRef } from 'react';
import { Card } from 'react-bootstrap';
import Confetti from 'react-confetti';
import { Avatar } from '../../avatars.jsx';
import { playRoundWin } from '../../celebrationSounds.js';
import { Fireworks } from './CouchCastFinale.jsx';
import { WINNER_DRUMROLL_MS, WINNER_NAME_MS, WINNER_POINTS_MS, WINNER_COUNT_MS } from './winnerTiming.js';

// 🏆 The round's winner on the TV: "And the winner is..." over a drum roll, then BOOM: the answer slams in with a
// flash, a sunburst and fireworks, the winner's name pops up under it, and their points count up. Everything is
// timed by winnerTiming.js, which the sounds (celebrationSounds.js), the narrator and the phones follow too.

const ROUND_POINTS = 100;
const CONFETTI = ['#ffd700', '#ffffff', '#ff4d6d', '#4dabf7', '#69db7c', '#f783ac', '#ffa94d', '#b197fc'];
const inMs = (ms) => ({ animationDelay: `${ms}ms` });

/** 🔢 Counts up from `from` to `to`, starting `delay` ms after it appears */
function CountUp({ from, to, delay, duration }) {
    const [value, setValue] = useState(from);
    useEffect(() => {
        let frame = null;
        const begin = performance.now() + delay;
        const tick = (now) => {
            const t = Math.min(1, Math.max(0, (now - begin) / duration));
            setValue(Math.round((from + (to - from) * t) / 10) * 10);
            if (t < 1) frame = requestAnimationFrame(tick);
            else setValue(to);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [from, to, delay, duration]);
    return <>{value}</>;
}

/** 🎊 A confetti cannon in one of the bottom corners */
function Cannon({ side, size }) {
    const isLeft = side === 'left';
    return (
        <Confetti
            width={size.width}
            height={size.height}
            numberOfPieces={170}
            recycle={false}
            tweenDuration={350}
            gravity={0.16}
            colors={CONFETTI}
            confettiSource={{ x: isLeft ? 0 : size.width, y: size.height, w: 0, h: 0 }}
            initialVelocityX={isLeft ? { min: 2, max: size.width / 75 } : { min: -size.width / 75, max: -2 }}
            initialVelocityY={{ min: -size.height / 38, max: -size.height / 90 }}
            style={{ position: 'fixed', top: 0, left: 0, zIndex: 10000, pointerEvents: 'none' }}
        />
    );
}

export default function CouchCastWinnerRevealTV({
    currentPrompt,
    winner,
    winningSubmission,
    nextHostName,
    isGameOver,
    isPaused = false
}) {
    // Track both the window size (for confetti) and device orientation (for overlay)
    const [size, setSize] = useState({ width: window.innerWidth, height: window.innerHeight });
    const [isRevealed, setIsRevealed] = useState(false);
    const soundsRef = useRef(null);
    const lastPopRef = useRef(0);

    useEffect(() => {
        const handleResize = () => setSize({ width: window.innerWidth, height: window.innerHeight });
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // 🥁 The sounds are all queued up at once, so they stay exactly on the screen's timing
    useEffect(() => {
        soundsRef.current = playRoundWin({
            roll: WINNER_DRUMROLL_MS / 1000,
            name: WINNER_NAME_MS / 1000,
            points: WINNER_POINTS_MS / 1000,
            count: WINNER_COUNT_MS / 1000,
        });
        const timer = setTimeout(() => setIsRevealed(true), WINNER_DRUMROLL_MS);
        return () => {
            clearTimeout(timer);
            soundsRef.current?.stop();
        };
    }, []);

    // ⏸️ Paused: hush
    useEffect(() => {
        if (isPaused) soundsRef.current?.stop();
    }, [isPaused]);

    // 🎆 A pop for each firework (they can bunch up, so not more than a few a second)
    const handleBurst = (x) => {
        const now = performance.now();
        if (now - lastPopRef.current < 170) return;
        lastPopRef.current = now;
        soundsRef.current?.pop(x * 2 - 1);
    };

    const isPortrait = size.height > size.width;
    const answer = winningSubmission?.answer || '';
    const score = winner?.score ?? ROUND_POINTS;
    const answerSize = answer.length > 45 ? 'is-long' : answer.length > 22 ? 'is-medium' : '';

    return (
        <div className={`fullscreen-gameplay-container cc-win ${isRevealed ? 'is-revealed' : ''}`}>
            {/* --- LANDSCAPE REMINDER OVERLAY --- */}
            {isPortrait && (
                <div className="landscape-overlay">
                    <svg viewBox="0 0 24 24" className="rotate-device-icon">
                        <path d="M16 1H8C6.9 1 6 1.9 6 3V21C6 22.1 6.9 23 8 23H16C17.1 23 18 22.1 18 21V3C18 1.9 17.1 1 16 1ZM16 19H8V5H16V19Z" />
                    </svg>
                    <h2 className="fw-bold mb-3">Rotate Your Device</h2>
                    <p className="fs-5">Couch Cast is best experienced in landscape mode!</p>
                </div>
            )}

            {!isRevealed && (
                <div className="cc-win-roll" role="status">
                    <div className="cc-win-spots" aria-hidden="true"><i /><i /></div>
                    <h1>And the winner is<span className="cc-win-dots" aria-hidden="true"><i>.</i><i>.</i><i>.</i></span></h1>
                    <p>"{currentPrompt?.text || currentPrompt}"</p>
                </div>
            )}

            {isRevealed && (
                <>
                    <div className="cc-win-burst" aria-hidden="true" />
                    <div className="cc-win-ring" aria-hidden="true" />
                    <div className="cc-win-ring is-late" aria-hidden="true" />
                    <Fireworks durationMs={5200} onBurst={handleBurst} />

                    <div className="cc-win-stage">
                        <h2 className="cc-win-title">🏆 Winner! 🏆</h2>

                        <div className="cc-win-slam">
                            <div className="shining-border-wrapper cc-win-card">
                                <Card className="fullscreen-gameplay-card cc-win-card-face">
                                    <Card.Body className="cc-win-card-body">
                                        <div className="cc-win-prompt">"{currentPrompt?.text || currentPrompt}"</div>
                                        <h1 className={`cc-win-answer ${answerSize}`}>"{answer}"</h1>
                                    </Card.Body>
                                </Card>
                            </div>
                        </div>

                        <div className="cc-win-who" style={inMs(WINNER_NAME_MS)}>
                            <span className="cc-win-face">
                                <span className="cc-win-crown" aria-hidden="true">👑</span>
                                <Avatar id={winner?.avatar} name={winningSubmission?.playerName} size={96} className="cc-win-avatar" />
                            </span>
                            <span className="cc-win-name">{winningSubmission?.playerName}</span>
                            <span className="cc-win-score">
                                <span className="cc-win-plus" style={inMs(WINNER_POINTS_MS)}>+{ROUND_POINTS}</span>
                                <span className="cc-win-total" style={inMs(WINNER_POINTS_MS + WINNER_COUNT_MS)}>
                                    <CountUp from={Math.max(0, score - ROUND_POINTS)} to={score} delay={WINNER_POINTS_MS} duration={WINNER_COUNT_MS} />
                                </span>
                            </span>
                        </div>

                        <h4 className={`cc-win-next ${isGameOver ? 'is-over' : ''}`}>
                            {isGameOver
                                ? 'Game Over! Calculating final scores...'
                                : <>Get ready! <span>{nextHostName}</span> is the next Host.</>}
                        </h4>
                    </div>

                    <Cannon side="left" size={size} />
                    <Cannon side="right" size={size} />
                    <div className="cc-win-flash" aria-hidden="true" />
                </>
            )}
        </div>
    );
}
