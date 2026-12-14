import React, { useEffect, useState } from 'react';
import { Card, Alert, Spinner } from 'react-bootstrap';
import { adminFetch } from './adminApi.js';
import UsageGauge from './UsageGauge.jsx';
import '../../styles/voicestorage.css';

/**
 * ⛽ The Library tab's gauges for how much narration is left (owner only), above the saved lines' gauge (VoiceStorage.jsx).
 * Each is a half-donut that fills as the allowance is used (UsageGauge.jsx), with when it resets under it. Words only show
 * up when it's running low.
 * - Today: the game's own daily allowance, in letters (tts_controller.js, TTS_DAILY_CHAR_LIMIT on Render). The count lives
 *   in the server's memory, so it starts over at midnight server time and whenever the server restarts (a deploy). Once
 *   it's used up, new lines are read by the device's own voice; lines already saved still play in the AI voice.
 * - This month: the ElevenLabs account's credits, as ElevenLabs reports them, until the plan starts over.
 * GET /api/admin/dashboard/voice-allowance (admin_dashboard_controller.js), read again every minute while the page is open.
 */

// 🎨 By how much is left: the accent, then the status warning and critical colors (with a word only for those two)
const LEVELS = [
    { from: 0.25, fill: '#2a78d6' },
    { from: 0.1, fill: '#fbb315', icon: '⚠️', label: 'Running low' },
    { from: -Infinity, fill: '#dc3c3d', icon: '⛔', label: 'Almost out' },
];
const REFRESH_MS = 60e3;
const TYPICAL_LINE = { letters: 100, credits: 20 };   // less than this left is as good as none

const clock = (iso) => new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
const dayAndTime = (iso) => `${new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} at ${clock(iso)}`;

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
            <h5 className="text-dark text-center mb-0">Narration left</h5>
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
    const { used, limit, resetsAt } = today;
    return (
        <Allowance heading="Today, on the game server" name="Today's narration" used={used} limit={limit} unit="letters"
            out="Out: new lines get the device's voice until it starts over. Saved lines still play.">
            <div className="small text-muted">Resets at {clock(resetsAt)}</div>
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
    const { used, limit, status, resetsAt } = month;
    return (
        <Allowance heading="This month, on ElevenLabs" name="This month's ElevenLabs credits" used={used} limit={limit} unit="credits"
            out="Out: the narrator uses the device's voice until the plan starts over.">
            {resetsAt && <div className="small text-muted">Resets {dayAndTime(resetsAt)}</div>}
            {status && status !== 'active' && <div className="small text-danger">ElevenLabs says the plan is {status.replace(/_/g, ' ')}</div>}
        </Allowance>
    );
}

// 🍩 One gauge, when it resets, and a warning only when it's running low (the gauge shows plenty left by itself)
function Allowance({ heading, name, used, limit, unit, out, children }) {
    const leftAmount = Math.max(limit - used, 0);
    const left = limit ? leftAmount / limit : 0;
    const level = LEVELS.find((l) => left > l.from);
    const isOut = leftAmount < TYPICAL_LINE[unit];
    const warning = isOut ? { icon: '⛔', label: out } : level.label ? level : null;

    return (
        <div className="admin-allowance-part">
            <span className="admin-library-heading">{heading}</span>
            <UsageGauge used={used} limit={limit} color={level.fill} unit={unit} name={name} />
            {children}
            {warning && <div className="admin-voice-status"><span aria-hidden="true">{warning.icon} </span>{warning.label}</div>}
        </div>
    );
}
