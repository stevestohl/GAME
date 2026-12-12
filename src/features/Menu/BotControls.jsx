import React from 'react';
import { Avatar } from '../../avatars.jsx';

// 🤖 Computer players: the room leader adds them in the lobby and can take them out again before the game starts.
// The server plays their turns (sockets/bots.js); a bot has `isBot: true` in the room's players.
export const MAX_BOTS = 6;   // the same as the server's limit

/** The bots among a room's players (an object keyed by id, or a list) */
export const botsOf = (players) => (Array.isArray(players) ? players : Object.values(players || {})).filter((p) => p?.isBot);

/** The leader's "Add a bot" button (disabled at the limit, or when the game is full) */
export function AddBotButton({ bots = [], onAdd, canAdd = true }) {
    const atLimit = bots.length >= MAX_BOTS;
    return (
        <button type="button" className="gt-bot-add" onClick={onAdd} disabled={!canAdd || atLimit}>
            <span aria-hidden="true">🤖</span> {atLimit ? `${MAX_BOTS} bots is the most` : !canAdd ? 'The room is full' : 'Add a bot'}
        </button>
    );
}

/** The little "bot" tag beside a bot's name */
export const BotTag = () => <span className="gt-bot-tag" title="A computer player">bot</span>;

/**
 * 🎮 For the TV games' phone lobby (LobbyGameCard), where the phones don't list the players: the leader's bots,
 * each with a ✕, and the Add a bot button.
 *   bots: [{ id, name, avatar }]; onAdd(); onRemove(botId); canAdd: false when the game is full
 */
export default function BotControls({ bots = [], onAdd, onRemove, canAdd = true }) {
    return (
        <div className="gt-bots">
            {bots.map((bot) => (
                <span key={bot.id} className="gt-bot-chip">
                    <Avatar id={bot.avatar} name={bot.name} size={24} />
                    <span className="gt-bot-name">{bot.name}</span>
                    <button type="button" className="gt-bot-remove" onClick={() => onRemove?.(bot.id)} aria-label={`Remove ${bot.name}`}>✕</button>
                </span>
            ))}
            <AddBotButton bots={bots} onAdd={onAdd} canAdd={canAdd} />
        </div>
    );
}
