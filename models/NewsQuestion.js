import mongoose from "mongoose";

// 📰 One question for the news quiz (collection `newsquizquestions`), written on the admin site's News quiz tab.
// Its _id is the deck's week and its place in the deck ("2026-12-25#07"), so a place never has two questions.
//   week:     the Friday the deck's week ends on ("2026-12-25"); slot: 1 to 50, the order they're played.
//             A row past the deck's size (models/NewsDeck.js) is kept, but not played
//   type:     'choice', 'truefalse' or 'fakeout'. Fields the type doesn't use are kept, so switching back loses nothing.
//   question: what's asked. It can have _____ where the answer goes, but doesn't need to.
//   answer:   the right answer (choice and fakeout); wrong: the three wrong choices (choice); isTrue (truefalse)
//   accept:   fakeout: other ways of writing the real answer (a fake that matches one is sent back)
//   fakes:    fakeout: our own fakes, for when there aren't enough from the players
//   leadIn / leadOut: the bumpers before and after the question: a picture, and a line for the host to read
//   pictures: shown while the question is being played (taking turns, if there's more than one)
// A row can be saved half finished. db/newsDecks.js says what's still missing, and a deck only goes up when nothing is.
const NewsQuestionSchema = new mongoose.Schema({
    _id: { type: String },
    week: { type: String, required: true, index: true },
    slot: { type: Number, required: true },
    type: { type: String, default: 'choice' },
    question: { type: String, default: '' },
    answer: { type: String, default: '' },
    wrong: { type: [String], default: [] },
    isTrue: { type: Boolean, default: null },
    accept: { type: [String], default: [] },
    fakes: { type: [String], default: [] },
    leadInPicture: { type: String, default: '' },
    leadInLine: { type: String, default: '' },
    leadOutPicture: { type: String, default: '' },
    leadOutLine: { type: String, default: '' },
    pictures: { type: [String], default: [] },
    createdBy: { type: String },
    updatedBy: { type: String },
}, {
    collection: 'newsquizquestions',
    timestamps: true,
});

export default mongoose.model('NewsQuestion', NewsQuestionSchema);
