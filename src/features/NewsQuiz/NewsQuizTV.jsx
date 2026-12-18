import React, { useEffect, useRef, useState } from 'react';
import { Avatar } from '../../avatars.jsx';
import MoonAnchor from './MoonAnchor.jsx';
import { CheckIcon } from '../FakeOut/FakeOutIcons.jsx';
import { playBell, playStamp } from './newsQuizSounds.js';
import {
    GAME_NAME, REVEAL, TICKER, WRITE_LINE, VOTE_LINE, byKey, headlineFor, letterFor, namesList, partNow, playersOf, plural,
    ruleCards, showParts, splitQuestion, standings, useCountdown, weekLabel,
} from './newsQuizShared.js';

// 📰 The news quiz on the TV: a late-night news desk in black, newsprint cream and desk-lamp yellow.

/** The bottom of the screen, all through the show: a ticker of very small news */
export function Ticker() {
    const line = TICKER.join('   •   ');
    return (
        <div className="nq-ticker" aria-hidden="true">
            <span className="nq-ticker-tag">{GAME_NAME}</span>
            <div className="nq-ticker-window"><div className="nq-ticker-run"><span>{line}   •   </span><span>{line}   •   </span></div></div>
        </div>
    );
}

function TopBar({ room, seconds = null }) {
    return (
        <div className="nq-top">
            <div>
                <div className="nq-top-part">{partNow(room)?.name}</div>
                <div className="nq-top-count">Question {room.number} of {room.total}</div>
            </div>
            {seconds !== null && <div className={`nq-clock ${seconds <= 5 ? 'is-low' : ''}`}>{seconds}</div>}
        </div>
    );
}

/** A question, with its blank (if it has one) drawn as a gap, or filled in with `answer` */
export function Question({ text, answer, className = '' }) {
    const hasBlank = text.includes('_____');
    const [before, after] = splitQuestion(text);
    const size = text.length > 150 ? 'is-long' : text.length > 80 ? 'is-medium' : '';
    return (
        <div className={`nq-question ${size} ${className}`}>
            {hasBlank ? <>{before}<span className={`nq-blank ${answer ? 'is-filled' : ''}`}>{answer || ' '}</span>{after}</> : text}
        </div>
    );
}

/** One to four pictures, each shown whole */
function Pictures({ urls }) {
    if (!urls?.length) return null;
    return (
        <div className={`nq-pictures has-${urls.length}`}>
            {urls.map((url) => <div key={url} className="nq-picture"><img src={url} alt="" /></div>)}
        </div>
    );
}

/** Everyone's face, ticked once they've answered */
function Faces({ room }) {
    return (
        <div className="nq-faces">
            {playersOf(room).map((p) => {
                const isDone = room.doneKeys.includes(p.key);
                return (
                    <div key={p.key} className={`nq-face ${isDone ? 'is-done' : ''}`}>
                        <span className="nq-face-picture"><Avatar id={p.avatar} name={p.name} size={46} />{isDone && <span className="nq-tick"><CheckIcon /></span>}</span>
                        <span className="nq-face-name">{p.name}</span>
                    </div>
                );
            })}
        </div>
    );
}

// ---------- How to play ----------
export function RulesTV({ total, card, onSkip }) {
    const rules = ruleCards(total);
    const rule = rules[card] || rules[0];
    return (
        <div className="fullscreen-gameplay-container nq-tv">
            <div className="nq-split">
                <MoonAnchor talks className="nq-host" />
                <div className="nq-rules">
                    <div key={card} className="nq-paper nq-rule">
                        <div className="nq-rule-title">{rule.title}</div>
                        <div className="nq-rule-text">{rule.text}</div>
                    </div>
                    <div className="nq-dots">{rules.map((r, i) => <span key={r.title} className={i === card ? 'is-on' : ''} />)}</div>
                    <button type="button" className="nq-skip" onClick={onSkip}>Skip the rules</button>
                </div>
            </div>
            <Ticker />
        </div>
    );
}

// ---------- A new part of the show ----------
export function SegmentTV({ room }) {
    const parts = showParts(room.total).length;
    return (
        <div className="fullscreen-gameplay-container nq-tv">
            <div className="nq-center">
                <div className="nq-segment">
                    <div className="nq-segment-rule" />
                    <div className="nq-segment-name">{partNow(room).name}</div>
                    <div className="nq-segment-rule" />
                    <div className="nq-segment-sub">{parts > 1 ? `Part ${room.segment + 1} of ${parts}` : plural(room.total, 'question')}</div>
                </div>
                <MoonAnchor talks className="nq-host is-small" />
            </div>
            <Ticker />
        </div>
    );
}

// ---------- A bumper: a picture and a line, before or after a question ----------
export function BumperTV({ room }) {
    const { picture, line } = room.bumper || {};
    return (
        <div className="fullscreen-gameplay-container nq-tv nq-bumper">
            {picture
                ? <div className="nq-bumper-picture"><img src={picture} alt="" /></div>
                : <div className="nq-center"><MoonAnchor talks className="nq-host" /></div>}
            {line && <div className={`nq-caption ${picture ? '' : 'is-alone'}`}>{line}</div>}
            <Ticker />
        </div>
    );
}

