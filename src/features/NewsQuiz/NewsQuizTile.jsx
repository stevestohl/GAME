import React from 'react';
import { GAME_NAME } from '../../../shared/newsQuiz.js';

/**
 * 📰 Game tile for the news quiz, drawn in code to match the others, but black instead of blue: the sleepy moon who reads
 * the news, at his desk, in white line art. The name fits itself to the tile: up to two lines, however long it is.
 */
const FONT = "Georgia, 'Times New Roman', serif";

// Splits the name into two lines of about the same length (one line when it's short)
const linesOf = (name) => {
    if (name.length <= 11) return [name];
    const words = name.split(' ');
    let best = [name];
    for (let i = 1; i < words.length; i += 1) {
        const pair = [words.slice(0, i).join(' '), words.slice(i).join(' ')];
        if (Math.max(...pair.map((l) => l.length)) < Math.max(...best.map((l) => l.length))) best = pair;
    }
    return best;
};

export default function NewsQuizTile({ className = 'w-100 h-100', style }) {
    const lines = linesOf(GAME_NAME);
    const size = Math.min(30, Math.floor(300 / Math.max(...lines.map((l) => l.length))));
    return (
        <svg viewBox="0 0 200 200" className={className} style={{ display: 'block', ...style }} role="img" aria-label={GAME_NAME}>
            <defs>
                <linearGradient id="nqTileBg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#2b2d36" />
                    <stop offset="1" stopColor="#08090c" />
                </linearGradient>
            </defs>
            <rect width="200" height="200" fill="url(#nqTileBg)" />
            <g fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
                {/* The moon, with his eyes nearly shut */}
                <circle cx="100" cy="54" r="34" />
                <path d="M80 52 q7 6 14 0 M106 52 q7 6 14 0" />
                <path d="M92 70 h16" />
                <circle cx="78" cy="34" r="3" strokeWidth="4" />
                {/* Shoulders, collar and tie, behind the desk */}
                <path d="M56 124 C58 104 74 94 86 92 L100 108 L114 92 C126 94 142 104 144 124" />
                <path d="M100 108 l-5 8 l5 8 l5 -8 Z" fill="#ffd23f" stroke="#ffd23f" strokeWidth="3" />
                <path d="M34 126 H166" />
            </g>
            <text x="146" y="34" fill="#ffd23f" fontFamily={FONT} fontWeight="700" fontSize="19">z</text>
            <text x="159" y="20" fill="#ffd23f" fontFamily={FONT} fontWeight="700" fontSize="13">z</text>
            {lines.map((line, i) => (
                <text key={line} x="100" y={lines.length === 1 ? 166 : 154 + i * (size + 3)} textAnchor="middle" fill="#fff" fontSize={size} fontWeight="700" fontFamily={FONT}>{line}</text>
            ))}
        </svg>
    );
}
