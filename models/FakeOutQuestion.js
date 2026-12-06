import mongoose from "mongoose";

// 🎭 A Fake Out question (collection `fakeoutquestions`): a strange-but-true fact with a blank where the answer goes.
// Edit them on the admin site's Content tab ("Fake Out questions"), or in MongoDB Compass / Atlas.
// Add a batch from a file with `npm run fakeout:add <file.json>`.
//   question:  the question, with _____ where the answer goes
//   answer:    the real answer, as it's shown at the reveal
//   accept:    other ways of writing the real answer (and other answers that are also true). A fake that matches the
//              answer or any of these is turned away: "That's the real answer! Write a fake one."
//   fakes:     our own fake answers, used when there aren't enough players' fakes (each must be false; at least 3)
//   category:  Animals, Places, Food... (only for finding questions on the admin site)
//   active:    false takes a question out of play without deleting it
//   expansion: the deck. Fake Out has no deck picker yet, so games only deal from core (and questions saved without one).
// Spelling, capitals, "a"/"the", plurals, number words and small typos are all forgiven (sockets/fakeoutRules.js), so
// `accept` only needs genuinely different wordings.
const FakeOutQuestionSchema = new mongoose.Schema({
    question: { type: String, required: [true, 'Question required'], trim: true },
    answer: { type: String, required: [true, 'Real answer required'], trim: true },
    accept: { type: [String], default: [] },
    fakes: { type: [String], default: [] },
    category: { type: String, trim: true },
    expansion: { type: String, default: 'core' },
    active: { type: Boolean, default: true },
    createdBy: { type: String, default: 'system' },
}, {
    collection: 'fakeoutquestions',
    timestamps: true,
});

export default mongoose.model('FakeOutQuestion', FakeOutQuestionSchema);
