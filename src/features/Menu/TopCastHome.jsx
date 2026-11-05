import { useGameVisibility } from '../../gameVisibility.js';
import React, { useState, useEffect, useRef } from 'react';
import { Card, Row, Col, Button, Modal, Toast, ToastContainer } from 'react-bootstrap';
import { useNavigate, useLocation } from 'react-router-dom';
import GameTile from './GameTile.jsx';
import GameRow from './GameRow.jsx';
import ButtonBurglar from './ButtonBurglar.jsx';
import CakeTasteScene from './CakeTasteScene.jsx';

// 📺 Step icons: white line drawings, same style as the game tiles
const STEP_ICONS = {
    // A spare device beaming to a TV
    mirror: (
        <>
            <rect x="34" y="14" width="56" height="40" rx="5" />
            <path d="M62 54 V62 M50 62 H74" />
            <rect x="8" y="38" width="20" height="34" rx="4" />
            <path d="M15 66 H21" />
            <path d="M32 44 a10 10 0 0 1 8 -6" className="gt-wave w1" />
            <path d="M32 34 a20 20 0 0 1 14 -10" className="gt-wave w2" />
        </>
    ),
    // Game tiles, one picked
    choose: (
        <>
            <rect x="10" y="20" width="22" height="22" rx="5" className="gt-tile t1" />
            <rect x="38" y="20" width="22" height="22" rx="5" className="gt-tile t2" />
            <rect x="66" y="20" width="22" height="22" rx="5" className="gt-tile t3" />
            <path d="M44 50 L49 64 L52 57 L59 60 Z" className="gt-pointer" />
        </>
    ),
    // A TV with cast waves: the game is on, friends join
    cast: (
        <>
            <g className="gt-cast-tv">
                <rect x="14" y="10" width="70" height="48" rx="6" />
                <path d="M49 58 V66 M37 66 H61" />
            </g>
            <circle cx="24" cy="49" r="2.5" className="gt-cast-dot" />
            <path d="M24 40 a9 9 0 0 1 9 9" className="gt-wave w1" />
            <path d="M24 31 a18 18 0 0 1 18 18" className="gt-wave w2" />
            <path d="M24 22 a27 27 0 0 1 27 27" className="gt-wave w3" />
        </>
    ),
};

const STEPS = [
    {
        icon: 'mirror',
        title: 'Mirror your TV',
        text: 'Grab an extra phone, tablet or laptop and screen-mirror it to your TV (AirPlay, Chromecast, Smart View or an HDMI cable). That device becomes the game screen.',
    },
    {
        icon: 'choose',
        title: 'Choose a game',
        text: 'On that same device, pick one of the games below.',
    },
    {
        icon: 'cast',
        title: 'Start & invite friends',
        text: 'Start the game, then everyone scans the QR code on the TV (or taps Join Room and types the code) to play from their own phone.',
    },
];

function HowToSetUp({ show, onClose }) {
    return (
        <Modal show={show} onHide={onClose} centered>
            <Modal.Header closeButton>
                <Modal.Title className="fw-bold fs-5">How to set up</Modal.Title>
            </Modal.Header>
            <Modal.Body className="gt-cast-steps p-2">
                <ol className="gt-cast-steps-list">
                    {STEPS.map((step, i) => (
                        <li key={step.icon} className="gt-cast-step">
                            <span className="gt-cast-step-icon" aria-hidden="true">
                                <svg viewBox="0 0 98 80">{STEP_ICONS[step.icon]}</svg>
                                <span className="gt-cast-step-num">{i + 1}</span>
                            </span>
                            <span className="text-start">
                                <span className="d-block fw-bold text-dark">Step {i + 1}: {step.title}</span>
                                <span className="d-block small text-secondary lh-sm">{step.text}</span>
                            </span>
                        </li>
                    ))}
                </ol>
            </Modal.Body>
        </Modal>
    );
}

