import React, { useRef, useState } from 'react';
import { Card, Row, Col } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import ButtonBurglar from '../Menu/ButtonBurglar.jsx';

/**
 * 🍸 Bar Training: a drink quiz, a drink list and flashcards (moved here from Game Temple).
 * The drinks are in barDrinks.js, so nothing here needs the game server.
 */

const PAGES = [
    { to: '/bar-quiz', label: 'Drink Quiz', icon: '🍹🍹' },
    { to: '/bar-list', label: 'Drink List', icon: '📃📃' },
    { to: '/bar-flashcards', label: 'Flashcards', icon: '🎴🎴' },
];

function MartiniArt() {
    return (
        <svg viewBox="0 0 120 130" className="bar-martini" aria-hidden="true">
            <path d="M14 18 H106 L60 70 Z" className="bar-martini-glass" />
            <path d="M28 34 H92 L60 70 Z" className="bar-martini-drink" />
            <path d="M60 70 V112 M36 114 H84" className="bar-martini-line" />
            <path d="M80 8 L50 52" className="bar-martini-pick" />
            <circle cx="64" cy="32" r="8" className="bar-martini-olive" />
            <circle cx="62" cy="31" r="2.5" className="bar-martini-pit" />
        </svg>
    );
}

export default function BarHome() {
    const lootRef = useRef(null);
    const [isStolen, setIsStolen] = useState(false);

    return (
        <div className="page-container">
            <Card className="main-card">
                <Card.Header className="main-card-header">BAR TRAINING</Card.Header>
                <Card.Body className="p-2">
                    <MartiniArt />
                    <Row className="g-2 mt-1">
                        {PAGES.map(({ to, label, icon }) => (
                            <Col xs={6} key={to}>
                                <Link to={to} className="bar-tile">{label}<span>{icon}</span></Link>
                            </Col>
                        ))}
                        <Col xs={6}>
                            {isStolen
                                ? <div className="bar-tile is-stolen">Stolen!<span>💨</span></div>
                                : <div className="bar-tile is-dud" ref={lootRef}>Button<span>🔘🔘</span></div>}
                        </Col>
                    </Row>
                </Card.Body>
            </Card>
            <ButtonBurglar targetRef={lootRef} onSteal={() => setIsStolen(true)} />
        </div>
    );
}
