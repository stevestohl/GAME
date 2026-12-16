import React, { useState } from 'react';
import { Card, Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { DRINKS } from './barDrinks.js';
import { Recipe } from './DrinkQuiz.jsx';

/** 🎴 Flashcards: the drink's name on the front, its recipe on the back */
export default function BarFlashcards() {
    const [index, setIndex] = useState(0);
    const [isFlipped, setIsFlipped] = useState(false);
    const drink = DRINKS[index];

    const go = (step) => {
        setIndex((index + step + DRINKS.length) % DRINKS.length);
        setIsFlipped(false);
    };

    return (
        <div className="page-container">
            <Card className="main-card">
                <Card.Header className="main-card-header">FLASHCARDS</Card.Header>
                <Card.Body className="p-2">
                    <button type="button" className={`bar-flash ${isFlipped ? 'is-flipped' : ''}`} onClick={() => setIsFlipped(!isFlipped)}>
                        <strong>{drink.name}</strong>
                        {isFlipped ? <Recipe drink={drink} /> : <small>Tap to see the recipe</small>}
                    </button>
                    <div className="d-flex align-items-center justify-content-between gap-2 mt-2">
                        <Button variant="dark" onClick={() => go(-1)} aria-label="Last card">◀</Button>
                        <span className="fw-bold">{index + 1} of {DRINKS.length}</span>
                        <Button variant="dark" onClick={() => go(1)} aria-label="Next card">▶</Button>
                    </div>
                    <Link to="/bar" className="bar-back">← Bar Training</Link>
                </Card.Body>
            </Card>
        </div>
    );
}
