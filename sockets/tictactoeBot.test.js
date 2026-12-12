// 🤖 Tic-Tac-Toe's computer player. Run: node --test sockets/tictactoeBot.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { botMove, winnerOf } from './tictactoeBot.js';

const b = (s) => s.split('').map((c) => (c === '.' ? '' : c));

test('it takes a win when it has one', () => {
    for (let i = 0; i < 30; i++) assert.equal(botMove(b('OO.XX....')), 2);
    assert.equal(botMove(b('O..XO.X..'), 'O', () => 0.99), 8);
});

test('it usually blocks, and sometimes misses it (so it can be beaten)', () => {
    let blocked = 0;
    for (let i = 0; i < 400; i++) if (botMove(b('XX..O....')) === 2) blocked++;
    assert.ok(blocked > 250 && blocked < 380, `blocked ${blocked} of 400`);
    assert.equal(botMove(b('XX..O....'), 'O', () => 0.5), 2);
});

test('it only ever plays an empty square, and nothing once the game is over', () => {
    for (let i = 0; i < 300; i++) {
        const board = b('X...O..X.');
        const move = botMove(board);
        assert.equal(board[move], '');
    }
    assert.equal(botMove(b('XXX.OO...')), null);
    assert.equal(botMove(b('XOXXOOOXX')), null);
    assert.equal(winnerOf(b('XOXXOOOXX')), 'Draw');
    assert.equal(winnerOf(b('O..O..O..')), 'O');
});

test('games against a random player always finish', () => {
    for (let game = 0; game < 200; game++) {
        const board = Array(9).fill('');
        let turn = 'X';
        while (!winnerOf(board)) {
            const move = turn === 'O' ? botMove(board) : board.map((s, i) => (s ? null : i)).filter((i) => i !== null)[0];
            assert.equal(board[move], '');
            board[move] = turn;
            turn = turn === 'X' ? 'O' : 'X';
        }
    }
});
