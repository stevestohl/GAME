import ReshuffledCard from "../models/ReshuffledCard.js";
import ListCategory from "../models/ListCategory.js";
import Temple_Trivia from "../models/Temple_Trivia.js";
import PictionaryPrompt from "../models/PictionaryPrompt.js";
import MixupMeme from "../models/MixupMeme.js";
import FakeOutQuestion from "../models/FakeOutQuestion.js";
import { questionProblem, MAX_FAKE_LENGTH, MIN_HOUSE_FAKES } from "../sockets/fakeoutRules.js";
import { TOPCAKE_SOURCES } from "./topcakeContent.js";
import { loadVerbFixes, tagResponse } from './reshuffledForms.js';

// 🃏 What the admin site's Content tab can edit, one entry per "content source" (a collection of
// cards/questions/topics shared by one or more games). Each source names:
//   game      the MANAGED_GAMES id (db/adminCatalog.js) an admin needs access to
//   model     the Mongoose model, and deckField: the field holding the deck id ('core', 'jeffinitely'...).
//             No deckField: the content has no decks, so anyone with access to the game can edit all of it.
//   fields    the editable fields (besides the deck): how to show and check each one. kind is one of
//               text (long: a big box), choice, list (one per line), tags (pick several), bool, url
//             `upload` (on a url): gets an upload button, and pasted links are copied to our own storage
//             `path`: where it lives if it's not the field's own name ("forms.verb")
//             `level`: tidies older values ("Easy") in the grid and its filter
//             `read` / `write`: for fields that don't map one-to-one onto the document
//   filters   which columns get a filter dropdown; sortable: which columns sort
//   search    the fields the search box looks in
//   check     (optional) looks at the whole item before it's saved: returns what's wrong with it, or null
// Adding another game later = adding another entry here (the grid and the API are shared).
// 🏷️ Works out a Couch Cast response's kind and forms (db/reshuffledForms.js) when it's added or its text changes.
// Returns the fields to save with it (nothing for prompts, or for cards checked by hand on the tags screen).
let verbFixes = null;   // loaded once, the first time a card needs tagging
async function tagNewResponse(card, before) {
    if (card.type !== 'response' || card.reviewed) return {};
    const reworded = !before || before.text !== card.text;
    const untagged = !(card.kinds || []).length;
    if (!reworded && !untagged) return {};
    if (!verbFixes) verbFixes = loadVerbFixes().catch(() => 0);
    await verbFixes;
    return tagResponse(card);
}

