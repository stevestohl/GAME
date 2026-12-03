import express from 'express'
import { getAllTrivia, getTriviaBackendStatus, getTriviaByID } from '../controllers/trivia_controller.js'
import { getAllPrompt2Cards, getRandomPromptsForHost, getRandomResponsesForPlayers } from '../controllers/prompt2_controller.js'

import { speakLine } from '../controllers/tts_controller.js'


const router = express.Router()

router.route('/prompt2')
    .get(getAllPrompt2Cards)

router.route('/prompt2host')
    .get(getRandomPromptsForHost)

router.route('/prompt2players')
    .get(getRandomResponsesForPlayers)

// Couch Cast voice-overs (text-to-speech)
router.route('/tts')
    .post(speakLine)

//Temple-Trivia Routes
router.route('/templetrivia')
    .get(getAllTrivia)
    
router.route('/templetrivia/status')
    .get(getTriviaBackendStatus)

router.route('/templetrivia/:id')
    .get(getTriviaByID)

export default router