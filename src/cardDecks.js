// 🃏 Card decks for the party games.
// `id` must match the `expansion` field on the cards/questions in MongoDB.
// `icon` picks the glass artwork in features/Menu/DeckCard.jsx.
// To add a deck: add its cards to Mongo with a new expansion value, then add an entry here.

// Couch Cast and Prompt 2 (the cards in the couchcast_reshuffled database)
export const CARD_DECKS = [
    {
        id: 'core',
        title: 'Core Deck',
        tag: 'The Original',
        icon: 'core',
        description: 'The classic mix of prompts and responses. Great for any crowd.',
        colors: ['#93a7f0', '#3a53c4'],
    },
    {
        id: 'halloween',
        title: 'Halloween',
        tag: 'Seasonal',
        icon: 'halloween',
        description: 'Spooky, silly and a little bit haunted. Perfect for fright night.',
        colors: ['#ff9a3d', '#5b2a86'],
    },
    {
        // Couch Cast only, for now (the server's list of each game's decks is db/gameCatalog.js)
        id: 'holiday',
        title: 'Holiday',
        tag: 'Seasonal',
        icon: 'holiday',
        description: 'Ugly sweaters, regifted socks and family photos gone wrong.',
        colors: ['#3ecf83', '#0c5c38'],
        background: 'linear-gradient(160deg, #35b873 0%, #178a52 50%, #0b5433 100%)',
        startsHidden: true,   // don't flash it at visitors before the server's answer arrives
    },
    {
        // Couch Cast only, for now (the server's list of each game's decks is db/gameCatalog.js)
        id: 'jeffinitely',
        title: 'Jeffinitely',
        tag: 'Totally Retro',
        icon: 'jeffinitely',
        description: "Shag carpet, big hair and dial-up. Three decades of questionable decisions.",
        colors: ['#ff5fa2', '#5b2a86'],
        background: 'linear-gradient(160deg, #ff8a3d 0%, #ff4f9a 38%, #7b3fd1 70%, #18b6c9 100%)',
        startsHidden: true,   // don't flash it at visitors before the server's answer arrives
    },
    {
        // 🌷 Spring, all bright flowers (Couch Cast only, for now: the server's list of each game's decks is db/gameCatalog.js)
        id: 'spring',
        title: 'Full Bloom',
        tag: 'Seasonal',
        icon: 'spring',
        description: 'Pollen, puddles and garden gnomes with something to hide.',
        colors: ['#5bbdf8', '#24864a'],
        background: 'linear-gradient(160deg, #5bbdf8 0%, #3a9fee 40%, #52c160 74%, #24864a 100%)',   // spring sky down to fresh grass
        startsHidden: true,   // don't flash it at visitors before the server's answer arrives
    },
    {
        // 🍔 Food and snacks, with no season, so it can stay on all year (Couch Cast only, for now: the server's list of each game's decks is db/gameCatalog.js)
        id: 'snacks',
        title: 'Snack Attack',
        tag: 'Everyday',
        icon: 'snacks',
        description: 'Mystery leftovers, buffet strategy and the last slice of pizza.',
        colors: ['#ff6b5b', '#a91d2a'],
        background: 'linear-gradient(160deg, #ff7a5c 0%, #ee4433 48%, #b3202b 100%)',   // ketchup red
        startsHidden: true,   // don't flash it at visitors before the server's answer arrives
    },
];

// Trivia (the trivia collection)
export const TRIVIA_DECKS = [
    {
        id: 'core',
        title: 'Core',
        tag: 'The Original',
        icon: 'trivia',
        description: 'General knowledge for any crowd.',
        colors: ['#93a7f0', '#3a53c4'],
    },
    {
        id: 'halloween',
        title: 'Halloween',
        tag: 'Seasonal',
        icon: 'halloween',
        description: 'Monsters, movies and spooky lore.',
        colors: ['#ff9a3d', '#5b2a86'],
    },
    {
        id: 'animals',
        title: 'Animals',
        tag: 'Wild',
        icon: 'animals',
        description: 'Fur, fins and feathers.',
        colors: ['#6fcf97', '#1b7a5a'],
    },
];

// List Cast and Listopia (categories live in db/listCategories.js on the server)
export const LIST_DECKS = [
    {
        id: 'core',
        title: 'Core Lists',
        tag: 'The Original',
        icon: 'list',
        description: 'Everyday lists for any crowd.',
        colors: ['#93a7f0', '#3a53c4'],
    },
    {
        id: 'halloween',
        title: 'Halloween',
        tag: 'Seasonal',
        icon: 'halloween',
        description: 'Monsters, candy and creepy places.',
        colors: ['#ff9a3d', '#5b2a86'],
    },
];

// Temple Mix Up: each deck has its own memes and drawing words, and shares its list topics with List Cast
export const MIXUP_DECKS = [
    {
        id: 'core',
        title: 'Core Deck',
        tag: 'The Original',
        icon: 'core',
        description: 'Funny pictures, everyday drawings and lists for any crowd.',
        colors: ['#93a7f0', '#3a53c4'],
    },
    {
        id: 'holiday',
        title: 'Holiday',
        tag: 'Seasonal',
        icon: 'holiday',
        description: 'Festive memes, wintry drawings and lists to fill a stocking.',
        colors: ['#3ecf83', '#0c5c38'],
        background: 'linear-gradient(160deg, #35b873 0%, #178a52 50%, #0b5433 100%)',
        startsHidden: true,   // don't flash it at visitors before the server's answer arrives
    },
];

// How long a game can be: picked on each setup screen from a list (the phone's own picker), up to 50
const range = (from, to, step = 1) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);
export const ROUND_OPTIONS = range(3, 50);             // Couch Cast (TV and phones): rounds
export const DEFAULT_ROUNDS = 3;
export const QUESTION_OPTIONS = range(5, 50, 5);       // Trivia Cast (TV and phones): questions
export const DEFAULT_QUESTIONS = 5;
export const LIST_ROUND_OPTIONS = range(3, 50);        // List Cast (TV and phones): rounds
export const DEFAULT_LIST_ROUNDS = 5;

// 🎚️ How hard (Trivia Cast's questions, 3 Ring Circus's drawings and trivia)
export const LEVEL_OPTIONS = [
    { id: 'easy', label: 'Easy' },
    { id: 'medium', label: 'Medium' },
    { id: 'hard', label: 'Hard' },
    { id: 'mixed', label: 'Mixed' },
];
export const DEFAULT_LEVEL = 'mixed';
