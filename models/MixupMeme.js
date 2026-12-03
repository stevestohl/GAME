import mongoose from "mongoose";

// 🖼️ A meme picture for 3 Ring Circus's meme rounds (collection `mixupmemes`), added by an admin. The pictures live
// in our Cloudinary account (db/pictureStore.js). The TV shows the picture straight from its link, with
// the players' captions drawn on top by the game. Most memes are our own drawings instead (db/memeArt.js).
//
// The ones with source 'imgflip' were copied from Imgflip's list of popular memes. They're never played now
// (db/drawMixup.js): we don't own those pictures. Only add pictures you made or have the right to use.
//
// Memes cycle: every meme is used once before any comes back, by picking the least-used ones
// first. `timesUsed` and `lastUsedAt` go up each time a meme is played in a round.
//   - hide a meme:   set `active` to false (it stops coming up, but isn't deleted)
//   - your own meme: insert a document with `name`, `url` (a blank picture), `width` and `height`
//   - `expansion`:   which deck it's in (memes saved without one count as core)
const MixupMemeSchema = new mongoose.Schema({
    name: { type: String, required: [true, 'Meme name required'], trim: true },
    url: { type: String, required: [true, 'Image link required'], trim: true },
    expansion: { type: String, default: 'core' },
    width: { type: Number },
    height: { type: Number },
    boxCount: { type: Number },                  // how many text boxes the meme normally has (for reference)
    imgflipId: { type: String, index: true },    // on the old Imgflip ones
    source: { type: String, default: 'admin' },
    active: { type: Boolean, default: true },
    timesUsed: { type: Number, default: 0 },
    lastUsedAt: { type: Date },
}, {
    collection: 'mixupmemes',
    timestamps: true,
});

export default mongoose.model('MixupMeme', MixupMemeSchema);
