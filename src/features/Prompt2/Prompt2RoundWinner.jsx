import React from 'react';
import { Card, Button } from 'react-bootstrap';

// Removed duplicate prop, ensured 'results' is included
export default function RoundWinnerScreen({ results, nextHostName, onNextRound, isHost }) {
  
  // Safety check: Don't crash if results are still loading
  if (!results || !results.winner) return <div>Loading results...</div>;

  return (
    <div className="d-flex justify-content-center align-items-center p-3">
      <Card className="shadow-lg border-0" style={{ maxWidth: '450px', width: '100%' }}>
        <Card.Header className="main-card-header">Round Winner</Card.Header>

        <Card.Body className="text-center">
          <h2 className="fw-bold text-success mb-1">{results.winner.name}</h2>
          <p className="fs-5 mb-0">{results.winner.currentAnswer.text}</p>
          <div className="mt-4 p-2 bg-light rounded">
            <p className="mb-0">
                Next Judge: <strong>{nextHostName}</strong>
            </p>
          </div>

          {isHost ? (
            <Button className="gt-btn-glossy w-100 fw-bold mt-3" variant="primary" size="lg" onClick={onNextRound}>
              Begin Next Round
            </Button>
          ) : (
            <p className="text-muted mt-3">Waiting for {nextHostName} to start the next round...</p>
          )}
        </Card.Body>
      </Card>
    </div>
  );
}