import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Button, Modal, Toast, ToastContainer } from 'react-bootstrap';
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
import TicTacToeTile from '../TicTacToe/TicTacToeTile.jsx';
import GameRow from './GameRow.jsx';
import VoiceSwitch from './VoiceSwitch.jsx';
import CastPartyScene from './CastPartyScene.jsx';
import { useGameVisibility } from '../../gameVisibility.js';
import { isInApp } from '../../inApp.js';
import burglarEmpty from '../../assets/logos/Burglar_Alone.png';
import burglarWithButton from '../../assets/logos/Burglar_with_Button.png';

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
    // Three game tiles, one picked
    choose: (
        <>
            <rect x="10" y="20" width="22" height="22" rx="5" className="gt-tile t1" />
            <rect x="38" y="20" width="22" height="22" rx="5" className="gt-tile t2" />
            <rect x="66" y="20" width="22" height="22" rx="5" className="gt-tile t3" />
            <path d="M44 50 L49 64 L52 57 L59 60 Z" className="gt-pointer" />
        </>
    ),
    // A phone with the app coming down onto it
    getApp: (
        <>
            <rect x="34" y="6" width="30" height="62" rx="6" />
            <path d="M44 61 H54" />
            <path d="M49 18 V42 M40 34 L49 43 L58 34" className="gt-download" />
        </>
    ),
    // A laptop plugged into a TV
    laptop: (
        <>
            <rect x="8" y="26" width="40" height="28" rx="4" />
            <path d="M2 60 H54" />
            <rect x="62" y="12" width="32" height="22" rx="3" />
            <path d="M78 34 V40" />
            <path d="M48 46 C 60 46, 62 40, 72 40 H78" className="gt-cable" />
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

// The last step is the same whichever way the game gets onto the TV
const INVITE_STEP = {
    icon: 'cast',
    title: 'Invite friends',
    text: 'Everyone scans the QR code on the TV (or taps Join Room and types the code) to play from their own phone.',
};

// 🍎 The Game Temple app's page on the App Store
const APP_STORE_URL = 'https://apps.apple.com/app/id6832080812';

// 📺 The ways to get a game onto the TV: a tab each, with its own steps
const CONNECTIONS = [
    {
        id: 'app',
        label: 'iPhone app',
        intro: 'One iPhone does it all: the game goes on the TV, and your phone stays yours to play on.',
        steps: [
            {
                icon: 'getApp',
                ...(isInApp
                    ? { title: 'Open the Game Temple app', text: "You're in it! Keep it open while you play." }
                    : {
                        title: 'Get the Game Temple app',
                        text: (
                            <>
                                It&apos;s free on the{' '}
                                <a href={APP_STORE_URL} target="_blank" rel="noopener noreferrer">App Store</a>
                                {' '}for iPhone.
                            </>
                        ),
                    }),
            },
            {
                icon: 'mirror',
                title: 'Turn on Screen Mirroring',
                text: 'On the iPhone, swipe down from the top-right corner, tap Screen Mirroring and pick your TV. Works with Apple TV and TVs with AirPlay (many Samsung, LG, Sony, Vizio and Roku TVs).',
            },
            {
                icon: 'choose',
                title: 'Start a game in the app',
                text: "The game's big screen moves to the TV by itself. The app's TV button taps the TV's buttons for you, like Pause.",
            },
            INVITE_STEP,
        ],
    },
    {
        id: 'device',
        label: 'Extra device',
        intro: 'A spare phone or tablet becomes the game screen.',
        steps: [
            {
                icon: 'mirror',
                title: 'Mirror a spare device',
                text: 'Mirror an extra phone or tablet to your TV: use AirPlay on an iPhone or iPad, or your device\'s own screen mirroring.',
            },
            {
                icon: 'choose',
                title: 'Choose a game',
                text: 'On that same device, go to game-temple.org, pick a game and start it.',
            },
            INVITE_STEP,
        ],
    },
    {
        id: 'computer',
        label: 'Computer',
        intro: 'A laptop becomes the game screen.',
        steps: [
            {
                icon: 'laptop',
                title: 'Connect a computer',
                text: 'Plug a laptop into the TV with an HDMI cable, or mirror its screen (AirPlay from a Mac).',
            },
            {
                icon: 'choose',
                title: 'Choose a game',
                text: 'Go to game-temple.org, pick a game and start it. Full screen looks best.',
            },
            INVITE_STEP,
        ],
    },
];

// The tabs' small icons: white outlines, like the TV and phone icons on the setup screens
const CONNECTION_ICONS = {
    app: (
        <>
            <rect x="4" y="3" width="10" height="18" rx="2.5" />
            <path d="M7.5 18 H10.5" />
            <path d="M17 9.5 a4 4 0 0 1 0 5 M19.5 7 a7.5 7.5 0 0 1 0 10" />
        </>
    ),
    device: (
        <>
            <rect x="2.5" y="4" width="12" height="16" rx="2" />
            <rect x="16" y="8.5" width="6" height="11.5" rx="1.5" />
        </>
    ),
    computer: (
        <>
            <rect x="4.5" y="5" width="15" height="10.5" rx="1.5" />
            <path d="M2 19 H22" />
        </>
    ),
};

// Which tab opens first: the app tab inside the app, the computer tab on a computer, else a spare device
const firstConnection = () => {
    if (isInApp) return 'app';
    if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches) return 'computer';
    return 'device';
};

