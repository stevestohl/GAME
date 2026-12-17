import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, useLocation } from 'react-router-dom';
import { Card, Form, Button, Alert, InputGroup, Toast, ToastContainer } from 'react-bootstrap';
import { AvatarPicker, getMyAvatar, setMyAvatar } from '../../avatars.jsx';
import { isCastAroundBottomListCode } from '../../../sockets/castAroundBottomRoomCodes.js';
import { getRandomFunnyName } from '../../funnyNames.js';
import { BACKEND_URL } from '../../siteConfig.js';

export default function UniversalJoinScreen() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const location = useLocation();
    
    const [toastMsg, setToastMsg] = useState(location.state?.toastMessage || '');
    // Accepts 'room' or 'roomCode' from URL parameters
    const urlRoomCode = searchParams.get('room') || searchParams.get('roomCode');

    const [roomCode, setRoomCode] = useState(urlRoomCode || '');
    const [playerName, setPlayerName] = useState('');
    const [avatar, setAvatar] = useState(() => getMyAvatar());
    const [error, setError] = useState('');

    useEffect(() => {
        const savedName = localStorage.getItem('templePlayerName');
        setPlayerName(savedName || getRandomFunnyName());
    }, []);

    useEffect(() => {
        if (urlRoomCode) {
            setRoomCode(urlRoomCode.toUpperCase().trim());
        }
    }, [urlRoomCode]);

    useEffect(() => {
        if (location.state?.toastMessage) {
            setToastMsg(location.state.toastMessage);
            window.history.replaceState({}, document.title);
        }
    }, [location]);

    const handleRandomizeName = () => {
        setPlayerName(getRandomFunnyName());
    };

    const handleJoin = async (e) => {
        e.preventDefault();
        setError('');
        
        const code = roomCode.toUpperCase().trim();
        if (!playerName.trim() || code.length !== 4) {
            setError('Please enter a valid 4-letter room code and your nickname.');
            return;
        }

        const prefix = code.charAt(0);
        let targetRoute = '';

        // Hand-picked codes can start with any letter, so check those first. Cast Around Bottom and
        // Re-Flipped share that list, so ask the server which one this code is open in.
        let game = prefix;
        if (isCastAroundBottomListCode(code)) {
            game = 'CAB';
            try {
                const response = await fetch(`${BACKEND_URL}/api/room-game/${code}`);
                const { game: liveGame } = await response.json();
                if (liveGame === 'reflipped') game = 'F';
            } catch (err) {
                console.warn('Could not check which game uses this code; trying Cast Around Bottom.', err.message);
            }
        }

        switch (game) {
            case 'CAB':
            case 'C':
                targetRoute = `/cast-around-bottom?room=${code}&role=guest&name=${encodeURIComponent(playerName.trim())}`;
                break;
            case 'X':   // Throuple Trouble
                targetRoute = `/throuple?room=${code}&role=guest&name=${encodeURIComponent(playerName.trim())}`;
                break;
            case 'F':   // Cast Around Bottom Re-Flipped
                targetRoute = `/reflipped?room=${code}&role=guest&name=${encodeURIComponent(playerName.trim())}`;
                break;
            case 'L':   // The Gay Agenda Cast
                targetRoute = `/gay-agenda-cast?room=${code}&role=guest&name=${encodeURIComponent(playerName.trim())}`;
                break;
            case 'O':   // The Gay Agenda (phones only)
                targetRoute = `/gay-agenda?room=${code}&name=${encodeURIComponent(playerName.trim())}`;
                break;
            case 'Q':
                targetRoute = `/questioning-cast?room=${code}&role=guest&name=${encodeURIComponent(playerName.trim())}`;
                break;
            case 'P':
                targetRoute = `/prompt2?room=${code}&role=guest&name=${encodeURIComponent(playerName.trim())}`;
                break;
            case 'T':
                targetRoute = `/tictactoe?room=${code}&role=guest&name=${encodeURIComponent(playerName.trim())}`;
                break;
            case 'S':   // Spades
                targetRoute = `/spades?room=${code}&name=${encodeURIComponent(playerName.trim())}`;
                break;
            case 'R':
                // FIXED: Now properly routes to the TriviaManager with guest credentials
                targetRoute = `/trivia?room=${code}&role=guest&name=${encodeURIComponent(playerName.trim())}`;
                break;
            default:
                setError(`Hmm, we don't recognize a game starting with '${prefix}'. Check the TV!`);
                return; 
        }

        localStorage.setItem('templePlayerName', playerName.trim());
        setMyAvatar(avatar);
        navigate(targetRoute);
    };

    return (
        <div className="page-container">

            {/* Floating Toast Notification */}
            <ToastContainer 
                style={{ 
                    position: 'fixed', 
                    top: '20px', 
                    left: '50%', 
                    transform: 'translateX(-50%)', 
                    zIndex: 99999 
                }}
            >
                <Toast show={!!toastMsg} onClose={() => setToastMsg('')} delay={4000} autohide bg="danger">
                    <Toast.Body className="fw-bold text-white text-center px-4 py-2">
                        ⚠️ {toastMsg}
                    </Toast.Body>
                </Toast>
            </ToastContainer>

            <Card className='main-card'>
                <Card.Header className='main-card-header'>
                    Join a Room
                </Card.Header>
                <Card.Body className='p-4 text-center'>
                    <div className='mb-4'>
                        {/* One line, sized to fit a phone, so the Jump In button shows without scrolling */}
                        <h2 className='fw-bold text-primary mb-1 text-nowrap' style={{ fontSize: 'clamp(1.2rem, 6.5vw, 2rem)' }}>
                            {urlRoomCode ? `Joining Room ${urlRoomCode.toUpperCase()}` : 'Enter Room Code Here!'}
                        </h2>
                    </div>

                    {error && <Alert variant="danger">{error}</Alert>}

                    <Form onSubmit={handleJoin}>
                    
                    {/* Room Code entry */}
                    <Form.Group className='mb-3 text-start'>
                        <div className="d-flex justify-content-between align-items-center">
                            <Form.Label className='fw-bold text-secondary small mb-0'>Room Code</Form.Label>
                            {urlRoomCode && (
                                <span className="text-success small fw-bold">
                                    ✅ Room Verified & Locked
                                </span>
                            )}
                        </div>
                        <Form.Control 
                            size="lg"
                            type="text" 
                            placeholder="4-Letter Code" 
                            value={roomCode}
                            onChange={(e) => setRoomCode(e.target.value.toUpperCase().trim())}
                            maxLength={4}
                            className={`text-center fw-bold fs-4 ${urlRoomCode ? 'bg-light text-success' : ''}`}
                            style={{ letterSpacing: '4px' }}
                            disabled={!!urlRoomCode}
                            required
                        />
                        {urlRoomCode && (
                            <Form.Text className="text-muted text-center d-block mt-1">
                                You're joining room <strong>{urlRoomCode.toUpperCase()}</strong>. Just pick your name and jump in!
                            </Form.Text>
                        )}
                    </Form.Group>

                        <Form.Group className='mb-4 text-start'>              
                            <Form.Label className='fw-bold text-secondary small'>Your Name</Form.Label>
                            <InputGroup>
                                <Form.Control 
                                    size="lg"
                                    type="text" 
                                    placeholder="Enter your nickname" 
                                    value={playerName}
                                    onChange={(e) => setPlayerName(e.target.value)}
                                    maxLength={12}
                                    className='text-center fw-bold'
                                    required
                                />
                                <Button 
                                    variant="outline-primary" 
                                    type="button"
                                    onClick={handleRandomizeName}
                                    title="Generate Random Name"
                                    className="px-3 fs-5"
                                >
                                    🎲
                                </Button>
                            </InputGroup>
                        </Form.Group>

                        {/* 🙂 Your avatar: shown next to your name on the TV */}
                        <Form.Group className='mb-4 text-start'>
                            <Form.Label className='fw-bold text-secondary small'>Pick Your Avatar</Form.Label>
                            <AvatarPicker value={avatar} onChange={setAvatar} />
                        </Form.Group>

                        <Button 
                            variant='primary' 
                            size='lg' 
                            className='w-100 fw-bold shadow-sm mb-2' 
                            type="submit"
                        >
                            Jump In!
                        </Button>

                        <Button 
                            variant='outline-secondary' 
                            size='sm' 
                            className='w-100 mt-2'
                            onClick={() => navigate('/')}
                        >
                            Back to Home
                        </Button>
                    </Form>
                </Card.Body>
            </Card>
        </div>
    );
}