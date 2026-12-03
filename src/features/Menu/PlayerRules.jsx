import React from 'react';
import { Card } from 'react-bootstrap';
import BackLink from './BackLink.jsx';
import { CONTACT } from '../../contact.js';
import { PLAYER_RULES } from '../../playerAgreement.js';

/** 🤝 The player rules (game-temple.org/rules). The list itself is in src/playerAgreement.js, shared with the step before the first game. */
export default function PlayerRules() {
    return (
        <div className="page-container">
            <Card className="main-card">
                <Card.Header className="main-card-header">PLAYER RULES</Card.Header>
                <Card.Body className="gt-privacy text-start">
                    <h1>Player Rules</h1>
                    <p className="gt-privacy-short">
                        Game Temple is for laughing with your friends. Hateful or abusive words and players are not allowed.
                    </p>

                    <h2>The rules</h2>
                    <p>They cover your nickname, your answers, your drawings and anything else you put in a game.</p>
                    <ul>
                        {PLAYER_RULES.map(({ short, more }) => <li key={short}><strong>{short}</strong> {more}</li>)}
                    </ul>

                    <h2>If someone breaks them</h2>
                    <ul>
                        <li><strong>Report:</strong> tap the flag at the top of your phone during a game. Any player can do it.</li>
                        <li><strong>Remove:</strong> the first player to join can remove someone. That phone can't rejoin the room.</li>
                        <li><strong>Block:</strong> we read every report. We can block a phone from every game.</li>
                    </ul>
                    <p>Names with offensive words are refused, and offensive words in typed answers are starred out.</p>

                    <h2>Contact</h2>
                    <p>You can also email us: <a href={`mailto:${CONTACT}`}>{CONTACT}</a></p>

                    <BackLink />
                </Card.Body>
            </Card>
        </div>
    );
}
