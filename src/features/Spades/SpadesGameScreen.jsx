import React, { useState, useEffect, useCallback } from 'react';
import { Container, Row, Col, Card, Badge, Button, Alert, Spinner } from 'react-bootstrap';
import { spadesSocket as socket } from '../../socket.js';
import useRoomClosed from '../../hooks/useRoomClosed.js';

export default function SpadesGameScreen({ roomCode, roomData, playerRole, playerName, opponentName, userId }) {
    // Back to the menu if the server closes this room
    useRoomClosed(socket);

    const [gameData, setGameData] = useState(roomData);
    const [errorMessage, setErrorMessage] = useState('');
    const [selectedCard, setSelectedCard] = useState(null);

    // Sync with server
    useEffect(() => {
        if (!roomData) return;
        setGameData(roomData);
    }, [roomData]);

    // Listen for room updates
    useEffect(() => {
        socket.on('roomUpdate', (data) => {
            if (data) {
                setGameData(data);
            }
        });

        return () => {
            socket.off('roomUpdate');
        };
    }, []);

    const isMyTurn = gameData?.currentTurn === userId;
    const myPlayer = gameData?.players?.find(p => p.userId === userId);
    const currentTrick = gameData?.trick || [];

    const handlePlayCard = (card) => {
        if (!isMyTurn) {
            setErrorMessage('It is not your turn');
            return;
        }
        
        socket.emit('playCard', {
            gameId: gameData.gameId,
            userId,
            card,
        });
    };

    const handleBid = (bid) => {
        socket.emit('submitBid', {
            gameId: gameData.gameId,
            bid: bid,
            userId
          });

    };

    const handleJoin = () => {
        // This would be for joining the room if needed, but Manager handles it
    };

    if (!gameData) {
        return (
            <Container className="d-flex justify-content-center align-items-center" style={{ minHeight: '80vh' }}>
                <Spinner animation="border" variant="primary" />
            </Container>
        );
    }

    const { status, players, trick, currentTurn, trumpSuit } = gameData;

    return (
        <Container>
            {errorMessage && (
                <Alert variant="danger" className="text-center m-2 position-absolute w-100" style={{ zIndex: 999 }}>
                    {errorMessage}
                </Alert>
            )}
        
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <Badge bg="info" className="mb-1">Room: {roomCode}</Badge>
                    <h4 className="mb-0">Spades - {status}</h4>
                </div>
                <div>
                    <span className="me-3">Opponent: {opponentName}</span>
                    <span className="fw-bold">You: {playerName}</span>
                </div>
            </div>
        
            <Row>
                <Col lg={8} md={10} className="mx-auto">
                    <Card className="mb-4 shadow-sm">
                        <Card.Body className="p-4">
                            {status === 'joining' && (
                                <div className="text-center">
                                    <Spinner animation="grow" variant="primary" />
                                    <p>Waiting for players to join...</p>
                                </div>
                            )}
            
                            {status === 'bidding' && (
                                <div className="text-center">
                                    <h5 className="mb-4">Bidding Phase</h5>
                                    <div className="d-flex justify-content-center gap-2">
                                        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map(num => (
                                            <Button 
                                                key={num} 
                                                variant={isMyTurn ? "primary" : "secondary"}
                                                onClick={() => handleBid(num)}
                                            >
                                                {num}
                                            </Button>
                                        ))}
                                    </div>
                                    <p className="mt-3 text-muted small">Enter the number of tricks you believe you can win.</p>
                                </div>
                            )}
            
                            {status === 'playing' && (
                                <div>
                                    <div className="d-flex justify-content-between mb-4">
                                        <h5 className="mb-0">Game in Progress</h5>
                                        <span className="badge bg-warning text-dark">Trump: {trumpSuit}</span>
                                    </div>
                                    
                                    <div className="text-center mb-4">
                                        {currentTrick.length === 0 ? (
                                            <div className="py-5 border rounded">
                                                <p className="text-muted">Waiting for your move...</p>
                                            </div>
                                        ) : (
                                            <div className="d-flex justify-content-center gap-3">
                                                {currentTrick.map((t, idx) => (
                                                    <div key={idx} className="text-center">
                                                        <div className="card p-2 mb-1 shadow-sm" style={{ width: '60px', height: '90px' }}>
                                                            <div className="small">{t.card.suit}</div>
                                                            <div className="fs-4">{t.card.rank}</div>
                                                        </div>
                                                        <div className="small">{t.userId === userId ? 'You' : 'Opponent'}</div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                    
                                    {isMyTurn && myPlayer && (
                                        <div className="row g-2">
                                            {myPlayer.hand.map((card, index) => (
                                                <div key={index} className="col-3 col-md-2">
                                                    <Card 
                                                        className="h-100 border-primary" 
                                                        style={{ cursor: 'pointer', minWidth: '80px', height: '120px' }}
                                                        onClick={() => handlePlayCard(card)}
                                                    >
                                                        <Card.Body className="d-flex align-items-center justify-content-center">
                                                            <div className="text-center">
                                                                <div className="small">{card.suit}</div>
                                                                <div className="fs-3">{card.rank}</div>
                                                            </div>
                                                        </Card.Body>
                                                    </Card>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                 </div>
                                    <div className="mt-4 p-3 bg-light rounded border">
                                        <small className="text-muted">
                                            {isMyTurn ? "It's your turn to play a card." : "Waiting for opponent's turn..."}
                                        </small>
                                    </div>
                                 </div>
                            )}
            
                            {status === 'completed' && (
                                <div className="text-center py-5">
                                    <h3 className="text-success">Game Over</h3>
                                    <p>The game has finished. Returning to home.</p>
                                </div>
                            )}
                        </Card.Body>
                    </Card>
                </Col>
            </Row>
        </Container>
    );
}
