import mongoose from "../db/mongoose.js";

// ⚙️ What the owner has hidden (the 🎮 Games tab in game-temple.org/admin saves it here): one document.
// `hidden`: "couchcast" or "couchcast/halloween" -> true (hidden) or false (showing).
const SiteSettingsSchema = new mongoose.Schema({
    _id: { type: String, default: 'site' },
    hidden: { type: Map, of: Boolean, default: {} },
}, {
    collection: 'sitesettings',
});

export default mongoose.model('SiteSettings', SiteSettingsSchema);
