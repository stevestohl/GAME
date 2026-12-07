import React, { useEffect, useRef, useState } from 'react';
import { fakeOutSocket as socket } from '../../socket.js';
import { speak, stopVoice } from '../../voice.js';
import { Avatar } from '../../avatars.jsx';
import { RULE_ICONS, SkipIcon, TrophyIcon, CheckIcon, MaskIcon, LaughIcon } from './FakeOutIcons.jsx';
import {
    rulesScript, tvRuleCards, hasFunnyPick, playersOf, byKey, standings, leadersOf, gameStats, useCountdown, useRevealClock,
    revealStep, splitQuestion, letterFor, plural, namesList,
} from './fakeOutShared.js';
import { VERDICT_MS, WINNER_MS, roundWinnersOf, revealSceneParams } from './fakeOutMoments.js';
import SpyScene from './FakeOutScenes.jsx';
import { AgentDossier, WinnerHero } from './FakeOutWinners.jsx';

// 🎭 Fake Out on the TV: the question, who's still writing, the answers to pick from (and then the funniest), then the
// reveal one answer at a time (who fell for it, and whose fake it was) ending on the truth, the funniest fakes, the
// scores, and the winner.

function TopBar({ room, right }) {
    return (
        <div className="fo-tv-top">
            <div>
                <div className="fo-tv-title">Fake Out</div>
                <div className="fo-tv-sub">Round {room.round} of {room.rounds}</div>
            </div>
            {right}
        </div>
    );
}

/** The question, with its blank drawn as a gap (or filled in with `answer`) */
export function Question({ text, answer, size = 'big' }) {
    const [before, after] = splitQuestion(text);
    return (
        <div className={`fo-question is-${size}`}>
            {before}
            <span className={`fo-blank ${answer ? 'is-filled' : ''}`}>{answer || ' '}</span>
            {after}
        </div>
    );
}

/** Everyone's avatar, ticked once they're done */
function Players({ room, doneKeys = [] }) {
    return (
        <div className="fo-tv-players">
            {playersOf(room).map((p) => {
                const done = doneKeys.includes(p.key);
                return (
                    <div key={p.key} className={`fo-tv-player ${done ? 'is-done' : ''}`}>
                        <span className="fo-tv-player-face">
                            <Avatar id={p.avatar} name={p.name} size={46} />
                            {done && <span className="fo-tv-tick"><CheckIcon /></span>}
                        </span>
                        <span className="fo-tv-player-name">{p.name}</span>
                    </div>
                );
            })}
        </div>
    );
}

function Clock({ seconds }) {
    if (seconds === null) return null;
    return <div key={seconds <= 5 ? seconds : 'clock'} className={`fo-tv-clock ${seconds <= 5 ? 'is-low' : ''}`}>{seconds}</div>;
}

// ---------- How to play ----------
const RULES_SECONDS = 40;
const NARRATION_GRACE_SECONDS = 15;
/** With no voice (muted, or it failed), a card stays up about as long as it takes to read its line */
const readingMs = (text) => 1200 + 330 * text.split(/\s+/).length;

/** One rules card in the deck: the one being read is big in the middle, its neighbours turned away to the sides */
function RuleCard({ rule, offset }) {
    const Icon = RULE_ICONS[rule.icon];
    const away = Math.min(Math.abs(offset), 2);
    const style = {
        transform: `translateX(${Math.max(-2, Math.min(2, offset)) * 58}%) scale(${[1, 0.74, 0.6][away]}) rotateY(${Math.max(-2, Math.min(2, offset)) * -32}deg)`,
        opacity: [1, 0.4, 0][away],
        zIndex: 10 - away,
    };
    return (
        <div className={`fo-tv-rule fo-deck-card ${offset === 0 ? 'is-on' : ''}`} style={style} aria-hidden={offset !== 0}>
            <Icon className="fo-tv-rule-icon" />
            <div className="fo-tv-rule-title">{rule.title}</div>
            <div className="fo-tv-rule-text">{rule.text}</div>
        </div>
    );
}

