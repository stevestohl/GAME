import React, { useState, useEffect, useRef } from 'react';
import { Card, Row, Col, Button, Toast, ToastContainer } from 'react-bootstrap';
import { useNavigate, useLocation } from 'react-router-dom';
import HeroLogo from './HeroLogo.jsx';
import GameTile from './GameTile.jsx';
import ButtonBurglar from './ButtonBurglar.jsx';
import SneakyBurglar from './SneakyBurglar.jsx';
import { SITE_DOMAIN } from '../../siteConfig.js';

/**
 * One game "row": a light card with a description on one side and a square
 * button on the other. `flip` swaps the sides so rows alternate down the page.
 */
function GameRow({ title, players, description, flip, children }) {
    const info = (
        <Col xs={7} className="d-flex flex-column justify-content-center text-start">
            <div className="fw-bold mb-1">
                {title}
                {players && <span className="text-muted fw-normal small ms-2">{players}</span>}
            </div>
            <div className="small text-secondary lh-sm">{description}</div>
        </Col>
    );

    const action = (
        <Col xs={5} className="d-flex position-relative overflow-visible">
            {children}
        </Col>
    );

    return (
        <Col xs={12}>
            <Card className="bg-light border-0 shadow-sm">
                <Card.Body className="p-1">
                    <Row className="g-1 align-items-stretch">
                        {flip ? <>{action}{info}</> : <>{info}{action}</>}
                    </Row>
                </Card.Body>
            </Card>
        </Col>
    );
}

// The games, in the order they appear. `to` is the setup page each button opens.
const GAMES = [
    {
        id: 'couchcast',
        title: 'Cast Around Bottom',
        players: '3+ players',
        to: '/cast-around-bottom-decks',
        description: "A fill-in-the-blank party game for the big screen. A rotating judge picks a prompt and everyone secretly plays their best card from their phone. Cast one extra device to the TV as the main screen.",
    },
    {
        id: 'triviacast',
        title: 'Trivia Cast',
        players: '2+ players',
        to: '/triviacast-decks',
        description: 'Trivia night on the big screen. Questions show on the TV and everyone answers on their phone. Cast one extra device to the TV as the main screen.',
    },
    {
        id: 'trivia',
        title: 'Trivia',
        players: '2+ players',
        to: '/trivia-create',
        description: 'Put your knowledge to the test. Everyone answers the same questions on their own device, and the best scores rise to the top.',
    },
    {
        id: 'prompt2',
        title: 'Prompt 2',
        players: '3+ players',
        to: '/prompt2-create',
        description: 'All the fun of Cast Around Bottom, no TV required. A rotating judge picks a prompt, everyone plays their best card, and the whole game runs right on your phones.',
    },
    {
        id: 'tictactoe',
        title: 'Tic-Tac-Toe',
        players: '2 players',
        to: '/tictactoe-create',
        description: 'The timeless classic, head to head. Take turns on your own devices: first to get three in a row wins.',
    },
];

export default function Home() {
    const navigate = useNavigate();
    const location = useLocation();

    // 🍞 A message handed over from another page (e.g. "The host ended that game.")
    const [toastMsg, setToastMsg] = useState(location.state?.toastMessage || '');

    // Show the message once, then clear it so a refresh doesn't bring it back
    useEffect(() => {
        if (location.state?.toastMessage) {
            setToastMsg(location.state.toastMessage);
            window.history.replaceState({}, document.title);
        }
    }, [location]);

    // 🥷 The Button Burglar steals the "OR / Create New Room" pill
    const lootRef = useRef(null);
    const [isStolen, setIsStolen] = useState(false);

    // Global Scroll Unlock Safety Net
    useEffect(() => {
        document.body.style.overflow = 'unset';
        document.body.classList.remove('modal-open');
        document.body.style.paddingRight = '';
    }, []);

    const gameBtnClass = 'glass-btn w-100 p-0 overflow-hidden shadow-sm border-0 align-self-center';

    return (
        <div className="page-container">
            <ToastContainer
                style={{ position: 'fixed', top: '20px', left: '50%', transform: 'translateX(-50%)', zIndex: 99999 }}
            >
                <Toast show={!!toastMsg} onClose={() => setToastMsg('')} delay={4000} autohide bg="dark">
                    <Toast.Body className="fw-bold text-white text-center px-4 py-2">
                        👋 {toastMsg}
                    </Toast.Body>
                </Toast>
            </ToastContainer>

            <ButtonBurglar targetRef={lootRef} onSteal={() => setIsStolen(true)} />

            <Card className='main-card'>
                <Card.Header className="main-card-header">
                    {SITE_DOMAIN}
                </Card.Header>

                <Card.Body className='p-2'>
                    <div className="my-1 d-flex justify-content-center">
                        <SneakyBurglar><HeroLogo size={260} /></SneakyBurglar>
                    </div>

                    <Row className="g-2 mt-2">
                        {/* Join a room someone else started */}
                        <Col xs={12}>
                            <Button
                                variant='primary'
                                className="glass-btn w-100 p-0 overflow-hidden shadow-sm border-0"
                                onClick={() => navigate('/join')}
                                aria-label="Join a room"
                                style={{ '--shimmer-delay': '0s', aspectRatio: '24 / 5' }}
                            >
                                <GameTile game="join" wide />
                            </Button>
                        </Col>

                        <Col xs={12} className="d-flex align-items-center mb-1">
                            <hr className="flex-grow-1 my-0 opacity-25" />
                            <span ref={lootRef} className={`gt-loot mx-2 small fw-bold text-center ${isStolen ? 'stolen' : ''}`}>
                                OR <br />
                                Create New Room
                            </span>
                            <hr className="flex-grow-1 my-0 opacity-25" />
                        </Col>

                        {/* 🎮 The games, alternating sides down the page */}
                        <Col xs={12}>
                            <Row className="g-1">
                                {GAMES.map((game, i) => (
                                    <GameRow
                                        key={game.id}
                                        flip={i % 2 === 1}
                                        title={game.title}
                                        players={game.players}
                                        description={game.description}
                                    >
                                        <Button
                                            variant="primary"
                                            className={gameBtnClass}
                                            onClick={() => navigate(game.to)}
                                            aria-label={`Set up a ${game.title} game`}
                                            style={{ '--shimmer-delay': `${0.4 * (i + 1)}s`, aspectRatio: '1 / 1' }}
                                        >
                                            <GameTile game={game.id} />
                                        </Button>
                                    </GameRow>
                                ))}
                            </Row>
                        </Col>
                    </Row>
                </Card.Body>
            </Card>
        </div>
    );
}
