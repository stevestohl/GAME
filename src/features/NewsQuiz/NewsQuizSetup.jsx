import React, { useState, useEffect } from 'react';
import { Alert, Card, Row, Col, Button, Modal, Spinner } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import NewsQuizTile from './NewsQuizTile.jsx';
import MoonAnchor from './MoonAnchor.jsx';
import { createNewsQuizRoom } from './newsQuizCreate.js';
import { GAME_NAME, POINTS, weekLabel } from '../../../shared/newsQuiz.js';
import { plural } from './newsQuizShared.js';
import { adminFetch } from '../Admin/adminApi.js';
import PickerPill from '../Menu/PickerPill.jsx';
import { preloadLobbyMusic, lobbyTrackFor } from '../CouchCast/lobbyMusic.js';
import { useSetBackgroundTheme } from '../Menu/backgroundTheme.js';
import '../../styles/newsquiz.css';

// A question takes about a minute and a quarter, with its bumpers and the answer
const howLong = (questions) => (questions < 8 ? 'Just a few minutes.' : `About ${Math.round((questions * 1.25) / 5) * 5} minutes.`);

/**
 * 📰 The news quiz's setup: what it is, and which week to play (the newest is picked). Everyone sees the weeks that are up;
 * the owner and admins also see the ones still being written, marked, to try them out (GET /api/admin/news-decks).
 */
export default function NewsQuizSetup() {
    const navigate = useNavigate();
    const [decks, setDecks] = useState(null);
    const [week, setWeek] = useState('');
    const [error, setError] = useState('');
    const [isCreatingRoom, setIsCreatingRoom] = useState(false);
    useSetBackgroundTheme('newsquiz');

    const load = () => {
        setError('');
        adminFetch('/news-decks')
            .then(({ decks: list }) => {
                setDecks(list);
                const newest = (status) => list.find((d) => d.status === status);
                const start = (newest('live') || newest('scheduled') || list[0])?.week || '';
                setWeek((now) => (list.some((d) => d.week === now) ? now : start));   // (a week that's already been picked stays)
            })
            .catch(() => setError("Couldn't load the weeks. The server may be waking up."));
    };
    useEffect(() => {
        document.body.style.overflow = 'unset';
        document.body.classList.remove('modal-open');
        document.body.style.paddingRight = '';
        preloadLobbyMusic(lobbyTrackFor('newsquiz'));
        load();
    }, []);

    const picked = decks?.find((d) => d.week === week);
    const noteFor = (deck) => {
        if (deck.status === 'live') return '';
        return deck.status === 'scheduled' ? ' · not live yet' : ` · draft, ${deck.questions} of ${deck.size}`;
    };

    return (
        <div className="page-container">
            <Card className="main-card">
                <Card.Header className="main-card-header">{GAME_NAME}</Card.Header>
                <Card.Body className="p-2">
                    <Card className="bg-light border-0 shadow-sm m-0">
                        <Card.Body className="p-2">
                            <Row className="g-2 align-items-center">
                                <Col xs={4}><NewsQuizTile className="w-100 rounded shadow-sm" /></Col>
                                <Col xs={8} className="text-start">
                                    <div className="fw-bold mb-1">{GAME_NAME}<span className="text-muted fw-normal small ms-2">2–10 players</span></div>
                                    <div className="small text-secondary lh-sm">
                                        {picked ? plural(picked.questions, 'question') : 'Questions'} about the week's headlines, read by a moon who should be in bed.
                                        Cast one extra device to the TV.{picked && ` ${howLong(picked.questions)}`}
                                    </div>
                                </Col>
                            </Row>
                        </Card.Body>
                    </Card>

                    {error && (
                        <Alert variant="warning" className="py-2 small mt-3 mb-0">
                            {error} {!decks && <Button size="sm" variant="link" className="p-0 align-baseline" onClick={load}>Try again</Button>}
                        </Alert>
                    )}
                    {!decks && !error && <div className="text-center mt-3"><Spinner animation="border" size="sm" /></div>}
                    {decks?.length === 0 && (
                        <div className="text-center mt-3">
                            <MoonAnchor mood="asleep" className="nq-setup-moon" />
                            <p className="fw-bold mb-1">No news yet.</p>
                            <p className="small text-muted">New questions come out every other Thursday night.</p>
                        </div>
                    )}
                    {decks?.length > 0 && (
                        <>
                            <div className="nq-week-pick mt-3">
                                <PickerPill label="Week ending" value={week} onChange={setWeek} disabled={isCreatingRoom}
                                    options={decks.map((d) => ({ value: d.week, label: weekLabel(d.week, { short: true }) + noteFor(d) }))} />
                            </div>
                            {picked && picked.status !== 'live' && <p className="small text-muted text-center mt-2 mb-0">Only you and your admins can see this week until it goes live.</p>}
                            <p className="small text-muted text-center mt-2 mb-3">
                                Multiple choice {POINTS.choice}, true or false {POINTS.truefalse}. Write a fake answer:
                                +{POINTS.fooled} for everyone who falls for it.
                            </p>
                            <Button variant="primary" size="lg" className="gt-btn-glossy w-100 fw-bold" disabled={isCreatingRoom || !week}
                                onClick={() => { setError(''); createNewsQuizRoom(navigate, setIsCreatingRoom, { week, onError: setError }); }}>
                                Start the news
                            </Button>
                        </>
                    )}
                    <Button variant="outline-secondary" className="gt-btn-clear w-100 fw-bold mt-3" disabled={isCreatingRoom} onClick={() => navigate('/home')}>
                        Back
                    </Button>
                </Card.Body>
            </Card>

            <Modal show={isCreatingRoom} backdrop="static" keyboard={false} centered>
                <Modal.Body className="d-flex flex-column align-items-center justify-content-center p-4">
                    <Spinner animation="border" variant="dark" className="mb-3" />
                    <h4 className="fw-bold text-dark">Creating Room...</h4>
                    <p className="text-muted small mb-0">Waking up game server...</p>
                </Modal.Body>
            </Modal>
        </div>
    );
}
