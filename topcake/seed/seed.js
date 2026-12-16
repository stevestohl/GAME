// 🌱 Loads TopCake's starter content into its database.
//
//   npm run seed
//
// Safe to run more than once: anything already in the database (matched by its
// text or question) is skipped, so nothing is duplicated and nothing is overwritten.
import 'dotenv/config';
import fs from 'fs';
import mongoose from '../db/mongoose.js';
import Prompt2 from '../models/Prompt2.js';
import TriviaTemple from '../models/Temple_Trivia.js';

const DB_NAME = process.env.DB_NAME || 'topcake';
const read = (file) => JSON.parse(fs.readFileSync(new URL(file, import.meta.url), 'utf-8'));

await mongoose.connect(process.env.DB || process.env.DATABASE_ACCESS, { dbName: DB_NAME });
console.log(`Connected to database: ${mongoose.connection.name}`);

// --- Cards for Couch Cast and Prompt 2 ---
const cards = read('./cards.json');
const existingCards = new Set((await Prompt2.find({}, 'text').lean()).map((c) => c.text));
const newCards = cards.filter((c) => !existingCards.has(c.text));
if (newCards.length) await Prompt2.collection.insertMany(newCards);
console.log(`Cards: added ${newCards.length}, skipped ${cards.length - newCards.length} already there.`);

// --- Trivia questions ---
const questions = read('./trivia.json');
const existingQuestions = new Set((await TriviaTemple.find({}, 'question').lean()).map((q) => q.question));
const newQuestions = questions.filter((q) => !existingQuestions.has(q.question));
if (newQuestions.length) await TriviaTemple.collection.insertMany(newQuestions);
console.log(`Trivia: added ${newQuestions.length}, skipped ${questions.length - newQuestions.length} already there.`);

const count = async (model, filter) => model.countDocuments(filter);
console.log('Now in the database:',
    await count(Prompt2, { type: 'prompt' }), 'prompts,',
    await count(Prompt2, { type: 'response' }), 'responses,',
    await count(TriviaTemple, {}), 'trivia questions.');

await mongoose.disconnect();
