import React from 'react';
import { Card } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import BackLink from './BackLink.jsx';
import { CONTACT } from '../../contact.js';

/** 🛟 Help and how to reach us (game-temple.org/support): also the App Store's Support URL */
export default function Support() {
    return (
        <div className="page-container">
            <Card className="main-card">
                <Card.Header className="main-card-header">SUPPORT</Card.Header>
                <Card.Body className="gt-privacy text-start">
                    <h1>Support</h1>
                    <p className="gt-privacy-short">
                        Need help, found a problem, or have an idea? Email us at{' '}
                        <a href={`mailto:${CONTACT}`}>{CONTACT}</a>
                    </p>
                    <p>If something went wrong, tell us the game, your phone and what you saw.</p>

                    <h2>I can't join a room</h2>
                    <ul>
                        <li>Scan the code on the TV, or tap <strong>Join Room</strong> and type its 4 letters.</li>
                        <li>Codes change every game, and a room closes after its game ends.</li>
                        <li>Got disconnected? Join again on the same phone, with the same nickname.</li>
                    </ul>

                    <h2>I can't get it on my TV</h2>
                    <ul>
                        <li><strong>iPhone app:</strong> turn on Screen Mirroring, pick your TV, then start a game. It moves to the TV by itself.</li>
                        <li>The TV needs AirPlay, and has to be on the same Wi-Fi as your iPhone.</li>
                        <li><strong>No app:</strong> open game-temple.org on a computer plugged into the TV, and start the game there.</li>
                    </ul>

                    <h2>There's no sound</h2>
                    <ul>
                        <li>Turn up the TV, and check that the music isn't muted on the game's screen.</li>
                        <li>Playing on a computer? Click the game's screen once. Browsers stay quiet until you do.</li>
                    </ul>

                    <h2>Can I turn the AI voice on or off?</h2>
                    <ul>
                        <li><strong>During a game:</strong> tap the flag at the top of your phone, then the AI voice switch. It counts right away.</li>
                        <li><strong>Before a game:</strong> use the switch at the bottom of the home page.</li>
                        <li>It plays only if everyone in the room turns it on. If someone says no and leaves, start a new room.</li>
                    </ul>

                    <h2>Someone is being mean</h2>
                    <p>
                        Tap the flag at the top of your phone to report them. The first player to join can also remove them.
                        See the <Link to="/rules" state={{ from: '/support' }}>player rules</Link>.
                    </p>

                    <h2>My information</h2>
                    <p>
                        The <Link to="/privacy" state={{ from: '/support' }}>privacy policy</Link> says what we keep, how to have it
                        deleted, and how to change your AI voice answer.
                    </p>

                    <BackLink />
                </Card.Body>
            </Card>
        </div>
    );
}
