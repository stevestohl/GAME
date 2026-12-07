import React, { useEffect, useRef, useState } from 'react';
import { hotMicSocket as socket } from '../../socket.js';
import { speak, stopVoice } from '../../voice.js';
import { Avatar } from '../../avatars.jsx';
import { MicIcon, RULE_ICONS, SkipIcon, TrophyIcon } from './HotMicIcons.jsx';
import {
    TEAM_INFO, TEAMS, rulesNarration, ruleSteps, holderOf, playersOn, gameStats, useCountdown, plural, namesList, isTeamGame,
    standingsOf, soloScore, winnerNames, signed, POINTS, roundsLeftLine,
} from './hotMicShared.js';

// 🎤 Hot Mic on the TV: the rules, the mic in the middle ticking faster and faster (between the two teams, or round
// everyone without teams), who got caught when it went live, and the winners. The phrase is never on the TV until the
// mic has gone live.

const LENGTH_LABEL = { short: 'short rounds', medium: 'medium rounds', long: 'long rounds' };

const GAME_LABEL = { teams: 'Teams', solo: 'No Teams', points: 'Points' };
const playLine = (room) => (isTeamGame(room) ? `first to ${room.target}` : plural(room.target, 'round'));

function TopBar({ room }) {
    return (
        <div className="hm-tv-top">
            <div>
                <div className="hm-tv-title">Hot Mic</div>
                <div className="hm-tv-sub">
                    {isTeamGame(room) ? `Round ${room.round} · first to ${room.target}` : `Round ${room.round} of ${room.target} · ${GAME_LABEL[room.gameType]}`} · {room.categoryName}
                </div>
            </div>
        </div>
    );
}

// ---------- How to play ----------
const RULES_SECONDS = 40;
const NARRATION_GRACE_SECONDS = 15;

