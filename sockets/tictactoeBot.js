// 🤖 Tic-Tac-Toe's computer player (sockets/tictactoe_handler.js plays it as O, after the host's X).
// Plain functions, no sockets: node --test sockets/tictactoeBot.test.js
//
// It takes a win when it sees one and usually blocks yours, then likes the middle, then the corners. Now and then
// it misses your block (MISS_BLOCK), so it can be beaten: a game against it should be fun, not a guaranteed draw.

export const LINES = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6],
];
export const MISS_BLOCK = 0.25;

/** 'X', 'O', 'Draw' or null (the same as the phones work it out) */
export const winnerOf = (board) => {
    for (const [a, b, c] of LINES) {
        if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
    }
    return board.every((s) => s) ? 'Draw' : null;
};

const empties = (board) => board.map((s, i) => (s ? null : i)).filter((i) => i !== null);

// The square that finishes a line for `mark`, if there is one
const finishing = (board, mark) => {
    for (const line of LINES) {
        const marks = line.filter((i) => board[i] === mark).length;
        const open = line.filter((i) => !board[i]);
        if (marks === 2 && open.length === 1) return open[0];
    }
    return null;
};

const pick = (list, rng) => list[Math.floor(rng() * list.length)];

/** The square the bot plays (0-8), or null when the game's over or the board is full */
export const botMove = (board, me = 'O', rng = Math.random) => {
    if (!Array.isArray(board) || board.length !== 9 || winnerOf(board)) return null;
    const open = empties(board);
    if (!open.length) return null;
    const them = me === 'X' ? 'O' : 'X';

    const win = finishing(board, me);
    if (win !== null) return win;
    const block = finishing(board, them);
    if (block !== null && rng() >= MISS_BLOCK) return block;
    if (!board[4] && rng() < 0.8) return 4;
    const corners = [0, 2, 6, 8].filter((i) => !board[i]);
    if (corners.length && rng() < 0.7) return pick(corners, rng);
    return pick(open, rng);
};