function HowToSetUp({ show, onClose }) {
    const [choice, setChoice] = useState(firstConnection);
    const connection = CONNECTIONS.find((c) => c.id === choice) || CONNECTIONS[0];
    return (
        <Modal show={show} onHide={onClose} centered>
            <Modal.Header closeButton>
                <Modal.Title className="fw-bold fs-5">How to set up</Modal.Title>
            </Modal.Header>
            <Modal.Body className="gt-cast-steps p-2">
                <p className="small text-secondary text-center mb-2">How will you put the game on your TV?</p>
                <div className="gt-connect-tabs" role="tablist" aria-label="How you'll connect to the TV">
                    {CONNECTIONS.map((c) => (
                        <button
                            key={c.id}
                            type="button"
                            role="tab"
                            id={`gt-connect-tab-${c.id}`}
                            aria-selected={choice === c.id}
                            aria-controls="gt-connect-panel"
                            className={`gt-connect-tab ${choice === c.id ? 'selected' : ''}`}
                            onClick={() => setChoice(c.id)}
                        >
                            <svg viewBox="0 0 24 24" className="gt-connect-icon" aria-hidden="true">{CONNECTION_ICONS[c.id]}</svg>
                            <span>{c.label}</span>
                            {c.badge && <span className="gt-connect-badge">{c.badge}</span>}
                        </button>
                    ))}
                </div>
                <div id="gt-connect-panel" role="tabpanel" aria-labelledby={`gt-connect-tab-${connection.id}`}>
                    <p className="small text-dark text-center fw-bold my-2">{connection.intro}</p>
                    <ol className="gt-cast-steps-list">
                        {connection.steps.map((step, i) => (
                            <li key={`${connection.id}-${step.title}`} className="gt-cast-step">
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
                    <p className="small text-secondary text-center mt-2 mb-1">
                        No TV? Many games also play on just phones: pick Just phones on the game&apos;s setup screen.
                    </p>
                </div>
            </Modal.Body>
        </Modal>
    );
}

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
        description: "Three games under one big tent: caption a meme and vote for the funniest, draw something for everyone to guess, then match your friends' answers.",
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

    // 🥷 The button burglar sneaks in and steals the divider
    const [burglarActive, setBurglarActive] = useState(false);
    const [isStolen, setIsStolen] = useState(false);
    useEffect(() => {
        let stealTimer;
        const initialTimer = setTimeout(() => {
            setBurglarActive(true);
            stealTimer = setTimeout(() => setIsStolen(true), 1200);
        }, 2000);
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
