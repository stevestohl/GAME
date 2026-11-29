import React, { useState, useEffect } from 'react';
import { serverNow } from '../../serverClock.js';
import { Container, Card, Button, Spinner } from 'react-bootstrap';
import { couchCastSocket as socket } from '../../socket';
import { ClockIcon } from '../Menu/LineIcons.jsx';

export default function CouchCastJudging({ roomCode, isJudge, currentPrompt, endTime, submissions =[], expansion }) {
    // The answer the Judge tapped (one tap crowns it, so this also locks the screen)
    const [selectedWinnerId, setSelectedWinnerId] = useState(null);

    // Countdown to the server's deadline (after it, a random answer wins)
    const [timeLeft, setTimeLeft] = useState(null);

    useEffect(() => {
        if (!endTime) return;
        const updateTime = () => {
            const remaining = Math.floor((endTime - serverNow()) / 1000);
            setTimeLeft(remaining > 0 ? remaining : 0);
        };
        updateTime();
        const timer = setInterval(updateTime, 1000);
        return () => clearInterval(timer);
    }, [endTime]);

    // One tap picks the winner straight away (no separate "crown" button)
    const handlePickWinner = (playerId) => {
        if (selectedWinnerId) return; // Prevent double-taps
        setSelectedWinnerId(playerId);
        console.log(`[CouchCast] Judge picked winner ${playerId} for room ${roomCode}`);
        socket.emit('pick_winner', { roomCode, winningPlayerId: playerId });
    };

    // ==========================================
    // 1. THE PLAYER'S VIEW (Waiting for Judge)
    // ==========================================
    if (!isJudge) {
        return (
            <Container className="mt-5 d-flex justify-content-center">
                <Card className="shadow-sm w-100 border-0" style={{ maxWidth: '420px' }}>
                    <Card.Header className="main-card-header">Moment of Truth</Card.Header>
                    <Card.Body className="text-center p-5">
                        <Spinner animation="border" variant="info" className="mb-4" style={{ width: '3rem', height: '3rem' }} />
                        <Card.Text className="text-muted fs-6">
                            The Judge is currently reviewing the submissions. Look up at the TV and cross your fingers!
                        </Card.Text>
                    </Card.Body>
                </Card>
            </Container>
        );
    }

    // ==========================================
    // 2. THE JUDGE'S VIEW (Picking the Winner)
    // ==========================================
    return (
        <Container className="mt-4 d-flex justify-content-center pb-5">
            <Card className="shadow-sm w-100 border-0" style={{ maxWidth: '420px' }}>
                <Card.Header className="main-card-header gt-header-prompt">
                    <div className="gt-header-kicker">You Are The Judge</div>
                    <div>{currentPrompt?.text || currentPrompt}</div>
                </Card.Header>
                
                <Card.Body>
                    <p className="text-center text-muted fw-bold mb-3">
                        Read the answers on the TV, then tap your favorite to crown it!
                    </p>

                    {timeLeft !== null && submissions.length > 0 && (
                        <div className="text-center mb-3">
                            <h4 className={`fw-bold mb-1 ${timeLeft <= 10 ? 'text-danger' : 'text-info'}`}><span className="gt-timer"><ClockIcon />{timeLeft}s</span></h4>
                            <div className="small text-muted">No pick in time? A random answer wins.</div>
                        </div>
                    )}
                    
                    <div className="d-flex flex-column gap-2">
                        {submissions.length === 0 ? (
                            <div className="text-center text-danger fw-bold my-4">
                                No one submitted an answer! 
                            </div>
                        ) : (
                            submissions.map((sub, index) => (
                                <Button
                                    key={index}
                                    variant={selectedWinnerId === sub.playerId ? 'warning' : 'outline-dark'}
                                    className="text-start p-3 fw-semibold text-wrap shadow-sm cc-tap-option"
                                    onClick={() => handlePickWinner(sub.playerId)}
                                    disabled={!!selectedWinnerId && selectedWinnerId !== sub.playerId}
                                >
                                    {sub.answer}
                                </Button>
                            ))
                        )}
                    </div>
                </Card.Body>
            </Card>
        </Container>
    );
}