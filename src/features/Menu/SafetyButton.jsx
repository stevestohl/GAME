import React, { useCallback, useEffect, useState } from 'react';
import { Modal, Button, Form } from 'react-bootstrap';
import { useLocation, useNavigate } from 'react-router-dom';
import { allSockets } from '../../socket.js';
import VoiceSwitch from './VoiceSwitch.jsx';

/**
 * 🚩 The flag in the nav bar while you're in a game (phones only, never the TV). It opens the list of players:
 * anyone can report someone (or something in the game) to the owner, and the first player to join can remove
 * someone from the room. The AI voice switch is there too. The server does the work (sockets/safety.js).
 *
 * It also handles the server saying "you can't come in": a name that isn't allowed, a room this phone was
 * removed from, or a blocked phone.
 */

const REASONS = [
    { id: 'language', label: 'Hateful or offensive words' },
    { id: 'sexual', label: 'Something sexual' },
    { id: 'bullying', label: 'Bullying or threats' },
    { id: 'cheating', label: 'Cheating or spoiling the game' },
    { id: 'other', label: 'Something else' },
];
const NOT_IN_A_GAME = ['/home', '/join', '/admin', '/privacy', '/credits', '/rules', '/support'];
const ANSWER_LIMIT = 8000;

const FlagIcon = () => (
    <svg viewBox="0 0 24 24" className="gt-nav-icon" aria-hidden="true">
        <path d="M5 21 V4" />
        <path d="M5 4.5 C9 2.5 12 6.5 19 4.5 V13.5 C12 15.5 9 11.5 5 13.5" />
    </svg>
);

// Ask the server something; a lost connection answers too, instead of waiting forever
const ask = (socket, event, data) => new Promise((resolve) => {
    if (!socket.connected) return resolve({ ok: false, message: "You're offline. Try again in a moment." });
    const timer = setTimeout(() => resolve({ ok: false, message: 'No answer from the server. Try again in a moment.' }), ANSWER_LIMIT);
    return socket.emit(event, data, (answer) => { clearTimeout(timer); resolve(answer || { ok: false }); });
});

