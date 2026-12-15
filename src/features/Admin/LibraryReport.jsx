import React, { useEffect, useState } from 'react';
import { Card, Alert, Spinner, Form } from 'react-bootstrap';
import { adminFetch } from './adminApi.js';
import VoiceStorage from './VoiceStorage.jsx';
import VoiceAllowance from './VoiceAllowance.jsx';

/**
 * 📚 The Dashboard's Library tab: how much content there is in every deck, shown to everyone who makes content, so a
 * thin deck (like Holiday) is there for all of them to see. "Added by" narrows it to what one person added. Editing
 * still stays within each person's own decks, on the Content tab, and TopCake's content is only shown to the owner.
 * The numbers come from GET /api/admin/dashboard/library (controllers/admin_dashboard_controller.js).
 * The owner also sees how much narration is left today and this month (VoiceAllowance.jsx) and how full the narrator's
 * saved lines are (VoiceStorage.jsx), after Game Temple's content.
 */
const WHO_KEY = 'gtAdminLibraryWho';   // the "Added by" choice, kept while this browser tab is open

export default function LibraryReport() {
    const [who, setWho] = useState(() => sessionStorage.getItem(WHO_KEY) || '');
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let current = true;   // a quicker answer for a later choice wins over a slow one for an earlier choice
        setLoading(true);
        adminFetch(`/dashboard/library${who ? `?createdBy=${encodeURIComponent(who)}` : ''}`)
            .then((result) => {
                // A server from before the Library report answers with a web page, not numbers: say so, don't go blank
                if (!Array.isArray(result?.sources)) throw new Error("The server doesn't have the Library report yet. If it was just updated, try again in a few minutes.");
                if (!current) return;
                setData(result);
                setError('');
            })
            .catch((err) => { if (current) setError(err.message); })
            .finally(() => { if (current) setLoading(false); });
        return () => { current = false; };
    }, [who]);

    const pick = (value) => {
        setWho(value);
        sessionStorage.setItem(WHO_KEY, value);
    };

    if (!data) return error ? <Alert variant="danger" className="py-2">{error}</Alert> : <Spinner animation="border" size="sm" />;

    const byWhom = who ? creatorName(who, data.me) : null;
    // One person's content: just the kinds they've added
    const shown = who ? data.sources.filter((s) => s.error || s.total > 0) : data.sources;
    // Game Temple's content first, then TopCake's (only the owner sees those)
    const groups = [
        { id: 'gametemple', title: 'Game-Temple', sources: shown.filter((s) => s.game !== 'topcake') },
        { id: 'topcake', title: 'TopCake', sources: shown.filter((s) => s.game === 'topcake') },
    ].filter((group) => group.sources.length > 0);

    return (
        <div className="d-flex flex-column gap-4">
            <CreatorFilter who={who} onPick={pick} creators={data.creators || []} me={data.me} loading={loading} />
            {error && <Alert variant="danger" className="py-2 mb-0">{error}</Alert>}
            {groups.length === 0 && <p className="text-muted mb-0">Nothing added by {byWhom} yet.</p>}
            {groups.map((group) => (
                <React.Fragment key={group.id}>
                    <section className="d-flex flex-column gap-3">
                        {/* Each game's blue title bar, with its own totals in it */}
                        <TitleBar title={group.title}>
                            <Totals sources={group.sources} byWhom={byWhom} />
                        </TitleBar>
                        <div className="admin-library">
                            {group.sources.map((source) => (
                                // Under the TopCake title, "🎂 TopCake:" on every card would say it again
                                <SourceCard key={source.id} source={{ ...source, label: source.label.replace(/^🎂\s*TopCake:\s*/, '') }} filtered={!!who} />
                            ))}
                        </div>
                    </section>
                    {/* Game Temple's narrator, under Game Temple's content (before TopCake's) */}
                    {data.isOwner && group.id === 'gametemple' && <Narrator />}
                </React.Fragment>
            ))}
            {data.isOwner && !groups.some((group) => group.id === 'gametemple') && <Narrator />}
        </div>
    );
}

// 🟦 A section's title bar across the page: blue, with the title in white on the left and anything else (totals) on the right
const TitleBar = ({ title, children }) => (
    <div className="admin-title-bar">
        <h4 className="admin-title-bar-text">{title}</h4>
        {children}
    </div>
);

// 🎙️ The owner's narrator cards, under their own title: how much narration is left, then how full the saved lines are
const Narrator = () => (
    <section className="d-flex flex-column gap-3">
        <TitleBar title="Narration" />
        <div className="d-flex flex-column gap-4">
            <VoiceAllowance />
            <VoiceStorage />
        </div>
    </section>
);

