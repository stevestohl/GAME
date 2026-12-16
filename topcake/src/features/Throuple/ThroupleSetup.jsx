import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Button, Modal, Spinner } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import GameTile from '../Menu/GameTile.jsx';
import { createThroupleRoom } from './throupleCreate.js';
import { preloadLobbyMusic } from '../CouchCast/lobbyMusic.js';
import RoundsPicker from '../Menu/RoundsPicker.jsx';

export const THROUPLE_ROUND_OPTIONS = [9, 12, 15];

/**
 * 🎪 Throuple Trouble setup: what the game is, how many rounds, and start.
 */
export default function ThroupleSetup() {
    const navigate = useNavigate();
    const [isCreatingRoom, setIsCreatingRoom] = useState(false);
    const [totalRounds, setTotalRounds] = useState(THROUPLE_ROUND_OPTIONS[0]);

    useEffect(() => {
        document.body.style.overflow = 'unset';
        document.body.classList.remove('modal-open');
        document.body.style.paddingRight = '';
        preloadLobbyMusic();
    }, []);

    const each = totalRounds / 3;

    return (
        <div className="page-container">
            <Card className="main-card">
                <Card.Header className="main-card-header">Throuple Trouble!</Card.Header>

                <Card.Body className="p-2">
                    <Card className="bg-light border-0 shadow-sm m-0">
                        <Card.Body className="p-2">
                            <Row className="g-2 align-items-center">
                                <Col xs={4}>
                                    <GameTile game="throuple" className="w-100 rounded shadow-sm" />
                                </Col>
                                <Col xs={8} className="text-start">
                                    <div className="fw-bold mb-1">
                                        Throuple Trouble!
                                        <span className="text-muted fw-normal small ms-2">3+ players</span>
                                    </div>
                                    <div className="small text-secondary lh-sm">
                                        Three games, one messy relationship: caption a meme and vote for the funniest, draw and guess
                                        Pictionary-style, then a trivia showdown. Cast one extra device to the TV as the main screen.
                                    </div>
                                </Col>
                            </Row>
                        </Card.Body>
                    </Card>

                    <div className="d-flex align-items-center my-2">
                        <hr className="flex-grow-1 my-0 opacity-25" />
                        <span className="mx-2 small fw-bold text-muted text-uppercase">How Many Rounds?</span>
                        <hr className="flex-grow-1 my-0 opacity-25" />
                    </div>

                    <RoundsPicker
                        label="Rounds"
                        options={THROUPLE_ROUND_OPTIONS}
                        value={totalRounds}
                        onChange={setTotalRounds}
                        disabled={isCreatingRoom}
                    />

                    <p className="small text-muted text-center mt-2 mb-3">
                        💅 {each} meme rounds, then 🎨 {each} Pictionary, then 🧠 {each} trivia.
                    </p>

                    <Button
                        variant="primary"
                        size="lg"
                        className="w-100 fw-bold py-3 shadow-sm"
                        disabled={isCreatingRoom}
                        onClick={() => createThroupleRoom(navigate, setIsCreatingRoom, { totalRounds })}
                    >
                        Start a Throuple Trouble room
                    </Button>

                    <Button
                        variant="outline-secondary"
                        className="w-100 fw-bold mt-2"
                        disabled={isCreatingRoom}
                        onClick={() => navigate('/topcast')}
                    >
                        Back
                    </Button>
                </Card.Body>
            </Card>

            <Modal show={isCreatingRoom} backdrop="static" keyboard={false} centered>
                <Modal.Body className="d-flex flex-column align-items-center justify-content-center p-4">
                    <Spinner animation="border" variant="primary" className="mb-3" />
                    <h4 className="fw-bold text-dark">Creating Room...</h4>
                    <p className="text-muted small mb-0">Waking up game server...</p>
                </Modal.Body>
            </Modal>
        </div>
    );
}
