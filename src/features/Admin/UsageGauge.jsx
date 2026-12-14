import React from 'react';

/**
 * 🍩 A half-donut for the admin Library tab's narrator cards (VoiceAllowance.jsx, VoiceStorage.jsx), read like a dashboard
 * meter: the arc fills from the left as the allowance (or the store) is used, the amount used sits in the middle, and 0 and
 * the limit sit at the ends. `format` writes the amounts (counts by default; sizes for the store).
 * Styles in voicestorage.css.
 */
const W = 240;
const H = 150;
const CX = W / 2;
const CY = 124;
const R = 92;
const THICK = 34;
const TRACK = '#e8e7e4';

const fmt = (n) => Number(n || 0).toLocaleString();
const at = (fraction) => {
    const angle = Math.PI * (1 - Math.min(Math.max(fraction, 0), 1));
    return [CX + R * Math.cos(angle), CY - R * Math.sin(angle)];
};
const arc = (from, to) => {
    const [x1, y1] = at(from);
    const [x2, y2] = at(to);
    return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${R} ${R} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
};

export default function UsageGauge({ used, limit, color, name, unit = '', caption = `${unit} used`, format = fmt }) {
    const fraction = limit > 0 ? Math.min(Math.max(used / limit, 0), 1) : 0;
    const label = `${format(used)} of ${format(limit)}${unit ? ` ${unit}` : ''} used`;
    return (
        <svg className="admin-usage-gauge" viewBox={`0 0 ${W} ${H}`} role="meter" aria-valuemin={0} aria-valuemax={limit}
            aria-valuenow={Math.min(used, limit)} aria-label={`${name}: ${label}`}>
            <title>{label}</title>
            <path d={arc(0, 1)} fill="none" stroke={TRACK} strokeWidth={THICK} />
            {fraction > 0 && <path d={arc(0, fraction)} fill="none" stroke={color} strokeWidth={THICK} />}
            <text x={CX} y={CY - 44} textAnchor="middle" className="admin-usage-caption">{caption}</text>
            <text x={CX} y={CY - 2} textAnchor="middle" className="admin-usage-number">{format(used)}</text>
            <text x={CX - R - THICK / 2} y={CY + 20} textAnchor="start" className="admin-usage-end">0</text>
            <text x={CX + R + THICK / 2} y={CY + 20} textAnchor="end" className="admin-usage-end">{format(limit)}</text>
        </svg>
    );
}
