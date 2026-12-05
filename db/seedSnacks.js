// 🍔 Starter cards for Couch Cast's Snack Attack deck: food, snacks and kitchen disasters.
// No holidays or seasons in it, so it can stay switched on all year.
//
//   npm run seed:snacks
//
// Safe to run again: a card with the same text is left alone, so edits made on the admin site stay.
// Add more here, or on the admin site's Content tab. (The tags below match each card to the prompts
// it reads well in; see models/ReshuffledCard.js.)
import "dotenv/config";
import mongoose from "mongoose";
import ReshuffledCard from "../models/ReshuffledCard.js";

const DECK = 'snacks';

const PROMPTS = [
    { text: "The secret ingredient in my famous chili is _______.", slot: 'thing' },
    { text: "Nobody in this family will admit who ate _______.", slot: 'thing' },
    { text: "The new potato chip flavor tastes exactly like _______.", slot: 'thing' },
    { text: "Tonight's special at the diner: _______, with a side of fries.", slot: 'thing' },
    { text: "I'm on a new diet where I can only eat _______.", slot: 'thing' },
    { text: "The worst thing to find at the bottom of a cereal box is _______.", slot: 'thing' },
    { text: "I got banned from the all-you-can-eat buffet for _______.", slot: 'action' },
    { text: "My doctor says I need to cut back on _______.", slot: 'action' },
    { text: "What's really in the mystery container at the back of the fridge?", slot: 'any' },
    { text: "My cooking show got canceled after one episode about _______.", slot: 'any' },
    { text: "The real reason I'm not allowed in Grandma's kitchen anymore: _______.", slot: 'any' },
    { text: "Ordering the spiciest wings on the menu led to _______.", slot: 'any' },
];

const RESPONSES = [
    // Things
    { text: "The last slice of pizza that everyone is too polite to take.", kinds: ['thing'], forms: { bare: "Last Slice of Pizza That Everyone Is Too Polite to Take" } },
    { text: "A casserole of unknown origin.", kinds: ['thing'], forms: { bare: "Casserole of Unknown Origin" } },
    { text: "Mystery leftovers that have started making noises.", kinds: ['thing'], forms: { bare: "Mystery Leftovers That Have Started Making Noises" } },
    { text: "A hot dog that's been spinning at the gas station since 2009.", kinds: ['thing'], forms: { bare: "Hot Dog That's Been Spinning at the Gas Station Since 2009" } },
    { text: "A family-size bag of chips, for one.", kinds: ['thing'], forms: { bare: "Family-Size Bag of Chips, for One" } },
    { text: "A burrito that's frozen in the middle and lava on the outside.", kinds: ['thing'], forms: { bare: "Burrito That's Frozen in the Middle and Lava on the Outside" } },
    { text: "A suspiciously cheap sushi platter.", kinds: ['thing'], forms: { bare: "Suspiciously Cheap Sushi Platter" } },
    { text: "An oatmeal raisin cookie pretending to be chocolate chip.", kinds: ['thing'], forms: { bare: "Oatmeal Raisin Cookie Pretending to Be Chocolate Chip" } },
    { text: "A ketchup bottle that only makes rude noises.", kinds: ['thing'], forms: { bare: "Ketchup Bottle That Only Makes Rude Noises" } },
    { text: "A hot sauce with a skull on the label.", kinds: ['thing'], forms: { bare: "Hot Sauce with a Skull on the Label" } },
    { text: "Broccoli hiding under the mashed potatoes.", kinds: ['thing'], forms: { bare: "Broccoli Hiding Under the Mashed Potatoes" } },
    { text: "A fortune cookie that knows my secrets.", kinds: ['thing'], forms: { bare: "Fortune Cookie That Knows My Secrets" } },
    { text: "Cold french fries from the bottom of the bag.", kinds: ['thing'], forms: { bare: "Cold French Fries from the Bottom of the Bag" } },
    { text: "A smoothie that's mostly kale and sadness.", kinds: ['thing'], forms: { bare: "Smoothie That's Mostly Kale and Sadness" } },

    // Things you do
    { text: "Double-dipping when I think nobody's looking.", kinds: ['action'], forms: { verb: "double-dip when I think nobody's looking" } },
    { text: "Eating cereal for dinner for the third night in a row.", kinds: ['action'], forms: { verb: "eat cereal for dinner for the third night in a row" } },
    { text: "Licking the cheese dust off my fingers in public.", kinds: ['action'], forms: { verb: "lick the cheese dust off my fingers in public" } },
    { text: "Stealing fries off everyone's plate.", kinds: ['action'], forms: { verb: "steal fries off everyone's plate" } },
    { text: "Microwaving fish in the office break room.", kinds: ['action'], forms: { verb: "microwave fish in the office break room" } },
    { text: "Going back for free samples in a different hat.", kinds: ['action'], forms: { verb: "go back for free samples in a different hat" } },
    { text: "Pretending the five-second rule is a real law.", kinds: ['action'], forms: { verb: "pretend the five-second rule is a real law" } },
    { text: "Hiding the good snacks behind the vegetables.", kinds: ['action'], forms: { verb: "hide the good snacks behind the vegetables" } },
    { text: "Taking a picture of my food before anyone is allowed to eat.", kinds: ['action'], forms: { verb: "take a picture of my food before anyone is allowed to eat" } },
    { text: "Setting off the smoke alarm while making toast.", kinds: ['action'], forms: { verb: "set off the smoke alarm while making toast" } },
];

const run = async () => {
    // Only adds cards: no indexes or collections get built from here
    await mongoose.connect(process.env.DB || process.env.DATABASE_ACCESS, { autoIndex: false, autoCreate: false });
    const cards = [
        ...PROMPTS.map((card) => ({ ...card, type: 'prompt' })),
        ...RESPONSES.map((card) => ({ ...card, type: 'response' })),
    ];
    let added = 0;
    for (const card of cards) {
        const result = await ReshuffledCard.updateOne(
            { text: card.text, type: card.type, expansion: DECK },
            { $setOnInsert: { ...card, expansion: DECK, active: true, reviewed: true, createdBy: 'system' } },
            { upsert: true },
        );
        added += result.upsertedCount;
    }
    console.log(`Snack Attack: added ${added} new cards (${cards.length - added} were already there).`);
    await mongoose.disconnect();
};

run().catch(async (err) => {
    console.error('Could not add the Snack Attack cards:', err.message);
    await mongoose.disconnect();
    process.exit(1);
});
