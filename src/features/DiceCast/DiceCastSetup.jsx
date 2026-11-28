import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Button, Modal, Spinner } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { useGameVisibility } from '../../gameVisibility.js';
import DiceCastTile from './DiceCastTile.jsx';
import { createDiceCastRoom } from './diceCastCreate.js';
import PickerPill from '../Menu/PickerPill.jsx';
import { preloadLobbyMusic } from '../CouchCast/lobbyMusic.js';
import { useSetBackgroundTheme } from '../Menu/backgroundTheme.js';
import { usePlayMode, PlayModeSlider, playModeHint, useHostName, HostNameField, SetupDivider } from '../Menu/PlayMode.jsx';
import { TURN_SECONDS_OPTIONS, DEFAULT_TURN_SECONDS, turnClockLabel, ROUNDS } from './diceCastShared.js';

const CLOCK_OPTIONS = TURN_SECONDS_OPTIONS.map((s) => ({ value: s, label: turnClockLabel(s) }));

/**
 * 🎲 Dice Cast setup: what the game is, on a TV or just phones (a sliding switch; two switches in /admin:
 * dicecast and dicecastphones) beside the turn clock, then start.
 */
export default function DiceCastSetup() {
    const navigate = useNavigate();
    const { canSeeGame, isGameHidden } = useGameVisibility();
    const [isCreatingRoom, setIsCreatingRoom] = useState(false);
    const [turnSeconds, setTurnSeconds] = useState(DEFAULT_TURN_SECONDS);
    const { mode, choose, canChoose } = usePlayMode({ tv: canSeeGame('dicecast'), phones: canSeeGame('dicecastphones') });
    const host = useHostName();
    const onPhones = mode === 'phones';
    useSetBackgroundTheme('dicecast');

    useEffect(() => {
        document.body.style.overflow = 'unset';
        document.body.classList.remove('modal-open');
        document.body.style.paddingRight = '';
    }, []);
    useEffect(() => { preloadLobbyMusic('default'); }, []);

    const start = () => createDiceCastRoom(navigate, setIsCreatingRoom, onPhones
        ? { mode: 'phones', turnSeconds, playerName: host.finalName() }
        : { mode: 'tv', turnSeconds });

    return (
        <div className="page-container">
            <Card className="main-card">
                <Card.Header className="main-card-header">Dice Cast</Card.Header>

                <Card.Body className="p-2">
                    <Card className="bg-light border-0 shadow-sm m-0">
                        <Card.Body className="p-2">
                            <Row className="g-2 align-items-center">
                                <Col xs={4}>
                                    <DiceCastTile className="w-100 rounded shadow-sm" />
                                </Col>
                                <Col xs={8} className="text-start">
                                    <div className="fw-bold mb-1">
                                        Dice Cast
                                        <span className="text-muted fw-normal small ms-2">1–8 players</span>
                                    </div>
                                    <div className="small text-secondary lh-sm">
                                        Roll five dice up to three times a turn, keeping the ones you like, then fill a box on your card.
                                        Five alike is a Full Cast, worth 50.
                                        {onPhones ? ' No TV needed: everyone plays on their own phone.' : ' Cast one extra device to the TV to show the dice.'}
                                    </div>
                                </Col>
                            </Row>
                        </Card.Body>
                    </Card>

                    {/* TV or just phones (a sliding switch) beside the turn clock, in one row; just the clock if only one version is open */}
                    <div className={`gt-picker-row mt-3 ${canChoose ? 'is-mode' : 'is-single'}`}>
                        {canChoose && (
                            <PlayModeSlider mode={mode} onChange={choose} disabled={isCreatingRoom} hidden={{ tv: isGameHidden('dicecast'), phones: isGameHidden('dicecastphones') }} />
                        )}
                        <PickerPill label="Turn Clock" value={turnSeconds} options={CLOCK_OPTIONS} onChange={setTurnSeconds} disabled={isCreatingRoom} />
                    </div>
                    {canChoose && <p className="small text-muted text-center mt-2 mb-0">{playModeHint(mode)}</p>}

                    {onPhones && (
                        <>
                            <SetupDivider>Your Nickname</SetupDivider>
                            <HostNameField name={host.name} setName={host.setName} disabled={isCreatingRoom} />
                        </>
                    )}

                    <p className="small text-muted text-center mt-2 mb-3">
                        {ROUNDS} rounds: everyone takes {ROUNDS} turns.
                        {turnSeconds ? ' A turn that runs out of time fills its best box.' : ''}
                    </p>

                    <Button variant="primary" size="lg" className="gt-btn-glossy w-100 fw-bold" disabled={isCreatingRoom} onClick={start}>
                        Start Dice Cast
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
