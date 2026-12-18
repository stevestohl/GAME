import NewsQuestion from "../models/NewsQuestion.js";
import NewsDeck from "../models/NewsDeck.js";
import { isTruth, isSameAnswer } from "../sockets/fakeoutRules.js";
import { DEFAULT_QUESTIONS, LIMITS, BLANK, isQuestionType, rightAnswer, deckWeeks, goesLiveAt, isDeckWeek } from "../shared/newsQuiz.js";

// 📰 The news quiz's decks: what a row still needs, which decks are up, and the questions for one game.
// The admin tab (controllers/admin_news_controller.js) and the game (sockets/newsquiz_handler.js) both come here.

export const rowId = (week, slot) => `${week}#${String(slot).padStart(2, '0')}`;

const TEXT_FIELDS = ['question', 'answer', 'leadInPicture', 'leadInLine', 'leadOutPicture', 'leadOutLine'];
const LIST_FIELDS = ['wrong', 'accept', 'fakes', 'pictures'];

/** Nothing written in this row yet (the type alone doesn't count) */
export const isEmptyRow = (row) => !row || (row.isTrue == null
    && TEXT_FIELDS.every((field) => !row[field]) && LIST_FIELDS.every((field) => !(row[field] || []).length));

/** What this row still needs before it can be played, or null when it's done */
export const rowProblem = (row) => {
    if (isEmptyRow(row)) return 'Empty';
    if (!isQuestionType(row.type)) return 'Pick a type';
    if (!row.question) return 'Needs a question';
    if (row.type === 'truefalse') return row.isTrue == null ? 'Needs the answer: true or false' : null;
    if (!row.answer) return row.type === 'fakeout' ? 'Needs the real answer' : 'Needs the right answer';
    if (row.type === 'choice') {
        const wrong = (row.wrong || []).filter(Boolean);
        if (wrong.length < LIMITS.wrong) return `Needs ${LIMITS.wrong} wrong choices`;
        const all = [row.answer, ...wrong].map((text) => text.trim().toLowerCase());
        if (new Set(all).size < all.length) return 'Two of the choices are the same';
        return null;
    }
    // Fake out: the same checks as the Fake Out game's questions, except that the blank is optional
    if (row.answer.length > LIMITS.fake) return `The real answer is limited to ${LIMITS.fake} characters, the same as a player's fake, so it doesn't stand out`;
    const fakes = (row.fakes || []).filter(Boolean);
    if (fakes.length < LIMITS.minFakes) return `Needs ${LIMITS.minFakes} fakes of our own`;
    const tooTrue = fakes.find((fake) => isTruth(fake, { a: row.answer, accept: row.accept }));
    if (tooTrue) return `"${tooTrue}" counts as the real answer, so it can't be a fake`;
    const long = fakes.find((fake) => fake.length > LIMITS.fake);
    if (long) return `"${long}" is longer than a player's fake can be (${LIMITS.fake} characters)`;
    const twice = fakes.find((fake, i) => fakes.some((other, j) => j < i && isSameAnswer(fake, other)));
    if (twice) return `"${twice}" is in our fakes twice`;
    return null;
};

/** How many questions this week's deck has: the owner's number, or 20 */
export const deckSize = (deck) => deck?.size || DEFAULT_QUESTIONS;

/** 'draft' (not marked Ready), 'scheduled' (Ready, waiting for Thursday night) or 'live' */
export const deckStatus = (deck, now = Date.now()) => {
    if (!deck?.ready || !deck.liveAt) return 'draft';
    return new Date(deck.liveAt).getTime() <= now ? 'live' : 'scheduled';
};

/** Every week's deck, for the admin tab's dropdown and the game's: { week, status, liveAt, size, done } (done: rows ready to play) */
export const allDecks = async (now = Date.now()) => {
    const [rows, decks] = await Promise.all([NewsQuestion.find({}).lean(), NewsDeck.find({}).lean()]);
    return deckWeeks(now).map((week) => {
        const deck = decks.find((d) => d._id === week);
        const size = deckSize(deck);
        const mine = rows.filter((row) => row.week === week && row.slot <= size);
        return {
            week,
            status: deckStatus(deck, now),
            liveAt: deck?.ready ? deck.liveAt : goesLiveAt(week),
            size,
            done: mine.filter((row) => !rowProblem(row)).length,
        };
    });
};

/**
 * The decks someone can start a game with, newest first. Everyone gets the ones that are live. The owner and admins
 * also get the ones still being written (`canPreview`), as long as there's a question ready to play, to try them out.
 */
export const playableDecks = async (canPreview) => (await allDecks())
    .filter((deck) => deck.status === 'live' || (canPreview && deck.done > 0))
    .map(({ week, status, liveAt, size, done }) => ({ week, status, liveAt, size, questions: done }))
    .reverse();

// A saved row -> what the game uses. `_____` is always the same length, so the screens can find it.
const forGame = (row) => ({
    id: row._id,
    slot: row.slot,
    type: row.type,
    question: row.question,
    answer: rightAnswer(row),
    isTrue: !!row.isTrue,
    wrong: (row.wrong || []).filter(Boolean).slice(0, LIMITS.wrong),
    accept: (row.accept || []).filter(Boolean),
    fakes: (row.fakes || []).filter(Boolean),
    leadIn: row.leadInPicture || row.leadInLine ? { picture: row.leadInPicture || null, line: row.leadInLine || null } : null,
    leadOut: row.leadOutPicture || row.leadOutLine ? { picture: row.leadOutPicture || null, line: row.leadOutLine || null } : null,
    pictures: (row.pictures || []).filter(Boolean).slice(0, LIMITS.pictures),
});

/**
 * One game's questions, in order: { questions, isLive }, or null if this deck can't be played by this person (not up yet,
 * and they're not the owner or an admin). An unfinished deck plays just its finished questions. Throws if the database
 * can't be read.
 */
export const questionsForGame = async (week, canPreview) => {
    if (!isDeckWeek(week)) return null;
    const deck = await NewsDeck.findById(week).lean();
    const isLive = deckStatus(deck) === 'live';
    if (!isLive && !canPreview) return null;
    const rows = await NewsQuestion.find({ week, slot: { $gte: 1, $lte: deckSize(deck) } }).sort({ slot: 1 }).lean();
    const ready = rows.filter((row) => !rowProblem(row)).map(forGame);
    return ready.length ? { questions: ready, isLive } : null;
};

/** "What's _ _ _?" typed with any number of underscores becomes the one blank the game draws */
export const tidyBlank = (text) => text.replace(/_{2,}/g, BLANK);
