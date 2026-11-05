import React, { useState } from 'react';
import { Alert, Button, Card, Form, Spinner } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { setToken } from '../../auth.js';

const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
const LOGIN_URL = `${isLocal ? 'http://localhost:5005' : 'https://game-temple-backend.onrender.com'}/api/admin/login`;

/**
 * 🔑 The owner signs in with their game-temple.org account, to see the games and decks hidden from the
 * public. The password goes straight to Game Temple's server; only its sign-in token is kept here.
 */
export default function SignIn() {
    const navigate = useNavigate();
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
            const response = await fetch(LOGIN_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password }),
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(data.message || "Couldn't sign in.");
            if (data.user?.role !== 'owner') throw new Error('Only the owner signs in here.');
            setToken(data.token);
            navigate('/topcast');
        } catch (err) {
            setError(err.message === 'Failed to fetch' ? "Couldn't reach the server. It may be waking up, so try again in a minute." : err.message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="page-container">
            <Card className="main-card">
                <Card.Header className="main-card-header">Owner sign in</Card.Header>
                <Card.Body className="p-4">
                    <p className="small text-muted">Use your game-temple.org account. Nothing here needs a login to play.</p>
                    {error && <Alert variant="danger" className="py-2">{error}</Alert>}
                    <Form onSubmit={handleSubmit}>
                        <Form.Group className="mb-3" controlId="signin-username">
                            <Form.Label className="fw-bold small">Username</Form.Label>
                            <Form.Control value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoCapitalize="none" required />
                        </Form.Group>
                        <Form.Group className="mb-3" controlId="signin-password">
                            <Form.Label className="fw-bold small">Password</Form.Label>
                            <Form.Control type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
                        </Form.Group>
                        <Button type="submit" className="w-100 fw-bold" disabled={busy}>
                            {busy ? <Spinner animation="border" size="sm" /> : 'Sign in'}
                        </Button>
                    </Form>
                </Card.Body>
            </Card>
        </div>
    );
}