const fmt = (n) => Number(n || 0).toLocaleString();
const plural = (n, noun) => `${noun}${n === 1 ? '' : 's'}`;
const share = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);

// Content nobody added on the admin site is "system": the set the games started with
const creatorName = (name, me) => (name === me ? 'you' : name === 'system' ? 'the original set' : name);

// What's counted in a total: tag screens share their cards with another source, so they aren't counted twice
const counted = (sources) => sources.filter((s) => !s.error && !s.tagsOnly);

// 🔎 "Added by": everyone, or one person (you first, even before you've added anything), with how much each has added
function CreatorFilter({ who, onPick, creators, me, loading }) {
    const options = [creators.find((c) => c.name === me) || { name: me, count: 0 }, ...creators.filter((c) => c.name !== me)];
    if (who && !options.some((c) => c.name === who)) options.push({ name: who, count: 0 });
    const label = (c) => (c.name === me ? `You (${me})` : c.name === 'system' ? 'The original set' : c.name);
    return (
        <div className="d-flex align-items-center gap-2">
            <Form.Label htmlFor="library-added-by" className="small fw-bold text-secondary mb-0 text-nowrap">Added by</Form.Label>
            {/* A set width: beside the totals, a stretchy menu would shrink and push "Added by" onto its own line */}
            <Form.Select id="library-added-by" size="sm" style={{ width: '240px' }} value={who} onChange={(e) => onPick(e.target.value)}>
                <option value="">Everyone</option>
                {options.filter((c) => c.name).map((c) => <option key={c.name} value={c.name}>{label(c)} · {fmt(c.count)}</option>)}
            </Form.Select>
            {loading && <Spinner animation="border" size="sm" role="status" aria-label="Counting" />}
        </div>
    );
}

// The totals: one card for how much content there is (all of it, or one person's), one for how many kinds
function Totals({ sources, byWhom }) {
    const total = counted(sources).reduce((sum, s) => sum + s.total, 0);
    const kinds = counted(sources).length;
    return (
        <div className="admin-library-totals">
            <Card className="border shadow-sm">
                <Card.Body className="py-2 px-3 d-flex flex-column justify-content-center">
                    <div className="d-flex align-items-baseline gap-2">
                        <span className="admin-total-number">{fmt(total)}</span>
                        <span className="text-dark">{plural(total, 'piece')} of content</span>
                    </div>
                    {byWhom && <div className="small text-muted">added by {byWhom}</div>}
                </Card.Body>
            </Card>
            <Card className="border shadow-sm">
                <Card.Body className="py-2 px-3 d-flex flex-column justify-content-center">
                    <div className="d-flex align-items-baseline gap-2">
                        <span className="admin-total-number">{fmt(kinds)}</span>
                        <span className="text-dark">{kinds === 1 ? 'kind' : 'kinds'} of content</span>
                    </div>
                </Card.Body>
            </Card>
        </div>
    );
}

// One kind of content (Couch Cast cards, trivia questions...): its total and a column per deck. Who added what is in the
// "Added by" menu at the top. Filtered to one person: their part of it, without the red prompt counts (those are about
// whole decks).
function SourceCard({ source, filtered }) {
    if (source.error) {
        return (
            <Card className="border shadow-sm">
                <Card.Body>
                    <h6 className="text-dark">{source.label}</h6>
                    <p className="small text-muted mb-0">{source.error}</p>
                </Card.Body>
            </Card>
        );
    }
    const { total, noun } = source;
    const retired = source.inPlay === null ? 0 : total - source.inPlay;
    // Content with no decks (some of TopCake's) is one column of its own, if it has parts to show
    const hasDecks = source.decks?.length > 0;
    const columns = hasDecks ? source.decks
        : source.split?.counts.length ? [{ deck: 'all', total, split: source.split.counts }] : [];
    const aside = !total ? `No ${plural(2, noun)} yet`
        : source.tagsOnly ? 'The same cards as their game: not counted again in the total'
        : retired > 0 ? `${fmt(retired)} taken out of play`
        : null;

    return (
        <Card className="border shadow-sm">
            <Card.Body className="d-flex flex-column gap-3">
                <div>
                    <h6 className="text-dark mb-1">{source.label}</h6>
                    <div className="d-flex align-items-baseline gap-2">
                        <span className="admin-stat-number">{fmt(total)}</span>
                        <span className="text-dark">{plural(total, noun)}</span>
                    </div>
                    {aside && <div className="small text-muted">{aside}</div>}
                </div>

                {/* Tag screens: how many of their cards have been checked */}
                {source.checked !== null ? (
                    <>
                        <Meter label="Checked" done={source.checked} total={total} />
                        {hasDecks && (
                            <div>
                                {source.decks.map((d) => <Meter key={d.deck} label={d.deck} done={d.checked} total={d.total} compact />)}
                            </div>
                        )}
                    </>
                ) : columns.length > 0 && (
                    <DeckColumns decks={columns} split={source.split} noun={noun} heading={hasDecks ? null : source.split.label} checkRatio={!filtered} />
                )}
            </Card.Body>
        </Card>
    );
}

