import React, { useEffect, useRef, useState } from 'react';
import { hotMicSocket as socket } from '../../socket.js';
import { speak, stopVoice } from '../../voice.js';
import { Avatar } from '../../avatars.jsx';
import { MicIcon, RULE_ICONS, SkipIcon, TrophyIcon } from './HotMicIcons.jsx';
import { TEAM_INFO, TEAMS, rulesNarration, RULE_STEPS, holderOf, playersOn, gameStats, useCountdown, plural, namesList } from './hotMicShared.js';

// 🎤 Hot Mic on the TV: the rules, the mic in the middle ticking faster and faster between the two teams, who got
// caught when it went live, and the winners. The phrase is never on the TV until the mic has gone live.

const LENGTH_LABEL = { short: 'short rounds', medium: 'medium rounds', long: 'long rounds' };

function TopBar({ room }) {
    return (
        <div className="hm-tv-top">
            <div>
                <div className="hm-tv-title">Hot Mic</div>
                <div className="hm-tv-sub">Round {room.round} · first to {room.target} · {room.categoryName}</div>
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
        speak(rulesNarration(room.target), roomCode).then((wasSpoken) => {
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
                <div className="hm-tv-sub">First to {room.target} · {LENGTH_LABEL[room.roundLength]} · {room.categoryName}</div>
                <div className="hm-tv-rules">
                    {RULE_STEPS.map((rule, i) => {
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
                <TeamPanels room={room} compact />
                <div className="d-flex justify-content-between align-items-center w-100 mt-3 hm-tv-sub">
                    <span>Game starts in {Math.max(timeLeft, 0)}s</span>
                    <button type="button" className="hm-tv-skip" onClick={handleNext}>Skip <SkipIcon /></button>
                </div>
            </div>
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
                <div className="hm-tv-round-big">Round {room.round}</div>
                <div className="hm-tv-sub mb-2">{holder?.name} starts with the mic, for {TEAM_INFO[holder?.team]?.name}</div>
                {timeLeft !== null && timeLeft <= 3 && <div key={timeLeft} className="hm-tv-count-big">{timeLeft > 0 ? timeLeft : 'Go!'}</div>}
            </div>
            <TeamPanels room={room} />
        </div>
    );
}

// ---------- 🎤 The mic is on ----------
export function LiveTV({ room }) {
    const holder = holderOf(room);
    const team = TEAM_INFO[holder?.team];
    return (
        <div className="fullscreen-gameplay-container hm-tv">
            <TopBar room={room} />
            <div className="hm-tv-live">
                {/* The mic slides over to whichever team has it; the icon pops each time it changes hands */}
                <div className={`hm-tv-mic is-${room.tempo} lean-${holder?.team}`} style={{ '--hm-team': team?.color }}>
                    <span className="hm-tv-mic-ring" />
                    <span className="hm-tv-mic-pop" key={room.passId}><MicIcon className="hm-tv-mic-icon" /></span>
                </div>
                <div className="hm-tv-holder" key={`h-${room.passId}`} style={{ '--hm-team': team?.color }}>
                    <Avatar id={holder?.avatar} name={holder?.name} size={56} />
                    <span>{holder?.name} has the mic</span>
                </div>
                <div className="hm-tv-hint">
                    {team?.name}, shout it out!{room.passes ? ` · ${plural(room.passes, 'pass', 'passes')} this round` : ''}
                </div>
            </div>
            <TeamPanels room={room} />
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
                <div className="hm-tv-point" style={{ '--hm-team': TEAM_INFO[lb.scorer].color }}>+1 {TEAM_INFO[lb.scorer].name}</div>
            </div>
            <TeamPanels room={room} />
            <div className="hm-tv-foot">
                <span>{timeLeft !== null ? (room.winner ? `The winners in ${timeLeft}s` : `Next round in ${timeLeft}s`) : ''}</span>
                {!room.winner && <button type="button" className="hm-tv-skip" onClick={() => socket.emit('next_round', { roomCode: room.roomCode })}>Next round <SkipIcon /></button>}
            </div>
        </div>
    );
}

// ---------- The winners ----------
export function FinalTV({ room, isRevealed, endActions }) {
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

/** What the narrator says at the end */
export const finalLine = (room) => (room.winner ? `${TEAM_INFO[room.winner].name} wins Hot Mic!` : 'Thanks for playing Hot Mic!');

