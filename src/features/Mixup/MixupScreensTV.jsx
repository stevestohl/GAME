import { memePicture } from './memeArt.js';
import React, { useEffect, useRef, useState } from 'react';
import { Button, ProgressBar } from 'react-bootstrap';
import { mixupSocket as socket } from '../../socket.js';
import { speak, stopVoice } from '../../voice.js';
import { DrawingView } from './DrawingCanvas.jsx';
import ListBoard from '../Lists/ListBoard.jsx';
import { ReviewGroups } from './MatchReview.jsx';
import { CircusRulesShow, CircusSkit, skitFor } from './CircusShow.jsx';
import { TriviaCastQuestionTV } from '../TriviaCast/TriviaCastScreensTV.jsx';
import { Avatar } from '../../avatars.jsx';
import '../../styles/mixup.css';

// 🎙️ What the host voice says while the rules are on screen: the ringmaster's welcome to the 3 Ring Circus.
// Kept short: the cards on screen have the scoring, and a long line is more likely to trip up the voice.
export const MIXUP_RULES_NARRATION = [
    "Welcome, one and all, to the Three Ring Circus! Three rings, three games.",
    "In ring one, memes. Write the funniest caption on your phone, then vote for your favorite.",
    "In ring two, Draw It. One player draws, and everyone else races to guess. The first right guess scores, and so does the artist.",
    "And in ring three, trivia! The question's on the TV. Tap the right answer on your phone before the clock runs out.",
    "On with the show!",
];

// If the voice stalls, start the game anyway this many seconds after the countdown ends
const NARRATION_GRACE_SECONDS = 20;

export const ROUND_LOOKS = {
    meme: { icon: '🖼️', title: 'Meme It!', blurb: 'Write the funniest caption on your phone.' },
    draw: { icon: '✏️', title: 'Draw It!', blurb: 'One draws, everyone else guesses. First right guess wins!' },
    trivia: { icon: '❓', title: 'Quiz It!', blurb: 'Tap the right answer on your phone. Every right answer scores!' },
    match: { icon: '🤝', title: 'Match It!', blurb: 'Write three answers, and match as many people as you can.' },   // Threefold (parked)
};

// 🎪 The three rings, in the order they're played (the server's ROUND_TYPES). Threefold ('match') is parked for now.
export const RINGS = ['meme', 'draw', 'trivia'];

// 🎬 What a round's bumper says above the round number: a third of the way, two thirds, the last one
export const roundKicker = (round, total) => {
    if (round >= total) return 'Final round!';
    if (round - 1 === total / 3) return '⅓ of the way there!';
    if (round - 1 === (total * 2) / 3) return '⅔ of the way there!';
    return null;
};
export const nobodyLine = (round, total) => `Awww... is it just me here? On to the ${round >= total ? 'scoreboard' : 'next round'}.`;

export function useCountdown(endTime) {
    const [timeLeft, setTimeLeft] = useState(null);
    useEffect(() => {
        if (!endTime) { setTimeLeft(null); return undefined; }
        const update = () => setTimeLeft(Math.max(0, Math.ceil((endTime - Date.now()) / 1000)));
        update();
        const timer = setInterval(update, 250);
        return () => clearInterval(timer);
    }, [endTime]);
    return timeLeft;
}

/** The clock along the bottom of a TV screen */
function ClockStrip({ endTime, left }) {
    const timeLeft = useCountdown(endTime);
    const total = useRef(null);
    if (timeLeft !== null && (total.current === null || timeLeft > total.current)) total.current = timeLeft;
    const percent = total.current ? (timeLeft / total.current) * 100 : 100;
    const isLow = timeLeft !== null && timeLeft <= 10;
    return (
        <>
            <div className="d-flex justify-content-between align-items-center mb-1 px-1 mx-strip">
                <span>{left}</span>
                <span className={isLow ? 'text-danger' : ''}>{timeLeft ?? ''}s</span>
            </div>
            <ProgressBar now={percent} variant={isLow ? 'danger' : 'light'} className="mx-bar" />
        </>
    );
}

/** A meme with a caption across the bottom, in classic meme lettering */
export function MemeImage({ meme, caption, className = '' }) {
    if (!meme) return null;
    return (
        <div className={`mx-meme ${className}`}>
            <img src={memePicture(meme.url)} alt={meme.name} className="mx-meme-img" />
            {caption && <div className="mx-meme-caption">{caption}</div>}
        </div>
    );
}

