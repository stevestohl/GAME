import mongoose from "../db/mongoose.js";

// 🔀 Cast Around Bottom Re-Flipped: -ing words the automatic "to ___" conversion gets wrong.
// Lives next to the cards in the `topcake_reflipped` database (collection `verbfixes`).
// The seed script (npm run seed:reflipped) uses these when it builds an action card's
// `forms.verb`, e.g. "Trying your best." -> "try your best".
// To fix another word, add a document: { ing: "having", base: "have" }
const ReflippedVerbFixSchema = new mongoose.Schema({
    ing: { type: String, required: [true, 'The -ing word is required'], trim: true, lowercase: true, unique: true },
    base: { type: String, required: [true, 'The base verb is required'], trim: true, lowercase: true },
}, {
    collection: 'verbfixes',
});

const reflippedDb = mongoose.connection.useDb('topcake_reflipped', { useCache: true });

export default reflippedDb.model('ReflippedVerbFix', ReflippedVerbFixSchema);
