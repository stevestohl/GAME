// 🍑 Room codes for Cast Around Bottom.
//
// When someone creates a room, the server picks one of these at random from
// the ones not already being played. A code frees up again as soon as its room
// closes. If every code on the list is in use, the server makes up a random
// one instead, and those always start with "C" (C plus three letters).
//
// Rules for codes on this list:
//   - exactly 4 letters, A to Z (the Join Room box takes 4 letters)
//   - any first letter is fine: the Join Room screen checks this list before
//     it looks at the first letter, and the other games never hand out a code
//     that's on this list
// Lowercase is fine, it gets uppercased. Anything that breaks the rules is
// skipped (with a warning in the server log), so a typo can't break a game.
//
// This file is shared by the server (picking codes) and the website (the
// Join Room screen), so keep it plain: just the list and the helpers below.

const CAST_AROUND_BOTTOM_ROOM_CODES = [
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

export default CAST_AROUND_BOTTOM_ROOM_CODES;