// 🎨 Prompt and response are two different things (two categorical colors); easy → hard is an order (one blue, light → dark)
const SPLIT_COLORS = {
    prompt: '#2a78d6', response: '#eb6834',
    easy: '#86b6ef', medium: '#2a78d6', hard: '#104281',
};
const ONE_COLOR = '#2a78d6';   // content that isn't split into parts
const colorOf = (value) => (value ? SPLIT_COLORS[value] || '#898781' : ONE_COLOR);   // gray: a level that isn't set
const name = (value) => value.charAt(0).toUpperCase() + value.slice(1);

// Responses before prompts, in the legend, the bars and the tip; other parts (easy, medium, hard) keep the server's order
const PART_ORDER = ['response', 'prompt'];
const partRank = (value) => (PART_ORDER.includes(value) ? PART_ORDER.indexOf(value) : PART_ORDER.length);
const byPart = (a, b) => partRank(a.value) - partRank(b.value);
const countOf = (split, value) => split?.find((c) => c.value === value)?.count || 0;

const PLOT = 140;   // px: the tallest bar, at least (a chart grows to fill its card, see below)
const MIN_BAR = 2;   // px: even one card still shows

// 📊 A group of bars per deck, biggest deck first (with prompts and responses: the most responses first). Each part
// (responses and prompts / easy, medium, hard) gets its own bar, side by side on one baseline and one scale, with its
// count on top, so a deck that's short of one part shows it straight away. A part a deck doesn't have at all shows as
// 0. Hovering or tapping a deck gives its shares; the legend has the totals. A deck with too few responses for its
// prompts has its prompt count in red (checkRatio), and its tip says how many more would do.
// The chart fills the rest of its card, and the cards in a row are all as tall as the tallest, so every chart in a row
// sits on the same baseline: a shorter card's bars stretch taller (its tallest bar still fills the plot).
function DeckColumns({ decks, split, noun, heading, checkRatio }) {
    const [hovered, setActive] = useState(null);
    // By deck name, so new numbers (another "Added by") never leave a deck lit that isn't there any more
    const active = decks.some((d) => d.deck === hovered) ? hovered : null;
    // Every deck shows every part, in the same order, so the colors line up from deck to deck
    const counts = [...(split?.counts || [])].sort(byPart);
    const values = counts.map((c) => c.value);
    // The server sends the biggest deck first; a tie in responses keeps that order
    const shown = values.includes('response') ? [...decks].sort((a, b) => countOf(b.split, 'response') - countOf(a.split, 'response')) : decks;
    const partsOf = (d) => (values.length
        ? values.map((value) => ({ value, count: countOf(d.split, value) }))
        : [{ value: null, count: d.total }]);
    const most = Math.max(...decks.flatMap((d) => partsOf(d).map((p) => p.count)), 1);
    const shortBy = (d) => (checkRatio ? responsesShort(d.split) : 0);
    const describe = (d) => `${d.deck}: ${fmt(d.total)} ${plural(d.total, noun)}${values.length ? ` (${partsOf(d).map((p) => `${fmt(p.count)} ${p.value}`).join(', ')})` : ''}`
        + (shortBy(d) ? `. Short of responses: ${fmt(shortBy(d))} more would make ${RESPONSES_PER_PROMPT} per prompt` : '');
    const grouped = values.length > 1;

    return (
        <div className="admin-columns-chart">
            {(heading || grouped) && (
                <div className="d-flex flex-wrap justify-content-between align-items-baseline gap-2">
                    {heading && <span className="admin-library-heading mb-0">{heading}</span>}
                    {grouped && (
                        <span className="admin-legend small">
                            {counts.map((c) => (
                                <span key={c.value}>
                                    <span className="admin-legend-swatch" style={{ background: colorOf(c.value) }} />
                                    {name(c.value)} {fmt(c.count)}
                                </span>
                            ))}
                        </span>
                    )}
                </div>
            )}
            <div className="admin-columns" role="list" aria-label={`${plural(2, noun)} by deck`} onMouseLeave={() => setActive(null)}>
                {shown.map((d, i) => {
                    const parts = partsOf(d);
                    return (
                        <div key={d.deck} role="listitem" tabIndex={0} aria-label={describe(d)}
                            className={`admin-column-slot${active !== null && active !== d.deck ? ' is-dim' : ''}`}
                            style={{ flexBasis: `${grouped ? parts.length * 32 + 14 : 76}px` }}
                            onMouseEnter={() => setActive(d.deck)} onFocus={() => setActive(d.deck)} onBlur={() => setActive(null)} onClick={() => setActive(d.deck)}>
                            {/* 20px over the bars for the tallest one's count */}
                            <div className={`admin-column-plot${grouped ? ' is-grouped' : ''}`} style={{ minHeight: `${PLOT + 20}px` }}>
                                {parts.map((p) => (
                                    <div key={p.value || 'all'} className="admin-column">
                                        {/* The count rides on top of its bar */}
                                        <span className="admin-column-bar" style={{ height: p.count ? `max(${MIN_BAR}px, ${(p.count / most) * 100}%)` : 0, background: colorOf(p.value) }}>
                                            <span className={`admin-column-total${p.value === 'prompt' && shortBy(d) ? ' is-short' : ''}`}>{fmt(p.count)}</span>
                                        </span>
                                    </div>
                                ))}
                            </div>
                            <div className="admin-column-name">{d.deck}</div>
                            {/* Kept inside the card: the first deck's opens to the right, the last one's to the left */}
                            {active === d.deck && (
                                <ColumnTip deck={d} noun={noun} short={shortBy(d)} align={i === 0 ? 'start' : i === shown.length - 1 ? 'end' : 'center'} />
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

// The hovered column's parts (the column's own label already says all this to a screen reader)
function ColumnTip({ deck, noun, short, align }) {
    const count = (value) => deck.split.find((c) => c.value === value)?.count || 0;
    const perPrompt = count('prompt') && count('response') ? Math.floor((count('response') / count('prompt')) * 10) / 10 : null;
    return (
        <div className={`admin-column-tip is-${align}`} aria-hidden="true">
            <div className="fw-bold">{deck.deck} · {fmt(deck.total)} {plural(deck.total, noun)}</div>
            {[...deck.split].sort(byPart).map((c) => (
                <div key={c.value}>
                    <span className="admin-legend-swatch" style={{ background: colorOf(c.value) }} />
                    {name(c.value)} {fmt(c.count)} <span className="text-muted">({share(c.count, deck.total)}%)</span>
                </div>
            ))}
            {perPrompt !== null && <div className="text-muted">{perPrompt} responses per prompt</div>}
            {short > 0 && <div className="admin-column-tip-short">{fmt(short)} more {plural(short, 'response')} would make {RESPONSES_PER_PROMPT}</div>}
        </div>
    );
}

// How much of something is done: checked cards
function Meter({ label, done, total, compact }) {
    const pct = share(done, total);
    return (
        <div className={compact ? 'admin-deck-row' : ''} title={`${label}: ${fmt(done)} of ${fmt(total)} (${pct}%)`}>
            <span className={compact ? 'admin-deck-name text-dark' : 'admin-library-heading'}>{label}</span>
            <span className="d-flex align-items-center gap-2 flex-grow-1">
                <span className="admin-meter" role="meter" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} aria-label={`${label}: ${done} of ${total}`}>
                    <span style={{ width: `${pct}%` }} />
                </span>
                <span className="small text-muted text-nowrap">{fmt(done)} of {fmt(total)}{compact ? '' : ` (${pct}%)`}</span>
            </span>
        </div>
    );
}

// 🩺 Will the responses last as long as the prompts? Each round deals one prompt, and everyone but the judge plays a
// response, so a deck needs RESPONSES_PER_PROMPT for each prompt. Worked out from today's numbers each time the page loads.
const PLAYERS = 6;   // a typical game
const RESPONSES_PER_PROMPT = PLAYERS - 1;

// How many more responses a deck needs to have RESPONSES_PER_PROMPT for each of its prompts (0: enough, or no prompts)
function responsesShort(split) {
    const count = (value) => split?.find((c) => c.value === value)?.count || 0;
    return Math.max(0, count('prompt') * RESPONSES_PER_PROMPT - count('response'));
}
