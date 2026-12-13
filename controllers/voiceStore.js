import crypto from 'crypto';
import mongoose from 'mongoose';
import VoiceLine from '../models/VoiceLine.js';

// 🗄️ The narrator's lines, kept in MongoDB (models/VoiceLine.js) so a line made once is never paid for again.
// tts_controller.js keeps its own copy of recent lines in memory, but that copy is gone whenever Render restarts the
// server (every deploy): from Nov 10 to Dec 10, 2026, three credits in four went on making the same lines again.
// Only lines with nothing from a player in them come here (sockets/safety.js hasPlayerWords decides).
// The database never holds a game up: if it's slow or down, the line is simply made fresh, as before.

const MAX_BYTES = (Number(process.env.VOICE_LINES_MAX_MB) || 100) * 1e6;   // past this, the lines heard longest ago make room
const LOOKUP_TIMEOUT = 1500;                                                // ms
const TOUCH_EVERY = 12 * 60 * 60 * 1000;                                    // lastUsedAt is written at most this often

const keyFor = (voiceId, modelId, text) => crypto.createHash('sha256').update(`${voiceId}\n${modelId}\n${text}`).digest('hex');
const isConnected = () => mongoose.connection.readyState === 1;   // (a query sent before then would wait for the connection)
const withTimeout = (promise, ms) => Promise.race([promise, new Promise((resolve) => { setTimeout(() => resolve(null), ms); })]);

// Lines known to be stored -> when their lastUsedAt was last moved on
const touched = new Map();
let storedBytes = 0;      // the collection's size, added up once and then kept up to date
let addedUp = null;
let makingRoom = null;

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
            touched.delete(key);   // (gone: cleared out after 90 days unheard, or deleted by hand)
            return null;
        }
        touch(key, doc.lastUsedAt);
        return Buffer.from(doc.audio);
    } catch (err) {
        console.error('[Voice store] lookup:', err.message);
        return null;
    }
};

/** A stored line was played from memory: keep it from being cleared out as unheard */
export const noteHeard = (voiceId, modelId, text) => {
    const key = keyFor(voiceId, modelId, text);
    if (touched.has(key) && isConnected()) touch(key);
};

const addUpBytes = () => {
    addedUp = addedUp || VoiceLine.aggregate([{ $group: { _id: null, bytes: { $sum: '$bytes' } } }])
        .then(([sum]) => { storedBytes += sum?.bytes || 0; })
        .catch((err) => { addedUp = null; throw err; });
    return addedUp;
};

// Over the limit: the lines heard longest ago go, until there's a tenth of the room free again
const makeRoom = async () => {
    const target = MAX_BYTES * 0.9;
    const oldest = await VoiceLine.find({}, { key: 1, bytes: 1 }).sort({ lastUsedAt: 1 }).limit(500).lean();
    const keys = [];
    let freed = 0;
    for (const line of oldest) {
        if (storedBytes - freed <= target) break;
        keys.push(line.key);
        freed += line.bytes || 0;
    }
    if (!keys.length) return;
    await VoiceLine.deleteMany({ key: { $in: keys } });
    keys.forEach((key) => touched.delete(key));
    storedBytes -= freed;
    console.log(`[Voice store] full: cleared ${keys.length} lines nobody had heard for a while.`);
};

/** Keeps a freshly made recording for good. Never throws: at worst the line is made again next time. */
export const keepLine = async (voiceId, modelId, text, audio) => {
    if (!isConnected() || !audio?.length) return;
    const key = keyFor(voiceId, modelId, text);
    if (touched.has(key)) return;
    try {
        await addUpBytes();
        const result = await VoiceLine.updateOne(
            { key },
            { $setOnInsert: { key, voiceId, modelId, text, audio, bytes: audio.length }, $set: { lastUsedAt: new Date() } },
            { upsert: true },
        );
        touched.set(key, Date.now());
        if (result.upsertedCount) storedBytes += audio.length;
        if (storedBytes > MAX_BYTES && !makingRoom) {
            makingRoom = makeRoom().finally(() => { makingRoom = null; });
            await makingRoom;
        }
    } catch (err) {
        console.error(`[Voice store] couldn't keep "${text.slice(0, 40)}": ${err.message}`);
    }
};