// The games that put a shared screen on the TV. `to` is the setup page each button opens.
export const CAST_GAMES = [
    {
        id: 'couchcast',
        title: 'Cast Around Bottom',
        players: '3+ players',
        to: '/cast-around-bottom-decks',
        description: 'A fill-in-the-blank party game for the big screen. A rotating judge picks a prompt and everyone secretly plays their best card from their phone.',
    },
    {
        id: 'triviacast',
        title: 'Questioning Cast',
        players: '2+ players',
        to: '/questioning-cast-decks',
        description: 'Trivia night on the big screen. Questions show on the TV and everyone answers on their phone.',
    },
    {
        id: 'listcast',
        title: 'The Gay Agenda Cast',
        players: '3+ players',
        to: '/gay-agenda-cast-setup',
        description: 'Checked, Crossed Off, & Retold. Everyone writes their list on their phone; some rounds you want to match, some rounds you don\'t. The TV shows what gets checked and crossed off.',
    },
    {
        id: 'reflipped',
        title: 'Cast Around Bottom Re-Flipped',
        players: '3+ players',
        to: '/reflipped-decks',
        description: 'Cast Around Bottom, flipped. Still in testing: your hand always has cards that fit the prompt, every card rewords itself to read right in the blank, and you can press and hold a card for a filthier version.',
    },
    {
        id: 'throuple',
        title: 'Throuple Trouble',
        players: '3+ players',
        to: '/throuple-setup',
        description: 'Three games, one messy relationship: caption a meme and vote for the funniest, draw and guess Pictionary-style, then a trivia showdown.',
    },
];

/**
 * 📺 Top Cast: the landing page. The games that put a shared screen on the TV,
 * with a cake scene at the top and the "how to cast" steps a tap away. Phone-only games live on the home page.
 */
export default function TopCastHome() {
    const { canSeeGame, isGameHidden } = useGameVisibility();
    const navigate = useNavigate();
    const location = useLocation();
    const [showSetup, setShowSetup] = useState(false);

    // 🍞 "That game has ended" and friends land here
    const [toastMsg, setToastMsg] = useState(location.state?.toastMessage || '');
    useEffect(() => {
        if (location.state?.toastMessage) {
            setToastMsg(location.state.toastMessage);
            window.history.replaceState({}, document.title);
        }
    }, [location]);

    // 🥷 The Button Burglar steals the "OR / Cast a New Game" pill (same as the home page)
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
            <ToastContainer style={{ position: 'fixed', top: '20px', left: '50%', transform: 'translateX(-50%)', zIndex: 99999 }}>
                <Toast show={!!toastMsg} onClose={() => setToastMsg('')} delay={4000} autohide bg="dark">
                    <Toast.Body className="fw-bold text-white text-center px-4 py-2">👋 {toastMsg}</Toast.Body>
                </Toast>
            </ToastContainer>

            <ButtonBurglar targetRef={lootRef} onSteal={() => setIsStolen(true)} />

            <Card className="main-card">
                <Card.Header className="main-card-header">TOP CAST</Card.Header>

                <Card.Body className="p-2">
                    <CakeTasteScene />
                    <div className="text-center mt-1">
                        <Button variant="link" size="sm" className="fw-bold" onClick={() => setShowSetup(true)}>
                            How to set up
                        </Button>
                    </div>
                    <HowToSetUp show={showSetup} onClose={() => setShowSetup(false)} />

                    <Row className="g-2 mt-2">
                        {/* Join a room someone else started */}
                        <Col xs={12}>
                            <Button
                                variant="primary"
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
                                Cast a New Game
                            </span>
                            <hr className="flex-grow-1 my-0 opacity-25" />
                        </Col>

                        {/* 📺 The TV games, alternating sides down the page */}
                        <Col xs={12}>
                            <Row className="g-1">
                                {CAST_GAMES.filter((game) => canSeeGame(game.id)).map((game, i) => (
                                    <GameRow
                                        key={game.id}
                                        flip={i % 2 === 1}
                                        title={game.title}
                                        hidden={isGameHidden(game.id)}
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

                        <Col xs={12} className="text-center mt-2 mb-1">
                            <span className="small text-muted">No TV? </span>
                            <Button variant="link" size="sm" className="p-0 fw-bold align-baseline" onClick={() => navigate('/home')}>
                                Play phone-only games →
                            </Button>
                        </Col>
                    </Row>
                </Card.Body>
            </Card>
        </div>
    );
}
