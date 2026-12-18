import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Badge, Button, Form, ProgressBar, Spinner, Table } from 'react-bootstrap';
import { adminFetch, uploadNewsPicture } from './adminApi.js';
import { GAME_NAME, LIMITS, MAX_QUESTIONS, QUESTION_TYPES, showParts, weekLabel } from '../../../shared/newsQuiz.js';
import '../../styles/newsadmin.css';

/**
 * 📰 The News quiz tab (owner only): pick the week and how many questions it has (1 to 50), then write them, one row each.
 * Every row is always open for editing, and the boxes it shows follow its type. A row saves on its own, finished or not.
 * The bumpers (a picture and a line for the host) play before and after a question; the pictures in the middle column show
 * while it's played.
 * When they're all done the deck can be marked Ready: it goes live by itself on Thursday night (db/newsDecks.js).
 */
const PICTURE_TYPES = 'image/jpeg,image/png,image/webp,image/gif';   // what the server's upload signature allows
const MAX_PICTURE_MB = 10;
const STATUS = {
    draft: { label: 'Draft', bg: 'secondary' },
    scheduled: { label: 'Ready', bg: 'primary' },
    live: { label: 'Live', bg: 'success' },
};

const BLANK_ROW = { type: 'choice', question: '', answer: '', wrong: ['', '', ''], isTrue: null, accept: '', fakes: ['', '', ''], leadInPicture: '', leadInLine: '', leadOutPicture: '', leadOutLine: '', pictures: [] };
const boxes = (list, count) => Array.from({ length: Math.max(count, (list || []).length) }, (_, i) => list?.[i] || '');
// A saved question -> what's in its row's boxes
const toDraft = (q) => ({ ...BLANK_ROW, ...q, wrong: boxes(q.wrong, LIMITS.wrong), fakes: boxes(q.fakes, LIMITS.minFakes), accept: (q.accept || []).join('\n'), pictures: q.pictures || [], isTrue: q.isTrue ?? null });
const FIELDS = Object.keys(BLANK_ROW);
const isSame = (a, b) => FIELDS.every((field) => JSON.stringify(a[field]) === JSON.stringify(b[field]));

const SIZES = Array.from({ length: MAX_QUESTIONS }, (_, i) => i + 1);

const liveText = (date) => new Date(date).toLocaleString(undefined, { weekday: 'long', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });

