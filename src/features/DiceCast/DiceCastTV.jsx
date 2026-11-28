import React, { useEffect, useRef, useState } from 'react';
import { diceCastSocket as socket } from '../../socket.js';
import { speak, stopVoice } from '../../voice.js';
import { Avatar } from '../../avatars.jsx';
import Die from './Die.jsx';
import { BoxIcon, RULE_ICONS, SkipIcon, TrophyIcon } from './DiceCastIcons.jsx';
import {
    useCountdown, clockText, turnClockLabel, rulesNarration, RULE_STEPS, NUMBER_BOXES, COMBO_BOXES, ROUNDS,
    ROLLS_PER_TURN, TOP_BONUS, TOP_BONUS_AT, boxName, namesList, plural, playersInOrder, turnPlayerOf, scoredLine, autoLine,
} from './diceCastShared.js';

// 🎲 Dice Cast on the TV: the rules, the dice tumbling for the player whose turn it is beside everyone's cards,
// and the winners.

// Five of these and their gaps fit the tray (about 45% of the TV's width) on any screen shape
const TV_DIE = 'min(6.6vw, 14vh)';

// ---------- The bar across the top ----------
function TopBar({ room }) {
    const timeLeft = useCountdown(room.gameState === 'playing' && !room.isPaused ? room.endTime : null);
    return (
        <div className="dc-tv-top">
            <div>
                <div className="dc-tv-title">Dice Cast</div>
                <div className="dc-tv-sub">
                    {room.round === ROUNDS ? 'Last round' : `Round ${room.round} of ${ROUNDS}`}
                    {room.turnSeconds ? ` · ${turnClockLabel(room.turnSeconds)} a turn` : ''}
                </div>
            </div>
            {timeLeft !== null && !room.turn?.isAway && room.turn?.phase === 'rolling' && (
                <div className={`dc-tv-clock ${timeLeft <= 10 ? 'is-low' : ''}`} role="timer" aria-label={`${timeLeft} seconds left`}>
                    {clockText(timeLeft)}
                </div>
            )}
        </div>
    );
}

// ---------- How to play ----------
const RULES_SECONDS = 40;
const NARRATION_GRACE_SECONDS = 15;
const DEMO_ROLLS = [[3, 3, 5, 1, 3], [3, 3, 6, 3, 3], [3, 3, 3, 3, 3]];
const DEMO_HELD = [[false, false, false, false, false], [true, true, false, false, true], [true, true, false, true, true]];

