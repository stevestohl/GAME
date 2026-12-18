import crypto from 'crypto';
import mongoose from 'mongoose';
import VoiceLine from '../models/VoiceLine.js';

// 🗄️ The narrator's lines, kept in MongoDB (models/VoiceLine.js) so a line made once is never paid for again.
// tts_controller.js keeps its own copy of recent lines in memory, but that copy is gone whenever Render restarts the
// server (every deploy): from Nov 10 to Dec 10, 2026, three credits in four went on making the same lines again.
// Only lines, or sentences of a line, with nothing from a player in them come here (sockets/safety.js playerWordsIn
// decides; tts_controller.js piecesToSay splits a line with a nickname in it so its other sentences can be kept).
// The database never holds a game up: if it's slow or down, the line is simply made fresh, as before.
//
// Nothing is deleted on its own. The admin site's Library tab shows how full the store is (a gauge) and has a Clean up
// button for the lines no game has played in UNPLAYED_DAYS (admin_dashboard_controller.js). Once the store is full, new
// lines are still made and played, just not kept.

export const MAX_BYTES = (Number(process.env.VOICE_LINES_MAX_MB) || 100) * 1e6;   // the store's capacity
export const UNPLAYED_DAYS = 90;                                                  // what Clean up counts as unplayed
const LOOKUP_TIMEOUT = 1500;                                                      // ms
const TOUCH_EVERY = 12 * 60 * 60 * 1000;                                          // lastUsedAt is written at most this often
const FULL_NOTE_EVERY = 60 * 60 * 1000;                                           // "full" goes in the log at most hourly

const keyFor = (voiceId, modelId, text) => crypto.createHash('sha256').update(`${voiceId}\n${modelId}\n${text}`).digest('hex');
const isConnected = () => mongoose.connection.readyState === 1;   // (a query sent before then would wait for the connection)
const withTimeout = (promise, ms) => Promise.race([promise, new Promise((resolve) => { setTimeout(() => resolve(null), ms); })]);

// Lines known to be stored -> when their lastUsedAt was last moved on
const touched = new Map();
let storedBytes = 0;      // the collection's size, added up once and then kept up to date
let addedUp = null;
let notedFullAt = 0;

const touch = (key, lastUsedAt) => {
    const last = touched.get(key) ?? (lastUsedAt ? new Date(lastUsedAt).getTime() : 0);
    if (Date.now() - last < TOUCH_EVERY) {
        touched.set(key, last);
        return;
    }
    touched.set(key, Date.now());
    VoiceLine.updateOne({ key }, { $set: { lastUsedAt: new Date() } })
        .catch((err) => console.error('[Voice store] touch:', err.message));
};

/** The stored recording of a line, or null (not stored, or the database didn't answer in time) */
export const storedLine = async (voiceId, modelId, text) => {
    if (!isConnected()) return null;
    const key = keyFor(voiceId, modelId, text);
    try {
        const doc = await withTimeout(VoiceLine.findOne({ key }, { audio: 1, lastUsedAt: 1 }).maxTimeMS(LOOKUP_TIMEOUT).exec(), LOOKUP_TIMEOUT);
        if (!doc?.audio?.length) {
            touched.delete(key);   // (gone: cleaned up, or deleted by hand)
            return null;
        }
        touch(key, doc.lastUsedAt);
        return Buffer.from(doc.audio);
    } catch (err) {
        console.error('[Voice store] lookup:', err.message);
        return null;
    }
};

/** How many of these lines are stored (the news quiz's admin tab shows it) */
export const countStored = (voiceId, modelId, lines) => VoiceLine.countDocuments({ key: { $in: lines.map((text) => keyFor(voiceId, modelId, text)) } });

/** A stored line was played from memory: keep it counted as played */
export const noteHeard = (voiceId, modelId, text) => {
    const key = keyFor(voiceId, modelId, text);
    if (touched.has(key) && isConnected()) touch(key);
};

const sizeOfStore = async () => {
    const [sum] = await VoiceLine.aggregate([{ $group: { _id: null, bytes: { $sum: '$bytes' }, lines: { $sum: 1 } } }]);
    return { bytes: sum?.bytes || 0, lines: sum?.lines || 0 };
};
const addUpBytes = () => {
    addedUp = addedUp || sizeOfStore()
        .then(({ bytes }) => { storedBytes += bytes; })
        .catch((err) => { addedUp = null; throw err; });
    return addedUp;
};

/** Keeps a freshly made recording for good, if there's room. Never throws: at worst the line is made again next time. */
export const keepLine = async (voiceId, modelId, text, audio) => {
    if (!isConnected() || !audio?.length) return;
    const key = keyFor(voiceId, modelId, text);
    if (touched.has(key)) return;
    try {
        await addUpBytes();
        if (storedBytes + audio.length > MAX_BYTES) {
            if (Date.now() - notedFullAt > FULL_NOTE_EVERY) {
                notedFullAt = Date.now();
                console.warn(`[Voice store] full (${(storedBytes / 1e6).toFixed(1)} of ${MAX_BYTES / 1e6} MB): new lines aren't being kept. Clean up on the admin site's Library tab.`);
            }
            return;
        }
        const result = await VoiceLine.updateOne(
            { key },
            { $setOnInsert: { key, voiceId, modelId, text, audio, bytes: audio.length }, $set: { lastUsedAt: new Date() } },
            { upsert: true },
        );
        touched.set(key, Date.now());
        if (result.upsertedCount) storedBytes += audio.length;
    } catch (err) {
        console.error(`[Voice store] couldn't keep "${text.slice(0, 40)}": ${err.message}`);
    }
};

const unplayedSince = () => new Date(Date.now() - UNPLAYED_DAYS * 24 * 60 * 60 * 1000);
const sumOf = (match) => VoiceLine.aggregate([{ $match: match }, { $group: { _id: null, bytes: { $sum: '$bytes' }, lines: { $sum: 1 } } }])
    .then(([sum]) => ({ bytes: sum?.bytes || 0, lines: sum?.lines || 0 }));

/** How full the store is, and how much of it no game has played in UNPLAYED_DAYS (for the admin site's gauge) */
export const voiceStorage = async () => {
    const [all, unplayed, [first]] = await Promise.all([
        sizeOfStore(),
        sumOf({ lastUsedAt: { $lt: unplayedSince() } }),
        VoiceLine.find({}, { createdAt: 1 }).sort({ createdAt: 1 }).limit(1).lean(),
    ]);
    return {
        bytes: all.bytes,
        lines: all.lines,
        capacityBytes: MAX_BYTES,
        unplayedDays: UNPLAYED_DAYS,
        unplayed,
        since: first?.createdAt || null,   // when the first line was kept
    };
};

/** Deletes the lines no game has played in UNPLAYED_DAYS. Returns how many lines and bytes went. */
export const clearUnplayed = async () => {
    const cutoff = unplayedSince();
    const gone = await sumOf({ lastUsedAt: { $lt: cutoff } });
    if (!gone.lines) return gone;
    const keys = (await VoiceLine.find({ lastUsedAt: { $lt: cutoff } }, { key: 1 }).lean()).map((line) => line.key);
    const { deletedCount } = await VoiceLine.deleteMany({ lastUsedAt: { $lt: cutoff } });
    keys.forEach((key) => touched.delete(key));
    // Counted again from the database the next time a line is kept
    storedBytes = 0;
    addedUp = null;
    console.log(`[Voice store] cleaned up ${deletedCount} lines not played in ${UNPLAYED_DAYS} days (${(gone.bytes / 1e6).toFixed(1)} MB).`);
    return { lines: deletedCount, bytes: gone.bytes };
};