export default function NewsQuizPage() {
    const [decks, setDecks] = useState(null);
    const [week, setWeek] = useState('');
    const [deck, setDeck] = useState(null);
    const [drafts, setDrafts] = useState({});      // slot -> what's in the row's boxes
    const [busy, setBusy] = useState({});          // slot -> 'saving' or 'uploading'
    const [working, setWorking] = useState(false); // the deck's own buttons
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const weekRef = useRef('');

    const loadDecks = () => adminFetch('/news').then(({ decks: list }) => { setDecks(list); return list; });
    useEffect(() => {
        loadDecks()
            // Open on the first week that isn't up yet: the one being written
            .then((list) => setWeek((list.find((d) => d.status !== 'live') || list[0]).week))
            .catch((err) => setError(err.message));
    }, []);

    useEffect(() => {
        if (!week) return;
        weekRef.current = week;
        setDeck(null);
        setDrafts({});
        adminFetch(`/news/${week}`)
            .then(({ deck: loaded }) => { if (weekRef.current === week) showDeck(loaded, {}); })
            .catch((err) => setError(err.message));
    }, [week]);

    // The server's answer, keeping whatever is typed but not saved in the other rows
    const showDeck = (loaded, keep) => {
        setDeck(loaded);
        setDrafts(Object.fromEntries(loaded.questions.map((q) => [q.slot, keep[q.slot] || toDraft(q)])));
        setDecks((list) => list?.map((d) => (d.week === loaded.week ? { ...d, status: loaded.status, liveAt: loaded.liveAt, size: loaded.size, done: loaded.done } : d)));
    };

    // 🎙️ While the host's lines are being recorded, look again every few seconds
    const isRecording = !!deck?.voice?.isRecording;
    useEffect(() => {
        if (!isRecording) return undefined;
        const timer = setInterval(() => {
            adminFetch(`/news/${week}`)
                .then(({ deck: now }) => setDeck((d) => (d?.week === now.week ? { ...d, voice: now.voice } : d)))
                .catch(() => {});
        }, 4000);
        return () => clearInterval(timer);
    }, [isRecording, week]);

    const saved = useMemo(() => Object.fromEntries((deck?.questions || []).map((q) => [q.slot, toDraft(q)])), [deck]);
    const isDirty = (slot) => !!drafts[slot] && !isSame(drafts[slot], saved[slot]);
    const dirtySlots = (deck?.questions || []).map((q) => q.slot).filter(isDirty);
    const unsaved = (except = []) => Object.fromEntries(dirtySlots.filter((slot) => !except.includes(slot)).map((slot) => [slot, drafts[slot]]));

    // Don't lose typing to a closed tab
    const hasUnsaved = dirtySlots.length > 0;
    useEffect(() => {
        if (!hasUnsaved) return undefined;
        const warn = (e) => { e.preventDefault(); e.returnValue = ''; };
        window.addEventListener('beforeunload', warn);
        return () => window.removeEventListener('beforeunload', warn);
    }, [hasUnsaved]);

    const change = (slot, changes) => setDrafts((all) => ({ ...all, [slot]: { ...all[slot], ...(typeof changes === 'function' ? changes(all[slot]) : changes) } }));
    const mark = (slot, what) => setBusy((all) => ({ ...all, [slot]: what }));

    const pickWeek = (next) => {
        if (hasUnsaved && !window.confirm(`You have unsaved changes in ${dirtySlots.length === 1 ? `question ${dirtySlots[0]}` : `${dirtySlots.length} questions`}. Leave them behind?`)) return;
        setError('');
        setNotice('');
        setWeek(next);
    };

    const save = async (slot) => {
        const sent = drafts[slot];
        mark(slot, 'saving');
        setError('');
        try {
            const { deck: loaded } = await adminFetch(`/news/${week}/${slot}`, { method: 'PATCH', body: sent });
            if (weekRef.current !== week) return true;
            // Anything typed in this row while it was saving stays
            setDrafts((now) => {
                const keep = Object.fromEntries(loaded.questions.map((q) => {
                    const mine = now[q.slot];
                    const before = q.slot === slot ? sent : saved[q.slot];
                    return [q.slot, mine && before && !isSame(mine, before) ? mine : toDraft(q)];
                }));
                return keep;
            });
            setDeck(loaded);
            setDecks((list) => list?.map((d) => (d.week === loaded.week ? { ...d, status: loaded.status, liveAt: loaded.liveAt, size: loaded.size, done: loaded.done } : d)));
            return true;
        } catch (err) {
            setError(`Question ${slot}: ${err.message}`);
            return false;
        } finally {
            mark(slot, null);
        }
    };
    const saveAll = async () => {
        setWorking(true);
        for (const slot of dirtySlots) if (!await save(slot)) break;   // one at a time, so the first problem is the one shown
        setWorking(false);
    };

    const act = async (request, keep) => {
        setWorking(true);
        setError('');
        try {
            const { deck: loaded } = await request();
            showDeck(loaded, keep);
            return loaded;
        } catch (err) {
            setError(err.message);
            return null;
        } finally {
            setWorking(false);
        }
    };
    const clear = (slot) => {
        if (!window.confirm(`Clear question ${slot}? Everything in the row goes, and it can't be undone.`)) return;
        act(() => adminFetch(`/news/${week}/${slot}`, { method: 'DELETE' }), unsaved([slot]));
    };
    const swap = (a, b) => act(() => adminFetch(`/news/${week}/swap`, { method: 'POST', body: { a, b } }), unsaved([a, b]));

    // Fewer questions: the ones past the end stay saved, they just don't play. (Typing that isn't saved would be lost.)
    const setSize = (size) => {
        const lost = dirtySlots.filter((slot) => slot > size);
        if (lost.length) { setError(`Question ${lost[0]} has changes that aren't saved. Save or undo them first.`); return; }
        setNotice('');
        act(() => adminFetch(`/news/${week}`, { method: 'PATCH', body: { size } }), unsaved());
    };

    const setStatus = async (action) => {
        if (action === 'post' && !window.confirm(`Post this deck now? Anyone who can see ${GAME_NAME} can play it straight away.`)) return;
        if (action === 'down' && deck.status === 'live' && !window.confirm('Take this deck down? Nobody will be able to start a new game with it until it goes back up.')) return;
        const loaded = await act(() => adminFetch(`/news/${week}/status`, { method: 'POST', body: { action } }), unsaved());
        if (!loaded) return;
        if (action === 'down') setNotice('The deck is back to a draft.');
        else setNotice(loaded.status === 'live' ? 'The deck is live!' : `All set. The deck goes live by itself on ${liveText(loaded.liveAt)}.`);
    };

    const upload = async (slot, files, apply) => {
        const list = [...files];
        if (!list.length) return;
        const big = list.find((file) => file.size > MAX_PICTURE_MB * 1024 * 1024);
        if (big) { setError(`Question ${slot}: "${big.name}" is too big. The limit is ${MAX_PICTURE_MB} MB.`); return; }
        mark(slot, 'uploading');
        setError('');
        try {
            for (const file of list) apply(await uploadNewsPicture(file));
        } catch (err) {
            setError(`Question ${slot}: ${err.message}`);
        } finally {
            mark(slot, null);
        }
    };

    if (!decks) return error ? <Alert variant="danger">{error}</Alert> : <Spinner animation="border" />;

    const allDone = !!deck && deck.done === deck.size;
    const parts = deck ? showParts(deck.size) : [];
    const whenDone = deck?.size === 1 ? 'Once the question is finished' : `Once all ${deck?.size} questions are finished`;
    const isPastLive = deck && new Date(deck.liveAt) <= new Date();

    return (
        <div className="news-admin">
            <div className="d-flex flex-wrap align-items-end gap-3 mb-3">
                <Form.Group controlId="news-week">
                    <Form.Label className="fw-bold small text-secondary mb-1">Week ending</Form.Label>
                    <Form.Select value={week} onChange={(e) => pickWeek(e.target.value)} disabled={working} style={{ minWidth: '300px' }}>
                        {decks.map((d) => <option key={d.week} value={d.week}>{weekLabel(d.week)} · {d.status === 'draft' ? `${d.done} of ${d.size}` : STATUS[d.status].label}</option>)}
                    </Form.Select>
                </Form.Group>
                {deck && (
                    <Form.Group controlId="news-size">
                        <Form.Label className="fw-bold small text-secondary mb-1">Questions</Form.Label>
                        <Form.Select value={deck.size} onChange={(e) => setSize(Number(e.target.value))} disabled={working}>
                            {SIZES.map((n) => <option key={n} value={n}>{n}</option>)}
                        </Form.Select>
                    </Form.Group>
                )}
                {deck && (
                    <div className="news-progress">
                        <div className="small fw-bold mb-1">
                            <Badge bg={STATUS[deck.status].bg} className="me-2">{STATUS[deck.status].label}</Badge>
                            {deck.done} of {deck.size} {deck.size === 1 ? 'question' : 'questions'} finished
                        </div>
                        <ProgressBar now={deck.done} max={deck.size} variant={allDone ? 'success' : 'primary'} style={{ height: '8px' }} aria-label="Questions finished" />
                    </div>
                )}
                {deck && (
                    <div className="ms-auto d-flex flex-wrap align-items-center gap-2">
                        {working && <Spinner size="sm" animation="border" />}
                        {dirtySlots.length > 0 && <Button size="sm" variant="success" disabled={working} onClick={saveAll}>Save all changes ({dirtySlots.length})</Button>}
                        {deck.status === 'draft' && (
                            <>
                                {!isPastLive && <Button size="sm" variant="primary" disabled={!allDone || hasUnsaved || working} onClick={() => setStatus('ready')}>Mark Ready</Button>}
                                <Button size="sm" variant={isPastLive ? 'primary' : 'outline-primary'} disabled={!allDone || hasUnsaved || working} onClick={() => setStatus('post')}>Post now</Button>
                            </>
                        )}
                        {deck.status === 'scheduled' && <Button size="sm" variant="outline-primary" disabled={hasUnsaved || working} onClick={() => setStatus('post')}>Post now</Button>}
                        {deck.status !== 'draft' && <Button size="sm" variant="outline-danger" disabled={working} onClick={() => setStatus('down')}>Take down</Button>}
                    </div>
                )}
            </div>

            {deck && (
                <p className="small text-muted mb-2">
                    {deck.status === 'live' && `Live since ${liveText(deck.liveAt)}.`}
                    {deck.status === 'scheduled' && `Goes live by itself on ${liveText(deck.liveAt)}.`}
                    {deck.status === 'draft' && (isPastLive
                        ? `Thursday night has passed. ${whenDone}, post it whenever you like.`
                        : `${whenDone}, mark it Ready and it goes live by itself on ${liveText(deck.liveAt)}.`)}
                    {deck.size > 1 && ` Questions play from 1 to ${deck.size}.`}
                    {deck.kept > 0 && ` ${deck.kept} more ${deck.kept === 1 ? 'question is' : 'questions are'} saved past number ${deck.size}. Raise the number to get ${deck.kept === 1 ? 'it' : 'them'} back.`}
                    {deck.voice && (
                        <span className="d-block mt-1">
                            🎙️ {deck.voice.made} of {deck.voice.total} of the host's lines are recorded.{' '}
                            {deck.voice.isRecording ? 'Recording the rest now...' : deck.voice.made < deck.voice.total && (
                                <Button size="sm" variant="link" className="p-0 align-baseline" disabled={working}
                                    onClick={() => act(() => adminFetch(`/news/${week}/voice`, { method: 'POST' }), unsaved())}>Record the rest</Button>
                            )}
                        </span>
                    )}
                </p>
            )}
            {error && <Alert variant="danger" className="py-2 news-sticky" dismissible onClose={() => setError('')}>{error}</Alert>}
            {notice && <Alert variant="success" className="py-2" dismissible onClose={() => setNotice('')}>{notice}</Alert>}
            {deck && !deck.canUpload && <Alert variant="warning" className="py-2">Picture uploads aren't set up on this server. Paste links instead.</Alert>}

            {!deck ? <Spinner animation="border" /> : (
                <div className="table-responsive">
                    <Table size="sm" className="mb-2 news-grid">
                        <thead>
                            <tr>
                                <th>#</th>
                                <th>Type</th>
                                <th>Question and answers</th>
                                <th>Lead in</th>
                                <th>During the question</th>
                                <th>Lead out</th>
                                <th aria-label="Save and move" />
                            </tr>
                        </thead>
                        <tbody>
                            {deck.questions.map((q) => {
                                const { slot } = q;
                                const draft = drafts[slot] || toDraft(q);
                                const segment = parts.find((part) => part.first === slot);
                                return (
                                    <React.Fragment key={slot}>
                                        {segment && <tr className="news-segment"><td colSpan={7}>{segment.name}</td></tr>}
                                        <QuestionRow
                                            slot={slot}
                                            saved={q}
                                            draft={draft}
                                            dirty={isDirty(slot)}
                                            busy={busy[slot]}
                                            locked={working || busy[slot] === 'saving'}
                                            canMoveUp={slot > 1 && !isDirty(slot) && !isDirty(slot - 1)}
                                            canMoveDown={slot < deck.size && !isDirty(slot) && !isDirty(slot + 1)}
                                            onChange={(changes) => change(slot, changes)}
                                            onUpload={(files, apply) => upload(slot, files, apply)}
                                            onSave={() => save(slot)}
                                            onUndo={() => change(slot, saved[slot])}
                                            onClear={() => clear(slot)}
                                            onMove={(by) => swap(slot, slot + by)}
                                        />
                                    </React.Fragment>
                                );
                            })}
                        </tbody>
                    </Table>
                </div>
            )}
        </div>
    );
}

/** One question: its type, the boxes that type needs, its pictures, and Save */
function QuestionRow({ slot, saved, draft, dirty, busy, locked, canMoveUp, canMoveDown, onChange, onUpload, onSave, onUndo, onClear, onMove }) {
    const setBox = (field, i, value) => onChange((row) => ({ [field]: row[field].map((text, at) => (at === i ? value : text)) }));
    const label = (text) => `Question ${slot}: ${text}`;
    const box = (text, value, onText, max, { name = text, ...extra } = {}) => (
        <Form.Control size="sm" value={value} maxLength={max} placeholder={text} aria-label={label(name)} onChange={(e) => onText(e.target.value)} {...extra} />
    );
    let state = { className: 'is-done', text: 'Finished' };
    if (dirty) state = { className: 'is-unsaved', text: 'Not saved' };
    else if (saved.isEmpty) state = { className: '', text: 'Empty' };
    else if (saved.problem) state = { className: 'is-unfinished', text: saved.problem };

    return (
        <tr className={`news-row ${state.className}`}>
            <td className="news-number">
                <div className="fw-bold">{slot}</div>
                <Button size="sm" variant="link" className="news-move" disabled={!canMoveUp || locked} onClick={() => onMove(-1)} aria-label={label('move up')} title="Move up">▲</Button>
                <Button size="sm" variant="link" className="news-move" disabled={!canMoveDown || locked} onClick={() => onMove(1)} aria-label={label('move down')} title="Move down">▼</Button>
            </td>
            <td>
                <Form.Select size="sm" value={draft.type} onChange={(e) => onChange({ type: e.target.value })} aria-label={label('type')} className="news-type">
                    {QUESTION_TYPES.map((type) => <option key={type.id} value={type.id}>{type.label}</option>)}
                </Form.Select>
            </td>
            <td className="news-question">
                {box(draft.type === 'truefalse' ? 'The statement: is it true or false?' : 'The question', draft.question, (question) => onChange({ question }), LIMITS.question, { as: 'textarea', rows: 2 })}
                {draft.type === 'choice' && (
                    <div className="news-answers">
                        {box('Right answer', draft.answer, (answer) => onChange({ answer }), LIMITS.answer, { className: 'is-right' })}
                        {draft.wrong.map((text, i) => <React.Fragment key={i}>{box(`Wrong choice ${i + 1}`, text, (value) => setBox('wrong', i, value), LIMITS.answer)}</React.Fragment>)}
                    </div>
                )}
                {draft.type === 'truefalse' && (
                    <Form.Select size="sm" className={`mt-1 news-truefalse ${draft.isTrue === null ? '' : 'is-right'}`} value={draft.isTrue === null ? '' : String(draft.isTrue)} aria-label={label('true or false')}
                        onChange={(e) => onChange({ isTrue: e.target.value === '' ? null : e.target.value === 'true' })}>
                        <option value="">The answer is...</option>
                        <option value="true">True</option>
                        <option value="false">False</option>
                    </Form.Select>
                )}
                {draft.type === 'fakeout' && (
                    <>
                        <div className="news-answers">
                            {box('Real answer', draft.answer, (answer) => onChange({ answer }), LIMITS.fake, { className: 'is-right' })}
                            {draft.fakes.map((text, i) => <React.Fragment key={i}>{box(`Our fake ${i + 1}`, text, (value) => setBox('fakes', i, value), LIMITS.fake)}</React.Fragment>)}
                        </div>
                        {draft.fakes.length < LIMITS.maxFakes && (
                            <Button size="sm" variant="link" className="p-0 mt-1" onClick={() => onChange((row) => ({ fakes: [...row.fakes, ''] }))}>+ Another fake</Button>
                        )}
                        {box('Other ways to write the real answer, one per line (optional)', draft.accept, (accept) => onChange({ accept }), 1000, { as: 'textarea', rows: 1, className: 'mt-1' })}
                    </>
                )}
            </td>
            <td className="news-pictures">
                <Pictures name={label('lead in')} pictures={draft.leadInPicture ? [draft.leadInPicture] : []} max={1} busy={busy === 'uploading'}
                    onAdd={(url) => onChange({ leadInPicture: url })} onRemove={() => onChange({ leadInPicture: '' })} onUpload={onUpload} />
                {box('A line for the host to read (optional)', draft.leadInLine, (leadInLine) => onChange({ leadInLine }), LIMITS.line, { name: "lead in: the host's line", as: 'textarea', rows: 2 })}
            </td>
            <td className="news-pictures">
                <Pictures name={label('during the question')} pictures={draft.pictures} max={LIMITS.pictures} busy={busy === 'uploading'}
                    onAdd={(url) => onChange((row) => ({ pictures: row.pictures.includes(url) ? row.pictures : [...row.pictures, url].slice(0, LIMITS.pictures) }))}
                    onRemove={(i) => onChange((row) => ({ pictures: row.pictures.filter((_, at) => at !== i) }))} onUpload={onUpload} />
            </td>
            <td className="news-pictures">
                <Pictures name={label('lead out')} pictures={draft.leadOutPicture ? [draft.leadOutPicture] : []} max={1} busy={busy === 'uploading'}
                    onAdd={(url) => onChange({ leadOutPicture: url })} onRemove={() => onChange({ leadOutPicture: '' })} onUpload={onUpload} />
                {box('A line for the host to read (optional)', draft.leadOutLine, (leadOutLine) => onChange({ leadOutLine }), LIMITS.line, { name: "lead out: the host's line", as: 'textarea', rows: 2 })}
            </td>
            <td className="news-actions">
                <Button size="sm" variant={dirty ? 'success' : 'outline-secondary'} className="w-100" disabled={!dirty || locked || !!busy} onClick={onSave}>
                    {busy === 'saving' ? <Spinner size="sm" animation="border" /> : 'Save'}
                </Button>
                <div className="news-state" role="status">{state.text}</div>
                {dirty
                    ? <Button size="sm" variant="link" className="p-0" disabled={locked} onClick={onUndo}>Undo changes</Button>
                    : !saved.isEmpty && <Button size="sm" variant="link" className="p-0 text-danger" disabled={locked} onClick={onClear}>Clear</Button>}
            </td>
        </tr>
    );
}

/** The pictures in one cell: what's there (tap × to take one off), Upload, and pasting a link instead */
function Pictures({ name, pictures, max, busy, onAdd, onRemove, onUpload }) {
    const [link, setLink] = useState(null);   // null: the link box is closed
    const isFull = pictures.length >= max;
    const addLink = () => {
        const url = (link || '').trim();
        if (/^https:\/\/\S+$/i.test(url)) onAdd(url);
        setLink(null);
    };
    return (
        <div className="news-picture-cell">
            {pictures.length > 0 && (
                <div className="news-thumbs">
                    {pictures.map((url, i) => (
                        <span key={`${url}-${i}`} className="news-thumb">
                            <a href={url} target="_blank" rel="noreferrer" title="Open the picture"><img src={url} alt="" loading="lazy" /></a>
                            <button type="button" onClick={() => onRemove(i)} aria-label={`${name}: remove picture${max > 1 ? ` ${i + 1}` : ''}`}>×</button>
                        </span>
                    ))}
                </div>
            )}
            {!isFull && (
                <div className="d-flex gap-2 align-items-center">
                    <label className={`btn btn-sm btn-outline-primary ${busy ? 'disabled' : ''}`}>
                        {busy ? <Spinner size="sm" animation="border" /> : 'Upload'}
                        <input type="file" hidden accept={PICTURE_TYPES} multiple={max > 1} disabled={busy} aria-label={`${name}: upload`}
                            onChange={(e) => { onUpload([...e.target.files].slice(0, max - pictures.length), onAdd); e.target.value = ''; }} />
                    </label>
                    {link === null && <Button size="sm" variant="link" className="p-0" onClick={() => setLink('')}>Paste link</Button>}
                </div>
            )}
            {link !== null && !isFull && (
                <Form onSubmit={(e) => { e.preventDefault(); addLink(); }} className="mt-1">
                    <Form.Control size="sm" autoFocus value={link} placeholder="https://..." aria-label={`${name}: picture link`} onChange={(e) => setLink(e.target.value)} onBlur={addLink} />
                </Form>
            )}
        </div>
    );
}
