import React, { useEffect, useState } from 'react';
import { Card, Alert, Spinner } from 'react-bootstrap';
import { adminFetch } from './adminApi.js';
import FuelGauge from './FuelGauge.jsx';
import '../../styles/voicestorage.css';

/**
 * ⛽ The Library tab's gauges for how much narration is left (owner only), above the saved lines' gauge (VoiceStorage.jsx).
 * Each is a fuel gauge: F is a full allowance, and the needle falls toward E as it's used.
 * - Today: the game's own daily allowance, in letters (tts_controller.js, TTS_DAILY_CHAR_LIMIT on Render). The count lives
 *   in the server's memory, so it starts over at midnight server time and whenever the server restarts (a deploy). Once
 *   it's used up, new lines are read by the device's own voice; lines already saved still play in the AI voice.
 * - This month: the ElevenLabs account's credits, as ElevenLabs reports them, until the plan starts over.
 * GET /api/admin/dashboard/voice-allowance (admin_dashboard_controller.js), read again every minute while the page is open.
 */

// 🎨 By how much is left: the accent, then the status warning and critical colors (the track is a light tint of the same)
const LEVELS = [
    { from: 0.25, fill: '#2a78d6', track: '#dce8f8', label: 'Plenty left' },
    { from: 0.1, fill: '#fbb315', track: '#fdeecb', icon: '⚠️', label: 'Running low' },
    { from: -Infinity, fill: '#dc3c3d', track: '#f7d6d6', icon: '⛔', label: 'Almost out' },
];
const REFRESH_MS = 60e3;
const TYPICAL_LINE = { letters: 100, credits: 20 };   // less than this left is as good as none

const fmt = (n) => Number(n || 0).toLocaleString();
const clock = (iso) => new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
const dateAndTime = (iso) => new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

export default function VoiceAllowance() {
    const [allowance, setAllowance] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        let current = true;
        const read = () => adminFetch('/dashboard/voice-allowance')
            .then((result) => {
                if (!current) return;
                if (typeof result?.today?.limit !== 'number') throw new Error("The server doesn't have the narration gauges yet. If it was just updated, try again in a few minutes.");
                setAllowance(result);
                setError('');
            })
            .catch((err) => { if (current) setError(err.message); });
        read();
        const timer = setInterval(() => { if (!document.hidden) read(); }, REFRESH_MS);
        return () => { current = false; clearInterval(timer); };
    }, []);

    return (
        <section className="d-flex flex-column gap-3">
            <h5 className="text-dark mb-0">⛽ Narration left</h5>
            <Card className="border shadow-sm admin-voice-card">
                <Card.Body>
                    {!allowance ? (
                        error ? <Alert variant="danger" className="py-2 mb-0">{error}</Alert> : <Spinner animation="border" size="sm" />
                    ) : (
                        <div className="admin-allowance">
                            <Today today={allowance.today} />
                            <Month month={allowance.month} />
                        </div>
                    )}
                    {allowance && error && <div className="small text-danger mt-2">{error}</div>}
                </Card.Body>
            </Card>
        </section>
    );
}

// 📅 The game's own daily allowance on the server, in letters
function Today({ today }) {
    const { used, limit, roomLimit, countingSince, restartedToday, resetsAt } = today;
    return (
        <Allowance heading="Today, on the game server" name="Today's narration" used={used} limit={limit} unit="letters"
            out="Out: new lines get the device's voice until it starts over. Saved lines still play.">
            <div className="small text-muted">Starts over at {clock(resetsAt)}, or when the server restarts</div>
            {restartedToday && <div className="small text-muted">Counting since the server started at {clock(countingSince)}</div>}
            <div className="small text-muted">Each game room can also use up to {fmt(roomLimit)} letters</div>
        </Allowance>
    );
}

// 🗓️ The ElevenLabs account's month, in credits
function Month({ month }) {
    if (month.error) {
        return (
            <div className="admin-allowance-part">
                <span className="admin-library-heading">This month, on ElevenLabs</span>
                <Alert variant="warning" className="py-2 mb-0 small">{month.error}</Alert>
            </div>
        );
    }
    const { used, limit, tier, status, resetsAt } = month;
    const plan = tier ? `${tier.charAt(0).toUpperCase()}${tier.slice(1).replace(/_/g, ' ')} plan` : '';
    return (
        <Allowance heading="This month, on ElevenLabs" name="This month's ElevenLabs credits" used={used} limit={limit} unit="credits"
            out="Out: the narrator uses the device's voice until the plan starts over.">
            {resetsAt && <div className="small text-muted">{plan ? `${plan} · s` : 'S'}tarts over {dateAndTime(resetsAt)}</div>}
            {status && status !== 'active' && <div className="small text-danger">ElevenLabs says the plan is {status.replace(/_/g, ' ')}</div>}
        </Allowance>
    );
}

// ⛽ One fuel gauge with what's left beside it
function Allowance({ heading, name, used, limit, unit, out, children }) {
    const leftAmount = Math.max(limit - used, 0);
    const left = limit ? leftAmount / limit : 0;
    const level = LEVELS.find((l) => left > l.from);
    const isOut = leftAmount < TYPICAL_LINE[unit];
    const status = isOut ? { icon: '⛔', label: out } : level;
    const usedPct = limit ? Math.round((Math.min(used, limit) / limit) * 100) : 0;

    return (
        <div className="admin-allowance-part">
            <span className="admin-library-heading">{heading}</span>
            <div className="admin-allowance-row">
                <FuelGauge full={left} level={level} redZone={[0, 0.1]} name={name}
                    label={`${fmt(leftAmount)} of ${fmt(limit)} ${unit} left`} />
                <div className="admin-voice-figures">
                    <div className="d-flex align-items-baseline gap-2">
                        <span className="admin-total-number">{fmt(leftAmount)}</span>
                        <span className="text-dark">{unit} left</span>
                    </div>
                    <div className="text-dark">{fmt(used)} of {fmt(limit)} used ({usedPct}%)</div>
                    {children}
                    <div className="admin-voice-status">{status.icon && <span aria-hidden="true">{status.icon} </span>}{status.label}</div>
                </div>
            </div>
        </div>
    );
}
