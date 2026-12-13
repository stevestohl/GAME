import React, { useState } from 'react';
import { AgainIcon, HomeIcon } from './LineIcons.jsx';
import LobbyGameScores from './LobbyGameScores.jsx';

/**
 * 🔁 The caster's choices on the final scores: same players again, or done for the night.
 * Shown on the TV screen, which the caster is holding (or can reach) to tap.
 * `lobby`: { game, scores }, the lobby game's results (LobbyGameScores.jsx), shown just above the buttons so the
 * final screen has both games' scores.
 */
export default function GameOverActions({ onPlayAgain, onGoHome, lobby }) {
    const [isBusy, setIsBusy] = useState(false);

    const choose = (action) => {
        if (isBusy) return;
        setIsBusy(true);
        action();
    };

    const buttons = (
        <div className="game-over-actions">
            <button type="button" className="game-over-btn again" disabled={isBusy} onClick={() => choose(onPlayAgain)}>
                <AgainIcon /> Play Again
            </button>
            <button type="button" className="game-over-btn home" disabled={isBusy} onClick={() => choose(onGoHome)}>
                <HomeIcon /> Home
            </button>
        </div>
    );
    if (!lobby) return buttons;
    return (
        <div className="game-over-block">
            <LobbyGameScores game={lobby.game} scores={lobby.scores} />
            {buttons}
        </div>
    );
}
