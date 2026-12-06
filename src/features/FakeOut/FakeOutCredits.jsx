import React, { useEffect, useRef, useState } from 'react';
import { Avatar } from '../../avatars.jsx';
import { startLobbyMusic, fadeOutLobbyMusic, lobbyTrackFor } from '../CouchCast/lobbyMusic.js';
import SpyScene from './FakeOutScenes.jsx';
import { standings, leadersOf, gameStats, namesList, plural } from './fakeOutShared.js';

// 🎬 Fake Out's end credits, after the winner's had their moment (on the TV, and on every phone in a just-phones
// game). Like Trivia Cast's curtain call there's a stage: here the kids in the trench coat wheel a painted backdrop on
// with the agents hiding behind it (FakeOutScenes.jsx's finale), and the credits roll up the night sky above it:
// the winner, everyone's scores, the best faker and truth finder, the lobby game's results (Avatar Breakout) and the
// cast. Then the backdrop's wheeled away and the screen goes back to the final scores.
// The music is the lobby's own spy theme, "Dead Drop", faded out at the end (`sound`: this screen plays it). The
// Play Again and Home buttons underneath work the whole time.

const CAST = [
    ['Agent Tall', 'as Himself (Probably)'],
    ['Agent Short', 'and His Mustache'],
    ['Two Kids in a Trench Coat', 'as One Perfectly Normal Grown-Up'],
    ['The Helicopter', 'Borrowed'],
    ['The Backdrop', 'Painted on Tuesday'],
];

export default function FakeOutCredits({ room, onDone, sound = false, compact = false }) {
    const [leaving, setLeaving] = useState(false);
    const list = standings(room);
    const winners = leadersOf(room);
    const stats = gameStats(room);
    // 🧱 The lobby game: most blocks broken first
    const breakers = Object.values(room.breakout?.scores || {})
        .filter((s) => s.broken > 0 || s.timesBroken > 0)
        .sort((a, b) => b.broken - a.broken || a.timesBroken - b.timesBroken);
    // Long enough for the backdrop's comings and goings, and for everyone to read their line
    const seconds = Math.max(28, 16 + (list.length + breakers.length) * 1.6 + CAST.length * 1.2);
    const doneRef = useRef(onDone);
    doneRef.current = onDone;

    useEffect(() => {
        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { doneRef.current?.(); return undefined; }
        if (sound) startLobbyMusic(lobbyTrackFor('fakeout'));
        return () => { if (sound) fadeOutLobbyMusic(2); };
    }, []);

    // The roll's over: fade the stage out, then back to the scores
    const handleEnd = () => {
        setLeaving(true);
        if (sound) fadeOutLobbyMusic(2.5);
        setTimeout(() => doneRef.current?.(), 900);
    };

    return (
        <div className={`fo-credits ${compact ? 'is-compact' : ''} ${leaving ? 'is-leaving' : ''}`} aria-live="polite">
            <div className="fo-credits-lights" aria-hidden="true"><span /><span /></div>
            <div className="fo-credits-sky">
                <div className="fo-credits-roll" style={{ animationDuration: `${seconds}s` }} onAnimationEnd={handleEnd}>
                    <div className="tp-credits-kicker">Mission accomplished!</div>
                    <h2>Fake Out</h2>
                    {winners.length > 0 && (
                        <div className="tp-credits-best">{winners.length > 1 ? 'Top agents' : 'Top agent'}: <strong>{namesList(winners.map((p) => p.name))}</strong></div>
                    )}
                    {list.length > 0 && (
                        <>
                            <div className="tp-credits-heading">Final scores</div>
                            {list.map((p) => (
                                <div key={p.key} className="tp-credits-line">
                                    <Avatar id={p.avatar} name={p.name} size={compact ? 32 : 44} />
                                    <span className="tp-credits-name">{p.name}</span>
                                    <span className="tp-credits-role">{plural(p.score || 0, 'point')}</span>
                                </div>
                            ))}
                        </>
                    )}
                    {(stats.fooled || stats.found || stats.laughs) && (
                        <>
                            <div className="tp-credits-heading">Special mentions</div>
                            {stats.fooled && <div className="tp-credits-line tp-credits-cast"><span className="tp-credits-name">{namesList(stats.fooled.names)}</span><span className="tp-credits-role">Best Faker (fooled {plural(stats.fooled.count, 'player')})</span></div>}
                            {stats.found && <div className="tp-credits-line tp-credits-cast"><span className="tp-credits-name">{namesList(stats.found.names)}</span><span className="tp-credits-role">Truth Finder (found it {plural(stats.found.count, 'time')})</span></div>}
                            {stats.laughs && <div className="tp-credits-line tp-credits-cast"><span className="tp-credits-name">{namesList(stats.laughs.names)}</span><span className="tp-credits-role">Class Clown ({plural(stats.laughs.count, 'laugh')})</span></div>}
                        </>
                    )}
                    {breakers.length > 0 && (
                        <>
                            <div className="tp-credits-kicker tp-credits-gap">And in the lobby...</div>
                            <h2>Avatar Breakout</h2>
                            <div className="tp-credits-best">Top breaker: <strong>{breakers[0].name}</strong></div>
                            <div className="tp-credits-heading">Blocks broken</div>
                            {breakers.map((s) => (
                                <div key={s.name} className="tp-credits-line">
                                    <Avatar id={s.avatar} name={s.name} size={compact ? 32 : 44} />
                                    <span className="tp-credits-name">{s.name}</span>
                                    <span className="tp-credits-role">
                                        {s.broken}{s.timesBroken ? ` · got broken ${s.timesBroken}` : ''}
                                    </span>
                                </div>
                            ))}
                        </>
                    )}
                    <div className="tp-credits-heading tp-credits-gap">Featuring</div>
                    {CAST.map(([name, role]) => (
                        <div key={name} className="tp-credits-line tp-credits-cast">
                            <span className="tp-credits-name">{name}</span>
                            <span className="tp-credits-role">{role}</span>
                        </div>
                    ))}
                    <div className="tp-credits-end">Thanks for playing!</div>
                </div>
            </div>
            <div className="fo-credits-floor" />
            <div className="fo-credits-stage">
                <SpyScene scene="finale" params={{ seconds: seconds - 1 }} sound={sound} />
            </div>
        </div>
    );
}
