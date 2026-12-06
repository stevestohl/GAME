import React, { useEffect, useState } from 'react';
import Confetti from 'react-confetti';
import { Avatar } from '../../avatars.jsx';
import { TrophyIcon } from './FakeOutIcons.jsx';
import { namesList } from './fakeOutShared.js';

// 🏆 Fake Out's winners. AgentDossier: a round's top agent (or agents), as a TOP SECRET file that slides in with
// their photo clipped on and a TOP AGENT stamp slammed across it, in a burst of confetti. WinnerHero: the game's
// winner at the end, under two sweeping searchlights. Both work on the TV and, smaller (`compact`), on a phone.

const useWindowSize = () => {
    const [size, setSize] = useState({ width: window.innerWidth, height: window.innerHeight });
    useEffect(() => {
        const onResize = () => setSize({ width: window.innerWidth, height: window.innerHeight });
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);
    return size;
};

/** 🎊 One burst of confetti from the middle of the screen */
export function ConfettiBurst({ pieces = 280, from = 0.42 }) {
    const { width, height } = useWindowSize();
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return null;
    return (
        <Confetti
            width={width}
            height={height}
            numberOfPieces={pieces}
            recycle={false}
            gravity={0.22}
            initialVelocityY={16}
            initialVelocityX={9}
            confettiSource={{ x: width / 2 - 60, y: height * from, w: 120, h: 10 }}
            colors={['#ffc23d', '#ffffff', '#ff4f5e', '#7b5cff', '#18a865', '#4dabf7']}
            style={{ position: 'fixed', top: 0, left: 0, zIndex: 10000, pointerEvents: 'none' }}
        />
    );
}

/** 🗂️ The round's top agent(s): `winners` are players with their `roundPoints` */
export function AgentDossier({ room, winners, compact = false }) {
    const round = room.reveal?.round || room.round;
    const points = winners[0]?.roundPoints || 0;
    const isTie = winners.length > 1;
    return (
        <div className={`fo-dossier-wrap ${compact ? 'is-compact' : ''}`} role="status">
            <div className="fo-dossier-rays" aria-hidden="true" />
            <div className="fo-dossier">
                <div className="fo-dossier-tab">FILE {String(round).padStart(3, '0')}</div>
                <div className="fo-dossier-head">TOP SECRET · ROUND {round}</div>
                <div className="fo-dossier-agents">
                    {winners.map((p, i) => (
                        <div key={p.key} className="fo-dossier-agent" style={{ animationDelay: `${0.25 + i * 0.12}s` }}>
                            <div className="fo-dossier-photo">
                                <Avatar id={p.avatar} name={p.name} size={compact ? (isTie ? 52 : 70) : (isTie ? 96 : 132)} />
                                <span className="fo-dossier-clip" aria-hidden="true" />
                            </div>
                            <div className="fo-dossier-name">{p.name}</div>
                        </div>
                    ))}
                </div>
                <div className="fo-dossier-points">+{points} points{isTie ? ' each' : ''}</div>
                <div className="fo-dossier-stamp">{isTie ? 'Top agents' : 'Top agent'}</div>
            </div>
            <ConfettiBurst pieces={compact ? 160 : 300} from={compact ? 0.3 : 0.4} />
        </div>
    );
}

/** 👑 The game's winner(s), at the end */
export function WinnerHero({ winners, compact = false, isMe = false }) {
    const score = winners[0]?.score || 0;
    return (
        <div className={`fo-hero ${compact ? 'is-compact' : ''}`} role="status">
            <div className="fo-hero-beams" aria-hidden="true"><span /><span /></div>
            <div className="fo-hero-kicker">Mission accomplished</div>
            <div className="fo-hero-faces">
                {winners.map((p, i) => (
                    <div key={p.key} className="fo-hero-agent" style={{ animationDelay: `${i * 0.15}s` }}>
                        <div className="fo-hero-ring">
                            <Avatar id={p.avatar} name={p.name} size={compact ? (winners.length > 1 ? 64 : 92) : (winners.length > 1 ? 120 : 168)} />
                        </div>
                        <div className="fo-hero-name">{p.name}</div>
                    </div>
                ))}
            </div>
            <div className="fo-hero-title">
                <TrophyIcon className="fo-hero-trophy" />
                <span>{isMe ? 'You win Fake Out!' : `${namesList(winners.map((p) => p.name))} ${winners.length > 1 ? 'win' : 'wins'}!`}</span>
            </div>
            <div className="fo-hero-score">{score} points{winners.length > 1 ? ' each' : ''}</div>
        </div>
    );
}
