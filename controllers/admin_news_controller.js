import NewsQuestion from "../models/NewsQuestion.js";
import NewsDeck from "../models/NewsDeck.js";
import { allDecks, deckSize, deckStatus, isEmptyRow, playableDecks, rowId, rowProblem, tidyBlank } from "../db/newsDecks.js";
import { canStorePictures, keepPicture, signUpload } from "../db/pictureStore.js";
import { MAX_QUESTIONS, LIMITS, goesLiveAt, isDeckSize, isDeckWeek, isQuestionType } from "../shared/newsQuiz.js";
import { recordDeck, voiceProgress } from "./newsVoice.js";
import { userFromToken } from "./admin_auth.js";

// 📰 The admin site's News quiz tab (owner only): the questions for each week, one row at a time, and putting a deck up.
// A row can be saved half finished, unless its deck is already marked Ready: then it has to stay playable.

// ---------- Reading a row from the screen ----------
const oneLine = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();
const listOf = (value) => (Array.isArray(value) ? value : String(value ?? '').split('\n')).map(oneLine).filter(Boolean);
const isLink = (url) => /^https:\/\/\S+$/i.test(url) && url.length <= 500;

// Returns { values } or { error }. Only checks sizes and shapes: what's still missing is rowProblem's job.
const readRow = (body = {}) => {
    const values = {
        type: isQuestionType(body.type) ? body.type : 'choice',
        question: tidyBlank(oneLine(body.question)),
        answer: oneLine(body.answer),
        wrong: listOf(body.wrong),
        isTrue: typeof body.isTrue === 'boolean' ? body.isTrue : null,
        accept: listOf(body.accept),
        fakes: listOf(body.fakes),
        leadInPicture: oneLine(body.leadInPicture),
        leadInLine: oneLine(body.leadInLine),
        leadOutPicture: oneLine(body.leadOutPicture),
        leadOutLine: oneLine(body.leadOutLine),
        pictures: listOf(body.pictures),
    };
    const tooLong = (text, max) => text.length > max;
    if (tooLong(values.question, LIMITS.question)) return { error: `A question is limited to ${LIMITS.question} characters.` };
    if ([values.answer, ...values.wrong].some((text) => tooLong(text, LIMITS.answer))) return { error: `Answers are limited to ${LIMITS.answer} characters.` };
    if ([...values.accept, ...values.fakes].some((text) => tooLong(text, LIMITS.answer))) return { error: `Answers are limited to ${LIMITS.answer} characters.` };
    if ([values.leadInLine, values.leadOutLine].some((text) => tooLong(text, LIMITS.line))) return { error: `The host's lines are limited to ${LIMITS.line} characters.` };
    if (values.wrong.length > LIMITS.wrong) return { error: `There's room for ${LIMITS.wrong} wrong choices.` };
    if (values.fakes.length > LIMITS.maxFakes) return { error: `There's room for ${LIMITS.maxFakes} of our own fakes.` };
    if (values.accept.length > LIMITS.maxAccept) return { error: `There's room for ${LIMITS.maxAccept} other wordings.` };
    if (values.pictures.length > LIMITS.pictures) return { error: `There's room for ${LIMITS.pictures} pictures during the question.` };
    const links = [values.leadInPicture, values.leadOutPicture, ...values.pictures].filter(Boolean);
    if (!links.every(isLink)) return { error: 'A picture link has to start with https://' };
    return { values };
};

// A pasted link becomes our own copy of the picture (one we already keep comes back as it is)
const keepPictures = async (values) => {
    const keep = (url) => (url ? keepPicture(url, 'news') : url);
    [values.leadInPicture, values.leadOutPicture, ...values.pictures] = await Promise.all([values.leadInPicture, values.leadOutPicture, ...values.pictures].map(keep));
};

// ---------- What the tab shows ----------
const FIELDS = ['type', 'question', 'answer', 'wrong', 'isTrue', 'accept', 'fakes', 'leadInPicture', 'leadInLine', 'leadOutPicture', 'leadOutLine', 'pictures'];
const toScreen = (slot, row) => ({
    slot,
    ...(row ? Object.fromEntries(FIELDS.map((field) => [field, row[field]])) : { type: 'choice' }),
    problem: rowProblem(row),
    isEmpty: isEmptyRow(row),
    updatedAt: row?.updatedAt || null,
});

