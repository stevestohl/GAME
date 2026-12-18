import mongoose from "mongoose";

// 📰 A news quiz deck's settings (collection `newsquizdecks`): one small document per week that's been marked Ready, or
// given its own number of questions.
//   _id:    the Friday its week ends on ("2026-12-25")
//   size:   how many questions it has, 1 to 50; without one it's the usual 20 (db/newsDecks.js deckSize)
//   ready:  the owner marked it Ready. It goes live by itself at `liveAt`: nothing has to run on Thursday night, the
//           game just looks at the clock (db/newsDecks.js)
//   liveAt: Thursday at 6 PM Pacific (shared/newsQuiz.js goesLiveAt), or the moment the owner pressed "Post now"
// The questions are in their own collection (models/NewsQuestion.js).
const NewsDeckSchema = new mongoose.Schema({
    _id: { type: String },
    size: { type: Number },
    ready: { type: Boolean, default: false },
    liveAt: { type: Date },
    updatedBy: { type: String },
}, {
    collection: 'newsquizdecks',
    timestamps: true,
});

export default mongoose.model('NewsDeck', NewsDeckSchema);
