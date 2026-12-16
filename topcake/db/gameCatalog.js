// 🎮 Every game a visitor can start, and its decks, for hiding and showing them.
//
// The owner's switches are on game-temple.org/admin, which has its own copy of this list
// (db/topcakeCatalog.js in the Game Temple project): to add a game or deck, add it to both.
// Deck ids match `src/cardDecks.js` and the `expansion` field on the cards.

const CARD_DECKS = [{ id: 'core', name: 'Core Deck' }, { id: 'halloween', name: 'Halloween' }];
const CAB_DECKS = [{ id: 'core', name: 'Basic Bitch' }, { id: 'halloween', name: 'Spooky Bottoms' }];
const TRIVIA_DECKS = [{ id: 'core', name: 'Core' }, { id: 'halloween', name: 'Halloween' }, { id: 'animals', name: 'Animals' }];
const LIST_DECKS = [{ id: 'core', name: 'The Agenda' }];

export const GAMES = [
    { id: 'couchcast', name: 'Cast Around Bottom', decks: CAB_DECKS },
    { id: 'triviacast', name: 'Questioning Cast', decks: TRIVIA_DECKS },
    { id: 'listcast', name: 'The Gay Agenda Cast', decks: LIST_DECKS },
    { id: 'reflipped', name: 'Cast Around Bottom Re-Flipped', decks: CAB_DECKS },
    { id: 'throuple', name: 'Throuple Trouble', decks: [] },
    { id: 'trivia', name: 'Trivia', decks: TRIVIA_DECKS },
    { id: 'prompt2', name: 'Prompt 2', decks: CARD_DECKS },
    { id: 'listopia', name: 'The Gay Agenda', decks: LIST_DECKS },
    { id: 'tictactoe', name: 'Tic-Tac-Toe', decks: [] },
];

export const findGame = (id) => GAMES.find((g) => g.id === id);