export default function SafetyButton() {
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const [game, setGame] = useState(null);          // { socket, roomCode } while this phone is in a room
    const [open, setOpen] = useState(false);
    const [players, setPlayers] = useState([]);
    const [canRemove, setCanRemove] = useState(false);
    const [view, setView] = useState('list');        // list, report, remove or sent
    const [target, setTarget] = useState(null);      // the player, or null for "something in this game"
    const [reason, setReason] = useState('');
    const [note, setNote] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        const cleanups = allSockets.map((socket) => {
            const onRoom = ({ roomCode }) => setGame({ socket, roomCode });
            const onClosed = () => { setGame(null); setOpen(false); };
            const onRemoved = ({ message }) => {
                setGame(null);
                setOpen(false);
                navigate('/home', { state: { toastMessage: message } });
            };
            const onRefused = ({ message, roomCode, canRetry }) => {
                if (canRetry) {
                    try { localStorage.removeItem('templePlayerName'); } catch { /* storage is off */ }
                }
                navigate(canRetry && roomCode ? `/join?room=${roomCode}` : '/home', { replace: true, state: { toastMessage: message } });
            };
            socket.on('gt_in_room', onRoom);
            socket.on('room_closed', onClosed);
            socket.on('gt_removed', onRemoved);
            socket.on('gt_refused', onRefused);
            return () => {
                socket.off('gt_in_room', onRoom);
                socket.off('room_closed', onClosed);
                socket.off('gt_removed', onRemoved);
                socket.off('gt_refused', onRefused);
            };
        });
        return () => cleanups.forEach((clean) => clean());
    }, [navigate]);

    // Back on a menu page: not in a room any more
    useEffect(() => {
        if (NOT_IN_A_GAME.includes(pathname)) { setGame(null); setOpen(false); }
    }, [pathname]);

    const loadPlayers = useCallback(async () => {
        if (!game) return;
        const answer = await ask(game.socket, 'gt_players', { roomCode: game.roomCode });
        setPlayers(answer.players || []);
        setCanRemove(!!answer.canRemove);
        if (answer.message) setError(answer.message);
    }, [game]);

    const openList = () => {
        setView('list');
        setError('');
        setOpen(true);
        loadPlayers();
    };
    const pick = (player, nextView) => {
        setTarget(player);
        setReason('');
        setNote('');
        setError('');
        setView(nextView);
    };

    const sendReport = async (e) => {
        e.preventDefault();
        if (!reason) { setError('Pick what happened.'); return; }
        setBusy(true);
        const answer = await ask(game.socket, 'gt_report', { roomCode: game.roomCode, playerId: target?.id || null, reason, note });
        setBusy(false);
        if (answer.ok) setView('sent');
        else setError(answer.message || "That didn't send. Please try again.");
    };
    const remove = async () => {
        setBusy(true);
        const answer = await ask(game.socket, 'gt_remove', { roomCode: game.roomCode, playerId: target.id });
        setBusy(false);
        if (!answer.ok) { setError(answer.message || "That didn't work. Please try again."); return; }
        setError('');
        setView('list');
        loadPlayers();
    };

    const tellVoice = async (isOn) => (await ask(game.socket, 'gt_voice', { roomCode: game.roomCode, ok: isOn })).ok === true;

    if (!game) return null;

    const others = players.filter((p) => !p.isYou);
    return (
        <>
            <button type="button" className="gt-key" onClick={openList} aria-label="Report a player, or change the AI voice" title="Report a player, or change the AI voice">
                <FlagIcon />
            </button>

            <Modal show={open} onHide={() => setOpen(false)} centered scrollable className="gt-safety" backdropClassName="gt-safety-backdrop">
                <Modal.Header closeButton>
                    <Modal.Title className="fw-bold fs-5">
                        {view === 'report' ? `Report ${target ? target.name : 'the game'}` : view === 'remove' ? `Remove ${target.name}?` : view === 'sent' ? 'Report sent' : 'Keep it friendly'}
                    </Modal.Title>
                </Modal.Header>

                {view === 'list' && (
                    <Modal.Body>
                        <p className="small text-secondary mb-2">
                            Did someone do something that isn't OK? Report it, and the people who run Game Temple will look at it.
                            {canRemove && ' You joined first, so you can also remove a player.'}
                        </p>
                        <ul className="gt-safety-list">
                            {others.map((player) => (
                                <li key={player.id}>
                                    <span className="gt-safety-name">{player.name}{!player.isHere && <small> (left)</small>}</span>
                                    <Button size="sm" variant="outline-secondary" onClick={() => pick(player, 'report')}>Report</Button>
                                    {canRemove && player.isHere && <Button size="sm" variant="outline-danger" onClick={() => pick(player, 'remove')}>Remove</Button>}
                                </li>
                            ))}
                            <li>
                                <span className="gt-safety-name">{others.length ? 'Something in the game' : 'Nobody else is here yet. Report something in the game:'}</span>
                                <Button size="sm" variant="outline-secondary" onClick={() => pick(null, 'report')}>Report</Button>
                            </li>
                        </ul>
                        {error && <p className="text-danger small fw-bold mb-0 mt-2">{error}</p>}
                        <VoiceSwitch tellGame={tellVoice} />
                    </Modal.Body>
                )}

                {view === 'report' && (
                    <Form onSubmit={sendReport}>
                        <Modal.Body>
                            <p className="fw-bold mb-2">What happened?</p>
                            {REASONS.map(({ id, label }) => (
                                <Form.Check key={id} type="radio" name="gt-report-reason" id={`gt-report-${id}`} label={label} checked={reason === id} onChange={() => { setReason(id); setError(''); }} className="mb-1" />
                            ))}
                            <Form.Control
                                as="textarea"
                                rows={2}
                                maxLength={300}
                                className="mt-2"
                                style={{ fontSize: '16px' }}
                                value={note}
                                onChange={(e) => setNote(e.target.value)}
                                placeholder="Anything else we should know? (optional)"
                                aria-label="Anything else we should know?"
                            />
                            {target && <p className="small text-secondary mt-2 mb-0">We'll get this, their name, and what they typed in this room. They won't know who reported them.</p>}
                            {error && <p className="text-danger small fw-bold mb-0 mt-2">{error}</p>}
                        </Modal.Body>
                        <Modal.Footer className="flex-nowrap">
                            <Button variant="outline-secondary" className="w-50 fw-bold" onClick={() => setView('list')}>Back</Button>
                            <Button type="submit" variant="primary" className="w-50 fw-bold" disabled={busy}>Send report</Button>
                        </Modal.Footer>
                    </Form>
                )}

                {view === 'remove' && (
                    <>
                        <Modal.Body>
                            <p className="mb-0">{target.name} leaves the game right away, and their phone can't come back into this room.</p>
                            {error && <p className="text-danger small fw-bold mb-0 mt-2">{error}</p>}
                        </Modal.Body>
                        <Modal.Footer className="flex-nowrap">
                            <Button variant="outline-secondary" className="w-50 fw-bold" onClick={() => setView('list')}>Back</Button>
                            <Button variant="danger" className="w-50 fw-bold" onClick={remove} disabled={busy}>Remove</Button>
                        </Modal.Footer>
                    </>
                )}

                {view === 'sent' && (
                    <>
                        <Modal.Body>
                            <p className="mb-0">
                                Thank you. We'll look at it soon.
                                {target && canRemove && ` You can also remove ${target.name} from this room.`}
                                {target && !canRemove && ' If you want to leave, go back to the menu with the Game Temple logo.'}
                            </p>
                        </Modal.Body>
                        <Modal.Footer className="flex-nowrap">
                            {target && canRemove && <Button variant="outline-danger" className="w-50 fw-bold" onClick={() => pick(target, 'remove')}>Remove</Button>}
                            <Button variant="primary" className="w-100 fw-bold" onClick={() => setOpen(false)}>Done</Button>
                        </Modal.Footer>
                    </>
                )}
            </Modal>
        </>
    );
}
