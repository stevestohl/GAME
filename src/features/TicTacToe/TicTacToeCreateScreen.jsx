import React, { useState, useEffect } from 'react';
import { Card, Form, Button, Spinner, InputGroup, Row, Col } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { getRandomFunnyName } from '../../funnyNames.js';
import { tictactoeSocket as socket } from '../../socket.js';
import useRoomClosed from '../../hooks/useRoomClosed.js';
import TicTacToeTile from './TicTacToeTile.jsx';

 // This is the socket connection logic needed in the create screen form below
export const handleCreateTttRoom = (playerName, navigate, setIsCreating) => {
    if (!socket) {
        console.error("Socket instance is undefined! Check import path in socket.js");
        alert("Unable to connect to game server. Please refresh and try again.");
        if (setIsCreating) setIsCreating(false);
        return;
    }

    if (setIsCreating) setIsCreating(true);

    if (!socket.connected) {
        socket.connect();
    }

    socket.off('roomCreated');

    // Emit real-time room creation event to backend
    socket.emit('createRoom', { hostName: playerName || 'Host' });

    // Listen for room code generation from backend
    socket.on('roomCreated', ({ roomCode }) => {
        if (setIsCreating) setIsCreating(false);
        socket.off('roomCreated');

        navigate(`/tictactoe?room=${roomCode}&role=host&name=${encodeURIComponent(playerName || 'Host')}`);
    });
};


    // This is the create screen form 
export default function TicTacToeCreateScreen() {
    // Back to the menu if the server closes this room
    useRoomClosed(socket);

    const navigate = useNavigate();
    const [hostName, setHostName] = useState('');
    const [isCreating, setIsCreating] = useState(false);

    useEffect(() => {
        const savedName = localStorage.getItem('templePlayerName');
        setHostName(savedName || getRandomFunnyName());
    }, []);

    const handleRandomizeName = () => {
        const randomName = getRandomFunnyName();
        setHostName(randomName);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const trimmed = hostName.trim();
        if (!trimmed) return;

        localStorage.setItem('templePlayerName', trimmed);
        handleCreateTttRoom(trimmed, navigate, setIsCreating);
    };

    return (
        <div className='page-container'>
            <Card className='main-card'>
                <Card.Header className='main-card-header'>
                    Tic-Tac-Toe
                </Card.Header>

                <Card.Body className="p-2 text-center">
                    {/* Game picture + what it is, like the other games' setup screens */}
                    <Card className="bg-light border-0 shadow-sm m-0">
                        <Card.Body className="p-2">
                            <Row className="g-2 align-items-center">
                                <Col xs={4}>
                                    <TicTacToeTile className="w-100 rounded shadow-sm" />
                                </Col>
                                <Col xs={8} className="text-start">
                                    <div className="fw-bold mb-1">
                                        Tic-Tac-Toe
                                        <span className="text-muted fw-normal small ms-2">2 players</span>
                                    </div>
                                    <div className="small text-secondary lh-sm">
                                        The timeless classic, head to head. Take turns on your own phones: first to get three in a row wins.
                                    </div>
                                </Col>
                            </Row>
                        </Card.Body>
                    </Card>

                    <Form onSubmit={handleSubmit} className="mt-3">
                        <Form.Group className="mb-3 text-start">
                            <Form.Label className="fw-bold text-secondary small">Host Name</Form.Label>
                            <InputGroup>
                                <Form.Control 
                                    size="lg"
                                    type="text"
                                    placeholder="Enter your name"
                                    value={hostName}
                                    onChange={(e) => setHostName(e.target.value)}
                                    maxLength={12}
                                    className="text-center fw-bold"
                                    required
                                />
                                <Button 
                                    variant="outline-primary" 
                                    type="button"
                                    onClick={handleRandomizeName}
                                    title="Generate Random Name"
                                    className="px-3 fs-5"
                                >
                                    🎲
                                </Button>
                            </InputGroup>
                        </Form.Group>

                    <div className='d-flex gap-2'>
                            <Button 
                                variant="outline-secondary" 
                                className="gt-btn-clear w-50 fw-bold"
                                onClick={() => navigate('/home')}
                            >
                                Back
                            </Button>

                            <Button 
                                variant="primary" 
                                className="gt-btn-glossy w-50 fw-bold"
                                type="submit"
                                disabled={isCreating}
                            >
                                {isCreating ? (
                                    <>
                                        <Spinner animation="border" size="sm" className="me-2" />
                                        Creating Room...
                                    </>
                                ) : (
                                    'Start a Match'
                                )}
                            </Button>
                        </div>
                    </Form>
                </Card.Body>
            </Card>
        </div>
    );
}