// ---------- The question ----------
export function QuestionTV({ room }) {
    const seconds = useCountdown(room.isPaused ? null : room.endTime);
    const { gameState, question, options } = room;
    const isFake = question.type === 'fakeout';
    const hasPictures = question.pictures.length > 0;
    const isMany = (options?.length || 0) > 6;
    return (
        <div className="fullscreen-gameplay-container nq-tv">
            <TopBar room={room} seconds={seconds} />
            <div className={`nq-stage ${hasPictures ? 'has-pictures' : ''} ${isMany ? 'is-many' : ''}`}>
                <Pictures urls={question.pictures} />
                <div className="nq-ask">
                    {question.type === 'truefalse' && <div className="nq-kicker">True or false?</div>}
                    {isFake && <div className="nq-kicker">{gameState === 'write' ? WRITE_LINE : VOTE_LINE}</div>}
                    <Question text={question.text} />
                    {options && (
                        <div className={`nq-options ${question.type === 'truefalse' ? 'is-two' : ''}`}>
                            {options.map((o, i) => (
                                <div key={o.id} className="nq-option" style={{ animationDelay: `${i * 90}ms` }}>
                                    {question.type !== 'truefalse' && <span className="nq-letter">{letterFor(i)}</span>}
                                    <span>{o.text}</span>
                                </div>
                            ))}
                        </div>
                    )}
                    {gameState === 'write' && !hasPictures && <MoonAnchor mood="asleep" talks className="nq-host is-waiting" />}
                </div>
            </div>
            <Faces room={room} />
            <Ticker />
        </div>
    );
}

// ---------- The answer ----------
function Voters({ room, keys, size = 40 }) {
    const list = keys.map((key) => byKey(room, key)).filter(Boolean);
    return (
        <span className="nq-voters">
            {list.map((p) => <Avatar key={p.key} id={p.avatar} name={p.name} size={size} title={p.name} />)}
        </span>
    );
}

/** `elapsed`: ms into the reveal (useRevealClock) */
export function RevealTV({ room, elapsed }) {
    const { question, reveal } = room;
    const isFake = question.type === 'fakeout';
    const fakes = isFake ? reveal.results.filter((r) => !r.isRight && !r.quiet) : [];
    const isOut = elapsed >= reveal.truthAt;
    const fakeIndex = isOut ? -1 : Math.floor((elapsed - REVEAL.suspense) / REVEAL.fake);   // the fake being shown up (-1: none yet)

    // 🔔 The stamp on each fake, and the bell for the real answer
    const heard = useRef(null);
    useEffect(() => {
        const moment = isOut ? 'truth' : fakeIndex >= 0 ? `fake-${fakeIndex}` : null;
        if (!moment || heard.current === moment) return;
        heard.current = moment;
        if (moment === 'truth') playBell(); else playStamp();
    }, [isOut, fakeIndex]);

    const rightPlayers = reveal.right.map((key) => byKey(room, key)).filter(Boolean);
    const rightLine = rightPlayers.length === 0 ? 'Nobody got it.'
        : rightPlayers.length >= playersOf(room).length && rightPlayers.length > 1 ? 'Everybody got it!'
            : `${namesList(rightPlayers.map((p) => p.name))} got it.`;

    if (isFake) {
        const fake = fakes[fakeIndex];
        const author = fake?.authorKey ? byKey(room, fake.authorKey) : null;
        const truth = reveal.results.find((r) => r.isRight);
        const fooledBy = fakes.filter((f) => f.authorKey).map((f) => `${byKey(room, f.authorKey)?.name} fooled ${f.voterKeys.length}`);
        return (
            <div className="fullscreen-gameplay-container nq-tv">
                <TopBar room={room} />
                <div className="nq-center">
                    <Question text={question.text} answer={isOut ? reveal.answer : null} className="is-small" />
                    {!isOut && !fake && <div className="nq-suspense">And the real one is...</div>}
                    {!isOut && fake && (
                        <div key={fake.id} className="nq-paper nq-verdict is-fake">
                            <div className="nq-verdict-text">{fake.text}</div>
                            <Voters room={room} keys={fake.voterKeys} size={64} />
                            <div className="nq-verdict-by">{author ? <>Written by <strong>{author.name}</strong>, +{reveal.perFool * fake.voterKeys.length}</> : 'That one was ours.'}</div>
                            <div className="nq-stamp">Fake</div>
                        </div>
                    )}
                    {isOut && (
                        <div className="nq-paper nq-verdict is-truth">
                            <div className="nq-verdict-text">{truth.text}</div>
                            <Voters room={room} keys={truth.voterKeys} size={64} />
                            <div className="nq-verdict-by">{rightLine}{fooledBy.length > 0 && <span className="nq-fooled">{fooledBy.join(' · ')}</span>}</div>
                            <div className="nq-stamp is-real">Real</div>
                        </div>
                    )}
                </div>
                <Ticker />
            </div>
        );
    }

    return (
        <div className="fullscreen-gameplay-container nq-tv">
            <TopBar room={room} />
            <div className={`nq-stage ${question.pictures.length ? 'has-pictures' : ''}`}>
                <Pictures urls={question.pictures} />
                <div className="nq-ask">
                    {question.type === 'truefalse' && <div className="nq-kicker">True or false?</div>}
                    <Question text={question.text} answer={isOut ? reveal.answer : null} />
                    <div className={`nq-options ${question.type === 'truefalse' ? 'is-two' : ''}`}>
                        {reveal.results.map((o, i) => (
                            <div key={o.id} className={`nq-option is-still ${isOut ? (o.isRight ? 'is-right' : 'is-wrong') : ''}`}>
                                {question.type !== 'truefalse' && <span className="nq-letter">{letterFor(i)}</span>}
                                <span>{o.text}</span>
                                {isOut && <Voters room={room} keys={o.voterKeys} />}
                            </div>
                        ))}
                    </div>
                    <div className="nq-result" style={{ visibility: isOut ? 'visible' : 'hidden' }}>{rightLine}</div>
                </div>
            </div>
            <Ticker />
        </div>
    );
}

