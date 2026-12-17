// 🎮 Every game a visitor can start, and its decks, for hiding and showing them.
//
// The owner's switches are on game-temple.org/admin, which reads this same list (db/topcakeCatalog.js at the
// top of the project passes it along), so a game added here gets its switch there too. `section` is the
// heading it's under on that page. Deck ids match `src/cardDecks.js` and the `expansion` field on the cards.

const CARD_DECKS = [{ id: 'core', name: 'Core Deck' }, { id: 'halloween', name: 'Halloween' }];
const CAB_DECKS = [{ id: 'core', name: 'Basic Bitch' }, { id: 'halloween', name: 'Spooky Bottoms' }];
const TRIVIA_DECKS = [{ id: 'core', name: 'Core' }, { id: 'halloween', name: 'Halloween' }, { id: 'animals', name: 'Animals' }];
const LIST_DECKS = [{ id: 'core', name: 'The Agenda' }];

export const GAMES = [
    { id: 'couchcast', name: 'Cast Around Bottom', section: 'Top Cast', decks: CAB_DECKS },
    { id: 'triviacast', name: 'Questioning Cast', section: 'Top Cast', decks: TRIVIA_DECKS },
    { id: 'listcast', name: 'The Gay Agenda Cast', section: 'Top Cast', decks: LIST_DECKS },
    { id: 'reflipped', name: 'Cast Around Bottom Re-Flipped', section: 'Top Cast', decks: CAB_DECKS },
    { id: 'throuple', name: 'Throuple Trouble', section: 'Top Cast', decks: [] },
    { id: 'trivia', name: 'Trivia', section: 'Games', decks: TRIVIA_DECKS },
    { id: 'prompt2', name: 'Prompt 2', section: 'Games', decks: CARD_DECKS },
    { id: 'listopia', name: 'The Gay Agenda', section: 'Games', decks: LIST_DECKS },
    { id: 'tictactoe', name: 'Tic-Tac-Toe', section: 'Games', decks: [] },
    { id: 'spades', name: 'Spades', section: 'Games', decks: [] },
];

export const findGame = (id) => GAMES.find((g) => g.id === id);
