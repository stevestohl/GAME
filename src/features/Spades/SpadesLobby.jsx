import React, { useState } from 'react';
import { Card, Button, Spinner, Badge } from 'react-bootstrap';

export default function SpadesLobby({ roomCode = 'SPADES', playerName = 'Guest' }) {
    const [copied, setCopied] = useState(false);

    const handleCopyLink = () => {
        const joinUrl = `${window.location.origin}/join?roomCode=${roomCode}`;
        navigator.clipboard.writeText(joinUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="page-container">
            <Card className="main-card">
                <Card.Header className="main-card-header">
                    Spades Lobby
                </Card.Header>
                <Card.Body className="p-4 text-center">
                    <div className="mb-4">
                        <Badge bg="primary-subtle" className="text-primary border border-primary-subtle px-3 py-2 rounded-pill fs-6 fw-normal">
                            Room: {roomCode}
                        </Badge>
                    </div>
                    <div className="mb-4">
                        <p className="text-muted">Waiting for players to join...</p>
                    </div>
                    <div className="d-flex flex-column align-items-center gap-3">
                        <Button variant="outline-primary" onClick={handleCopyLink}>
                            {copied ? 'Link Copied!' : 'Copy Join Link'}
                        </Button>
                        <div className="mt-3">
                            <p className="small">Share this link with your friends to join the game!</p>
                        </div>
                    </div>
                </Card.Body>
            </Card>
        </div>
    );
}
