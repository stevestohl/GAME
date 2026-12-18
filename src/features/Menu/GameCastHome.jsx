import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Button, Toast, ToastContainer } from 'react-bootstrap';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import CouchCastTile from '../CouchCast/CouchCastTile.jsx';
import joinImg from '../../assets/logos/Join_Room_Button.jpeg';
import TriviaCastTile from '../TriviaCast/TriviaCastTile.jsx';
import { ListCastTile } from '../Lists/ListTiles.jsx';
import MixupTile from '../Mixup/MixupTile.jsx';
import TownTile from '../Town/TownTile.jsx';
import SpadesTile from '../Spades/SpadesTile.jsx';
import WordWeaveTile from '../WordWeave/WordWeaveTile.jsx';
import DiceCastTile from '../DiceCast/DiceCastTile.jsx';
import HotMicTile from '../HotMic/HotMicTile.jsx';
import FakeOutTile from '../FakeOut/FakeOutTile.jsx';
import NewsQuizTile from '../NewsQuiz/NewsQuizTile.jsx';
import { GAME_NAME as NEWS_QUIZ_NAME } from '../../../shared/newsQuiz.js';
import TicTacToeTile from '../TicTacToe/TicTacToeTile.jsx';
import GameRow from './GameRow.jsx';
import VoiceSwitch from './VoiceSwitch.jsx';
import CastPartyScene from './CastPartyScene.jsx';
import LobsterChase from './LobsterChase.jsx';
import { useGameVisibility } from '../../gameVisibility.js';
import HowToSetUp from './HowToSetUp.jsx';
import burglarEmpty from '../../assets/logos/Burglar_Alone.png';
import burglarWithButton from '../../assets/logos/Burglar_with_Button.png';

// 🎮 Every game on the menu, in order. `phones`: the id of its phone-only version (started from its setup screen).
const GAME_ROWS = [
    {
        id: 'couchcast', phones: 'prompt2', title: 'Couch Cast', players: '3+ players', to: '/couchcast-decks', label: 'Set up a Couch Cast game',
        description: 'A party card game. A rotating judge reads a prompt and everyone secretly plays their best card from their phone.',
        tile: <CouchCastTile />,
    },
    {
        id: 'triviacast', phones: 'trivia', title: 'Trivia Cast', players: '2+ players', to: '/triviacast-decks', label: 'Set up a Trivia Cast game',
        description: 'Trivia night on the big screen. Questions show on the TV and everyone answers on their phone.',
        tile: <TriviaCastTile />,
    },
    {
        id: 'mixup', title: '3 Ring Circus', players: '3+ players', to: '/mixup-setup', label: 'Set up a 3 Ring Circus game',
        description: 'Three games under one big tent: caption a meme and vote for the funniest, draw something for everyone to guess, then a round of trivia.',
        tile: <MixupTile />,
    },
    {
        id: 'town', title: 'Temple Town', players: '3–8 players', to: '/town-setup', label: 'Set up a Temple Town game',
        description: 'Bid on lots in secret, build Shops and Towers, then pick where to go out each night. Visitors pay rent to the owners.',
        tile: <TownTile />,
    },
    {
        id: 'listcast', phones: 'listopia', title: 'List Cast', players: '3+ players', to: '/listcast-setup', label: 'Set up a List Cast game',
        description: 'Write a list on your phone and try not to match anyone. Matching answers get crossed out on the TV, then everyone votes on the rest.',
        tile: <ListCastTile />,
    },
    {
        id: 'spades', title: 'Spades', players: '1–4 players', to: '/spades-setup', label: 'Set up a Spades game',
        description: 'The classic card game, two teams of two. Bid your tricks, then make them. Bots fill any empty seats.',
        tile: <SpadesTile />,
    },
    {
        id: 'wordweave', phones: 'wordweavephones', title: 'Word Weave', players: '2+ players', to: '/wordweave-setup', label: 'Set up a Word Weave game',
        description: 'Race the clock to find words in a grid of letters. Any word someone else also found gets crossed out, so go long!',
        tile: <WordWeaveTile />,
    },
    {
        id: 'dicecast', phones: 'dicecastphones', title: 'Dice Cast', players: '1–8 players', to: '/dicecast-setup', label: 'Set up a Dice Cast game',
        description: 'Roll five dice up to three times, keep the ones you like, and fill a box on your card each turn. Five alike is a Full Cast!',
        tile: <DiceCastTile />,
    },
    {
        id: 'hotmic', phones: 'hotmicphones', title: 'Hot Mic', players: '4+ players', to: '/hotmic-setup', label: 'Set up a Hot Mic game',
        description: 'Two teams pass the mic. Get your team to say the phrase on your phone, then pass it on before it goes live!',
        tile: <HotMicTile />,
    },
    {
        id: 'fakeout', phones: 'fakeoutphones', title: 'Fake Out', players: '3+ players', to: '/fakeout-setup', label: 'Set up a Fake Out game',
        description: 'A strange but true question. Everyone writes a fake answer, then tries to spot the real one. Fool your friends to score!',
        tile: <FakeOutTile />,
    },
    {
        // 📰 Its tile is black, where the others are blue
        id: 'newsquiz', title: NEWS_QUIZ_NAME, players: '2–10 players', to: '/newsquiz-setup', label: `Set up a ${NEWS_QUIZ_NAME} game`,
        description: "The week's headlines in a quiz, hosted by a full moon in a suit. Spot the real answers and fool your friends. New questions every other week.",
        tile: <NewsQuizTile />,
    },
    {
        id: 'tictactoe', phonesOnly: true, title: 'Tic-Tac-Toe', players: '2 players', to: '/tictactoe-create', label: 'Start a Tic-Tac-Toe game',
        description: 'The timeless classic, head to head. Take turns on your own phones: first to get three in a row wins.',
        tile: <TicTacToeTile />,
    },
];