// ---------- The scores, at the end of each part ----------
function Board({ room, className = '' }) {
    const list = standings(room);
    const ranks = list.map((p) => list.findIndex((other) => other.score === p.score) + 1);   // ties share a place
    return (
        <div className={`nq-board ${list.length > 6 ? 'is-long' : ''} ${className}`}>
            {list.map((p, i) => (
                <div key={p.key} className="nq-board-row" style={{ animationDelay: `${(list.length - i) * 110}ms` }}>
                    <span className="nq-board-rank">{ranks[i]}</span>
                    <Avatar id={p.avatar} name={p.name} size={list.length > 6 ? 26 : 38} />
                    <span className="nq-board-name">{p.name}</span>
                    <span className="nq-board-score">{p.score}</span>
                </div>
            ))}
        </div>
    );
}

export function ScoresTV({ room }) {
    return (
        <div className="fullscreen-gameplay-container nq-tv">
            <div className="nq-split">
                <MoonAnchor talks className="nq-host" />
                <div className="nq-paper nq-scores">
                    <div className="nq-paper-title">The Standings</div>
                    <div className="nq-paper-sub">After {plural(room.number, 'question')}, with {room.total - room.number} to go</div>
                    <Board room={room} />
                </div>
            </div>
            <Ticker />
        </div>
    );
}

// ---------- The late edition: the winner's front page ----------
export function FinalTV({ room, isRevealed, endActions }) {
    const [page] = useState(() => headlineFor(room));
    const list = standings(room);
    const winners = list.filter((p) => p.score > 0 && p.score === list[0].score);
    const best = (field) => {
        const top = Math.max(0, ...list.map((p) => p[field]));
        return top > 0 ? { top, names: namesList(list.filter((p) => p[field] === top).map((p) => p.name)) } : null;
    };
    const right = best('right');
    const fooled = best('fooled');
    if (!isRevealed) return <div className="fullscreen-gameplay-container nq-tv" />;
    return (
        <div className="fullscreen-gameplay-container nq-tv">
            <div className="nq-paper nq-front-page">
                <div className="nq-masthead"><span>Late Edition</span><strong>{GAME_NAME}</strong><span>{weekLabel(room.week, { short: true })}</span></div>
                <div className={`nq-headline ${page.headline.length > 20 ? 'is-long' : ''}`}>{page.headline}</div>
                <div className="nq-subhead">{page.sub}</div>
                <div className="nq-columns">
                    <div className="nq-photo">
                        <div className="nq-photo-frame">
                            {winners.length ? winners.slice(0, 4).map((p) => <Avatar key={p.key} id={p.avatar} name={p.name} size={winners.length > 1 ? 84 : 150} />) : <MoonAnchor mood="asleep" />}
                        </div>
                        <div className="nq-photo-caption">{winners.length ? `${winners[0].score} points. The crowd was asked to keep it down.` : 'Our host, moments ago.'}</div>
                    </div>
                    <Board room={room} className="is-print" />
                    <div className="nq-briefs">
                        <div className="nq-brief"><strong>Most right</strong>{right ? `${right.names}, with ${right.top} of ${room.total}.` : 'None. It was that kind of night.'}</div>
                        <div className="nq-brief"><strong>Best liar</strong>{fooled ? `${fooled.names}, who fooled ${plural(fooled.top, 'player')}.` : 'Nobody was fooled by anybody.'}</div>
                        <div className="nq-brief"><strong>Weather</strong>Dark. Getting lighter by morning.</div>
                    </div>
                </div>
            </div>
            <div className="nq-end-actions">{endActions}</div>
        </div>
    );
}
