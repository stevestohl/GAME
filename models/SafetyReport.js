import mongoose from "mongoose";

// 🚩 A player's report about another player, or about something in the game (collection `safetyreports`).
// The owner reads them on the admin site's Reports tab. `device` is a random ID a phone makes for itself
// (src/deviceId.js): it says nothing about who the person is, but it lets the owner block that phone.
const SafetyReportSchema = new mongoose.Schema({
    game: { type: String, required: true, maxlength: 40 },
    roomCode: { type: String, required: true, maxlength: 8 },
    reason: { type: String, required: true, maxlength: 40 },
    note: { type: String, default: '', maxlength: 300 },

    reportedName: { type: String, default: '', maxlength: 40 },    // empty: the report is about the game itself
    reportedDevice: { type: String, default: '', maxlength: 80 },
    recentTexts: { type: [String], default: [] },                  // what they last typed in this room
    reporterName: { type: String, default: '', maxlength: 40 },
    reporterDevice: { type: String, default: '', maxlength: 80 },

    status: { type: String, enum: ['open', 'done'], default: 'open' },
}, {
    collection: 'safetyreports',
    timestamps: true,
});

export default mongoose.model('SafetyReport', SafetyReportSchema);
