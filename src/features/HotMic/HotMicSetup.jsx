import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Button, Modal, Spinner } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { useGameVisibility } from '../../gameVisibility.js';
import HotMicTile from './HotMicTile.jsx';
import { createHotMicRoom } from './hotMicCreate.js';
import PickerPill, { numberOptions } from '../Menu/PickerPill.jsx';
import { preloadLobbyMusic } from '../CouchCast/lobbyMusic.js';
import { useSetBackgroundTheme } from '../Menu/backgroundTheme.js';
import '../../styles/hotmic.css';
import { usePlayMode, PlayModeSlider, playModeHint, useHostName, HostNameField, SetupDivider } from '../Menu/PlayMode.jsx';
import {
    TARGET_OPTIONS, DEFAULT_TARGET, ROUND_LENGTH_OPTIONS, DEFAULT_ROUND_LENGTH, CATEGORY_OPTIONS, DEFAULT_CATEGORY,
    GAME_TYPE_OPTIONS, DEFAULT_GAME_TYPE, POINTS, signed,
} from './hotMicShared.js';

// What the game is, for each way to play
const ABOUT = {
    teams: {
        who: '4+ players, two teams',
        text: 'Get your team to say the phrase on your phone, then pass the mic to the other team. Holding it when it goes live? They score.',
        end: (n) => `First team to ${n} points wins. Nobody knows when the mic will go live.`,
    },
    solo: {
        who: '3+ players, no teams',
        text: 'Get anyone to say the phrase on your phone, then pass the mic to the next player. Just don\'t be holding it when it goes live.',
        end: (n) => `${n} rounds. Fewest catches wins. Nobody knows when the mic will go live.`,
    },
    points: {
        who: '3+ players, no teams',
        text: `Get anyone to say the phrase, then tap who got it: ${signed(POINTS.guess)} for them, ${signed(POINTS.describe)} for you. Holding the mic when it goes live? ${signed(POINTS.caught)}.`,
        end: (n) => `${n} rounds. Most points wins. Nobody knows when the mic will go live.`,
    },
};

/**
 * 🎤 Hot Mic setup: what the game is; how to play (teams, no teams, or no teams for points); on a TV or just phones
 * (a sliding switch; two switches in /admin: hotmic and hotmicphones) beside the score to play to (teams) or the
 * number of rounds (no teams); then the words and how long the rounds run; then start.
 */
export default function HotMicSetup() {
    const navigate = useNavigate();
    const { canSeeGame, isGameHidden } = useGameVisibility();
    const [isCreatingRoom, setIsCreatingRoom] = useState(false);
    const [target, setTarget] = useState(DEFAULT_TARGET);
    const [roundLength, setRoundLength] = useState(DEFAULT_ROUND_LENGTH);
    const [category, setCategory] = useState(DEFAULT_CATEGORY);
    const [gameType, setGameType] = useState(DEFAULT_GAME_TYPE);
    const about = ABOUT[gameType];
    const { mode, choose, canChoose } = usePlayMode({ tv: canSeeGame('hotmic'), phones: canSeeGame('hotmicphones') });
    const host = useHostName();
    const onPhones = mode === 'phones';
    useSetBackgroundTheme('hotmic');

    useEffect(() => {
        document.body.style.overflow = 'unset';
        document.body.classList.remove('modal-open');
        document.body.style.paddingRight = '';
    }, []);
    useEffect(() => { preloadLobbyMusic('default'); }, []);

    const start = () => createHotMicRoom(navigate, setIsCreatingRoom, onPhones
        ? { mode: 'phones', gameType, target, roundLength, category, playerName: host.finalName() }
        : { mode: 'tv', gameType, target, roundLength, category });

    return (
        <div className="page-container">
            <Card className="main-card">
                <Card.Header className="main-card-header">Hot Mic</Card.Header>

                <Card.Body className="p-2">
                    <Card className="bg-light border-0 shadow-sm m-0">
                        <Card.Body className="p-2">
                            <Row className="g-2 align-items-center">
                                <Col xs={4}>
                                    <HotMicTile className="w-100 rounded shadow-sm" />
                                </Col>
                                <Col xs={8} className="text-start">
                                    <div className="fw-bold mb-1">
                                        Hot Mic
                                        <span className="text-muted fw-normal small ms-2">{about.who}</span>
                                    </div>
                                    <div className="small text-secondary lh-sm">
                                        {about.text}
                                        {onPhones ? ' No TV needed: everyone plays on their own phone.' : ' Cast one extra device to the TV.'}
                                    </div>
                                </Col>
                            </Row>
                        </Card.Body>
                    </Card>

                    {/* How to play: teams, no teams, or no teams for points */}
                    <SetupDivider>How to Play</SetupDivider>
                    <div className="hm-gametype" role="radiogroup" aria-label="How to play">
                        {GAME_TYPE_OPTIONS.map((o) => (
                            <Button
                                key={o.value}
                                role="radio"
                                aria-checked={gameType === o.value}
                                variant="primary"
                                className={`fw-bold ${gameType === o.value ? 'gt-btn-glossy is-picked' : 'gt-btn-clear'}`}
                                disabled={isCreatingRoom}
                                onClick={() => setGameType(o.value)}
                            >
                                {o.label}
                            </Button>
                        ))}
                    </div>
                    <p className="small text-muted text-center mt-2 mb-0">{GAME_TYPE_OPTIONS.find((o) => o.value === gameType).blurb}</p>

                    {/* TV or just phones (a sliding switch) beside the score to play to (or the rounds, without teams);
                        just that if only one version is open */}
                    <div className={`gt-picker-row mt-3 ${canChoose ? 'is-mode' : 'is-single'}`}>
                        {canChoose && (
                            <PlayModeSlider mode={mode} onChange={choose} disabled={isCreatingRoom} hidden={{ tv: isGameHidden('hotmic'), phones: isGameHidden('hotmicphones') }} />
                        )}
                        <PickerPill label={gameType === 'teams' ? 'Play To' : 'Rounds'} value={target} options={numberOptions(TARGET_OPTIONS)} onChange={setTarget} disabled={isCreatingRoom} />
                    </div>
                    {canChoose && <p className="small text-muted text-center mt-2 mb-0">{playModeHint(mode)}</p>}

                    <div className="gt-picker-row mt-3">
                        <PickerPill label="Words" value={category} options={CATEGORY_OPTIONS} onChange={setCategory} disabled={isCreatingRoom} />
                        <PickerPill label="Round Length" value={roundLength} options={ROUND_LENGTH_OPTIONS} onChange={setRoundLength} disabled={isCreatingRoom} />
                    </div>

                    {onPhones && (
                        <>
                            <SetupDivider>Your Nickname</SetupDivider>
                            <HostNameField name={host.name} setName={host.setName} disabled={isCreatingRoom} />
                        </>
                    )}

                    <p className="small text-muted text-center mt-2 mb-3">{about.end(target)}</p>

                    <Button variant="primary" size="lg" className="gt-btn-glossy w-100 fw-bold" disabled={isCreatingRoom} onClick={start}>
                        Start Hot Mic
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
