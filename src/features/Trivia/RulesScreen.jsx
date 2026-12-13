import React, { useEffect, useState } from 'react';
import { Card, Button } from 'react-bootstrap';
import { triviaSocket as socket } from '../../socket.js';
import RulesChalkboard from '../TriviaCast/RulesChalkboard.jsx';
import { readingMs } from '../../hooks/useNarratedSteps.js';
import '../../styles/rulesscreens.css';

// 🧽 Phones-only Trivia's rules: the chalkboard flips over to the next rule once there's been time to read it, round
// and round until the host starts the game. A tap on the board flips it straight away.
const FLIP_MS = 950;   // the board's swing (.tq-chalk-board in rulesscreens.css)

export default function RulesScreen({ roomCode, isHost, totalQuestions = 5 }) {
    const rules = [
        { icon: '📝', title: `${totalQuestions} ${totalQuestions === 1 ? 'Question' : 'Questions'}`, text: `The game has ${totalQuestions} ${totalQuestions === 1 ? 'question' : 'questions'}.` },
        { icon: '👀', title: 'Read Carefully', text: 'Read each question carefully and tap your answer.' },
        { icon: '⭐', title: '10 Points', text: 'Every correct answer earns 10 points.' },
        { icon: '📊', title: 'The Scores', text: 'The scores appear as soon as everyone has answered.' },
    ];
    const [turn, setTurn] = useState(0);   // keeps counting, so the board keeps swinging the same way
    const index = turn % rules.length;

    useEffect(() => {
        const timer = setTimeout(() => setTurn((t) => t + 1), FLIP_MS + readingMs(rules[index].text) + 1200);
        return () => clearTimeout(timer);
    }, [turn]);

    const handleNext = () => {
        console.log(`Sending nextRound event for room:${roomCode }`)
        socket.emit('nextRound', { roomCode });
    };

    return (

    <div className="d-flex justify-content-center align-items-center p-1" style={{ minHeight: "80vh" }}>
        <Card className="text-center shadow-lg border-0" style={{ maxWidth: "450px", width: "100%" }}>
            <Card.Header as="h5" className="main-card-header">
                TRIVIA-TEMPLE
            </Card.Header>
                <Card.Body className="text-center">
                    <Card.Title className="fs-3 fw-bold mb-3 text-primary">Game Rules</Card.Title>

                    <div className="d-flex mb-4" style={{ height: 'min(62vw, 280px)' }}>
                        <RulesChalkboard rules={rules} index={turn} onTap={() => setTurn((t) => t + 1)} />
                    </div>

                    {isHost ? (
                        <Button variant="primary" className="w-100 fw-bold py-2 shadow-sm" onClick={handleNext}>
                            Begin Round 1
                        </Button>
                    ) : (
                        <div className="text-muted small py-2 border border-dashed rounded bg-light">
                            Waiting for the host to launch the first question...
                        </div>
                    )}
                </Card.Body>
            </Card>
        </div>
    );
}
