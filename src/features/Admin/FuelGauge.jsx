import React from 'react';

/**
 * ⛽ A half-moon gauge from E (empty) to F (full) for the admin Library tab's narrator cards (VoiceStorage.jsx,
 * VoiceAllowance.jsx): the arc fills from the left, and a needle points at how full it is. `redZone` marks the end to
 * worry about: by F for a store that fills up, by E for an allowance that runs out. Styles in voicestorage.css.
 */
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

export default function FuelGauge({ full, level, label, name, redZone = [0.9, 1], className = '' }) {
    const [tipX, tipY] = at(full, R - 20);
    const ticks = [0, 0.25, 0.5, 0.75, 1];
    return (
        <svg className={`admin-voice-gauge ${className}`} viewBox={`0 0 ${W} 140`} role="meter" aria-valuemin={0} aria-valuemax={100}
            aria-valuenow={Math.round(Math.min(full, 1) * 100)} aria-label={`${name}: ${label}`}>
            <title>{label}</title>
            {/* The red zone, outside the track */}
            <path d={arc(redZone[0], redZone[1], R + 15)} fill="none" stroke="#dc3c3d" strokeWidth="4" strokeLinecap="round" />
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
