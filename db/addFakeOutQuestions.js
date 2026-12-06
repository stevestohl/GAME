// 🎭 Adds Fake Out questions (collection `fakeoutquestions`, models/FakeOutQuestion.js).
//
//   npm run fakeout:add path/to/questions.json            adds them
//   npm run fakeout:add path/to/questions.json -- --check only says what it would add, and what's wrong
//
// The file is a list:
//   [
//     { "question": "A group of owls is called a _____.", "answer": "parliament", "accept": [],
//       "fakes": ["council", "hootenanny", "library"], "category": "Animals" }
//   ]
// `accept` (other ways of writing the real answer), `category` and `expansion` (the deck, core if left out) are optional.
// Each question is checked the way the admin site checks it (a blank, at least 3 fakes, no fake that's really true);
// any that fail are listed and skipped. Safe to run again: a question already saved in that deck (same words, any
// capitals) is skipped.
import "dotenv/config";
import fs from "fs";
import mongoose from "mongoose";
import FakeOutQuestion from "../models/FakeOutQuestion.js";
import { questionProblem } from "../sockets/fakeoutRules.js";

const tidy = (text) => String(text || '').replace(/\s+/g, ' ').trim();
const tidyList = (list) => (Array.isArray(list) ? list : []).map(tidy).filter(Boolean);

const run = async () => {
    const file = process.argv[2];
    const checkOnly = process.argv.includes('--check');
    if (!file || file.startsWith('--')) throw new Error('Which file? Usage: npm run fakeout:add path/to/questions.json');
    const entries = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!Array.isArray(entries)) throw new Error('The file should be a list: [{ "question": "... _____ ...", "answer": "...", "fakes": [...] }]');

    await mongoose.connect(process.env.DB || process.env.DATABASE_ACCESS);

    const keyFor = (deck, text) => `${deck || 'core'}/${tidy(text).toLowerCase()}`;
    const have = new Set((await FakeOutQuestion.find({}, { question: 1, expansion: 1 }).lean()).map((q) => keyFor(q.expansion, q.question)));
    const fresh = [];
    const problems = [];
    let already = 0;
    entries.forEach((entry, i) => {
        const doc = {
            question: tidy(entry.question),
            answer: tidy(entry.answer),
            accept: tidyList(entry.accept),
            fakes: tidyList(entry.fakes),
            category: tidy(entry.category) || undefined,
            expansion: tidy(entry.expansion).toLowerCase() || 'core',
            active: entry.active !== false,
            createdBy: 'system',
        };
        const key = keyFor(doc.expansion, doc.question);
        if (have.has(key)) { already += 1; return; }
        const problem = questionProblem(doc);
        if (problem) { problems.push(`  #${i + 1} "${doc.question || '(no question)'}": ${problem}`); return; }
        have.add(key);
        fresh.push(doc);
    });

    if (problems.length) console.log(`Skipped ${problems.length} with a problem:\n${problems.join('\n')}`);
    if (checkOnly) {
        console.log(`Check only: would add ${fresh.length} questions (${already} already there). Nothing was saved.`);
    } else {
        if (fresh.length) await FakeOutQuestion.insertMany(fresh);
        const inPlay = await FakeOutQuestion.countDocuments({ active: { $ne: false } });
        console.log(`Added ${fresh.length} questions (${already} already there). ${inPlay} questions in play.`);
    }
    await mongoose.disconnect();
};

run().catch(async (err) => {
    console.error('Adding questions failed:', err.message);
    await mongoose.disconnect();
    process.exit(1);
});
