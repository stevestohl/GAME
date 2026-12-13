import React, { useEffect, useState } from 'react';
import { Card, Alert, Spinner, Button } from 'react-bootstrap';
import { adminFetch } from './adminApi.js';
import '../../styles/voicestorage.css';

/**
 * 🎙️ The Library tab's gauge for the narrator's saved lines (owner only). Each line the AI voice reads is paid for once
 * and then played from the database (controllers/voiceStore.js), so this shows how full that store is, like a fuel gauge
 * from E to F. Nothing is deleted on its own: Clean up deletes the lines no game has played in 90 days, and a game that
 * needs one of them again records it again (which uses ElevenLabs credits). Once the store is full, new lines still
 * play but aren't kept, so each one is paid for every time it's said.
 * GET /api/admin/dashboard/voice-lines, POST /api/admin/dashboard/voice-lines/cleanup (admin_dashboard_controller.js).
 */

// 🎨 The fill says how full (accent, then the status warning and critical colors); the track is a light tint of the same
const LEVELS = [
    { upTo: 0.75, fill: '#2a78d6', track: '#dce8f8' },
    { upTo: 0.9, fill: '#fbb315', track: '#fdeecb', icon: '⚠️', label: 'Getting full: time to clean up' },
    { upTo: Infinity, fill: '#dc3c3d', track: '#f7d6d6', icon: '⛔', label: 'Almost full: clean up soon' },
];
const TYPICAL_LINE = 50e3;   // bytes: about one line (3 seconds of speech)

const fmt = (n) => Number(n || 0).toLocaleString();
const size = (bytes) => (bytes >= 1e6 ? `${(bytes / 1e6).toFixed(1)} MB` : `${Math.round(bytes / 1e3)} KB`);
const plural = (n, noun) => `${fmt(n)} ${noun}${n === 1 ? '' : 's'}`;

export default function VoiceStorage() {
    const [storage, setStorage] = useState(null);
    const [error, setError] = useState('');
    const [cleaning, setCleaning] = useState(false);
    const [cleared, setCleared] = useState(null);

    useEffect(() => {
        let current = true;
        adminFetch('/dashboard/voice-lines')
            .then((result) => {
                if (!current) return;
                if (typeof result?.capacityBytes !== 'number') throw new Error("The server doesn't have the voice store yet. If it was just updated, try again in a few minutes.");
                setStorage(result);
            })
            .catch((err) => { if (current) setError(err.message); });
        return () => { current = false; };
    }, []);

    const cleanUp = async () => {
        const { unplayed, unplayedDays } = storage;
        if (!window.confirm(`Delete the ${plural(unplayed.lines, 'saved line')} no game has played in ${unplayedDays} days (${size(unplayed.bytes)})?\n\n`
            + 'A game that needs one of them again will record it again, which uses ElevenLabs credits.')) return;
        setCleaning(true);
        setCleared(null);
        try {
            const result = await adminFetch('/dashboard/voice-lines/cleanup', { method: 'POST' });
            setStorage(result.storage);
            setCleared(result.cleared);
            setError('');
        } catch (err) {
            setError(err.message);
        } finally {
            setCleaning(false);
        }
    };

    return (
        <section className="d-flex flex-column gap-3">
            <h5 className="text-dark mb-0">🎙️ Narrator's saved lines</h5>
            <Card className="border shadow-sm admin-voice-card">
                <Card.Body>
                    {!storage ? (
                        error ? <Alert variant="danger" className="py-2 mb-0">{error}</Alert> : <Spinner animation="border" size="sm" />
                    ) : (
                        <StorageBody storage={storage} error={error} cleaning={cleaning} cleared={cleared} onCleanUp={cleanUp} />
                    )}
                </Card.Body>
            </Card>
        </section>
    );
}

