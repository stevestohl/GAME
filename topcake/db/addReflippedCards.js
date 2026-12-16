// 🔄 Adds brand-new cards to the Cast Around Bottom Re-Flipped deck (topcake_reflipped.cards):
// cards that only Re-Flipped has, like its own Spooky Bottoms (halloween) deck. Cards copied
// from Prompt 2 come in through the seed instead (npm run seed:reflipped).
//
//   npm run reflipped:cards path/to/cards.json
//
// The file is a list of cards:
//   [
//     { "type": "prompt",   "expansion": "halloween", "text": "My costume this year is just _______.", "slot": "thing" },
//     { "type": "response", "expansion": "halloween", "text": "A sexy pumpkin.",
//       "alternates": ["A sexy pumpkin with a carved-out smile.", "A pumpkin that's had some work done."],
//       "filthy": "A pumpkin with a hole carved in exactly the right spot." }
//   ]
// Prompts need a `slot` (any, thing, action, verb, word; see models/ReflippedCard.js).
// Responses are tagged automatically, the same way the seed tags them, and so are their alternates.
// Safe to run again: a card already in the deck (same type, deck and text) is skipped.
import "dotenv/config";
import fs from "fs";
import mongoose from "./mongoose.js";
import ReflippedCard from "../models/ReflippedCard.js";
import { loadVerbFixes, tagResponse, unconverted } from "./reflippedForms.js";

const SLOTS = ['any', 'thing', 'action', 'verb', 'word'];

const run = async () => {
    const file = process.argv[2];
    if (!file) throw new Error('Which file? Usage: npm run reflipped:cards path/to/cards.json');
    const entries = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!Array.isArray(entries)) throw new Error('The file should be a list of cards.');

    await mongoose.connect(process.env.DB || process.env.DATABASE_ACCESS, { dbName: process.env.DB_NAME || 'topcake' });
    await loadVerbFixes();

    let added = 0;
    let skipped = 0;
    const problems = [];

    for (const entry of entries) {
        const type = entry.type;
        const text = String(entry.text || '').trim();
        const expansion = String(entry.expansion || 'core').trim().toLowerCase();
        if (!text || !['prompt', 'response'].includes(type)) { problems.push(`Skipped (needs a text and a type): ${JSON.stringify(entry)}`); continue; }
        if (await ReflippedCard.exists({ type, expansion, text })) { skipped++; continue; }

        if (type === 'prompt') {
            const slot = SLOTS.includes(entry.slot) ? entry.slot : 'any';
            if (entry.slot && slot !== entry.slot) problems.push(`"${text}": unknown slot "${entry.slot}", used "any"`);
            await ReflippedCard.create({ type, expansion, text, slot, reviewed: true });
        } else {
            const { kinds, forms } = tagResponse({ text });
            const alternates = (entry.alternates || []).map((alt) => {
                const t = String(alt).trim();
                const tag = tagResponse({ text: t });
                if (tag.kinds[0] !== kinds[0]) problems.push(`"${t}" reads as ${tag.kinds[0]}, but "${text}" is ${kinds[0]}`);
                return { text: t, forms: tag.forms };
            });
            if (entry.filthy) {
                const t = String(entry.filthy).trim();
                const tag = tagResponse({ text: t });
                if (tag.kinds[0] !== kinds[0]) problems.push(`🔥 "${t}" reads as ${tag.kinds[0]}, but "${text}" is ${kinds[0]}`);
                alternates.push({ text: t, forms: tag.forms, filthy: true });
            }
            await ReflippedCard.create({ type, expansion, text, kinds, forms, alternates });
        }
        added++;
    }

    console.log(`Added ${added} cards (${skipped} already in the deck).`);
    if (problems.length) console.log(`\nWorth a look (${problems.length}):\n  ${problems.join('\n  ')}`);
    if (unconverted.size) {
        console.log(`\n⚠️  Couldn't make a "to ___" verb from: ${[...unconverted].join(', ')}`);
        console.log('   Add each to the verbfixes collection, e.g. { ing: "chewing", base: "chew" }, then run npm run seed:reflipped.\n');
    }

    const counts = await ReflippedCard.aggregate([
        { $group: { _id: { expansion: '$expansion', type: '$type', group: { $ifNull: ['$slot', { $arrayElemAt: ['$kinds', 0] }] } }, n: { $sum: 1 } } },
        { $sort: { '_id.expansion': 1, '_id.type': 1, n: -1 } },
    ]);
    console.log('\nDeck       Card      Group     Count');
    counts.forEach(({ _id, n }) => console.log(`${_id.expansion.padEnd(10)} ${_id.type.padEnd(9)} ${String(_id.group).padEnd(9)} ${n}`));

    await mongoose.disconnect();
};

run().catch(async (err) => {
    console.error('Adding cards failed:', err.message);
    await mongoose.disconnect();
    process.exit(1);
});
