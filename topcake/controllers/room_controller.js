import { gameUsingCode } from "../sockets/castAroundBottomRoomCodes.js";

// 🍑 Which game is using a hand-picked room code right now?
// Cast Around Bottom and Re-Flipped share one list of codes, so the Join Room screen asks here
// before sending a player to a game. { game: 'castAroundBottom' | 'reflipped' | null }
export const whichGameForCode = (req, res) => {
    const code = String(req.params.code || '').toUpperCase().trim();
    if (!/^[A-Z]{4}$/.test(code)) return res.status(400).json({ game: null });
    res.json({ game: gameUsingCode(code) });
};
