import express from 'express'
import { getAllTrivia, getTriviaBackendStatus, getTriviaByID } from '../controllers/trivia_controller.js'
import { getAllPrompt2Cards, getRandomPromptsForHost, getRandomResponsesForPlayers } from '../controllers/prompt2_controller.js'

import { speakLine } from '../controllers/tts_controller.js'
import { whichGameForCode } from '../controllers/room_controller.js'
import { gamesFor, isOwnerToken } from '../db/gameVisibility.js'



const router = express.Router()

// 🎮 The games and decks this visitor may see (the owner's sign-in token shows hidden ones too)
router.get('/visible-games', async (req, res) => {
    try {
        const header = req.get('Authorization') || '';
        const isOwner = await isOwnerToken(header.startsWith('Bearer ') ? header.slice(7) : null);
        res.set('Cache-Control', 'no-store');
        res.json({ games: await gamesFor(isOwner) });
    } catch (err) {
        console.error('[Visibility]', err.message);
        res.status(500).json({ message: 'Something went wrong on the server.' });
    }
});

router.route('/prompt2')
    .get(getAllPrompt2Cards)

router.route('/prompt2host')
    .get(getRandomPromptsForHost)

router.route('/prompt2players')
    .get(getRandomResponsesForPlayers)

// Which game a shared Cast Around Bottom / Re-Flipped room code belongs to
router.route('/room-game/:code')
    .get(whichGameForCode)

// Couch Cast voice-overs (text-to-speech)
router.route('/tts')
    .post(speakLine)

// Trivia Routes
router.route('/templetrivia')
    .get(getAllTrivia)
    
router.route('/templetrivia/status')
    .get(getTriviaBackendStatus)

router.route('/templetrivia/:id')
    .get(getTriviaByID)

export default router