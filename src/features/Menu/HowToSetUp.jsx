import React, { useRef, useState } from 'react';
import { Modal } from 'react-bootstrap';
import { isInApp, isInAndroidApp } from '../../inApp.js';
import '../../styles/setupsteps.css';

// ⚙️ "How to set up" (the Setup info button on the home page): pick how the game gets onto the TV (the iPhone app,
// the Android app, or an extra device), then its steps come up one card at a time, with Back and Next.
// Looks: .gt-connect-* in styles/cards.css, .gt-step-* in styles/setupsteps.css.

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
    // A phone sending the game to a TV
    pickTV: (
        <>
            <g className="gt-cast-tv">
                <rect x="38" y="10" width="54" height="38" rx="5" />
                <path d="M65 48 V56 M53 56 H77" />
            </g>
            <rect x="6" y="30" width="20" height="38" rx="4" />
            <path d="M13 62 H19" />
            <path d="M30 40 a8 8 0 0 1 6 -6" className="gt-wave w1" />
            <path d="M30 30 a16 16 0 0 1 4 -3" className="gt-wave w2" />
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
// 🤖 The Android app, a beta for now: the file itself, from the website (not on Google Play yet)
const ANDROID_APK_URL = 'https://game-temple.org/android_apk/GameTemple-beta.apk';

const isInIPhoneApp = isInApp && !isInAndroidApp;

// 📺 The ways to get a game onto the TV: a tab each, with its own steps
const CONNECTIONS = [
    {
        id: 'iphone',
        label: 'iPhone',
        intro: 'One iPhone does it all: the game goes on the TV, and your phone stays yours to play on.',
        steps: [
            {
                icon: 'getApp',
                ...(isInIPhoneApp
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
        id: 'android',
        label: 'Android',
        intro: 'One Android phone does it all: the game goes on the TV, and your phone stays yours to play on.',
        steps: [
            {
                icon: 'getApp',
                ...(isInAndroidApp
                    ? { title: 'Open the Game Temple app', text: "You're in it! Keep it open while you play." }
                    : {
                        title: 'Get the Game Temple app',
                        text: (
                            <>
                                It&apos;s in beta, so it isn&apos;t on Google Play yet.{' '}
                                <a href={ANDROID_APK_URL} download>Download the app</a>
                                {' '}on your Android phone, open the file, and let your browser install it when
                                Android asks.
                            </>
                        ),
                    }),
            },
            {
                icon: 'choose',
                title: 'Start a game in the app',
                text: 'Pick a game and start it. With no TV connected yet, the app shows "Play on TV", with the TVs it finds on your Wi-Fi.',
            },
            {
                icon: 'pickTV',
                title: 'Pick your TV',
                text: 'Tap your Chromecast, Google TV or TV with Chromecast built-in, and the game moves onto it. On a Samsung phone, Roku/Other mirrors to a Roku or another TV with Smart View. The 📺 at the top does the same any time.',
            },
            INVITE_STEP,
        ],
    },
    {
        id: 'device',
        label: 'Extra device',
        intro: 'A spare phone, tablet or laptop becomes the game screen.',
        steps: [
            {
                icon: 'mirror',
                title: 'Mirror a spare device',
                text: "Put an extra phone, tablet or laptop on your TV: AirPlay from an iPhone, iPad or Mac, your device's own screen mirroring, or an HDMI cable from a laptop.",
            },
            {
                icon: 'choose',
                title: 'Choose a game',
                text: 'On that same device, go to game-temple.org, pick a game and start it.',
            },
            INVITE_STEP,
        ],
    },
];

// The tabs' small icons: white outlines, like the TV and phone icons on the setup screens
const CONNECTION_ICONS = {
    // An iPhone: the pill-shaped cutout at the top
    iphone: (
        <>
            <rect x="6.5" y="2.5" width="11" height="19" rx="2.8" />
            <path d="M10.3 5.2 H13.7" />
        </>
    ),
    // An Android phone: a punch-hole camera, and the game going out to the TV
    android: (
        <>
            <rect x="3.5" y="3" width="10" height="18" rx="2" />
            <circle cx="8.5" cy="5.6" r="0.4" />
            <path d="M16.5 9.5 a4 4 0 0 1 0 5 M19 7 a7.5 7.5 0 0 1 0 10" />
        </>
    ),
    device: (
        <>
            <rect x="2.5" y="4" width="12" height="16" rx="2" />
            <rect x="16" y="8.5" width="6" height="11.5" rx="1.5" />
        </>
    ),
};

/** One step at a time: a big card for the step, Back and Next (or a swipe) underneath, and a dot for each step */
function StepByStep({ steps, onDone }) {
    const [at, setAt] = useState(0);
    const [direction, setDirection] = useState('next');
    const touchX = useRef(null);
    const go = (to) => {
        if (to < 0 || to >= steps.length || to === at) return;
        setDirection(to > at ? 'next' : 'back');
        setAt(to);
    };
    const step = steps[at];
    const isLast = at === steps.length - 1;

    return (
        <div
            className="gt-step-deck"
            onTouchStart={(e) => { touchX.current = e.touches[0]?.clientX ?? null; }}
            onTouchEnd={(e) => {
                const startX = touchX.current;
                touchX.current = null;
                const endX = e.changedTouches[0]?.clientX;
                if (startX == null || endX == null || Math.abs(endX - startX) < 50) return;
                go(endX < startX ? at + 1 : at - 1);
            }}
        >
            <div className={`gt-step-card is-from-${direction}`} key={at} aria-live="polite">
                <span className="gt-cast-step-icon gt-step-card-icon" aria-hidden="true">
                    <svg viewBox="0 0 98 80">{STEP_ICONS[step.icon]}</svg>
                </span>
                <div className="gt-step-card-count">Step {at + 1} of {steps.length}</div>
                <div className="gt-step-card-title">{step.title}</div>
                <div className="gt-step-card-text">{step.text}</div>
            </div>
            <div className="gt-step-nav">
                <button type="button" className="gt-step-btn" onClick={() => go(at - 1)} disabled={at === 0}>‹ Back</button>
                <div className="gt-step-dots">
                    {steps.map((s, i) => (
                        <button
                            key={`${s.title}-${i}`}
                            type="button"
                            className={i === at ? 'is-on' : ''}
                            aria-label={`Step ${i + 1}: ${s.title}`}
                            aria-current={i === at ? 'step' : undefined}
                            onClick={() => go(i)}
                        />
                    ))}
                </div>
                {isLast
                    ? <button type="button" className="gt-step-btn is-next" onClick={onDone}>Done</button>
                    : <button type="button" className="gt-step-btn is-next" onClick={() => go(at + 1)}>Next ›</button>}
            </div>
        </div>
    );
}

export default function HowToSetUp({ show, onClose }) {
    const [choice, setChoice] = useState(null);
    const connection = CONNECTIONS.find((c) => c.id === choice);
    return (
        <Modal show={show} onHide={onClose} onExited={() => setChoice(null)} centered>
            <Modal.Header closeButton>
                <Modal.Title className="fw-bold fs-5">How to set up</Modal.Title>
            </Modal.Header>
            <Modal.Body className="gt-cast-steps p-2">
                <p className="small text-secondary text-center mb-2">How will you put the game on your TV?</p>
                <div className={`gt-connect-tabs ${connection ? 'has-choice' : ''}`} role="tablist" aria-label="How you'll connect to the TV">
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
                        </button>
                    ))}
                </div>
                {connection ? (
                    <div id="gt-connect-panel" role="tabpanel" aria-labelledby={`gt-connect-tab-${connection.id}`}>
                        <p className="small text-dark text-center fw-bold my-2">{connection.intro}</p>
                        {/* Keyed by the choice, so a new choice starts at its first step */}
                        <StepByStep key={connection.id} steps={connection.steps} onDone={onClose} />
                    </div>
                ) : (
                    <p className="gt-step-pick small text-secondary text-center my-3">Pick one to see how, a step at a time.</p>
                )}
                <p className="small text-secondary text-center mt-2 mb-1">
                    No TV? Many games also play on just phones: pick Just phones on the game&apos;s setup screen.
                </p>
            </Modal.Body>
        </Modal>
    );
}