const deckFor = async (week) => {
    const [rows, deck] = await Promise.all([NewsQuestion.find({ week }).lean(), NewsDeck.findById(week).lean()]);
    const size = deckSize(deck);
    const questions = Array.from({ length: size }, (_, i) => toScreen(i + 1, rows.find((row) => row.slot === i + 1)));
    return {
        week,
        status: deckStatus(deck),
        liveAt: deck?.ready ? deck.liveAt : goesLiveAt(week),
        size,
        done: questions.filter((q) => !q.problem).length,
        kept: rows.filter((row) => row.slot > size && !isEmptyRow(row)).length,   // written, but past the deck's size
        questions,
        canUpload: canStorePictures(),
        voice: deck?.ready ? await voiceProgress(week) : null,   // 🎙️ the host's lines, recorded once the deck is Ready
    };
};

const getWeek = (req, res) => {
    if (isDeckWeek(req.params.week)) return req.params.week;
    res.status(404).json({ message: "There's no deck for that week." });
    return null;
};
const getSlot = async (week, value, res) => {
    const slot = Number(value);
    const size = deckSize(await NewsDeck.findById(week).lean());
    if (Number.isInteger(slot) && slot >= 1 && slot <= size) return slot;
    res.status(404).json({ message: `That deck has questions 1 to ${size}.` });
    return null;
};
const isUp = async (week) => !!(await NewsDeck.findById(week).lean())?.ready;

// ---------- GET /api/admin/news ----------
export const listDecks = async (req, res) => res.json({ decks: await allDecks() });

// ---------- GET /api/admin/news/:week ----------
export const getDeck = async (req, res) => {
    const week = getWeek(req, res);
    if (week) res.json({ deck: await deckFor(week) });
};

// ---------- PATCH /api/admin/news/:week { size } : how many questions this week has ----------
// Questions past a smaller size stay saved, and come back if it's raised again. A deck that's Ready has to stay finished.
export const setSize = async (req, res) => {
    const week = getWeek(req, res);
    if (!week) return;
    const size = Number(req.body?.size);
    if (!isDeckSize(size)) return res.status(400).json({ message: `A deck can have 1 to ${MAX_QUESTIONS} questions.` });
    const up = await isUp(week);
    if (up) {
        const rows = await NewsQuestion.find({ week }).lean();
        const missing = Array.from({ length: size }, (_, i) => i + 1).filter((slot) => rowProblem(rows.find((row) => row.slot === slot)));
        if (missing.length) return res.status(400).json({ message: `This deck is marked Ready, so it can't have unfinished questions (${missing.join(', ')}). Take the deck down first, then change the number.` });
    }
    await NewsDeck.updateOne({ _id: week }, { $set: { size, updatedBy: req.adminUser.username } }, { upsert: true });
    if (up) recordDeck(week);   // (he says how many questions there are)
    res.json({ deck: await deckFor(week) });
};

// ---------- PATCH /api/admin/news/:week/:slot (the whole row) ----------
export const saveQuestion = async (req, res) => {
    const week = getWeek(req, res);
    const slot = week && await getSlot(week, req.params.slot, res);
    if (!slot) return;
    const { values, error } = readRow(req.body);
    if (error) return res.status(400).json({ message: error });
    const problem = rowProblem(values);
    if (problem && await isUp(week)) {
        return res.status(400).json({ message: `This deck is marked Ready, so question ${slot} can't be left unfinished (${problem.toLowerCase()}). Take the deck down first, or finish the row.` });
    }
    try {
        await keepPictures(values);
    } catch (err) {
        console.error('[News] Could not copy a picture:', err.error?.message || err.message);
        return res.status(400).json({ message: "Couldn't read a picture at that link. Check it opens as just the picture, or save the picture and use Upload." });
    }
    const who = req.adminUser.username;
    await NewsQuestion.updateOne({ _id: rowId(week, slot) }, { $set: { ...values, week, slot, updatedBy: who }, $setOnInsert: { createdBy: who } }, { upsert: true });
    if (await isUp(week)) recordDeck(week);   // (only the lines that changed)
    res.json({ deck: await deckFor(week) });
};