/**
 * 📺 Game-Cast: the landing page, and the one list of games. Most put a shared screen on the TV (a party scene
 * at the top, the "how to cast" steps a tap away); Couch Cast, Trivia Cast, List Cast, Word Weave, Dice Cast, Hot Mic
 * and Fake Out also play on just phones (picked on their setup screen), and Tic-Tac-Toe is phones only.
 */
// 🥷 then 🦞: the burglar runs 2s after the page opens and is gone 3s later; 5s after that, the lobster chases the salad
const BURGLAR_START_MS = 2000;
const BURGLAR_RUN_MS = 3000;
const LOBSTER_START_MS = BURGLAR_START_MS + BURGLAR_RUN_MS + 5000;

export default function GameCastHome() {
    const navigate = useNavigate();
    const location = useLocation();
    const { canSeeGame, isGameHidden } = useGameVisibility();
    const [showSetup, setShowSetup] = useState(false);

    // 🍞 "That game has ended" and friends land here
    const [toastMsg, setToastMsg] = useState(location.state?.toastMessage || '');
    useEffect(() => {
        if (location.state?.toastMessage) {
            setToastMsg(location.state.toastMessage);
            window.history.replaceState({}, document.title);
        }
    }, [location]);

    // 🥷 The button burglar sneaks in and steals the divider (his run is 3s, .burglar-divider in cards.css)
    const [burglarActive, setBurglarActive] = useState(false);
    const [isStolen, setIsStolen] = useState(false);
    useEffect(() => {
        let stealTimer;
        const initialTimer = setTimeout(() => {
            setBurglarActive(true);
            stealTimer = setTimeout(() => setIsStolen(true), 1200);
        }, BURGLAR_START_MS);
        return () => {
            clearTimeout(initialTimer);
            clearTimeout(stealTimer);
        };
    }, []);

    // Global Scroll Unlock Safety Net
    useEffect(() => {
        document.body.style.overflow = 'unset';
        document.body.classList.remove('modal-open');
        document.body.style.paddingRight = '';
    }, []);

    // 🎮 The games this person can see. A game that also comes on just phones shows if either version is open,
    // and only reads "Hidden" when both are hidden from the public.
    const shownToPublic = (id) => canSeeGame(id) && !isGameHidden(id);
    const rows = GAME_ROWS
        .filter((row) => canSeeGame(row.id) || (row.phones && canSeeGame(row.phones)))
        .map((row) => ({
            ...row,
            hidden: !shownToPublic(row.id) && !(row.phones && shownToPublic(row.phones)),
            note: row.phonesOnly ? '📱 Just phones, no TV' : row.phones && canSeeGame(row.phones) ? '📱 No TV? Plays on just phones too' : null,
        }));

    const imgBtnClass = 'glass-btn w-100 h-100 p-0 overflow-hidden shadow-sm border-0';
    const gameImgBtnClass = 'glass-btn w-100 p-0 overflow-hidden shadow-sm border-0 align-self-center';
    const squareStyle = { aspectRatio: '1 / 1' };
    const imgStyle = { objectFit: 'cover', display: 'block' };

    return (
        <div className="page-container">
            <ToastContainer style={{ position: 'fixed', top: '20px', left: '50%', transform: 'translateX(-50%)', zIndex: 99999 }}>
                <Toast show={!!toastMsg} onClose={() => setToastMsg('')} delay={4000} autohide bg="dark">
                    <Toast.Body className="fw-bold text-white text-center px-4 py-2">👋 {toastMsg}</Toast.Body>
                </Toast>
            </ToastContainer>

            <LobsterChase delay={LOBSTER_START_MS} />

            <Card className="main-card">
                <Card.Header className="main-card-header">GAME-TEMPLE.ORG</Card.Header>

                <Card.Body className="p-2">
                    <h1 className="gt-home-slogan">Party games for the whole couch</h1>
                    <CastPartyScene />
                    <HowToSetUp show={showSetup} onClose={() => setShowSetup(false)} />

                    <Row className="g-2 mt-2">
                        <Col xs={12}>
                            {/* Join Room, with the square Setup info button beside it (opens How to set up) */}
                            <div className="gt-join-row">
                                <Button
                                    variant="primary"
                                    className={imgBtnClass}
                                    onClick={() => navigate('/join')}
                                    aria-label="Join a room"
                                    style={{ '--shimmer-delay': '0s' }}
                                >
                                    <img src={joinImg} alt="Join a Room" className="w-100 h-100" style={imgStyle} />
                                </Button>
                                <Button
                                    variant="primary"
                                    className="glass-btn gt-info-btn shadow-sm border-0"
                                    onClick={() => setShowSetup(true)}
                                    aria-label="Setup info: how to set up a game"
                                    style={{ '--shimmer-delay': '0.6s' }}
                                >
                                    <svg viewBox="0 0 24 24" className="gt-info-icon" aria-hidden="true">
                                        <circle cx="12" cy="12" r="9.5" />
                                        <path d="M12 11 V17" />
                                        <circle cx="12" cy="7.4" r="1.3" className="gt-info-dot" />
                                    </svg>
                                    <span>Setup info</span>
                                </Button>
                            </div>
                        </Col>

                        {/* OR / Cast a New Game — 🥷 the burglar steals the tile behind this text */}
                        <Col xs={12} className="d-flex align-items-center mb-1 position-relative">
                            <hr className="flex-grow-1 my-0 opacity-25" />
                            <span className={`gt-loot mx-2 small fw-bold text-center ${isStolen ? 'stolen' : ''}`}>
                                OR <br />
                                Start a New Game
                            </span>
                            <hr className="flex-grow-1 my-0 opacity-25" />

                            <div className={`burglar-divider ${burglarActive ? 'active' : ''}`}>
                                <img
                                    src={isStolen ? burglarWithButton : burglarEmpty}
                                    alt=""
                                    aria-hidden="true"
                                    style={{ width: '60px', height: 'auto', mixBlendMode: 'multiply' }}
                                />
                            </div>
                        </Col>

                        <Col xs={12}>
                            <Row className="g-1">
                                {rows.map((row, i) => (
                                    <GameRow
                                        key={row.id}
                                        flip={i % 2 === 1}
                                        hidden={row.hidden}
                                        title={row.title}
                                        players={row.players}
                                        description={row.description}
                                        note={row.note}
                                    >
                                        <Button
                                            variant="primary"
                                            className={gameImgBtnClass}
                                            onClick={() => navigate(row.to)}
                                            aria-label={row.label}
                                            style={{ '--shimmer-delay': `${0.4 * (i + 1)}s`, ...squareStyle }}
                                        >
                                            {row.tile}
                                        </Button>
                                    </GameRow>
                                ))}
                            </Row>
                        </Col>

                        <Col xs={12}><VoiceSwitch /></Col>

                        <Col xs={12} className="text-center mt-2 mb-1">
                            {[['/support', 'Support'], ['/rules', 'Rules'], ['/privacy', 'Privacy'], ['/credits', 'Credits']].map(([to, label], i) => (
                                <React.Fragment key={to}>
                                    {i > 0 && <span className="small text-muted mx-2">·</span>}
                                    <Link to={to} className="small gt-privacy-link">{label}</Link>
                                </React.Fragment>
                            ))}
                        </Col>
                    </Row>
                </Card.Body>
            </Card>
        </div>
    );
}
