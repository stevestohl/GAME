import express from 'express'
import { login, me, requireAdmin, requireOwner } from '../controllers/admin_auth.js'
import { listUsers, createUser, updateUser, deleteUser } from '../controllers/admin_users_controller.js'
import { MANAGED_GAMES } from '../db/adminCatalog.js'
import { listSources, listContent, createContent, updateContent, deleteContent, signContentUpload } from '../controllers/admin_content_controller.js'
import { topResponses, library, voiceLines, cleanUpVoiceLines, voiceAllowance } from '../controllers/admin_dashboard_controller.js'
import { visibleGames, updateVisibility, listTopcakeGames, updateTopcakeVisibility } from '../controllers/admin_visibility_controller.js'
import { listDecks, getDeck, saveQuestion, clearQuestion, swapQuestions, setSize, setDeckStatus, recordVoice, signNewsUpload, newsDecksForGame } from '../controllers/admin_news_controller.js'
import { listReports, updateReport, unblock } from '../controllers/admin_safety_controller.js'

// 🔐 The admin API behind game-temple.org/admin. Everything except signing in needs a valid token.
const router = express.Router()

// Small helper so a failed database call returns a clean error instead of hanging the request
const safe = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch((err) => {
    console.error('[Admin]', err.message);
    res.status(500).json({ message: 'Something went wrong on the server.' });
});

router.post('/login', safe(login))

// 🎮 Open to everyone: the games and decks this visitor may see (a sign-in token shows hidden ones too)
router.get('/visible-games', safe(visibleGames))
// 📰 Open to everyone: the news quiz decks this visitor can play (a sign-in token shows unfinished ones too)
router.get('/news-decks', safe(newsDecksForGame))

router.use(safe(requireAdmin))
router.get('/me', me)
router.get('/catalog', (req, res) => res.json({ games: MANAGED_GAMES }))

// Content: everyone signed in, limited to the decks they manage (checked inside each handler)
router.get('/content', listSources)
router.get('/content/:source', safe(listContent))
router.post('/content/:source', safe(createContent))
router.post('/content/:source/upload', safe(signContentUpload))
router.patch('/content/:source/:id', safe(updateContent))
router.delete('/content/:source/:id', safe(deleteContent))

// Dashboard: limited to the decks each account manages (checked inside each handler)
router.get('/dashboard/couchcast/top-responses', safe(topResponses))
router.get('/dashboard/library', safe(library))
// 🎙️ The narrator's saved lines (the Library tab's gauge): owner only
router.get('/dashboard/voice-lines', requireOwner, safe(voiceLines))
router.post('/dashboard/voice-lines/cleanup', requireOwner, safe(cleanUpVoiceLines))
// 📊 How much narration is left today and this month (the Library tab's allowance gauges): owner only
router.get('/dashboard/voice-allowance', requireOwner, safe(voiceAllowance))

// 📰 The news quiz's questions and decks: owner only
router.get('/news', requireOwner, safe(listDecks))
router.post('/news/upload', requireOwner, safe(signNewsUpload))
router.get('/news/:week', requireOwner, safe(getDeck))
router.patch('/news/:week', requireOwner, safe(setSize))
router.post('/news/:week/swap', requireOwner, safe(swapQuestions))
router.post('/news/:week/status', requireOwner, safe(setDeckStatus))
router.post('/news/:week/voice', requireOwner, safe(recordVoice))
router.patch('/news/:week/:slot', requireOwner, safe(saveQuestion))
router.delete('/news/:week/:slot', requireOwner, safe(clearQuestion))

// Hiding and showing games and decks: owner only
router.patch('/visibility', requireOwner, safe(updateVisibility))
router.get('/topcake/games', requireOwner, safe(listTopcakeGames))
router.patch('/topcake/visibility', requireOwner, safe(updateTopcakeVisibility))

// 🚩 Players' reports and blocked phones: owner only
router.get('/reports', requireOwner, safe(listReports))
router.patch('/reports/:id', requireOwner, safe(updateReport))
router.delete('/blocked/:id', requireOwner, safe(unblock))

// Accounts: owner only
router.get('/users', requireOwner, safe(listUsers))
router.post('/users', requireOwner, safe(createUser))
router.patch('/users/:id', requireOwner, safe(updateUser))
router.delete('/users/:id', requireOwner, safe(deleteUser))

export default router
