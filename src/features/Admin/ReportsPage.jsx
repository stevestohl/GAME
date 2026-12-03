import React, { useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Spinner } from 'react-bootstrap';
import { adminFetch } from './adminApi.js';

const REASONS = {
    language: 'Hateful or offensive words',
    sexual: 'Something sexual',
    bullying: 'Bullying or threats',
    cheating: 'Cheating or spoiling the game',
    other: 'Something else',
};

/**
 * 🚩 Owner only: what players reported (the flag on their phones), and the phones that are blocked.
 * Blocking a phone keeps it out of every game.
 */
export default function ReportsPage({ onChange }) {
    const [data, setData] = useState(null);
    const [error, setError] = useState('');

    const show = (next) => {
        setData(next);
        onChange?.(next.reports.filter((r) => r.status === 'open').length);
    };
    const call = (path, options) => {
        setError('');
        return adminFetch(path, options)
            .then((next) => {
                // A server from before reports answers with a web page, not a list
                if (!Array.isArray(next?.reports)) throw new Error("The server doesn't have reports yet. If it was just updated, try again in a few minutes.");
                show(next);
            })
            .catch((err) => setError(err.message));
    };
    useEffect(() => { call('/reports'); }, []);

    if (!data) return error ? <Alert variant="danger">{error}</Alert> : <Spinner animation="border" />;

    const block = (report) => {
        if (!window.confirm(`Block ${report.reportedName}'s phone from every game?`)) return;
        call(`/reports/${report.id}`, { method: 'PATCH', body: { blocked: true, status: 'done' } });
    };

    return (
        <div>
            {error && <Alert variant="danger" className="py-2" dismissible onClose={() => setError('')}>{error}</Alert>}
            <p className="text-muted small">Try to look at each report within a day. Blocking a phone keeps it out of every game.</p>

            {data.reports.length === 0 && <p>No reports. 🎉</p>}
            {data.reports.map((report) => (
                <Card key={report.id} className={`mb-3 ${report.status === 'done' ? 'opacity-50' : ''}`}>
                    <Card.Body>
                        <div className="d-flex justify-content-between align-items-start flex-wrap gap-2">
                            <div>
                                <span className="fw-bold fs-5">{report.reportedName || 'The game itself'}</span>
                                {report.status === 'done' && <Badge bg="success" className="ms-2">Done</Badge>}
                                {report.isBlocked && <Badge bg="dark" className="ms-2">Phone blocked</Badge>}
                                <div className="small text-muted">
                                    {REASONS[report.reason] || report.reason} · {report.game}, room {report.roomCode} · {new Date(report.createdAt).toLocaleString()}
                                    {report.reporterName && ` · reported by ${report.reporterName}`}
                                </div>
                            </div>
                            <div className="d-flex gap-2 flex-wrap">
                                {report.canBlock && !report.isBlocked && <Button size="sm" variant="outline-danger" onClick={() => block(report)}>Block this phone</Button>}
                                {report.canBlock && report.isBlocked && <Button size="sm" variant="outline-secondary" onClick={() => call(`/reports/${report.id}`, { method: 'PATCH', body: { blocked: false } })}>Unblock</Button>}
                                {report.status === 'open'
                                    ? <Button size="sm" variant="primary" onClick={() => call(`/reports/${report.id}`, { method: 'PATCH', body: { status: 'done' } })}>Mark done</Button>
                                    : <Button size="sm" variant="outline-secondary" onClick={() => call(`/reports/${report.id}`, { method: 'PATCH', body: { status: 'open' } })}>Reopen</Button>}
                            </div>
                        </div>
                        {report.note && <p className="mb-1 mt-2">“{report.note}”</p>}
                        {report.recentTexts.length > 0 && (
                            <div className="small mt-2">
                                <strong>What they typed:</strong>
                                <ul className="mb-0">{report.recentTexts.map((text, i) => <li key={i}>{text}</li>)}</ul>
                            </div>
                        )}
                    </Card.Body>
                </Card>
            ))}

            {data.blocked.length > 0 && (
                <>
                    <h2 className="fs-5 fw-bold mt-4">Blocked phones</h2>
                    <ul className="list-unstyled">
                        {data.blocked.map((phone) => (
                            <li key={phone.id} className="d-flex align-items-center gap-2 mb-2">
                                <span>{phone.name || 'No name'} <span className="text-muted small">since {new Date(phone.createdAt).toLocaleDateString()}</span></span>
                                <Button size="sm" variant="outline-secondary" onClick={() => call(`/blocked/${phone.id}`, { method: 'DELETE' })}>Unblock</Button>
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </div>
    );
}
