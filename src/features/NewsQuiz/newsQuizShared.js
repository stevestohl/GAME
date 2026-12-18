import { useEffect, useRef } from 'react';
import { GAME_NAME, WRITE_LINE, VOTE_LINE, SCORES_LINE, LAST_SCORES_LINE, askLine, revealLine, rulesLines, showParts, POINTS } from '../../../shared/newsQuiz.js';
import { leadersOf, namesList, plural } from '../FakeOut/fakeOutShared.js';
import { speak, stopVoice } from '../../voice.js';

// 📰 What the news quiz's screens share. The name, the points and the host's recorded lines are in shared/newsQuiz.js
// (the server uses them too); the show itself runs on the server (sockets/newsquiz_handler.js).
export { useCountdown, useRevealClock, playersOf, byKey, standings, leadersOf, plural, namesList, splitQuestion, letterFor } from '../FakeOut/fakeOutShared.js';
export * from '../../../shared/newsQuiz.js';

// The reveal's timing (the same numbers as REVEAL in sockets/newsquizRules.js, which sets how long the server waits)
export const REVEAL = { suspense: 1600, fake: 3600 };

// 🎵 Something quiet while everyone thinks (src/timerMusic.js)
export const MUSIC = { question: 'lounge-wait', write: 'marimba-mull', vote: 'lounge-wait' };

/** The TV's rules, one card for each of the host's lines (rulesLines, in the same order) */
export const ruleCards = (total) => [
    { title: GAME_NAME, text: 'The week’s headlines, read by someone who would rather be in bed.' },
    { title: 'Multiple choice', text: `${plural(total, 'question')} in all. Pick the right answer for ${POINTS.choice} points.` },
    { title: 'True or false', text: `Did it really happen? ${POINTS.truefalse} points.` },
    { title: 'Fake out', text: `Write a fake answer, then find the real one for ${POINTS.fakeout}. +${POINTS.fooled} for everyone who falls for yours.` },
    { title: 'Most points wins', text: 'No prize for speed. Take your time. He certainly will.' },
];

/** The part of the show that's on: { name, line, first, count } */
export const partNow = (room) => showParts(room.total)[room.segment];

// 🗞️ The ticker along the bottom of the TV. All made up, and about nobody.
export const TICKER = [
    'Local man finds matching sock, declines to comment',
    'Traffic: there is some',
    'Weather: yes',
    'Area cat knocks glass off table, stands by decision',
    'Study finds most studies are fine',
    'Town holds meeting to schedule next meeting',
    'Breakfast ruled most important meal by breakfast',
    'Pothole celebrates tenth birthday',
    'Man who said "one more episode" still awake',
    'Duck crosses road, reasons unclear',
    'Markets went up, then down, then home',
    'Librarian asks nation to use inside voice',
    'Neighbor returns borrowed ladder, nation stunned',
    'Sports: one team scored more than the other',
    'Soup recalled fondly',
    'Left shoe still missing, right shoe hopeful',
];

/** Everything the host says with a player's name in it (so it's never recorded ahead) */
export const leadLine = (room) => {
    const leaders = leadersOf(room);
    if (!leaders.length) return 'Nobody has any points. Remarkable.';
    const names = namesList(leaders.map((p) => p.name));
    return leaders.length > 1 ? `${names} are tied on ${leaders[0].score}.` : `${names} leads with ${leaders[0].score}.`;
};
export const winnerLine = (room) => {
    const winners = leadersOf(room);
    if (!winners.length) return 'Nobody wins. Good night, everybody.';
    const names = namesList(winners.map((p) => p.name));
    return winners.length > 1 ? `It's a tie. ${names} share it. Good night, everybody.` : `${names} wins, with ${winners[0].score} points. Good night, everybody.`;
};

/** The front page's headline for the winner */
export const headlineFor = (room) => {
    const winners = leadersOf(room);
    if (!winners.length) return { headline: 'Nobody Wins', sub: 'Experts call it “a quiet night”' };
    const names = namesList(winners.map((p) => p.name));
    if (winners.length > 1) return { headline: `${names} Tie`, sub: 'Officials decline to ask another question' };
    const subs = ['Nation nods, goes back to sleep', 'Witnesses describe the scene as “fairly calm”', 'Rivals demand recount, snacks', 'Couch said to be very proud'];
    return { headline: `${names} Wins`, sub: subs[winners[0].score % subs.length] };
};

// What he says in the parts he talks through. `wait`: ms before he starts (the music sting, the suspense)
const talkFor = (room) => {
    switch (room.gameState) {
        case 'rules': return { lines: rulesLines(room.total), wait: 1400 };
        case 'segment': return { lines: [partNow(room).line], wait: 1700 };
        case 'leadin':
        case 'leadout': return { lines: [room.bumper?.line].filter(Boolean), wait: 500 };
        case 'reveal': return { lines: [revealLine({ type: room.question.type, question: room.question.text, answer: room.reveal.answer })], at: room.reveal.truthAt };
        case 'scores': return { lines: [SCORES_LINE, leadLine(room)], wait: 400 };
        default: return null;
    }
};
// ...and over a clock: he's said it, and the game goes on when it goes on
const askFor = (room) => {
    switch (room.gameState) {
        case 'question': return [askLine({ type: room.question.type, question: room.question.text })];
        case 'write': return [room.question.text, WRITE_LINE];
        case 'vote': return [VOTE_LINE];
        default: return null;
    }
};

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, Math.max(0, ms)); });
const readingMs = (text) => 900 + 300 * text.split(/\s+/).length;   // with no voice, a line stays up this long

/**
 * 🎙️ The host on the TV: says each part's lines, and tells the server when he's finished the parts he talks through, so
 * the show moves at his pace. `onLine(i)`: he's starting his i-th line (the rules turn their cards with it).
 * Pausing cuts him off; he starts that part again when the game's back on. `now()`: how far into the reveal it is.
 */
export function useHost(socket, room, { onLine, now }) {
    const latest = useRef(null);
    latest.current = { room, onLine, now };
    const step = room?.step;
    const isPaused = !!room?.isPaused;
    useEffect(() => {
        const { room: current } = latest.current;
        if (!current || isPaused) return undefined;
        const { roomCode } = current;
        const talk = talkFor(current);
        const ask = askFor(current);
        if (ask) speak(ask, roomCode);
        if (!talk) return () => stopVoice();
        let isCurrent = true;
        (async () => {
            await wait(talk.at ? talk.at + 500 - latest.current.now() : talk.wait);
            if (!isCurrent) return;
            const spoken = talk.lines.map((line) => speak(line, roomCode));   // all queued now, so there's no gap between them
            for (let i = 0; i < talk.lines.length; i += 1) {
                latest.current.onLine?.(i);
                const startedAt = Date.now();
                const wasSpoken = await spoken[i];
                if (!isCurrent) return;
                if (!wasSpoken) await wait(readingMs(talk.lines[i]) - (Date.now() - startedAt));
                if (!isCurrent) return;
            }
            await wait(700);
            if (isCurrent) socket.emit('beat_done', { roomCode, step });
        })();
        return () => {
            isCurrent = false;
            stopVoice();
        };
    }, [step, isPaused]);
}
export { LAST_SCORES_LINE };