// ======================================================================================
// 📜 Rules
// ======================================================================================
export function MixupRulesTV({ roomCode, totalRounds }) {
    const [timeLeft, setTimeLeft] = useState(45);
    const [isNarrating, setIsNarrating] = useState(true);
    const hasStarted = useRef(false);
    const each = totalRounds / RINGS.length;

    const handleNext = () => {
        if (hasStarted.current) return; // voice, countdown and Skip can all land here: only go once
        hasStarted.current = true;
        socket.emit('startRounds', { roomCode });
    };

    useEffect(() => {
        let isCurrent = true;
        speak(MIXUP_RULES_NARRATION, roomCode).then((wasSpoken) => {
            if (!isCurrent) return;
            setIsNarrating(false);
            if (wasSpoken) setTimeout(() => isCurrent && handleNext(), 800);
        });
        return () => { isCurrent = false; stopVoice(); };
    }, [roomCode]);

    useEffect(() => {
        if (timeLeft <= 0 && (!isNarrating || timeLeft <= -NARRATION_GRACE_SECONDS)) {
            handleNext();
            return undefined;
        }
        const timerId = setInterval(() => setTimeLeft((prev) => prev - 1), 1000);
        return () => clearInterval(timerId);
    }, [timeLeft, isNarrating]);

    return (
        <div className="fullscreen-gameplay-container">
            <CircusRulesShow />
            <div className="d-flex flex-column h-100 p-3 w-100 mx-rules-with-clowns">
                <h2 className="fullscreen-gameplay-header text-center">How To Play 3 Ring Circus!</h2>
                <div className="mx-rules-grid flex-grow-1" style={{ minHeight: 0 }}>
                    {RINGS.map((type, i) => (
                        // 🎪 Each ring is a spinning, striped hula-hoop
                        <div key={type} className="mx-hoop-cell">
                            <div className={`mx-hoop mx-hoop-${i + 1}`}>
                                <div className="mx-hoop-ring" aria-hidden="true" />
                                <div className="mx-hoop-body">
                                    <div className="mx-rule-step">Ring {i + 1} · {each} rounds</div>
                                    <div className="mx-rule-icon">{ROUND_LOOKS[type].icon}</div>
                                    <div className="mx-rule-title">{ROUND_LOOKS[type].title}</div>
                                    <div className="mx-rule-text">
                                        {type === 'meme' && <>Caption the meme on your phone, then vote for the funniest (not your own). <strong>Most votes: +100.</strong> Ties all score.</>}
                                        {type === 'draw' && <>One player draws on their phone, the rest type guesses. <strong>First right guess: +100</strong>, and the artist gets <strong>+50</strong>.</>}
                                        {type === 'trivia' && <>A question on the TV, four answers on your phone: tap the right one before the clock runs out. <strong>Every right answer: +100.</strong></>}
                                        {type === 'match' && <>Write up to three answers on your phone. <strong>+50 for every player who wrote the same thing.</strong> A judge checks the matches.</>}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
                <div className="d-flex justify-content-between align-items-center mt-3 mx-strip" style={{ paddingRight: '7rem' }}>
                    <span>Game starts in {Math.max(timeLeft, 0)}s</span>
                    <Button variant="light" size="sm" className="fw-bold px-4" onClick={handleNext}>Skip ⏭</Button>
                </div>
            </div>
        </div>
    );
}

// ======================================================================================
// 🎬 A round's title card
// ======================================================================================
export function RoundIntroTV({ room }) {
    const round = room.round;
    const look = ROUND_LOOKS[round.type];
    const kicker = roundKicker(room.currentRound, room.totalRounds);
    return (
        <div className="fullscreen-gameplay-container justify-content-center mx-intro-with-show">
            <div className="mx-intro">
                {kicker && <div className="cc-round-intro-final">{kicker}</div>}
                <div className="mx-intro-bumper">Round {room.currentRound}</div>
                <div className="mx-intro-icon">{look.icon}</div>
                <div className="mx-intro-title">{look.title}</div>
                <div className="mx-intro-blurb">
                    {round.type === 'draw' ? <><strong>{round.drawerName}</strong> is drawing. Everyone else, get guessing!</> : look.blurb}
                </div>
                {round.type === 'match' && round.judgeName && <div className="mx-intro-blurb">⚖️ <strong>{round.judgeName}</strong> judges the matches.</div>}
            </div>
            {/* 🎪 A circus act along the bottom, with its sound effects: a different one each round */}
            <div className="cc-round-scene"><CircusSkit key={room.currentRound} skit={skitFor(room.currentRound)} sounds /></div>
        </div>
    );
}

/** 🙋 Everyone's name tag, lighting up green with a ✅ once they've captioned (or voted) */
function WhosIn({ players, isDone, waitingIcon }) {
    return (
        <div className="mx-whos-in">
            {players.map((p) => {
                const done = isDone(p);
                return (
                    <div key={p.id} className={`mx-whos-chip ${done ? 'done' : ''}`}>
                        <Avatar id={p.avatar} name={p.name} size={40} className="mx-whos-avatar" />
                        <span className="mx-whos-name">{p.name}</span>
                        <span aria-hidden="true">{done ? '✅' : waitingIcon}</span>
                    </div>
                );
            })}
        </div>
    );
}

// ======================================================================================
// 🖼️ Memes: writing, voting, results
// ======================================================================================
export function MemeTV({ room }) {
    const round = room.round;
    const state = room.gameState;
    const players = Object.values(room.players).filter((p) => !p.isCaster && p.isConnected);
    const captions = round.captions || [];
    const winners = captions.filter((c) => (round.winnerIds || []).includes(c.id));

    let heading = 'Caption this!';
    if (state === 'meme_vote') heading = 'Vote for the funniest!';
    if (state === 'meme_results') heading = round.greatMinds ? '🧠 Great minds think alike! Double points!' : winners.length > 1 ? "It's a tie!" : winners.length ? 'The funniest caption...' : captions.length ? 'Nobody voted!' : 'Nobody wrote a caption!';

    return (
        <div className="fullscreen-gameplay-container">
            <div className="d-flex flex-column h-100 px-3 pb-4 w-100" style={{ maxWidth: '1400px' }}>
                <h2 className="fullscreen-gameplay-header mb-0">
                    {heading}
                    <span className="tc-category">Meme It!</span>
                </h2>

                <div className="mx-meme-row flex-grow-1" style={{ minHeight: 0 }}>
                    <div className="mx-meme-stage">
                        <MemeImage meme={round.meme} caption={state === 'meme_results' ? winners[0]?.text : null} />
                    </div>

                    {state === 'meme_vote' && (
                        <div className="mx-caption-list">
                            {captions.map((c, i) => (
                                <div key={c.id} className="mx-caption-card">
                                    <span className="mx-caption-letter">{String.fromCharCode(65 + i)}</span>
                                    <span>{c.text}</span>
                                </div>
                            ))}
                        </div>
                    )}

                    {state === 'meme_results' && captions.length > 0 && (
                        <div className="mx-caption-list">
                            {captions.map((c) => {
                                const isWinner = (round.winnerIds || []).includes(c.id);
                                return (
                                    <div key={c.id} className={`mx-caption-card ${isWinner ? 'winner' : ''}`}>
                                        <span className="mx-caption-votes">{isWinner ? '👑' : ''} {round.greatMinds ? (isWinner ? 'Great minds!' : '') : `${c.votes} ${c.votes === 1 ? 'vote' : 'votes'}`}</span>
                                        <span>{c.text}</span>
                                        <span className="mx-caption-name">{c.name}{isWinner ? ` · +${round.greatMinds ? 200 : 100}` : ''}</span>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* 🎪 While the funniest caption is announced, another act plays along the bottom */}
                {state === 'meme_results' && (
                    <div className="mx-results-show"><CircusSkit key={`results-${room.currentRound}`} skit={skitFor(room.currentRound, 3)} encore /></div>
                )}

                {/* 🙋 Who's in: captions while writing, votes while voting */}
                {state === 'meme_write' && <WhosIn players={players} isDone={(p) => p.hasSubmitted} waitingIcon="✏️" />}
                {state === 'meme_vote' && <WhosIn players={players} isDone={(p) => p.hasVoted} waitingIcon="🗳️" />}

                <div className="flex-shrink-0" style={{ marginTop: '1.5vh', paddingRight: '7rem' }}>
                    {state === 'meme_write' && (
                        <ClockStrip endTime={room.endTime} left={`✍️ ${players.filter((p) => p.hasSubmitted).length} of ${players.length} captions in`} />
                    )}
                    {state === 'meme_vote' && (
                        <ClockStrip endTime={room.endTime} left={`🗳️ ${players.filter((p) => p.hasVoted).length} of ${players.length} voted · vote on your phone`} />
                    )}
                </div>
            </div>
        </div>
    );
}

// ======================================================================================
// ✏️ Draw It: the live drawing, then the answer
// ======================================================================================
export function DrawTV({ room }) {
    const round = room.round;
    const isResults = room.gameState === 'draw_results';
    const guesses = round.guesses || [];
    const feedEnd = useRef(null);

    useEffect(() => { feedEnd.current?.scrollIntoView({ block: 'end' }); }, [guesses.length]);

    return (
        <div className="fullscreen-gameplay-container">
            <div className="d-flex flex-column h-100 px-3 pb-4 w-100" style={{ maxWidth: '1400px' }}>
                <h2 className="fullscreen-gameplay-header mb-0">
                    {isResults
                        ? (round.guessedBy ? `${round.guessedBy} got it!` : "Time's up!")
                        : `${round.drawerName} is drawing...`}
                    <span className="tc-category">Draw It!</span>
                    {/* 🔄 The artist traded in their word */}
                    {!isResults && round.wordSwaps > 0 && (
                        <span className="tc-category">🔄 New word{round.wordSwaps > 1 ? ` ×${round.wordSwaps}` : ''} (−{round.wordSwapCost * round.wordSwaps})</span>
                    )}
                </h2>

                <div className="mx-draw-row flex-grow-1" style={{ minHeight: 0 }}>
                    <div className="mx-draw-stage">
                        <DrawingView roomCode={room.roomCode} />
                    </div>
                    <div className="mx-draw-side">
                        {isResults ? (
                            <div className="mx-answer-card">
                                <div className="mx-answer-label">It was...</div>
                                <div className="mx-answer-word">{round.word}</div>
                                {round.guessedBy
                                    ? <div className="mx-answer-points">🎉 {round.guessedBy} +100 · 🎨 {round.drawerName} +50</div>
                                    : <div className="mx-answer-points">Nobody guessed it this time.</div>}
                            </div>
                        ) : (
                            <div className="mx-guess-feed">
                                <div className="mx-guess-title">Guesses so far</div>
                                {guesses.length === 0 && <div className="mx-guess-empty">Type your guesses on your phone!</div>}
                                {guesses.map((g, i) => (
                                    <div key={i} className="mx-guess"><strong>{g.name}:</strong> {g.text} ❌</div>
                                ))}
                                <div ref={feedEnd} />
                            </div>
                        )}
                    </div>
                </div>

                <div className="flex-shrink-0" style={{ marginTop: '1.5vh', paddingRight: '7rem' }}>
                    {!isResults && <ClockStrip endTime={room.endTime} left={`✏️ ${round.drawerName} draws · first right guess wins`} />}
                </div>
            </div>
        </div>
    );
}

// ======================================================================================
// 🤝 Threefold: everyone writes, the judge checks the matches, then the answers that match light up
// ======================================================================================
export function MatchTV({ room }) {
    const round = room.round;
    const state = room.gameState;
    const players = Object.values(room.players).filter((p) => !p.isCaster && p.isConnected);
    const doneCount = players.filter((p) => p.hasSubmitted).length;
    const isWriting = state === 'match_write';
    const isReview = state === 'match_review' && !!round.review;
    const judgedCount = (round.board || []).reduce((sum, entry) => sum + entry.items.filter((item) => item.judged).length, 0);

    let body;
    if (isWriting) {
        body = (
            <div className="flex-grow-1 d-flex flex-column justify-content-center" style={{ minHeight: 0 }}>
                <div className="mx-strip text-center mb-3">Write up to 3 answers on your phone. Match as many people as you can!</div>
                <div className="ls-writers">
                    {players.map((p) => (
                        <div key={p.id} className={`ls-writer ${p.hasSubmitted ? 'done' : ''}`}>
                            <span>{p.hasSubmitted ? '✅' : '✏️'} {p.name}</span>
                            <span className="ls-writer-dots">
                                {[0, 1, 2].map((i) => <span key={i} className={`ls-writer-dot ${i < p.itemCount ? 'filled' : ''}`} />)}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        );
    } else if (isReview) {
        body = (
            <div className="flex-grow-1 d-flex flex-column" style={{ minHeight: 0 }}>
                <div className="mx-strip text-center mb-2">⚖️ {round.judgeName} joins up matches the computer missed, and splits the ones it got wrong.</div>
                <div className="flex-grow-1" style={{ minHeight: 0 }}>
                    <ReviewGroups review={round.review} pointsPerItem={round.pointsPerItem} variant="tv" />
                </div>
            </div>
        );
    } else {
        body = (
            <div className="flex-grow-1 d-flex flex-column" style={{ minHeight: 0 }}>
                <div className="flex-grow-1" style={{ minHeight: 0 }}>
                    <ListBoard
                        board={round.board || []}
                        phase={state === 'match_compare' ? 'compare' : 'results'}
                        variant="tv"
                        pointsPerItem={round.pointsPerItem}
                        listSize={round.listSize}
                    />
                </div>
                {judgedCount > 0 && <div className="mx-strip text-center mt-2" style={{ paddingRight: '7rem' }}>⚖️ changed by the judge, {round.judgeName}</div>}
            </div>
        );
    }

    return (
        <div className="fullscreen-gameplay-container">
            <div className="d-flex flex-column h-100 px-3 pb-4 w-100" style={{ maxWidth: isReview ? '1400px' : '1150px' }}>
                <h2 className="fullscreen-gameplay-header mb-0">{isReview ? `⚖️ ${round.judgeName} is judging the matches` : 'Threefold'}</h2>
                <div className="mx-match-topic">
                    <span className="mx-match-label">The list</span>
                    {round.topic}
                </div>
                {body}
                {isWriting && (
                    <div className="flex-shrink-0" style={{ paddingRight: '7rem' }}>
                        <ClockStrip endTime={room.endTime} left={`${doneCount} of ${players.length} done${round.judgeName ? ` · ⚖️ ${round.judgeName} judges` : ''}`} />
                    </div>
                )}
                {/* The judge has no clock: just how it's going */}
                {isReview && (
                    <div className="flex-shrink-0 mx-strip mt-2" style={{ paddingRight: '7rem' }}>
                        {round.judgeAway
                            ? `📵 Waiting for ${round.judgeName}'s phone to come back...`
                            : `⚖️ ${round.review.changed.length} ${round.review.changed.length === 1 ? 'answer' : 'answers'} changed so far · ${round.judgeName} taps "Looks good!" when they're done`}
                    </div>
                )}
            </div>
        </div>
    );
}

// ======================================================================================
// ❓ Quiz It: Trivia Cast's question screen (the same answer cards, and the same smash / walk-off / Chompy reveal)
// ======================================================================================
export function TriviaTV({ room }) {
    const round = room.round;
    const isReveal = room.gameState === 'trivia_reveal';
    // The trivia screen's own names for things: who's answered, and at the reveal who got it and for how much
    const players = {};
    Object.values(room.players).forEach((p) => {
        players[p.id] = {
            ...p,
            hasAnswered: !!p.hasSubmitted,
            lastCorrect: isReveal ? !!p.triviaCorrect : null,
            lastPoints: isReveal && p.triviaCorrect ? round.pointsPerAnswer : 0,
        };
    });
    const triviaRoom = {
        ...room,
        players,
        question: round.question || null,
        correctAnswer: isReveal ? round.correctAnswer : null,
        endTime: isReveal ? null : room.endTime,
    };
    const count = round.typeCount > 1 ? ` · Question ${round.typeNumber} of ${round.typeCount}` : '';
    return <TriviaCastQuestionTV room={triviaRoom} heading={`${ROUND_LOOKS.trivia.icon} Quiz It!${count}`} />;
}

// ======================================================================================
// 😢 Nobody answered
// ======================================================================================
export function NobodyTV({ room }) {
    return (
        <div className="fullscreen-gameplay-container justify-content-center">
            <div className="mx-intro">
                <div className="mx-intro-icon">🥺</div>
                <div className="mx-intro-title">Awww...</div>
                <div className="mx-intro-blurb">Is it just me here?</div>
                <div className="mx-intro-blurb">On to the {room.currentRound >= room.totalRounds ? 'scoreboard' : 'next round'}.</div>
            </div>
        </div>
    );
}