export function RulesTV({ room }) {
    const { roomCode } = room;
    const [timeLeft, setTimeLeft] = useState(RULES_SECONDS);
    const [isNarrating, setIsNarrating] = useState(true);
    const hasStarted = useRef(false);
    const handleNext = () => {
        if (hasStarted.current) return;
        hasStarted.current = true;
        socket.emit('startRounds', { roomCode });
    };
    useEffect(() => {
        let isCurrent = true;
        speak(rulesNarration(room.gameType, room.target), roomCode).then((wasSpoken) => {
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
        <div className="fullscreen-gameplay-container hm-tv">
            <div className="d-flex flex-column h-100 w-100 align-items-center justify-content-center">
                <div className="hm-tv-title">How to Play Hot Mic</div>
                <div className="hm-tv-sub">{GAME_LABEL[room.gameType]} · {playLine(room)} · {LENGTH_LABEL[room.roundLength]} · {room.categoryName}</div>
                <div className="hm-tv-rules">
                    {ruleSteps(room.gameType).map((rule, i) => {
                        const Icon = RULE_ICONS[rule.icon];
                        return (
                            <div key={rule.title} className="hm-tv-rule" style={{ animationDelay: `${i * 0.15}s` }}>
                                <Icon className="hm-tv-rule-icon" />
                                <div className="hm-tv-rule-title">{rule.title}</div>
                                <div className="hm-tv-rule-text">{rule.text}</div>
                            </div>
                        );
                    })}
                </div>
                <Panels room={room} compact />
                <div className="d-flex justify-content-between align-items-center w-100 mt-3 hm-tv-sub">
                    <span>Game starts in {Math.max(timeLeft, 0)}s</span>
                    <button type="button" className="hm-tv-skip" onClick={handleNext}>Skip <SkipIcon /></button>
                </div>
            </div>
        </div>
    );
}

// ---------- Along the bottom: the two teams, or everyone (without teams) ----------
function Panels({ room, compact = false }) {
    return isTeamGame(room) ? <TeamPanels room={room} compact={compact} /> : <PlayerBoard room={room} compact={compact} />;
}

/**
 * Without teams: everyone, best first, with their points (or how often they've been caught). Whoever has the mic
 * glows, whoever's next is marked, and in the points game a right answer pops +200 / +100 over the two players.
 */
function PlayerBoard({ room, compact = false }) {
    const rows = standingsOf(room);
    const showPlace = rows.some((row) => row.place > 1);   // not while everyone's level
    const pass = room.lastPass?.kind === 'got' && room.gameType === 'points' ? room.lastPass : null;
    const isEnd = room.gameState === 'final';
    return (
        <div className={`hm-tv-board ${compact ? 'is-compact' : ''} ${rows.length > 8 ? 'is-many' : ''} ${isEnd ? 'is-final' : ''}`}>
            {rows.map(({ player: p, place }) => {
                const gain = pass && (p.key === pass.guesserKey ? POINTS.guess : p.key === pass.fromKey ? POINTS.describe : 0);
                const isWinner = isEnd && (room.winners || []).includes(p.key);
                return (
                    <div
                        key={p.key}
                        className={`hm-tv-player ${p.key === room.holderKey ? 'is-holder' : ''} ${p.key === room.nextKey ? 'is-next' : ''} ${isWinner ? 'is-winner' : ''} ${p.isConnected ? '' : 'is-away'}`}
                    >
                        {showPlace && <span className="hm-tv-player-place">{place}</span>}
                        <Avatar id={p.avatar} name={p.name} size={compact ? 30 : 40} />
                        <span className="hm-tv-player-name">{p.name}</span>
                        {p.key === room.nextKey && <span className="hm-tv-player-tag">next</span>}
                        <span className="hm-tv-player-score" key={`${p.points}-${p.caught}`}>{soloScore(room, p, isEnd)}</span>
                        {gain ? <span className="hm-tv-player-gain" key={pass.id}>{signed(gain)}</span> : null}
                    </div>
                );
            })}
        </div>
    );
}

// ---------- The two teams, either side ----------
function TeamPanels({ room, compact = false }) {
    const holder = holderOf(room);
    return (
        <div className={`hm-tv-teams ${compact ? 'is-compact' : ''}`}>
            {TEAMS.map((t) => (
                <div key={t} className={`hm-tv-team ${holder?.team === t ? 'is-holding' : ''} ${room.winner === t ? 'is-winner' : ''}`} style={{ '--hm-team': TEAM_INFO[t].color, '--hm-team-soft': TEAM_INFO[t].soft }}>
                    <div className="hm-tv-team-head">
                        <span className="hm-tv-team-name">{TEAM_INFO[t].name}</span>
                        <span className="hm-tv-team-score" key={room.scores?.[t]}>{room.scores?.[t] || 0}</span>
                    </div>
                    <div className="hm-tv-team-members">
                        {playersOn(room, t).map((p) => (
                            <span key={p.key} className={`hm-tv-member ${p.key === room.holderKey ? 'is-holder' : ''} ${p.isConnected ? '' : 'is-away'}`}>
                                <Avatar id={p.avatar} name={p.name} size={compact ? 30 : 40} />
                                <span>{p.name}</span>
                            </span>
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
}

// ---------- Round N, 3-2-1 ----------
export function IntroTV({ room }) {
    const timeLeft = useCountdown(room.isPaused ? null : room.endTime);
    const holder = holderOf(room);
    return (
        <div className="fullscreen-gameplay-container hm-tv">
            <TopBar room={room} />
            <div className="hm-tv-center">
                <div className="hm-tv-round-big">Round {room.round}{isTeamGame(room) ? '' : ` of ${room.target}`}</div>
                <div className="hm-tv-sub mb-2">
                    {holder?.name} starts with the mic{isTeamGame(room) ? `, for ${TEAM_INFO[holder?.team]?.name}` : ''}
                </div>
                {timeLeft !== null && timeLeft <= 3 && <div key={timeLeft} className="hm-tv-count-big">{timeLeft > 0 ? timeLeft : 'Go!'}</div>}
            </div>
            <Panels room={room} />
        </div>
    );
}

// ---------- 🎤 The mic is on ----------
export function LiveTV({ room }) {
    const holder = holderOf(room);
    const teams = isTeamGame(room);
    const team = teams ? TEAM_INFO[holder?.team] : null;
    const next = room.nextKey ? Object.values(room.players).find((p) => p.key === room.nextKey) : null;
    const pass = room.lastPass?.kind === 'got' ? room.lastPass : null;
    const guesser = pass?.guesserKey ? Object.values(room.players).find((p) => p.key === pass.guesserKey) : null;
    let hint;
    if (teams) hint = `${team?.name}, shout it out!`;
    else if (room.gameType === 'points') hint = `Shout it out! Guess it ${signed(POINTS.guess)} · describe it ${signed(POINTS.describe)}`;
    else hint = 'Everybody, shout it out!';
    return (
        <div className="fullscreen-gameplay-container hm-tv">
            <TopBar room={room} />
            <div className="hm-tv-live">
                {/* The mic slides over to whichever team has it; the icon pops each time it changes hands */}
                <div className={`hm-tv-mic is-${room.tempo} ${teams ? `lean-${holder?.team}` : ''}`} style={{ '--hm-team': team?.color }}>
                    <span className="hm-tv-mic-ring" />
                    <span className="hm-tv-mic-pop" key={room.passId}><MicIcon className="hm-tv-mic-icon" /></span>
                </div>
                <div className="hm-tv-holder" key={`h-${room.passId}`} style={{ '--hm-team': team?.color }}>
                    <Avatar id={holder?.avatar} name={holder?.name} size={56} />
                    <span>{holder?.name} has the mic</span>
                </div>
                {/* 💰 Who just got it (the points game) */}
                {guesser && <div className="hm-tv-gotit" key={`g-${pass.id}`}>{guesser.name} got it! {signed(POINTS.guess)}</div>}
                <div className="hm-tv-hint">
                    {hint}{room.passes ? ` · ${plural(room.passes, 'pass', 'passes')} this round` : ''}{next ? ` · next: ${next.name}` : ''}
                </div>
            </div>
            <Panels room={room} />
        </div>
    );
}

// ---------- 📢 It went live ----------
export function BuzzTV({ room }) {
    const lb = room.lastBuzz;
    const timeLeft = useCountdown(room.isPaused ? null : room.endTime);
    if (!lb) return null;
    return (
        <div className="fullscreen-gameplay-container hm-tv hm-tv-buzzing">
            <TopBar room={room} />
            <div className="hm-tv-center">
                <div className="hm-tv-buzz-word">BUZZ!</div>
                <div className="hm-tv-caught">
                    <Avatar id={lb.holderAvatar} name={lb.holderName} size={64} />
                    <span>{lb.holderName} got caught holding the mic</span>
                </div>
                <div className="hm-tv-phrase">The phrase was <strong>{lb.word}</strong></div>
                <BuzzResult room={room} className="hm-tv-point" />
            </div>
            <Panels room={room} />
            <div className="hm-tv-foot">
                <span>
                    {timeLeft !== null ? (room.isOver ? `The winners in ${timeLeft}s` : `Next round in ${timeLeft}s`) : ''}
                    {!isTeamGame(room) && !room.isOver ? ` · ${roundsLeftLine(room)}` : ''}
                </span>
                {!room.isOver && <button type="button" className="hm-tv-skip" onClick={() => socket.emit('next_round', { roomCode: room.roomCode })}>Next round <SkipIcon /></button>}
            </div>
        </div>
    );
}

/** What the buzz did to the score: +1 to a team, a catch against someone, or −100 */
export function BuzzResult({ room, className, mine }) {
    const lb = room.lastBuzz;
    if (lb.scorer) {
        return <div className={className} style={{ '--hm-team': TEAM_INFO[lb.scorer].color }}>+1 {TEAM_INFO[lb.scorer].name}{mine ? ' (your team!)' : ''}</div>;
    }
    const holder = Object.values(room.players).find((p) => p.key === lb.holderKey);
    if (room.gameType === 'points') return <div className={`${className} is-minus`}>{signed(lb.points)} {holder?.name || lb.holderName}</div>;
    return <div className={`${className} is-minus`}>Caught: {holder?.name || lb.holderName} ×{holder?.caught || 1}</div>;
}

// ---------- The winners ----------
export function FinalTV({ room, isRevealed, endActions }) {
    if (!isTeamGame(room)) return <SoloFinalTV room={room} isRevealed={isRevealed} endActions={endActions} />;
    const winner = room.winner ? TEAM_INFO[room.winner] : null;
    const stats = gameStats(room);
    return (
        <div className="fullscreen-gameplay-container hm-tv">
            <div className="hm-final">
                {isRevealed && winner && (
                    <>
                        <div className="hm-final-label" style={{ '--hm-team': winner.color }}>
                            <TrophyIcon className="hm-final-trophy" /> {winner.name} wins!
                        </div>
                        <div className="hm-final-score">{room.scores.coral} – {room.scores.teal}</div>
                        <div className="hm-final-names">
                            {playersOn(room, room.winner).map((p) => (
                                <span key={p.key} className="d-flex align-items-center gap-2"><Avatar id={p.avatar} name={p.name} size={56} /> {p.name}</span>
                            ))}
                        </div>
                    </>
                )}
                <TeamPanels room={room} />
                <div className="hm-final-stats">
                    {stats.described && <div>Most phrases described: <strong>{namesList(stats.described.names)}</strong> ({stats.described.count})</div>}
                    {stats.caught && <div>Caught holding the mic most: <strong>{namesList(stats.caught.names)}</strong> ({stats.caught.count})</div>}
                </div>
                {endActions && <div className="mt-3">{endActions}</div>}
            </div>
        </div>
    );
}

/** The winners without teams: one, or a tie, then everyone's place */
function SoloFinalTV({ room, isRevealed, endActions }) {
    const names = winnerNames(room);
    const winners = Object.values(room.players).filter((p) => (room.winners || []).includes(p.key));
    const stats = gameStats(room);
    return (
        <div className="fullscreen-gameplay-container hm-tv">
            <div className="hm-final">
                {isRevealed && names.length > 0 && (
                    <>
                        <div className="hm-final-label is-solo">
                            <TrophyIcon className="hm-final-trophy" /> {names.length > 1 ? "It's a tie!" : `${names[0]} wins!`}
                        </div>
                        {names.length > 1 && <div className="hm-final-score">{namesList(names)} share the win</div>}
                        <div className="hm-final-names">
                            {winners.map((p) => (
                                <span key={p.key} className="d-flex align-items-center gap-2"><Avatar id={p.avatar} name={p.name} size={56} /> {soloScore(room, p)}</span>
                            ))}
                        </div>
                    </>
                )}
                <PlayerBoard room={room} />
                {room.gameType === 'solo' && <div className="hm-final-note">Fewest catches wins. Level on catches? More phrases described goes higher.</div>}
                <div className="hm-final-stats">
                    {stats.guessed && <div>Best guesser: <strong>{namesList(stats.guessed.names)}</strong> ({stats.guessed.count})</div>}
                    {stats.described && <div>Most phrases described: <strong>{namesList(stats.described.names)}</strong> ({stats.described.count})</div>}
                    {stats.caught && <div>Caught holding the mic most: <strong>{namesList(stats.caught.names)}</strong> ({stats.caught.count})</div>}
                </div>
                {endActions && <div className="mt-3">{endActions}</div>}
            </div>
        </div>
    );
}

/** What the narrator says at the end */
export const finalLine = (room) => {
    if (room.winner) return `${TEAM_INFO[room.winner].name} wins Hot Mic!`;
    const names = winnerNames(room);
    if (names.length > 1) return `It's a tie! ${namesList(names)} win Hot Mic!`;
    if (names.length) return `${names[0]} wins Hot Mic!`;
    return 'Thanks for playing Hot Mic!';
};