function StorageBody({ storage, error, cleaning, cleared, onCleanUp }) {
    const { bytes, lines, capacityBytes, unplayed, unplayedDays, since } = storage;
    const full = capacityBytes ? bytes / capacityBytes : 0;
    const level = LEVELS.find((l) => full < l.upTo);
    const isFull = bytes + TYPICAL_LINE > capacityBytes;
    const pct = full > 0 && full < 0.01 ? '<1' : String(Math.round(Math.min(full, 1) * 100));
    const status = isFull ? { icon: '⛔', label: "Full: new lines aren't being saved, so each one is paid for every time" } : level;

    return (
        <div className="admin-voice">
            <FuelGauge full={full} level={level} label={`${size(bytes)} of ${size(capacityBytes)} used (${pct}%)`} />

            <div className="admin-voice-figures">
                <div className="d-flex align-items-baseline gap-2">
                    <span className="admin-total-number">{pct}%</span>
                    <span className="text-dark">full</span>
                </div>
                <div className="text-dark">{size(bytes)} of {size(capacityBytes)}</div>
                <div className="small text-muted">
                    {plural(lines, 'line')} saved{since ? ` since ${new Date(since).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}` : ''}
                </div>
                {status.label && <div className="admin-voice-status"><span aria-hidden="true">{status.icon}</span> {status.label}</div>}
            </div>

            <div className="admin-voice-cleanup">
                <span className="admin-library-heading">Not played in {unplayedDays} days</span>
                <div className="text-dark">{unplayed.lines ? `${plural(unplayed.lines, 'line')} · ${size(unplayed.bytes)}` : 'None: every line has been played lately'}</div>
                <Button variant="outline-danger" size="sm" disabled={!unplayed.lines || cleaning} onClick={onCleanUp}>
                    {cleaning ? <Spinner animation="border" size="sm" /> : '🧹'} Clean up
                </Button>
                {cleared && <div className="small text-success">Deleted {plural(cleared.lines, 'line')} ({size(cleared.bytes)}).</div>}
                {error && <div className="small text-danger">{error}</div>}
            </div>
        </div>
    );
}

// ⛽ A half-moon gauge from E (empty) to F (full): the arc fills from the left, and a needle points at how full it is.
// The last tenth, by F, is marked in red.
const W = 200;
const CX = W / 2;
const CY = 116;
const R = 78;
const at = (fraction, radius = R) => {
    const angle = Math.PI * (1 - Math.min(Math.max(fraction, 0), 1));
    return [CX + radius * Math.cos(angle), CY - radius * Math.sin(angle)];
};
const arc = (from, to, radius = R) => {
    const [x1, y1] = at(from, radius);
    const [x2, y2] = at(to, radius);
    return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${radius} ${radius} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
};

function FuelGauge({ full, level, label }) {
    const [tipX, tipY] = at(full, R - 20);
    const ticks = [0, 0.25, 0.5, 0.75, 1];
    return (
        <svg className="admin-voice-gauge" viewBox={`0 0 ${W} 140`} role="meter" aria-valuemin={0} aria-valuemax={100}
            aria-valuenow={Math.round(Math.min(full, 1) * 100)} aria-label={`Narrator's saved lines: ${label}`}>
            <title>{label}</title>
            {/* The red zone by F, outside the track */}
            <path d={arc(0.9, 1, R + 15)} fill="none" stroke="#dc3c3d" strokeWidth="4" strokeLinecap="round" />
            {ticks.map((t) => {
                const [x1, y1] = at(t, R + 10);
                const [x2, y2] = at(t, R + (t === 0.5 ? 20 : 17));
                return <line key={t} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#8d8c86" strokeWidth={t === 0.5 ? 2 : 1.5} strokeLinecap="round" />;
            })}
            <path d={arc(0, 1)} fill="none" stroke={level.track} strokeWidth="16" strokeLinecap="round" />
            {full > 0 && <path d={arc(0, full)} fill="none" stroke={level.fill} strokeWidth="16" strokeLinecap="round" />}
            <text x={CX - R} y={CY + 19} textAnchor="middle" className="admin-voice-mark">E</text>
            <text x={CX + R} y={CY + 19} textAnchor="middle" className="admin-voice-mark">F</text>
            <text x={CX} y={CY - R - 24} textAnchor="middle" className="admin-voice-half">½</text>
            {/* The needle, with a white edge so it reads over the colored arc */}
            <line x1={CX} y1={CY} x2={tipX} y2={tipY} stroke="#ffffff" strokeWidth="6" strokeLinecap="round" />
            <line x1={CX} y1={CY} x2={tipX} y2={tipY} stroke="#2f2e2b" strokeWidth="3" strokeLinecap="round" />
            <circle cx={CX} cy={CY} r="8" fill="#2f2e2b" stroke="#ffffff" strokeWidth="2" />
        </svg>
    );
}
