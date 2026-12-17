import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, Form, Button, InputGroup, Spinner, Row, Col } from 'react-bootstrap';
import { getRandomFunnyName } from '../../funnyNames.js';
import { spadesSocket } from '../../socket.js';
import RoundsPicker from '../Menu/RoundsPicker.jsx';
import GameTile from '../Menu/GameTile.jsx';

// How many points win, on the setup page (the server takes 100 to 500)
const TARGETS = [100, 200, 300, 500];
// About how long a game takes: a hand is ~4 minutes, and the winning team scores ~60 a hand
const minutesFor = (target) => Math.max(5, Math.round(((target / 60) * 4) / 5) * 5);

/** Makes a Spades room, then opens it: this phone joins as the first player (the room leader) */
function createSpadesRoom(navigate, setIsCreating, { playerName, target }) {
    setIsCreating(true);

    const giveUp = (message) => {
        clearTimeout(timeout);
        setIsCreating(false);
        spadesSocket.off('roomCreated');
        spadesSocket.off('connect_error', onConnectError);
        alert(message);
    };
    const timeout = setTimeout(() => giveUp('The server is taking too long to wake up. Please try again.'), 60000);

    // The server doesn't know this game yet (it hasn't been updated): say so instead of spinning forever
    const onConnectError = (err) => {
        if (err?.message === 'Invalid namespace') giveUp("This game isn't available on the server yet. Please try again later.");
    };
    spadesSocket.on('connect_error', onConnectError);

    spadesSocket.off('roomCreated');
    spadesSocket.once('roomCreated', ({ roomCode }) => {
        clearTimeout(timeout);
        spadesSocket.off('connect_error', onConnectError);
        setIsCreating(false);
        navigate(`/spades?room=${roomCode}&name=${encodeURIComponent(playerName)}`);
    });

    const emitCreate = () => spadesSocket.emit('createRoom', { playerName, target });
    if (spadesSocket.connected) emitCreate();
    else {
        spadesSocket.connect();
        spadesSocket.once('connect', emitCreate);
    }
}

/**
 * ♠️ Spades setup: your name and how many points win, then make the room.
 * Whoever makes the room plays too (no TV needed), and bots fill any empty seats.
 */
export default function SpadesCreate() {
    const navigate = useNavigate();
    const [playerName, setPlayerName] = useState('');
    const [target, setTarget] = useState(300);
    const [isCreating, setIsCreating] = useState(false);

    useEffect(() => {
        setPlayerName(localStorage.getItem('templePlayerName') || getRandomFunnyName());
    }, []);

    const handleCreate = (e) => {
        e.preventDefault();
        const cleanName = playerName.trim() || 'Host';
        localStorage.setItem('templePlayerName', cleanName);
        createSpadesRoom(navigate, setIsCreating, { playerName: cleanName, target });
    };

    return (
        <div className="page-container">
            <Card className="main-card">
                <Card.Header className="main-card-header">Host Spades</Card.Header>
                <Card.Body className="p-3">
                    <Card className="bg-light border-0 shadow-sm mb-3">
                        <Card.Body className="p-2">
                            <Row className="g-2 align-items-center">
                                <Col xs={4}>
                                    <GameTile game="spades" className="w-100 rounded shadow-sm" />
                                </Col>
                                <Col xs={8} className="text-start">
                                    <div className="fw-bold mb-1">
                                        Spades
                                        <span className="text-muted fw-normal small ms-2">1-4 players</span>
                                    </div>
                                    <div className="small text-secondary lh-sm">
                                        Two teams of two, partners across the table. Bid your tricks, follow suit, and watch out for spades.
                                        Short on players? Bots take the empty seats.
                                    </div>
                                </Col>
                            </Row>
                        </Card.Body>
                    </Card>

                    <Form onSubmit={handleCreate}>
                        <Form.Group className="mb-3 text-start">
                            <Form.Label className="fw-bold text-secondary small">Your Name</Form.Label>
                            <InputGroup>
                                <Form.Control
                                    size="lg"
                                    type="text"
                                    placeholder="Enter your nickname"
                                    value={playerName}
                                    onChange={(e) => setPlayerName(e.target.value)}
                                    maxLength={12}
                                    className="text-center fw-bold"
                                    required
                                    disabled={isCreating}
                                />
                                <Button
                                    variant="outline-primary"
                                    type="button"
                                    onClick={() => setPlayerName(getRandomFunnyName())}
                                    title="Generate Random Name"
                                    className="px-3 fs-5"
                                    disabled={isCreating}
                                >
                                    🎲
                                </Button>
                            </InputGroup>
                        </Form.Group>

                        <Form.Group className="mb-4 text-start">
                            <Form.Label className="fw-bold text-secondary small">
                                Points to win <span className="fw-normal">(about {minutesFor(target)} minutes)</span>
                            </Form.Label>
                            <RoundsPicker label="Points" options={TARGETS} value={target} onChange={setTarget} disabled={isCreating} />
                        </Form.Group>

                        <Button variant="primary" size="lg" className="w-100 fw-bold shadow-sm mb-2" type="submit" disabled={isCreating}>
                            {isCreating ? (
                                <>
                                    <Spinner as="span" animation="border" size="sm" role="status" aria-hidden="true" className="me-2" />
                                    Creating Room...
                                </>
                            ) : (
                                'Create Room'
                            )}
                        </Button>

                        <Button variant="outline-secondary" size="sm" className="w-100 mt-2" onClick={() => navigate('/home')} disabled={isCreating}>
                            Back to the games
                        </Button>
                    </Form>
                </Card.Body>
            </Card>
        </div>
    );
}
