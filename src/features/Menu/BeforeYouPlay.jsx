import React, { useEffect, useState } from 'react';
import { Button, Card } from 'react-bootstrap';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { PLAYER_RULES, agree, hasAgreed } from '../../playerAgreement.js';

/**
 * 🤝 Before this phone's first game: the player rules, and permission for the AI voice. Nothing about the player is
 * sent to a game until they answer, because the game's page (which joins the room) isn't shown until then.
 */
function BeforeYouPlay({ onAnswer }) {
    const navigate = useNavigate();
    const { pathname, search } = useLocation();
    const from = `${pathname}${search}`;
    // ← Back to the page that opened this game (Join a Room, or the game's setup screen); the menu if there isn't one
    const goBack = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/home', { replace: true }));

    useEffect(() => { window.scrollTo(0, 0); }, []);

    return (
        <div className="page-container">
            <Card className="main-card">
                <Card.Header className="main-card-header">Before you play</Card.Header>
                <Card.Body className="gt-privacy gt-before text-start">
                    <h2>🤝 Player rules</h2>
                    <ul>
                        {PLAYER_RULES.map(({ short }) => <li key={short}>{short}</li>)}
                    </ul>
                    <p>Anyone who breaks them can be removed or blocked.</p>

                    <h2>🎙️ The AI voice</h2>
                    <p>
                        On the TV (or the leader's phone, in a game without one), an AI voice can read <strong>nicknames</strong> and <strong>answers</strong> out loud.
                        We send them to <strong>ElevenLabs</strong>, an outside company, to make the voice.
                    </p>
                    <p>If you say no, the game uses the device's own voice instead. You can change your answer later.</p>

                    <p className="gt-before-ask">Agree to the rules and choose:</p>
                    {/* The AI voice is the one we recommend: "yes" is the blue button, "no" the clear one beside it */}
                    <div className="gt-before-choices">
                        <button type="button" className="gt-before-choice is-yes" onClick={() => onAnswer('yes')}>
                            I agree
                            <small>AI voice: yes</small>
                        </button>
                        <button type="button" className="gt-before-choice is-no" onClick={() => onAnswer('no')}>
                            I agree
                            <small>AI voice: no</small>
                        </button>
                    </div>
                    <p className="gt-before-links">
                        <Link to="/rules" state={{ from }} className="gt-privacy-link">Full rules</Link>
                        <Link to="/privacy" state={{ from }} className="gt-privacy-link">Privacy policy</Link>
                    </p>
                    <Button variant="outline-secondary" className="gt-btn-clear w-100 fw-bold mt-2" onClick={goBack}>
                        Back
                    </Button>
                </Card.Body>
            </Card>
        </div>
    );
}

/**
 * Goes around every page that plays a game. The TV's page is never asked (nobody can tap it, and it isn't a player).
 * `phonesOnly`: games with no TV page, where every phone is a player whatever its link says.
 */
export default function PlayGate({ phonesOnly = false, children }) {
    const [searchParams] = useSearchParams();
    const [agreed, setAgreed] = useState(hasAgreed);
    const isPlayer = phonesOnly || searchParams.get('role') === 'guest';
    if (agreed || !isPlayer) return children;
    return <BeforeYouPlay onAnswer={(voice) => { agree(voice); setAgreed(true); }} />;
}
