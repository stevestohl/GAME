// 📖 The narrator reads the rules a line at a time, and the screen keeps up: each line says which rule it explains
// (`step`), every line is queued at once (so there's no gap between them), and `step` moves on as each one starts.
// With no voice, a line stays up long enough to read it. Used by Couch Cast's TV set and Trivia Cast's chalkboard
// (Spades and Fake Out do the same with their rules decks).
import { useEffect, useRef, useState } from 'react';
import { speak, stopVoice } from '../voice.js';

// With no voice, how long a line stays up: long enough to read it
export const readingMs = (text) => 1200 + 330 * String(text).split(/\s+/).length;

/**
 * @param {{ text: string, step: number }[]} script  the narrator's lines, each with the rule it explains
 * @param {string} roomCode
 * @param {() => void} onSpoken  called a moment after every line was read aloud (not when the voice gave up)
 * @returns {{ step: number, isNarrating: boolean }}
 */
export default function useNarratedSteps(script, roomCode, onSpoken) {
    const [step, setStep] = useState(script[0]?.step ?? 0);
    const [isNarrating, setIsNarrating] = useState(true);
    const onSpokenRef = useRef(onSpoken);
    onSpokenRef.current = onSpoken;

    useEffect(() => {
        let isCurrent = true;
        const spoken = script.map((line) => speak(line.text, roomCode));
        (async () => {
            for (let i = 0; i < script.length; i += 1) {
                if (!isCurrent) return;
                setStep(script[i].step);
                const shownAt = Date.now();
                const wasSpoken = await spoken[i];
                if (!isCurrent) return;
                const left = wasSpoken ? 0 : readingMs(script[i].text) - (Date.now() - shownAt);
                if (left > 0) await new Promise((resolve) => setTimeout(resolve, left));
            }
            if (!isCurrent) return;
            setIsNarrating(false);
            const allSpoken = (await Promise.all(spoken)).every(Boolean);
            if (allSpoken) setTimeout(() => isCurrent && onSpokenRef.current?.(), 800);
        })();
        return () => {
            isCurrent = false;
            stopVoice();
        };
    }, [roomCode]);

    return { step, isNarrating };
}
