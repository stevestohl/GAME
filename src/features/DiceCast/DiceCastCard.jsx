import React from 'react';
import { BoxIcon } from './DiceCastIcons.jsx';
import { NUMBER_BOXES, COMBO_BOXES, TOP_BONUS, TOP_BONUS_AT, cardTotals } from './diceCastShared.js';

/**
 * 📱 A player's card on their phone: the numbers up top with the bonus filling up under them, the combinations
 * below, each a tile. On your turn, after a roll, every open tile shows what your dice would score there: tap one
 * to pick it (the TV lights it up too), then the button under the card fills it.
 *
 *   card:     box -> points, for the boxes filled so far
 *   options:  box -> points for the open boxes with these dice (null when it isn't your roll)
 *   selected: the picked box; onSelect(box) when a tile is tapped (leave it out for a card you can only look at)
 *   justFilled: the box filled a moment ago, for a little pop
 */
export default function DiceCastCard({ card = {}, options = null, selected = null, onSelect, justFilled = null, compact = false }) {
    // Everything fits one phone screen during your turn: number tiles three across, combinations two across
    const totals = cardTotals(card);
    const toGo = Math.max(0, TOP_BONUS_AT - totals.top);
    const tile = (box, wide) => {
        const filled = card[box.id] !== undefined;
        const preview = !filled && options ? options[box.id] : undefined;
        const canPick = !!onSelect && !filled && preview !== undefined;
        const value = filled ? card[box.id] : preview;
        const state = filled ? 'is-filled' : preview !== undefined ? (preview > 0 ? 'is-scoring' : 'is-zero') : 'is-open';
        return (
            <button
                key={box.id}
                type="button"
                className={`dc-box ${state} ${selected === box.id ? 'is-selected' : ''} ${justFilled === box.id ? 'is-just' : ''} ${wide ? 'is-wide' : ''}`}
                disabled={!canPick}
                aria-pressed={canPick ? selected === box.id : undefined}
                aria-label={`${box.name}: ${filled ? `${card[box.id]} points, filled` : preview !== undefined ? `${preview} points with these dice` : box.hint}`}
                onClick={() => canPick && onSelect(selected === box.id ? null : box.id)}
            >
                <BoxIcon box={box.id} className="dc-box-icon" />
                {/* The number boxes' die face says which they are; the combinations have their names */}
                {wide && <span className="dc-box-name">{box.name}</span>}
                <span className="dc-box-value">{value !== undefined ? value : ''}</span>
            </button>
        );
    };
    return (
        <div className={`dc-card ${compact ? 'is-compact' : ''}`}>
            <div className="dc-card-top">{NUMBER_BOXES.map((b) => tile(b, false))}</div>
            <div className="dc-bonus" aria-label={totals.bonus ? `Top bonus earned: ${TOP_BONUS} points` : `${toGo} more in the numbers for the ${TOP_BONUS} point bonus`}>
                <div className="dc-bonus-bar"><span style={{ width: `${Math.min(100, (totals.top / TOP_BONUS_AT) * 100)}%` }} /></div>
                <span className="dc-bonus-text">
                    {totals.bonus ? <>Bonus <strong>+{TOP_BONUS}</strong></> : <>Numbers {totals.top} / {TOP_BONUS_AT} for <strong>+{TOP_BONUS}</strong></>}
                </span>
            </div>
            <div className="dc-card-combos">{COMBO_BOXES.map((b) => tile(b, true))}</div>
            <div className="dc-card-total">
                <span>{totals.filled} of 13 filled</span>
                <span>Total <strong>{totals.total}</strong></span>
            </div>
        </div>
    );
}