export function RulesTV({ room }) {
    const { roomCode } = room;
    // 😂 The funny pick needs 3 or more players
    const [playerCount] = useState(() => playersOf(room).length);
    const cards = tvRuleCards(room.rounds, playerCount);
    const [card, setCard] = useState(0);
    const [timeLeft, setTimeLeft] = useState(RULES_SECONDS);
    const [isNarrating, setIsNarrating] = useState(true);
    const hasStarted = useRef(false);
    const handleNext = () => {
        if (hasStarted.current) return;
        hasStarted.current = true;
        socket.emit('startRounds', { roomCode });
    };
    // 🃏 The narrator reads the rules a line at a time, and the cards turn with it: each line is queued now (so there's
    // no gap between them), and the next card comes up as each one ends
    useEffect(() => {
        let isCurrent = true;
        const script = rulesScript(room.rounds, hasFunnyPick(playerCount));
        const spoken = script.map((line) => speak(line.text, roomCode));
        (async () => {
            for (let i = 0; i < script.length; i += 1) {
                if (!isCurrent) return;
                setCard(script[i].card);
                const shownAt = Date.now();
                const wasSpoken = await spoken[i];
                if (!isCurrent) return;
                // No voice for this line: leave its card up long enough to read
                const left = wasSpoken ? 0 : readingMs(script[i].text) - (Date.now() - shownAt);
                if (left > 0) await new Promise((resolve) => setTimeout(resolve, left));
            }
            if (!isCurrent) return;
            setIsNarrating(false);
            const allSpoken = (await Promise.all(spoken)).every(Boolean);
            if (allSpoken) setTimeout(() => isCurrent && handleNext(), 800);
        })();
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
        <div className="fullscreen-gameplay-container fo-tv">
            <div className="d-flex flex-column h-100 w-100 align-items-center">
                <div className="fo-tv-title">How to Play Fake Out</div>
                <div className="fo-tv-sub">{room.rounds} rounds · {room.writeTime} seconds to write</div>
                <div className="fo-rules-deck">
                    {cards.map((rule, i) => <RuleCard key={rule.title} rule={rule} offset={i - card} />)}
                </div>
                <div className="fo-rules-pips" aria-label={`Rule ${card + 1} of ${cards.length}`}>
                    {cards.map((rule, i) => <span key={rule.title} className={i === card ? 'is-on' : (i < card ? 'is-done' : '')} />)}
                </div>
                {/* 🚁 The spies drop in */}
                <div className="fo-tv-scene is-rules"><SpyScene scene="rules" sound /></div>
                <Players room={room} />
                {/* Skip sits to the left of the room code in the corner, not on top of it */}
                <div className="fo-tv-foot-row fo-tv-sub">
                    <span>Game starts in {Math.max(timeLeft, 0)}s</span>
                    <button type="button" className="fo-tv-skip" onClick={handleNext}>Skip <SkipIcon /></button>
                </div>
            </div>
        </div>
    );
}

// ---------- ✍️ Everyone writes a fake ----------
export function WriteTV({ room }) {
    const timeLeft = useCountdown(room.isPaused ? null : room.endTime);
    const waiting = playersOf(room).filter((p) => !room.writtenKeys.includes(p.key)).length;
    return (
        <div className="fullscreen-gameplay-container fo-tv">
            <TopBar room={room} right={<Clock seconds={timeLeft} />} />
            <div className="fo-tv-center">
                <Question text={room.question?.text} />
                <div className="fo-tv-hint">
                    Write a fake answer on your phone. Make it sound real!
                </div>
            </div>
            {/* 🎬 The spies bring on the round */}
            <div className="fo-tv-scene is-round">
                <SpyScene key={room.round} scene="round" params={{ round: room.round, isFinal: room.round >= room.rounds && room.rounds > 1, seed: room.lineSeed || 0 }} sound />
            </div>
            <div className="fo-tv-foot">
                <Players room={room} doneKeys={room.writtenKeys} />
                <div className="fo-tv-sub text-center mt-1">{waiting ? `Waiting for ${plural(waiting, 'fake')}...` : 'Everyone is in!'}</div>
            </div>
        </div>
    );
}

// ---------- 🔎 Find the truth ----------
export function VoteTV({ room }) {
    const timeLeft = useCountdown(room.isPaused ? null : room.endTime);
    const options = room.options || [];
    // 😂 Then the funniest (a tick once someone's done both); the clock runs down once everyone has picked the truth
    const funnyOn = !!room.funnyOn;
    const truthIsIn = funnyOn && playersOf(room).every((p) => room.votedKeys.includes(p.key));
    let hint = 'Which one is true? Pick it on your phone.';
    if (funnyOn) hint = truthIsIn ? 'Last call: which one made you laugh?' : 'Which one is true? Pick it on your phone, then vote for the funniest.';
    return (
        <div className="fullscreen-gameplay-container fo-tv">
            <TopBar room={room} right={<Clock seconds={timeLeft} />} />
            <Question text={room.question?.text} size="small" />
            <div className="fo-tv-hint mb-2">{funnyOn && <LaughIcon className="fo-inline-icon me-1" />}{hint}</div>
            <div className={`fo-tv-options ${options.length > 6 ? 'is-many' : ''}`}>
                {options.map((o, i) => (
                    <div key={o.id} className="fo-tv-option" style={{ animationDelay: `${i * 0.08}s` }}>
                        <span className="fo-letter">{letterFor(i)}</span>
                        <span className="fo-tv-option-text">{o.text}</span>
                    </div>
                ))}
            </div>
            <div className="fo-tv-foot">
                <Players room={room} doneKeys={room.doneKeys || room.votedKeys} />
            </div>
        </div>
    );
}

// ---------- 🎭 The reveal ----------
export function RevealTV({ room }) {
    const reveal = room.reveal;
    const elapsed = useRevealClock(reveal, room.isPaused, 100);
    if (!reveal) return null;
    const step = revealStep(reveal, elapsed);
    const current = step.index >= 0 && !step.scores ? step.beats[step.index] : null;
    // The answer goes in the blank at the truth's bell, and stays (the funniest fakes come after it)
    const truthShown = step.scores || step.beats.slice(0, Math.max(0, step.index)).some((b) => b.kind === 'truth')
        || (current?.kind === 'truth' && step.beatMs > VERDICT_MS.truth);
    const winners = step.scores ? roundWinnersOf(room) : [];
    const showWinner = step.scores && winners.length > 0 && step.beatMs < WINNER_MS;

    return (
        <div className="fullscreen-gameplay-container fo-tv">
            <TopBar room={room} />
            <Question text={reveal.question} answer={truthShown ? reveal.truth : null} size="small" />
            {step.index < 0 && <div className="fo-tv-center"><div className="fo-tv-hint">Let's see who fell for what...</div></div>}
            {current && current.kind !== 'funny' && <RevealBeat key={current.id} room={room} result={current} beatMs={step.beatMs} />}
            {current?.kind === 'funny' && <FunnyBeat room={room} funny={current.funny} beatMs={step.beatMs} />}
            {current && (
                <div className="fo-tv-scene is-reveal">
                    {current.kind === 'funny'
                        ? <SpyScene key="funny" scene="laugh" params={{ variant: (reveal.round || 0) + (room.lineSeed || 0) }} sound />
                        : <SpyScene key={current.id} scene="reveal" params={revealSceneParams(room, current, step.index)} sound />}
                </div>
            )}
            {showWinner && <AgentDossier key="winner" room={room} winners={winners} />}
            {showWinner && <div className="fo-tv-scene is-reveal"><SpyScene key="winner" scene="winner" sound /></div>}
            {step.scores && !showWinner && <ScoresTV room={room} reveal={reveal} />}
        </div>
    );
}

function RevealBeat({ room, result, beatMs }) {
    const isTruth = result.kind === 'truth';
    const voters = result.voterKeys.map((key) => byKey(room, key)).filter(Boolean);
    const author = result.authorKey ? byKey(room, result.authorKey) : null;
    const showVoters = beatMs > 700;
    const showVerdict = beatMs > (isTruth ? VERDICT_MS.truth : VERDICT_MS.fake);
    return (
        <div className="fo-tv-center">
            <div className={`fo-beat-card ${isTruth ? 'is-truth' : 'is-fake'} ${showVerdict ? 'is-judged' : ''}`}>
                <div className="fo-beat-text">{result.text}</div>
                {showVerdict && (
                    <div className={`fo-stamp ${isTruth ? 'is-truth' : ''}`}>
                        {isTruth ? 'The truth!' : result.kind === 'house' ? 'Our fake!' : 'Fake!'}
                    </div>
                )}
            </div>
            <div className="fo-beat-voters">
                {showVoters && voters.map((p, i) => (
                    <span key={p.key} className="fo-beat-voter" style={{ animationDelay: `${i * 0.12}s` }}>
                        <Avatar id={p.avatar} name={p.name} size={52} />
                        <span>{p.name}</span>
                    </span>
                ))}
                {showVoters && !voters.length && isTruth && <span className="fo-tv-hint">Nobody found it!</span>}
            </div>
            {showVerdict && (
                <div className="fo-beat-verdict">
                    {isTruth && voters.length > 0 && <span>{voters.length === 1 ? `${voters[0].name} found it` : `${plural(voters.length, 'player')} found it`}: <strong>+{result.points}</strong>{voters.length > 1 ? ' each' : ''}</span>}
                    {result.kind === 'fake' && author && (
                        <span className="fo-beat-author">
                            <Avatar id={author.avatar} name={author.name} size={44} />
                            <span>{author.name}'s fake fooled {plural(voters.length, 'player')}: <strong>+{result.points}</strong></span>
                        </span>
                    )}
                    {result.kind === 'house' && <span>Nobody wrote that one. We did! <MaskIcon className="fo-inline-icon" /></span>}
                </div>
            )}
        </div>
    );
}

/** 😂 The fakes 2 or more players picked as the funniest: whose they were, who laughed, and the bonus */
function FunnyBeat({ room, funny, beatMs }) {
    const showWho = beatMs > 900;
    return (
        <div className="fo-tv-center">
            <div className="fo-funny-title"><LaughIcon className="fo-inline-icon" /> {funny.length > 1 ? 'The funniest fakes' : 'The funniest fake'}</div>
            <div className={`fo-funny-cards ${funny.length > 1 ? 'is-many' : ''}`}>
                {funny.map((f, i) => {
                    const author = byKey(room, f.authorKey);
                    const laughers = f.laughKeys.map((key) => byKey(room, key)).filter(Boolean);
                    return (
                        <div key={f.id} className="fo-beat-card is-funny" style={{ animationDelay: `${i * 0.2}s` }}>
                            <div className="fo-beat-text">{f.text}</div>
                            {showWho && <div className="fo-stamp is-funny">LOL!</div>}
                            {showWho && (
                                <div className="fo-funny-by">
                                    {author && <Avatar id={author.avatar} name={author.name} size={40} />}
                                    <span>{author?.name || 'Someone'}'s fake made {plural(laughers.length, 'player')} laugh: <strong>+{f.points}</strong></span>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

function ScoresTV({ room, reveal }) {
    const timeLeft = useCountdown(room.isPaused ? null : room.endTime);
    const quiet = reveal.results.filter((r) => r.quiet && r.kind === 'fake');
    const isLast = room.round >= room.rounds;
    return (
        <div className="fo-tv-center fo-tv-scores">
            <div className="fo-tv-board">
                {standings(room).map((p, i) => (
                    <div key={p.key} className="fo-tv-board-row" style={{ animationDelay: `${i * 0.08}s` }}>
                        <span className="fo-tv-board-rank">{i + 1}</span>
                        <Avatar id={p.avatar} name={p.name} size={40} />
                        <span className="fo-tv-board-name">{p.name}</span>
                        {p.roundPoints > 0 && <span className="fo-tv-board-plus">+{p.roundPoints}</span>}
                        <span className="fo-tv-board-score">{p.score}</span>
                    </div>
                ))}
            </div>
            {quiet.length > 0 && (
                <div className="fo-tv-sub mt-2">
                    Nobody fell for {namesList(quiet.map((r) => `"${r.text}" (${byKey(room, r.authorKey)?.name || 'someone'})`))}
                </div>
            )}
            <div className="fo-tv-foot-row">
                <span>{timeLeft !== null ? (isLast ? `The winner in ${timeLeft}s` : `Next question in ${timeLeft}s`) : ''}</span>
                <button type="button" className="fo-tv-skip" onClick={() => socket.emit('next_round', { roomCode: room.roomCode })}>
                    {isLast ? 'See who won' : 'Next question'} <SkipIcon />
                </button>
            </div>
        </div>
    );
}

// ---------- The winner ----------
export function FinalTV({ room, isRevealed, endActions, spies = isRevealed }) {
    const winners = leadersOf(room);
    const stats = gameStats(room);
    return (
        <div className="fullscreen-gameplay-container fo-tv">
            <div className={`fo-final ${isRevealed && winners.length ? 'has-hero' : ''}`}>
                {isRevealed && winners.length > 0 && <WinnerHero winners={winners} />}
                {isRevealed && !winners.length && (
                    <div className="fo-final-label"><TrophyIcon className="fo-final-trophy" /> Game over!</div>
                )}
                {/* Beside the winner (with a winner): the scores, the stats and the buttons */}
                <div className="fo-final-side">
                    <div className="fo-final-bottom">
                        <div className="fo-tv-board is-final">
                            {standings(room).map((p, i) => (
                                <div key={p.key} className="fo-tv-board-row">
                                    <span className="fo-tv-board-rank">{i + 1}</span>
                                    <Avatar id={p.avatar} name={p.name} size={36} />
                                    <span className="fo-tv-board-name">{p.name}</span>
                                    <span className="fo-tv-board-score">{p.score}</span>
                                </div>
                            ))}
                        </div>
                        <div className="fo-final-stats">
                            {stats.fooled && <div>Best faker: <strong>{namesList(stats.fooled.names)}</strong> (fooled {plural(stats.fooled.count, 'player')})</div>}
                            {stats.found && <div>Truth finder: <strong>{namesList(stats.found.names)}</strong> (found it {plural(stats.found.count, 'time')})</div>}
                            {stats.laughs && <div>Class clown: <strong>{namesList(stats.laughs.names)}</strong> ({plural(stats.laughs.count, 'laugh')})</div>}
                        </div>
                    </div>
                    {endActions && <div className="mt-2">{endActions}</div>}
                </div>
            </div>
            {/* 🕵️ The spies are back, with a sign */}
            {spies && <div className="fo-tv-scene is-final"><SpyScene scene="cheer" params={{ label: 'WINNER!', loop: true }} sound /></div>}
        </div>
    );
}

/** What the narrator says at the end */
export const finalLine = (room) => {
    const winners = leadersOf(room);
    return winners.length ? `${namesList(winners.map((p) => p.name))} ${winners.length > 1 ? 'win' : 'wins'} Fake Out!` : 'Thanks for playing Fake Out!';
};
