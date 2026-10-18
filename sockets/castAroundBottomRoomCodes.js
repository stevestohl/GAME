// 🍑 Room codes for Cast Around Bottom and Cast Around Bottom Re-Flipped.
//
// When someone creates a room in either game, the server picks one of these at
// random from the ones not already being played (in either game). A code frees up
// again as soon as its room closes. If every code on the list is in use, the server
// makes up a random one instead: "C" plus three letters for Cast Around Bottom,
// "F" plus three letters for Re-Flipped.
//
// Rules for codes on this list:
//   - exactly 4 letters, A to Z (the Join Room box takes 4 letters)
//   - any first letter is fine: the Join Room screen checks this list first
//     (and asks the server which game is using it), and the other games never
//     hand out a code that's on this list
// Lowercase is fine, it gets uppercased. Anything that breaks the rules is
// skipped (with a warning in the server log), so a typo can't break a game.
//
// This file is shared by the server (picking codes) and the website (the
// Join Room screen), so keep it plain: just the list and the helpers below.

const CAST_AROUND_BOTTOM_ROOM_CODES = [
'LICK',
'SUCK',
'BITE',
'RIDE',
'MOAN',
'GASP',
'PANT',
'HEAT',
'MELT',
'JERK',
'GRIP',
'PULL',
'PUSH',
'BARE',
'FUCK',
'FIRM',
'HARD',
'LUST',
'DEEP',
'WILD',
'FAST',
'SLOW',
'TOSS',
'WINK',
'POKE',
'ACHE',
'BURN',
'DRIP',
'SLIP',
'SLID',
'BUMP',
'ROLL',
'PUMP',
'BANG',
'SLAP',
'WHIP',
'STUD',
'BONE',
'DICK',
'COCK',
'FIST',
'CUCK',
'CUNT',
'BOOB',
'CUFF',
'CAKE',
'CLUB',
'STAR',
'PORN',
'TITS',
'DIRT',
'PITS',
'POOP',
'PINK',
'SEXY',
'TOPS',
'PUSS',
'JIZZ',
];

// ----- Helpers (no need to edit below here) -----

const VALID_CODE = /^[A-Z]{4}$/;

const normalize = (code) => String(code).toUpperCase().trim();

// The list, cleaned up: uppercased, rule-breakers and repeats dropped
export const LISTED_ROOM_CODES = [...new Set(
    CAST_AROUND_BOTTOM_ROOM_CODES.map(normalize).filter(code => VALID_CODE.test(code))
)];

// Codes on the list that break the rules (the server warns about these)
export const INVALID_LISTED_CODES = CAST_AROUND_BOTTOM_ROOM_CODES
    .map(normalize)
    .filter(code => !VALID_CODE.test(code));

// Is this one of the hand-picked Cast Around Bottom codes?
export const isCastAroundBottomListCode = (code) => LISTED_ROOM_CODES.includes(normalize(code));

// ----- Shared between games (server only) -----
// Cast Around Bottom and Re-Flipped both hand out codes from this list. Each game registers its
// rooms here, so a listed code is only given out when NEITHER game is using it, and the join screen
// can ask which game a listed code belongs to right now.
const roomTables = [];   // [{ game, rooms }]

export const shareListedCodes = (game, rooms) => { roomTables.push({ game, rooms }); };

// Which game has a room with this code open ('castAroundBottom', 'reflipped'), or null
export const gameUsingCode = (code) => roomTables.find((table) => table.rooms[normalize(code)])?.game || null;

// A random listed code nobody is using, or null when they're all taken
export const pickFreeListedCode = () => {
    const free = LISTED_ROOM_CODES.filter((code) => !gameUsingCode(code));
    return free.length ? free[Math.floor(Math.random() * free.length)] : null;
};

export default CAST_AROUND_BOTTOM_ROOM_CODES;
