import React, { useEffect, useState } from 'react';
import { Avatar } from '../../avatars.jsx';

// ♠️ The bits every Spades screen shares: cards, teams, names and the countdown.
// Seats go clockwise round the table: 0, 1, 2, 3. Partners sit across: Pink is seats 0 and 2, Purple is 1 and 3.
// A card is a two-letter string from the server: rank (2-9, T, J, Q, K, A) then suit (S, H, D, C), e.g. 'QS', 'TH'.

// The text forms of the suits (︎ keeps them from turning into emoji on phones)
export const SUIT_GLYPH = { S: '♠︎', H: '♥︎', D: '♦︎', C: '♣︎' };
export const SUIT_NAME = { S: 'Spades', H: 'Hearts', D: 'Diamonds', C: 'Clubs' };
const RANK_WORDS = { A: 'Ace', K: 'King', Q: 'Queen', J: 'Jack', T: '10' };
export const rankLabel = (card) => (card[0] === 'T' ? '10' : card[0]);
export const cardLabel = (card) => `${rankLabel(card)}${SUIT_GLYPH[card[1]]}`;
export const cardWords = (card) => `${RANK_WORDS[card[0]] || card[0]} of ${SUIT_NAME[card[1]]}`;
const isRed = (card) => card[1] === 'H' || card[1] === 'D';

// TopCake's colors (and `ink` for writing on white)
export const TEAMS = [
    { name: 'Pink', color: '#ff4f9a', ink: '#c2185b' },
    { name: 'Purple', color: '#9b4dff', ink: '#6a1fc2' },
];
export const teamOf = (seat) => seat % 2;
export const partnerOf = (seat) => (seat + 2) % 4;
export const seatName = (room, seat) => room.seats[seat]?.name || 'Bot';
export const teamNames = (room, team) => [team, team + 2].map((s) => seatName(room, s)).join(' & ');
export const bidLabel = (bid) => (bid === 0 ? 'Nil' : String(bid));

/** Seconds left until `endTime` (null when there's no clock) */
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

/** A playing card (no card: its back) */
export function PlayingCard({ card, className = '', label = true }) {
    if (!card) return <div className={`sp-card is-back ${className}`} aria-hidden="true" />;
    return (
        <div
            className={`sp-card ${isRed(card) ? 'is-red' : ''} ${className}`}
            {...(label ? { role: 'img', 'aria-label': cardWords(card) } : { 'aria-hidden': true })}
        >
            <span className="sp-card-corner">
                <span className="sp-card-rank">{rankLabel(card)}</span>
                <span className="sp-card-suit">{SUIT_GLYPH[card[1]]}</span>
            </span>
            <span className="sp-card-pip">{SUIT_GLYPH[card[1]]}</span>
        </div>
    );
}

/** A seat's face: the player's avatar, or a robot for a bot */
export function SeatFace({ seat, size = 40 }) {
    if (seat.isBot) return <span className="sp-bot-face" style={{ width: size, height: size, fontSize: size * 0.58 }} role="img" aria-label="Bot">🤖</span>;
    return <Avatar id={seat.avatar} name={seat.name} size={size} />;
}

/** A team's hand, line by line: the bid made or set, each Nil, the bags */
export function teamResultLines(room, result) {
    const lines = [];
    if (result.contract > 0) {
        lines.push({ label: `Bid ${result.contract}, took ${result.took}`, value: result.made ? `Made it! +${result.contractPoints}` : `Set! ${result.contractPoints}`, good: result.made });
    }
    result.nils.forEach((n) => {
        lines.push({ label: `${seatName(room, n.seat)}'s Nil`, value: n.made ? '+100' : '−100', good: n.made });
    });
    if (result.bags) lines.push({ label: `${result.bags} ${result.bags === 1 ? 'bag' : 'bags'}`, value: `+${result.bags}`, good: true });
    if (result.bagPenalty) lines.push({ label: '10 bags piled up', value: String(result.bagPenalty), good: false });
    return lines;
}
