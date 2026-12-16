import React, { useState } from 'react';
import { Button, Card, Modal } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { DRINKS } from './barDrinks.js';

const TOTAL_ROUNDS = 10;
const CHOICES = 6;

const shuffle = (list) => {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
};

// A game: ten different drinks, each with five others to choose from
const newGame = () => shuffle(DRINKS).slice(0, TOTAL_ROUNDS).map((drink) => ({
    drink,
    choices: shuffle([drink, ...shuffle(DRINKS.filter((d) => d !== drink)).slice(0, CHOICES - 1)]),
}));

export function Recipe({ drink }) {
    return (
        <ul className="bar-recipe">
            {drink.recipe.map((part) => <li key={part}>{part}</li>)}
            {drink.garnish && <li>Garnish: {drink.garnish}</li>}
            {drink.mix && <li>Mix: {drink.mix}</li>}
        </ul>
    );
}

/** 🍹 Drink Quiz: read the recipe, pick the drink. Ten rounds. */
export default function DrinkQuiz() {
    const [rounds, setRounds] = useState(newGame);
    const [results, setResults] = useState([]);       // true or false for each round played
    const [isAnswered, setIsAnswered] = useState(false);
    const [isOver, setIsOver] = useState(false);

    const index = isAnswered ? results.length - 1 : Math.min(results.length, TOTAL_ROUNDS - 1);
    const { drink, choices } = rounds[index];
    const score = results.filter(Boolean).length;
    const wasRight = results[index];

    const guess = (choice) => {
        if (isAnswered || isOver) return;
        setResults([...results, choice === drink]);
        setIsAnswered(true);
    };
    const next = () => {
        setIsAnswered(false);
        if (results.length >= TOTAL_ROUNDS) setIsOver(true);
    };
    const restart = () => {
        setRounds(newGame());
        setResults([]);
        setIsOver(false);
    };

    const squares = (
        <div className="bar-squares">
            {rounds.map((round, i) => (
                <span key={round.drink.name} className={results[i] === undefined ? '' : results[i] ? 'is-right' : 'is-wrong'}>{i + 1}</span>
            ))}
        </div>
    );

    return (
        <div className="page-container">
            <Card className="main-card">
                <Card.Header className="main-card-header">DRINK QUIZ</Card.Header>
                <Card.Body className="p-2">
                    <div className="fw-bold">Round {index + 1} of {TOTAL_ROUNDS} · Score {score}</div>
                    {squares}
                    <p className="fw-bold mb-1">Which drink is this?</p>
                    <div className="bar-recipe-box"><Recipe drink={{ ...drink, garnish: null, mix: null }} /></div>
                    <div className="bar-choices">
                        {choices.map((choice) => (
                            <button type="button" key={choice.name} className="bar-choice" onClick={() => guess(choice)}>{choice.name}</button>
                        ))}
                    </div>
                    <Link to="/bar" className="bar-back">← Bar Training</Link>
                </Card.Body>
            </Card>

            <Modal show={isAnswered} backdrop="static" keyboard={false} centered>
                <Modal.Header className={`text-white ${wasRight ? 'bg-success' : 'bg-danger'}`}>
                    <Modal.Title className="fw-bold fs-5">{wasRight ? '🎉 Correct!' : '❌ Not quite'}</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <p className="mb-1">{wasRight ? 'You nailed it:' : 'It was:'}</p>
                    <h4 className="fw-bold">{drink.name}</h4>
                    <Recipe drink={drink} />
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="dark" className="w-100 fw-bold" onClick={next}>
                        {results.length < TOTAL_ROUNDS ? 'Next round' : 'See my score'}
                    </Button>
                </Modal.Footer>
            </Modal>

            <Modal show={isOver} backdrop="static" keyboard={false} centered>
                <Modal.Header><Modal.Title className="fw-bold fs-5">🏆 All done!</Modal.Title></Modal.Header>
                <Modal.Body className="text-center">
                    <p className="fs-5 mb-2">You got <strong>{score}</strong> out of {TOTAL_ROUNDS}</p>
                    {squares}
                </Modal.Body>
                <Modal.Footer className="flex-nowrap">
                    <Link to="/bar" className="btn btn-outline-dark w-50 fw-bold">Bar Training</Link>
                    <Button variant="dark" className="w-50 fw-bold" onClick={restart}>Play again</Button>
                </Modal.Footer>
            </Modal>
        </div>
    );
}
