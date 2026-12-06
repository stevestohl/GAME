import mongoose from "mongoose";
import FakeOutQuestion from "../models/FakeOutQuestion.js";

// 🎭 Picks one Fake Out game's questions from MongoDB (the `fakeoutquestions` collection, models/FakeOutQuestion.js).
// Only questions in play (active not false) from the core deck (or with no deck) are dealt.

const IN_PLAY = { active: { $ne: false }, expansion: { $in: ['core', null] } };

// The database's question -> the shape the game uses ({ id, q, a, accept, fakes })
const forGame = (doc) => ({
    id: String(doc._id),
    q: doc.question,
    a: doc.answer,
    accept: doc.accept || [],
    fakes: doc.fakes || [],
});

const sample = async (count, notIds) => {
    if (count <= 0) return [];
    return FakeOutQuestion.aggregate([
        { $match: { ...IN_PLAY, _id: { $nin: notIds } } },
        { $sample: { size: count } },
    ]);
};

/**
 * `count` random questions for one game, never the same one twice in a game.
 *   used: ids this room has already played. They're skipped while there are enough others, so playing again in the
 *         same room brings new questions.
 * Returns fewer than `count` only if there are fewer questions than that in play. Throws if the database can't be read.
 */
export const pickFakeOutQuestions = async (count, used = []) => {
    const usedIds = used.filter((id) => mongoose.isValidObjectId(id)).map((id) => new mongoose.Types.ObjectId(id));
    const fresh = await sample(count, usedIds);
    // The room has played most of them: top up from the ones it's already seen
    const more = await sample(count - fresh.length, fresh.map((doc) => doc._id));
    return [...fresh, ...more].map(forGame);
};