export const CONTENT_SOURCES = {
    couchcast: {
        game: 'couchcast',
        label: 'Couch Cast cards',
        noun: 'card',
        model: ReshuffledCard,   // the couchcast_reshuffled cards, dealt by both games
        deckField: 'expansion',
        fields: {
            text: { label: 'Card text', kind: 'text', required: true, max: 200 },
            type: { label: 'Type', kind: 'choice', choices: ['prompt', 'response'], required: true },
        },
        columns: ['text', 'type', 'deck', 'createdBy', 'updatedAt'],
        filters: ['type', 'deck', 'createdBy'],
        sortable: ['text', 'type', 'deck', 'createdBy', 'updatedAt'],
        search: ['text'],
        // New cards: the extra fields the games expect. (`slot` is left off a prompt: it fits any blank until
        // it's set on the tags screen.)
        defaults: { active: true },
        // A new or reworded response gets its kind ("thing" or "action") and reworded forms from its text, the way the
        // deck was first loaded, so the games can deal every hand a couple of each. Cards checked by hand on the
        // tags screen keep the tags they were given.
        beforeSave: tagNewResponse,
        titleField: 'text',
    },
    // 🏷️ The same cards as above: this screen edits the tags Couch Cast plays them by (what a prompt's blank takes, whether a
    // card is a thing or an action, how it reads reworded to fit a blank, other wordings), so cards are added and deleted
    // on the Couch Cast cards screen. Ticking "checked" keeps a card's tags from being worked out again from its text.
    couchcastTags: {
        game: 'couchcast',
        label: 'Couch Cast card tags',
        noun: 'card',
        model: ReshuffledCard,
        deckField: 'expansion',
        canAdd: false,
        canDelete: false,
        fields: {
            text: { label: 'Card text', kind: 'text', long: true, required: true, max: 200 },
            type: { label: 'Type', kind: 'choice', choices: ['prompt', 'response'], required: true },
            slot: { label: 'Blank takes', kind: 'choice', choices: ['any', 'thing', 'action', 'verb', 'word'], allowBlank: true },
            kinds: { label: 'Fits', kind: 'tags', choices: ['thing', 'action'] },
            formVerb: { label: 'As a verb', kind: 'text', path: 'forms.verb', max: 200 },
            formBare: { label: 'As a name', kind: 'text', path: 'forms.bare', max: 200 },
            alternates: {
                label: 'Funnier versions',
                kind: 'list',
                max: 200,
                maxItems: 10,
                // Kept as { text, forms }: lines that haven't changed keep their forms
                read: (doc) => (doc.alternates || []).map((alt) => alt.text),
                write: (lines, doc) => lines.map((text) => (doc?.alternates || []).find((alt) => alt.text === text) || { text }),
            },
            reviewed: { label: 'Checked', kind: 'bool', defaultValue: false },
        },
        columns: ['text', 'type', 'slot', 'kinds', 'formVerb', 'formBare', 'alternates', 'deck', 'reviewed'],
        filters: ['type', 'slot', 'deck', 'reviewed'],
        sortable: ['text', 'type', 'slot', 'deck'],
        search: ['text', 'forms.verb', 'forms.bare', 'alternates.text'],
        defaults: {},
        titleField: 'text',
    },
    lists: {
        game: 'listcast',
        label: 'List Cast topics',
        noun: 'topic',
        model: ListCategory,
        deckField: 'expansion',
        fields: {
            text: { label: 'List topic', kind: 'text', long: true, required: true, max: 120 },
            active: { label: 'In play', kind: 'bool' },
        },
        columns: ['text', 'deck', 'active', 'createdBy'],
        filters: ['deck', 'active', 'createdBy'],
        sortable: ['text', 'deck', 'createdBy'],
        search: ['text'],
        defaults: { active: true },
        titleField: 'text',
    },
    trivia: {
        game: 'triviacast',
        label: 'Trivia Cast questions',
        noun: 'question',
        model: Temple_Trivia,
        deckField: 'expansion',
        fields: {
            question: { label: 'Question', kind: 'text', long: true, required: true, max: 300 },
            correct_answer: { label: 'Right answer', kind: 'text', required: true, max: 120 },
            incorrect_answers: { label: 'Wrong answers', kind: 'list', required: true, min: 3, maxItems: 3, max: 120 },
            difficulty: { label: 'Level', kind: 'choice', choices: ['easy', 'medium', 'hard'], level: true, required: true },
            category: { label: 'Category', kind: 'text', max: 60 },
        },
        columns: ['question', 'correct_answer', 'incorrect_answers', 'difficulty', 'category', 'deck'],
        filters: ['difficulty', 'category', 'deck'],
        sortable: ['question', 'correct_answer', 'difficulty', 'category', 'deck'],
        search: ['question', 'correct_answer', 'incorrect_answers', 'category'],
        defaults: { points: 1 },
        titleField: 'question',
    },
    drawing: {
        game: 'mixup',
        label: '3 Ring Circus drawing words',
        noun: 'word',
        model: PictionaryPrompt,
        deckField: 'expansion',
        fields: {
            text: { label: 'Word to draw', kind: 'text', required: true, max: 60 },
            difficulty: { label: 'Level', kind: 'choice', choices: ['easy', 'medium', 'hard'], required: true },
            alsoAccept: { label: 'Also accept', kind: 'list', max: 60, maxItems: 10 },
            active: { label: 'In play', kind: 'bool' },
        },
        columns: ['text', 'difficulty', 'alsoAccept', 'deck', 'active', 'createdBy'],
        filters: ['difficulty', 'deck', 'active', 'createdBy'],
        sortable: ['text', 'difficulty', 'deck', 'createdBy'],
        search: ['text', 'alsoAccept'],
        defaults: { active: true, timesUsed: 0, alsoAccept: [] },
        titleField: 'text',
    },
    memes: {
        game: 'mixup',
        label: '3 Ring Circus memes',
        noun: 'meme',
        model: MixupMeme,
        deckField: 'expansion',
        fields: {
            name: { label: 'Meme name', kind: 'text', required: true, max: 100 },
            url: { label: 'Picture', kind: 'url', upload: true, required: true, max: 500 },
            active: { label: 'In play', kind: 'bool' },
        },
        columns: ['url', 'name', 'deck', 'active', 'createdBy'],
        filters: ['deck', 'active', 'createdBy'],
        sortable: ['name', 'deck', 'createdBy'],
        search: ['name'],
        defaults: { active: true, timesUsed: 0, source: 'admin' },
        titleField: 'name',
    },
    fakeout: {
        game: 'fakeout',
        label: 'Fake Out questions',
        noun: 'question',
        model: FakeOutQuestion,
        deckField: 'expansion',   // Fake Out only deals core for now (db/drawFakeOut.js)
        fields: {
            question: { label: 'Question (with _____)', kind: 'text', long: true, required: true, max: 200 },
            answer: { label: 'Real answer', kind: 'text', required: true, max: MAX_FAKE_LENGTH },
            accept: { label: 'Also counts as real', kind: 'list', max: 60, maxItems: 20 },
            fakes: { label: 'Our fakes', kind: 'list', required: true, min: MIN_HOUSE_FAKES, maxItems: 8, max: MAX_FAKE_LENGTH },
            category: { label: 'Category', kind: 'text', max: 40 },
            active: { label: 'In play', kind: 'bool' },
        },
        columns: ['question', 'answer', 'accept', 'fakes', 'category', 'deck', 'active', 'createdBy'],
        filters: ['category', 'deck', 'active', 'createdBy'],
        sortable: ['question', 'answer', 'category', 'deck', 'createdBy'],
        search: ['question', 'answer', 'accept', 'fakes', 'category'],
        defaults: { active: true, accept: [] },
        check: questionProblem,   // a blank in the question, and none of our fakes counts as the real answer
        titleField: 'question',
    },
    ...TOPCAKE_SOURCES,
};

// The parts of a source the admin screens need (no Mongoose model)
export const describeSource = (id) => {
    const s = CONTENT_SOURCES[id];
    return {
        id,
        game: s.game,
        label: s.label,
        noun: s.noun,
        fields: s.fields,
        hasDeck: !!s.deckField,
        titleField: s.titleField,
        canAdd: s.canAdd !== false,
        canDelete: s.canDelete !== false,
        columns: s.columns,
        filters: s.filters,
        sortable: s.sortable,
    };
};
