import React, { useEffect, useState } from 'react';
import { Card, Form, Button, Alert, Spinner, Nav, Badge } from 'react-bootstrap';
import { adminFetch, signIn, signOut, getToken } from './adminApi.js';
import UsersPage from './UsersPage.jsx';
import ContentPage from './ContentPage.jsx';
import DashboardPage from './DashboardPage.jsx';
import GamesPage from './GamesPage.jsx';
import ReportsPage from './ReportsPage.jsx';
import NewsQuizPage from './NewsQuizPage.jsx';
import { onAuthChange } from '../../auth.js';

/**
 * 🔐 game-temple.org/admin. Sign in, then:
 *   Dashboard -> reports: Performance (top Couch Cast responses so far) and Library (how much content there is)
 *   Content   -> edit cards, questions and topics for the games and decks you manage (stage 3)
 *   News quiz -> owner only: each week's questions for the news quiz, and putting a deck up
 *   Games     -> owner only: hide and show games and decks
 *   Reports   -> owner only: what players reported, and blocked phones
 *   Users     -> owner only: add accounts and choose which games/decks each admin manages
 */
export default function AdminApp() {
    const [user, setUser] = useState(null);
    const [catalog, setCatalog] = useState([]);
    const [checking, setChecking] = useState(!!getToken());
    const [trouble, setTrouble] = useState('');
    const [tab, setTab] = useState('dashboard');
    const [openReports, setOpenReports] = useState(0);
    const [newsOpened, setNewsOpened] = useState(false);
    useEffect(() => { if (tab === 'news') setNewsOpened(true); }, [tab]);

    // Already signed in on this tab? Pick the session back up.
    // (If the server can't answer, that's no reason to ask for the password again: say so, and offer another try.)
    const pickUp = () => {
        if (!getToken()) return;
        setChecking(true);
        setTrouble('');
        adminFetch('/me')
            .then(({ user: me }) => setUser(me))
            .catch((err) => { setUser(null); if (!err.signedOut) setTrouble(err.message); })
            .finally(() => setChecking(false));
    };
    useEffect(pickUp, []);

    // Signed out somewhere else (the key in the nav bar, or an expired token)
    useEffect(() => onAuthChange(() => { if (!getToken()) { setUser(null); setTrouble(''); } }), []);

    useEffect(() => {
        if (user) adminFetch('/catalog').then(({ games }) => setCatalog(games)).catch(() => {});
    }, [user]);

    // The number of reports waiting, on the Reports tab
    useEffect(() => {
        if (user?.role !== 'owner') return;
        adminFetch('/reports').then(({ reports }) => setOpenReports((reports || []).filter((r) => r.status === 'open').length)).catch(() => {});
    }, [user]);

    const handleSignOut = () => {
        signOut();
        setUser(null);
    };

    if (checking) {
        return <div className="page-container"><Spinner animation="border" variant="light" /></div>;
    }
    if (!user && trouble) {
        return (
            <div className="page-container">
                <Card className="main-card">
                    <Card.Header className="main-card-header">Game Temple Admin</Card.Header>
                    <Card.Body>
                        <Alert variant="warning">{trouble}</Alert>
                        <Button variant="primary" className="gt-btn-glossy w-100 fw-bold" onClick={pickUp}>Try again</Button>
                    </Card.Body>
                </Card>
            </div>
        );
    }
    if (!user) return <SignIn onSignedIn={setUser} />;

    const isOwner = user.role === 'owner';
    const maxWidth = tab === 'news' ? '1500px' : '1000px';   // 📰 the news quiz's table has a lot of columns

    return (
        <div className="page-container" style={{ maxWidth, width: '100%', margin: '0 auto' }}>
            {/* The admin site is a work screen, not a game card: let it use the full width */}
            <Card className="main-card w-100" style={{ maxWidth }}>
                <Card.Header className="main-card-header d-flex justify-content-between align-items-center flex-wrap gap-2">
                    <span>Game Temple Admin</span>
                    <span className="d-flex align-items-center gap-2 small">
                        <span className="text-white">{user.displayName}</span>
                        <Badge bg={isOwner ? 'warning' : 'light'} text="dark" className="text-uppercase">{user.role}</Badge>
                        <Button size="sm" variant="outline-light" onClick={handleSignOut}>Sign out</Button>
                    </span>
                </Card.Header>
                <Card.Body className="text-start">
                    <Nav variant="tabs" activeKey={tab} onSelect={(key) => setTab(key)} className="mb-3">
                        <Nav.Item><Nav.Link eventKey="dashboard">📊 Dashboard</Nav.Link></Nav.Item>
                        <Nav.Item><Nav.Link eventKey="content">🃏 Content</Nav.Link></Nav.Item>
                        {isOwner && <Nav.Item><Nav.Link eventKey="news">📰 News quiz</Nav.Link></Nav.Item>}
                        {isOwner && <Nav.Item><Nav.Link eventKey="games">🎮 Games</Nav.Link></Nav.Item>}
                        {isOwner && (
                            <Nav.Item>
                                <Nav.Link eventKey="reports">🚩 Reports{openReports > 0 && <Badge bg="danger" className="ms-1">{openReports}</Badge>}</Nav.Link>
                            </Nav.Item>
                        )}
                        {isOwner && <Nav.Item><Nav.Link eventKey="users">👥 Users</Nav.Link></Nav.Item>}
                    </Nav>

                    {tab === 'dashboard' && <DashboardPage />}

                    {tab === 'content' && <ContentPage />}

                    {/* Once it's been opened it stays, out of sight, so a half-written question isn't lost by looking at another tab */}
                    {(tab === 'news' || newsOpened) && isOwner && <div hidden={tab !== 'news'}><NewsQuizPage /></div>}

                    {tab === 'games' && isOwner && <GamesPage />}

                    {tab === 'reports' && isOwner && <ReportsPage onChange={setOpenReports} />}

                    {tab === 'users' && isOwner && <UsersPage me={user} catalog={catalog} />}
                </Card.Body>
            </Card>
        </div>
    );
}

function SignIn({ onSignedIn }) {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
            onSignedIn(await signIn(username, password));
        } catch (err) {
            setError(err.message);
            setPassword('');
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="page-container">
            <Card className="main-card">
                <Card.Header className="main-card-header">Admin Sign In</Card.Header>
                <Card.Body>
                    <Form onSubmit={handleSubmit} className="text-start">
                        <Form.Group className="mb-3">
                            <Form.Label className="fw-bold small text-secondary">Username</Form.Label>
                            <Form.Control value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoCapitalize="none" required />
                        </Form.Group>
                        <Form.Group className="mb-3">
                            <Form.Label className="fw-bold small text-secondary">Password</Form.Label>
                            <Form.Control type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
                        </Form.Group>
                        {error && <Alert variant="danger" className="py-2">{error}</Alert>}
                        <Button type="submit" variant="primary" className="gt-btn-glossy w-100 fw-bold" disabled={busy}>
                            {busy ? <Spinner size="sm" animation="border" /> : 'Sign in'}
                        </Button>
                    </Form>
                </Card.Body>
            </Card>
        </div>
    );
}
