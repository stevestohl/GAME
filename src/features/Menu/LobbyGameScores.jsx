import React from 'react';
import { Avatar } from '../../avatars.jsx';
import '../../styles/lobbyscores.css';

// 🕹️ The lobby game's scores on a game's final screen, beside the game's own: after the credits have rolled, everyone
// can still see who won the game they played on their phones while everyone joined. A bar of players, best first,
// above Play Again and Home (GameOverActions.jsx passes `lobby` here). Nothing shows if nobody played it.
// `game`: which lobby game (below). `scores`: its results from the room (room.attack.scores, room.whack.scores...),
// player name -> that game's numbers. Looks: .gt-lobby-scores in styles/lobbyscores.css.

// Each game's lobby game: its name, and which of its numbers is the score (the same one its lobby shows)
const LOBBY_GAMES = {
    attack: { icon: '👾', name: 'Avatar Attack', score: (s) => s.hits, unit: ['hit', 'hits'] },            // Couch Cast
    whack: { icon: '🔨', name: 'Whack-an-Avatar', score: (s) => s.whacks, unit: ['whack', 'whacks'] },   // Trivia Cast
    dodge: { icon: '🏐', name: 'Dodgeball', score: (s) => s.hits, unit: ['hit', 'hits'] },                // 3 Ring Circus
    breakout: { icon: '🧱', name: 'Avatar Breakout', score: (s) => s.broken, unit: ['block', 'blocks'] }, // Fake Out
    snake: { icon: '🐍', name: 'Snake Snack', score: (s) => s.eaten, unit: ['snack', 'snacks'] },         // Temple Town, Hot Mic
    copycat: { icon: '🎲', name: 'Copycat', score: (s) => s.points, unit: ['pt', 'pts'] },          // Dice Cast
    drop: { icon: '🔤', name: 'Letter Drop', score: (s) => s.points, unit: ['pt', 'pts'] },         // Word Weave
    slap: { icon: '♠️', name: 'Spade Slap', score: (s) => s.points, unit: ['pt', 'pts'] },          // Spades
};

const MOST_SHOWN = 5;   // more than this and the rest are "+3 more", so the bar stays one line on the TV

// Did they play at all? Any number above zero counts (got hit, threw, crashed...), not just the score
const hasPlayed = (s) => Object.values(s || {}).some((v) => typeof v === 'number' && v > 0);

export default function LobbyGameScores({ game, scores }) {
    const lobbyGame = LOBBY_GAMES[game];
    if (!lobbyGame) return null;
    const scoreOf = (s) => Number(lobbyGame.score(s)) || 0;
    const ranked = Object.values(scores || {})
        .filter(hasPlayed)
        .sort((a, b) => scoreOf(b) - scoreOf(a));
    if (!ranked.length) return null;

    // Everyone tied on the top score wears the crown (nobody, if nobody scored)
    const top = scoreOf(ranked[0]);
    const shown = ranked.slice(0, MOST_SHOWN);
    const more = ranked.length - shown.length;
    const [one, many] = lobbyGame.unit;

    return (
        <div className="gt-lobby-scores" role="group" aria-label={`${lobbyGame.name}, the lobby game: scores`}>
            <div className="gt-lobby-scores-title">
                <span><span aria-hidden="true">{lobbyGame.icon}</span> {lobbyGame.name}</span>
                <span className="gt-lobby-scores-kicker">lobby game</span>
            </div>
            <div className="gt-lobby-scores-list">
                {shown.map((s) => {
                    const score = scoreOf(s);
                    const isTop = top > 0 && score === top;
                    return (
                        <span key={s.name} className={`gt-lobby-chip ${isTop ? 'is-top' : ''}`}>
                            {isTop && <span className="gt-lobby-crown" aria-label="Top score">👑</span>}
                            <Avatar id={s.avatar} name={s.name} size={32} className="gt-lobby-avatar" />
                            <span className="gt-lobby-name">{s.name}</span>
                            <span className="gt-lobby-score">{score} {score === 1 ? one : many}</span>
                        </span>
                    );
                })}
                {more > 0 && <span className="gt-lobby-chip is-more">+{more} more</span>}
            </div>
        </div>
    );
}
