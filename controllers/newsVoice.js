import { MODEL_ID, NEWS_VOICE_ID, recordAhead } from "./tts_controller.js";
import { countStored } from "./voiceStore.js";
import { questionsForGame } from "../db/newsDecks.js";
import { questionLines, showLines } from "../shared/newsQuiz.js";
import { toSpokenText } from "../shared/spokenText.js";

// 🎙️ The news quiz host's lines, recorded when a deck is marked Ready rather than during a game. A deck of 20 is 2,500 to
// 4,000 letters, most of what every game together may use in a day (tts_controller.js), so a game night that had to make them as
// it went along could run out halfway. Recorded ahead, they're kept for good (voiceStore.js) and every game plays them
// for free. A question changed afterwards gets just its new lines recorded. Anything still missing when a game asks for
// it is made then, the usual way.

const MAX_LETTERS = 12000;   // for one go: plenty for most decks. After that the admin tab has a button to record the rest.

const linesFor = async (week) => {
    const { questions } = await questionsForGame(week, true) || { questions: [] };
    if (!questions.length) return [];
    return [...new Set([...showLines(questions.length), ...questions.flatMap(questionLines)].map(toSpokenText))];
};

const running = new Set();   // weeks being recorded right now
const again = new Set();     // ...that changed meanwhile, so they get another look when that's done

/** Records whatever is missing for a week, in the background. Safe to call again at any time. */
export const recordDeck = async (week) => {
    if (running.has(week)) { again.add(week); return; }
    running.add(week);
    try {
        const { made, failed } = await recordAhead(NEWS_VOICE_ID, await linesFor(week), MAX_LETTERS);
        console.log(`[News] ${week}: ${made} of the host's lines recorded${failed ? `, ${failed} didn't work` : ''}.`);
    } catch (err) {
        console.error(`[News] ${week}: recording the host's lines stopped:`, err.message);
    } finally {
        running.delete(week);
    }
    if (again.delete(week)) await recordDeck(week);
};

/** How far along a week's recordings are, for the admin tab: { made, total, isRecording } */
export const voiceProgress = async (week) => {
    const lines = await linesFor(week);
    return { made: await countStored(NEWS_VOICE_ID, MODEL_ID, lines), total: lines.length, isRecording: running.has(week) };
};