// ---------- DELETE /api/admin/news/:week/:slot ----------
export const clearQuestion = async (req, res) => {
    const week = getWeek(req, res);
    const slot = week && await getSlot(week, req.params.slot, res);
    if (!slot) return;
    if (await isUp(week)) return res.status(400).json({ message: 'This deck is marked Ready. Take it down before clearing a question.' });
    await NewsQuestion.deleteOne({ _id: rowId(week, slot) });
    res.json({ deck: await deckFor(week) });
};

// ---------- POST /api/admin/news/:week/swap { a, b } : two questions change places ----------
export const swapQuestions = async (req, res) => {
    const week = getWeek(req, res);
    const a = week && await getSlot(week, req.body?.a, res);
    const b = a && await getSlot(week, req.body?.b, res);
    if (!b) return;
    if (a !== b) {
        const rows = await NewsQuestion.find({ week, slot: { $in: [a, b] } }).lean();
        const moves = [[a, b], [b, a]].map(([from, to]) => {
            const row = rows.find((r) => r.slot === from);
            if (!row) return { deleteOne: { filter: { _id: rowId(week, to) } } };
            return { replaceOne: { filter: { _id: rowId(week, to) }, replacement: { ...row, _id: rowId(week, to), slot: to }, upsert: true } };
        });
        await NewsQuestion.collection.bulkWrite(moves);   // (the plain driver: the rows move exactly as they are)
    }
    res.json({ deck: await deckFor(week) });
};

// ---------- POST /api/admin/news/:week/status { action } ----------
//   'ready' -> goes live by itself on Thursday night (straight away, if that's already passed)
//   'post'  -> live now
//   'down'  -> back to a draft: nobody can start a game with it (games already going carry on)
export const setDeckStatus = async (req, res) => {
    const week = getWeek(req, res);
    if (!week) return;
    const { action } = req.body || {};
    if (!['ready', 'post', 'down'].includes(action)) return res.status(400).json({ message: 'Unknown action.' });
    if (action !== 'down') {
        const { questions } = await deckFor(week);
        const missing = questions.filter((q) => q.problem).map((q) => q.slot);
        if (missing.length) return res.status(400).json({ message: `Every question has to be finished first. Still to do: ${missing.join(', ')}.` });
    }
    const ready = action !== 'down';
    const liveAt = action === 'post' ? new Date() : goesLiveAt(week);
    await NewsDeck.updateOne({ _id: week }, { $set: { ready, liveAt, updatedBy: req.adminUser.username } }, { upsert: true });
    if (ready) recordDeck(week);
    console.log(`[News] ${week}: ${action === 'down' ? 'taken down' : `ready, live ${liveAt.toISOString()}`} (${req.adminUser.username}).`);
    res.json({ deck: await deckFor(week) });
};

// ---------- POST /api/admin/news/:week/voice : record the host's lines that are still missing ----------
export const recordVoice = async (req, res) => {
    const week = getWeek(req, res);
    if (!week) return;
    if (!await isUp(week)) return res.status(400).json({ message: 'The host records his lines once the deck is marked Ready.' });
    recordDeck(week);
    res.json({ deck: await deckFor(week) });
};

// ---------- POST /api/admin/news/upload : permission for the browser to send one picture ----------
export const signNewsUpload = (req, res) => {
    if (!canStorePictures()) return res.status(503).json({ message: "Picture uploads aren't set up on the server yet. Paste a link for now." });
    res.json(signUpload('news'));
};

// ---------- GET /api/admin/news-decks (open to everyone: the game's setup screen) ----------
// The decks this visitor can start a game with. A missing or expired token just means "a regular visitor".
export const newsDecksForGame = async (req, res) => {
    const header = req.get('Authorization') || '';
    const user = await userFromToken(header.startsWith('Bearer ') ? header.slice(7) : null).catch(() => null);
    res.set('Cache-Control', 'no-store');
    res.json({ decks: await playableDecks(!!user) });
};
