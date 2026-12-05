// 🤝 What the player on this phone agreed to before their first game (BeforeYouPlay.jsx): the player rules, and
// whether the AI voice may read their nickname and answers. It's asked once and kept on the phone. Every joinRoom
// carries the voice answer (src/socket.js), and the server keeps it (sockets/safety.js): the AI voice only speaks
// in rooms where every player said yes.

const KEY = 'gtPlayAgreement';
const RULES_VERSION = 1;   // raise it when the player rules change enough that everyone should agree again

/** The rules: the short version is in the step before the first game, and the Player rules page adds the rest */
export const PLAYER_RULES = [
    { short: 'Be kind: no hate, bullying or threats.', more: 'That includes slurs, and picking on someone in the room.' },
    { short: 'Keep it clean: nothing sexual or cruel.', more: 'No violent or sexual words or drawings about anyone.' },
    { short: 'Stay safe: no private information.', more: 'No full names, addresses or phone numbers, yours or anyone else’s.' },
    { short: 'Be honest: don’t pose as someone else.', more: 'No pretending to be another real person, and nothing illegal.' },
];

let remembered = null;   // for phones with storage switched off

const read = () => {
    try {
        const saved = JSON.parse(localStorage.getItem(KEY));
        if (saved && typeof saved === 'object') return saved;
    } catch { /* storage is off, or not ours */ }
    return remembered;
};

/** 'yes' or 'no' to the AI voice, or null if this phone hasn't been asked */
export const getVoiceAnswer = () => {
    const voice = read()?.voice;
    return voice === 'yes' || voice === 'no' ? voice : null;
};

export const hasAgreed = () => read()?.rules === RULES_VERSION && getVoiceAnswer() !== null;

const save = (agreement) => {
    remembered = agreement;
    try { localStorage.setItem(KEY, JSON.stringify(agreement)); } catch { /* it's remembered until the page closes */ }
};

/** Saves "I agree to the rules", with the answer about the AI voice ('yes' or 'no') */
export const agree = (voice) => save({ rules: RULES_VERSION, voice });

/** Changes only the answer about the AI voice */
export const setVoiceAnswer = (voice) => save({ rules: read()?.rules, voice });