export function RulesTV({ room }) {
    const { roomCode } = room;
    const [timeLeft, setTimeLeft] = useState(RULES_SECONDS);
    const [isNarrating, setIsNarrating] = useState(true);
    const hasStarted = useRef(false);

    const handleNext = () => {
        if (hasStarted.current) return;   // voice, countdown and Skip can all land here: only go once
        hasStarted.current = true;
        socket.emit('startRounds', { roomCode });
    };

    useEffect(() => {
        let isCurrent = true;
        speak(rulesNarration(), roomCode).then((wasSpoken) => {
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

    // A little turn plays itself: roll, hold the threes, roll, hold, roll... a Full Cast
    const [demo, setDemo] = useState(0);
    useEffect(() => {
        const t = setInterval(() => setDemo((d) => (d + 1) % (DEMO_ROLLS.length + 1)), 1900);
        return () => clearInterval(t);
    }, []);
    const step = Math.min(demo, DEMO_ROLLS.length - 1);

    return (
        <div className="fullscreen-gameplay-container dc-tv">
            <div className="d-flex flex-column h-100 w-100 align-items-center justify-content-center">
                <div className="dc-tv-title">How to Play Dice Cast</div>
                <div className="dc-tv-sub">
                    {ROUNDS} rounds · up to {ROLLS_PER_TURN} rolls a turn · turn clock {turnClockLabel(room.turnSeconds).toLowerCase()}
                </div>
                <div className="dc-tv-rules">
                    {RULE_STEPS.map((rule, i) => {
                        const Icon = RULE_ICONS[rule.icon];
                        return (
                            <div key={rule.title} className="dc-tv-rule" style={{ animationDelay: `${i * 0.15}s` }}>
                                <Icon className="dc-icon dc-tv-rule-icon" />
                                <div className="dc-tv-rule-title">{rule.title}</div>
                                <div className="dc-tv-rule-text">{rule.text}</div>
                            </div>
                        );
                    })}
                </div>
                <div className={`dc-tray is-tv is-demo ${demo === DEMO_ROLLS.length - 1 ? 'is-full-cast' : ''}`}>
                    {DEMO_ROLLS[step].map((value, i) => (
                        <Die key={i} value={value} held={demo > 0 && DEMO_HELD[step][i]} rollKey={`demo-${demo}`} size="min(6.5vw, 11vh)" />
                    ))}
                </div>
                <div className="d-flex justify-content-between align-items-center w-100 mt-3 dc-tv-sub">
                    <span>Game starts in {Math.max(timeLeft, 0)}s</span>
                    <button type="button" className="dc-tv-skip" onClick={handleNext}>Skip <SkipIcon /></button>
                </div>
            </div>
        </div>
    );
}

// ---------- Everyone's cards, side by side ----------
function ScoreBoard({ room }) {
    const players = playersInOrder(room);
    const { turn } = room;
    const turnKey = turn?.key;
    const options = turn?.phase === 'rolling' ? turn.options : null;
    const cell = (p, boxId) => {
        const isTurn = p.key === turnKey;
        const filled = p.card[boxId] !== undefined;
        const isJust = isTurn && turn?.phase === 'scored' && turn.scored?.box === boxId;
        if (filled) return <td key={p.key} className={`is-filled ${isTurn ? 'is-turn' : ''} ${isJust ? 'is-just' : ''} ${p.card[boxId] === 0 ? 'is-zero' : ''}`}>{p.card[boxId]}</td>;
        if (isTurn && options && options[boxId] !== undefined) {
            return <td key={p.key} className={`is-turn is-option ${turn.eyeing === boxId ? 'is-eyed' : ''}`}>{options[boxId]}</td>;
        }
        return <td key={p.key} className={isTurn ? 'is-turn' : ''} />;
    };
    const row = (box) => (
        <tr key={box.id} className={turn?.eyeing === box.id ? 'is-eyed-row' : ''}>
            <th scope="row"><BoxIcon box={box.id} className="dc-icon dc-board-icon" /> {box.name}</th>
            {players.map((p) => cell(p, box.id))}
        </tr>
    );
    return (
        <div className="dc-board-wrap">
            <table className="dc-board">
                <thead>
                    <tr>
                        <th />
                        {players.map((p) => (
                            <th key={p.key} className={`${p.key === turnKey ? 'is-turn' : ''} ${p.isConnected ? '' : 'is-away'}`} scope="col">
                                <Avatar id={p.avatar} name={p.name} size={34} />
                                <span className="dc-board-name">{p.name}</span>
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {NUMBER_BOXES.map(row)}
                    <tr className="dc-board-sum">
                        <th scope="row">Bonus <span className="dc-board-note">{TOP_BONUS_AT}+ for {TOP_BONUS}</span></th>
                        {players.map((p) => (
                            <td key={p.key} className={p.key === turnKey ? 'is-turn' : ''}>
                                {p.totals.bonus ? `+${p.totals.bonus}` : <span className="dc-board-note">{p.totals.top}/{TOP_BONUS_AT}</span>}
                            </td>
                        ))}
                    </tr>
                    {COMBO_BOXES.map(row)}
                    <tr className="dc-board-total">
                        <th scope="row">Total</th>
                        {players.map((p) => <td key={p.key} className={p.key === turnKey ? 'is-turn' : ''}>{p.totals.total}</td>)}
                    </tr>
                </tbody>
            </table>
        </div>
    );
}

// ---------- A turn: the dice and the cards ----------
export function PlayingTV({ room }) {
    const { turn } = room;
    const player = turnPlayerOf(room);
    const timeLeft = useCountdown(turn?.isAway && !room.isPaused ? room.endTime : null);
    const rollKey = turn ? `${turn.id}-${turn.rollId}` : 'none';
    // The Full Cast burst waits for the dice to land
    const [burst, setBurst] = useState(null);
    useEffect(() => {
        if (!turn?.isFullCast) return undefined;
        const show = setTimeout(() => setBurst(rollKey), 1000);
        const hide = setTimeout(() => setBurst(null), 3800);
        return () => { clearTimeout(show); clearTimeout(hide); };
    }, [rollKey]);

    if (!turn) return <div className="fullscreen-gameplay-container dc-tv"><TopBar room={room} /></div>;
    const hasRolled = turn.rolls > 0;
    let status;
    if (turn.phase === 'scored') status = <span className="dc-tv-scored">{turn.auto ? autoLine(room) : scoredLine(room)}</span>;
    else if (turn.auto) status = autoLine(room);
    else if (turn.isAway) status = `${player?.name || 'They'} dropped out${timeLeft !== null ? `: their turn plays itself in ${timeLeft}s` : '. Waiting for someone to come back...'}`;
    else if (!hasRolled) status = `${player?.name}, roll the dice on your phone!`;
    else if (turn.eyeing) status = `Looking at ${boxName(turn.eyeing)}: ${turn.options?.[turn.eyeing] ?? 0}`;
    else if (turn.rollsLeft > 0) status = `${plural(turn.rollsLeft, 'roll')} left. Hold the keepers!`;
    else status = 'No rolls left: pick a box!';

    return (
        <div className="fullscreen-gameplay-container dc-tv">
            <TopBar room={room} />
            <div className="dc-tv-body">
                <div className="dc-tv-stage">
                    <div className="dc-tv-turn" key={turn.id}>
                        <Avatar id={player?.avatar} name={player?.name} size={64} />
                        <div>
                            <div className="dc-tv-turn-name">{player?.name}'s turn</div>
                            <div className="dc-roll-pips is-tv" aria-label={`${turn.rolls} of ${ROLLS_PER_TURN} rolls used`}>
                                {Array.from({ length: ROLLS_PER_TURN }, (_, i) => <span key={i} className={i < turn.rolls ? 'is-used' : ''} />)}
                                <span className="dc-roll-pips-label">Roll {Math.min(turn.rolls, ROLLS_PER_TURN)} of {ROLLS_PER_TURN}</span>
                            </div>
                        </div>
                    </div>
                    <div className={`dc-tray is-tv ${burst ? 'is-full-cast' : ''} ${hasRolled ? '' : 'is-waiting'}`}>
                        {(turn.dice || [null, null, null, null, null]).map((value, i) => (
                            <Die key={i} value={value} held={hasRolled && turn.held[i]} rollKey={rollKey} size={TV_DIE} />
                        ))}
                    </div>
                    <div className={`dc-tv-status ${turn.phase === 'scored' ? 'is-scored' : ''}`} key={`${turn.id}-${turn.phase}`}>{status}</div>
                </div>
                <ScoreBoard room={room} />
            </div>
            {burst && (
                <div className="dc-burst" key={burst} aria-live="polite">
                    <div className="dc-burst-rays" />
                    <div className="dc-burst-text">Full Cast!</div>
                    <div className="dc-burst-sub">{player?.name} rolled five alike</div>
                </div>
            )}
        </div>
    );
}

// ---------- The winners ----------
export const winnersOf = (room) => room.standings.filter((s) => s.place === 1 && s.total > 0);

export function FinalTV({ room, isRevealed, endActions }) {
    const winners = winnersOf(room);
    const mostCasts = Math.max(0, ...room.standings.map((s) => s.fullCasts));
    const casters = room.standings.filter((s) => mostCasts > 0 && s.fullCasts === mostCasts);
    return (
        <div className="fullscreen-gameplay-container dc-tv">
            <div className="dc-final">
                {isRevealed && (
                    <>
                        <div className="dc-final-label">
                            <TrophyIcon className="dc-icon dc-final-trophy" />
                            {winners.length > 1 ? "It's a tie!" : winners.length ? `${winners[0].name} wins!` : 'Game over!'}
                        </div>
                        <div className="dc-final-names">
                            {winners.map((w) => (
                                <span key={w.key} className="d-flex align-items-center gap-2">
                                    <Avatar id={w.avatar} name={w.name} size={72} /> {w.name} · {w.total}
                                </span>
                            ))}
                        </div>
                    </>
                )}
                <table className="dc-final-table">
                    <thead>
                        <tr>
                            <th />
                            <th className="text-start">Player</th>
                            <th>Numbers</th>
                            <th>Bonus</th>
                            <th>Combos</th>
                            <th>Full Casts</th>
                            <th>Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        {room.standings.map((s) => (
                            <tr key={s.key}>
                                <td>{s.place}</td>
                                <td className="dc-final-who">
                                    <span className="d-inline-flex align-items-center gap-2"><Avatar id={s.avatar} name={s.name} size={32} /> {s.name}</span>
                                </td>
                                <td>{s.top}</td>
                                <td>{s.bonus ? `+${s.bonus}` : '–'}</td>
                                <td>{s.bottom}</td>
                                <td>{s.fullCasts || '–'}</td>
                                <td>{s.total}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {casters.length > 0 && (
                    <div className="dc-final-note">
                        Most Full Casts: {namesList(casters.map((c) => c.name))} ({mostCasts})
                    </div>
                )}
                {endActions && <div className="mt-3">{endActions}</div>}
            </div>
        </div>
    );
}

/** What the narrator says at the end */
export const finalLine = (room) => {
    const winners = winnersOf(room);
    if (!winners.length) return 'Thanks for playing Dice Cast!';
    if (winners.length > 1) return `It's a tie between ${namesList(winners.map((w) => w.name))}!`;
    return `${winners[0].name} wins Dice Cast!`;
};
