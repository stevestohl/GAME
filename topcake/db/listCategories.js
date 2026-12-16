// 📝 List topics for The Gay Agenda Cast and The Gay Agenda.
// Each round shows one of these and everyone writes a list for it.
//
// The real list lives in MongoDB (the `listcategories` collection, see models/ListCategory.js):
// add, edit or switch off topics there. The lists below are only
//   1. the starter set that `npm run seed:lists` loads into MongoDB, and
//   2. a backup the game uses if the database can't be reached, so a game never fails to start.
import mongoose from "./mongoose.js";
import ListCategory from "../models/ListCategory.js";

export const LIST_CATEGORIES = {
    core: [
        "Things on the gay agenda this weekend",
        "Divas every gay man should worship",
        "Things you'd find at a drag brunch",
        "Songs that always fill the dance floor",
        "Iconic gay movies",
        "Things a daddy always has in his car",
        "Excuses for being late to brunch",
        "Red flags on a dating profile",
        "Things that are 'so gay' for no reason",
        "Gay vacation destinations",
        "Things you'd see at a Pride parade",
        "Words that describe the perfect boyfriend",
        "Reasons to leave the club early",
        "Things in a gay man's medicine cabinet",
        "Drag queens everyone should know",
        "Pickup lines that actually work",
        "Things that happen on a gay cruise",
        "Things you shouldn't do on a first date",
        "Celebrities everyone has a crush on",
        "Things a twink can't live without",
        "Things every bear needs",
        "Dramatic ways to leave a group chat",
        "Things that come in rainbow colors",
        "Signs he's definitely into you",
        "Things you hide before your mom visits",
        "Shows to binge with your gay best friend",
        "Things overheard at a gay bar",
        "Things to pack for a Pride weekend",
        "Broadway musicals everyone should see",
        "Brunch cocktails",
        "Gym moves everyone watches you do",
        "Ways to say 'I'm gay' without saying it",
        "Things straight guys say at gay bars",
        "Pop songs every gay knows every word to",
        "Red flags in a date's apartment",
        "Reasons your ex is your ex",
        "Pet names for a boyfriend",
        "Things you'd find in a Fire Island share house",
        "Life lessons from The Golden Girls",
        "Things that need more glitter",
        "Gay icons from history",
        "Ways to hype up your friend's outfit",
        "Things you'd bring to a gay potluck",
        "Things that are better with a mustache",
        "Reasons to throw a party tonight",
    ],
    halloween: [
        "Sexy Halloween costumes for men",
        "Things that go bump in the night",
        "Horror movies that are secretly gay",
        "Things you'd find in a haunted gay bar",
        "Halloween party cocktails",
        "Monsters you would totally date",
        "Group costume ideas for your friends",
        "Things scarier than a breakup",
        "Halloween costumes that need a harness",
        "Candy you'd trade for a kiss",
        "Things a vampire boyfriend would say",
        "Spooky drag queen names",
        "Excuses to stay at the party past midnight",
        "Things bubbling in a witch's cauldron",
        "Costumes that require body glitter",
    ],
};

const shuffle = (items) => {
    const pool = [...items];
    for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool;
};

// Backup: draw from the lists in this file
const drawFromFile = (expansion, count, exclude = []) => {
    const deck = LIST_CATEGORIES[expansion] || [];
    const core = LIST_CATEGORIES.core;
    const pool = [...shuffle(deck), ...shuffle(core)].filter((text) => !exclude.includes(text));
    return [...new Set(pool)].slice(0, count);
};

// Random active topics from one deck in MongoDB ('core' also matches topics saved without a deck)
const drawFromDB = async (deck, count, exclude) => {
    const match = { active: { $ne: false }, text: { $nin: exclude } };
    match.expansion = deck === 'core' ? { $in: ['core', null] } : deck;
    const docs = await ListCategory.aggregate([{ $match: match }, { $sample: { size: count } }]);
    return docs.map((doc) => doc.text);
};

/**
 * Topics for one game, never repeating within the game.
 * MongoDB first: that deck's topics, topped up from core if the deck is small.
 * If the database isn't connected (or is empty), falls back to the lists in this file.
 */
export async function drawListCategories(expansion, count) {
    const deck = expansion || 'core';
    let topics = [];

    if (mongoose.connection.readyState === 1) {
        try {
            topics = await drawFromDB(deck, count, []);
            if (topics.length < count && deck !== 'core') {
                topics = [...topics, ...(await drawFromDB('core', count - topics.length, topics))];
            }
        } catch (err) {
            console.error('[Lists] Could not load list topics from MongoDB, using the backup list:', err.message);
            topics = [];
        }
    }

    if (topics.length < count) {
        topics = [...topics, ...drawFromFile(deck, count - topics.length, topics)];
    }
    return topics;
}
