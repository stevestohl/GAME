import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Button, Modal, Spinner } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { useGameVisibility } from '../../gameVisibility.js';
import FakeOutTile from './FakeOutTile.jsx';
import { createFakeOutRoom } from './fakeOutCreate.js';
import PickerPill, { numberOptions } from '../Menu/PickerPill.jsx';
import { preloadLobbyMusic, lobbyTrackFor } from '../CouchCast/lobbyMusic.js';
import { useSetBackgroundTheme } from '../Menu/backgroundTheme.js';
import { usePlayMode, PlayModeSlider, playModeHint, useHostName, HostNameField, SetupDivider } from '../Menu/PlayMode.jsx';
import { ROUND_OPTIONS, DEFAULT_ROUNDS, WRITE_TIME_OPTIONS, DEFAULT_WRITE_TIME, FOOL_POINTS, TRUTH_POINTS, FUNNY_POINTS, FUNNY_MIN_VOTES } from './fakeOutShared.js';

/**
 * 🎭 Fake Out setup: what the game is; then on a TV or just phones (a sliding switch; two switches in /admin: fakeout
 * and fakeoutphones), how many rounds and how long to write, all on one row; then start.
 */
export default function FakeOutSetup() {
    const navigate = useNavigate();
    const { canSeeGame, isGameHidden } = useGameVisibility();
    const [isCreatingRoom, setIsCreatingRoom] = useState(false);
    const [rounds, setRounds] = useState(DEFAULT_ROUNDS);
    const [writeTime, setWriteTime] = useState(DEFAULT_WRITE_TIME);
    const { mode, choose, canChoose } = usePlayMode({ tv: canSeeGame('fakeout'), phones: canSeeGame('fakeoutphones') });
    const host = useHostName();
    const onPhones = mode === 'phones';
    useSetBackgroundTheme('fakeout');

    useEffect(() => {
        document.body.style.overflow = 'unset';
        document.body.classList.remove('modal-open');
        document.body.style.paddingRight = '';
    }, []);
    useEffect(() => { preloadLobbyMusic(lobbyTrackFor('fakeout')); }, []);

    const start = () => createFakeOutRoom(navigate, setIsCreatingRoom, onPhones
        ? { mode: 'phones', rounds, writeTime, playerName: host.finalName() }
        : { mode: 'tv', rounds, writeTime });

    return (
        <div className="page-container">
            <Card className="main-card">
                <Card.Header className="main-card-header">Fake Out</Card.Header>

                <Card.Body className="p-2">
                    <Card className="bg-light border-0 shadow-sm m-0">
                        <Card.Body className="p-2">
                            <Row className="g-2 align-items-center">
                                <Col xs={4}>
                                    <FakeOutTile className="w-100 rounded shadow-sm" />
                                </Col>
                                <Col xs={8} className="text-start">
                                    <div className="fw-bold mb-1">
                                        Fake Out
                                        <span className="text-muted fw-normal small ms-2">3+ players</span>
                                    </div>
                                    <div className="small text-secondary lh-sm">
                                        A strange but true question. Everyone writes a fake answer, then tries to spot the real one.
                                        Fool your friends to score.
                                        {onPhones ? ' No TV needed: everyone plays on their own phone.' : ' Cast one extra device to the TV.'}
                                    </div>
                                </Col>
                            </Row>
                        </Card.Body>
                    </Card>

                    {/* TV or just phones (a sliding switch), the rounds and the writing time, on one row */}
                    <div className={`gt-picker-row mt-3 ${canChoose ? 'is-mode3' : ''}`}>
                        {canChoose && (
                            <PlayModeSlider compact mode={mode} onChange={choose} disabled={isCreatingRoom} hidden={{ tv: isGameHidden('fakeout'), phones: isGameHidden('fakeoutphones') }} />
                        )}
                        <PickerPill label="Rounds" value={rounds} options={numberOptions(ROUND_OPTIONS)} onChange={setRounds} disabled={isCreatingRoom} />
                        <PickerPill label="To write" value={writeTime} options={WRITE_TIME_OPTIONS} onChange={setWriteTime} disabled={isCreatingRoom} />
                    </div>
                    {canChoose && <p className="small text-muted text-center mt-2 mb-0">{playModeHint(mode)}</p>}

                    {onPhones && (
                        <>
                            <SetupDivider>Your Nickname</SetupDivider>
                            <HostNameField name={host.name} setName={host.setName} disabled={isCreatingRoom} />
                        </>
                    )}

                    <p className="small text-muted text-center mt-2 mb-3">
                        +{FOOL_POINTS} for everyone who falls for your fake, +{TRUTH_POINTS} for finding the truth,
                        +{FUNNY_POINTS} when {FUNNY_MIN_VOTES} or more pick yours as the funniest.
                    </p>

                    <Button variant="primary" size="lg" className="gt-btn-glossy w-100 fw-bold" disabled={isCreatingRoom} onClick={start}>
                        Start Fake Out
                    </Button>

                    <Button variant="outline-secondary" className="gt-btn-clear w-100 fw-bold mt-3" disabled={isCreatingRoom} onClick={() => navigate('/home')}>
                        Back
                    </Button>
                </Card.Body>
            </Card>

            <Modal show={isCreatingRoom} backdrop="static" keyboard={false} centered>
                <Modal.Body className="d-flex flex-column align-items-center justify-content-center p-4">
                    <Spinner animation="border" variant="primary" className="mb-3" />
                    <h4 className="fw-bold text-dark">Creating Room...</h4>
                    <p className="text-muted small mb-0">Waking up game server...</p>
                </Modal.Body>
            </Modal>
        </div>
    );
}
