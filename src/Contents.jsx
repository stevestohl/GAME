import React from 'react'
import { Route, Routes, Navigate } from 'react-router-dom'

// --- Menu Imports ---
import GameCastHome from './features/Menu/GameCastHome.jsx'

// --- Game Imports ---
import Prompt2GameManager from './features/Prompt2/Prompt2GameManager.jsx'
import CouchCastManager from './features/CouchCast/CouchCastManagerTV.jsx'
import CouchCastDeckSelect from './features/CouchCast/CouchCastDeckSelect.jsx'
import MixupManager from './features/Mixup/MixupManager.jsx'
import MixupSetup from './features/Mixup/MixupSetup.jsx'
import TownManager from './features/Town/TownManager.jsx'
import TownSetup from './features/Town/TownSetup.jsx'
import SpadesManager from './features/Spades/SpadesManager.jsx'
import SpadesSetup from './features/Spades/SpadesSetup.jsx'
import WordWeaveManager from './features/WordWeave/WordWeaveManager.jsx'
import WordWeaveSetup from './features/WordWeave/WordWeaveSetup.jsx'
import DiceCastManager from './features/DiceCast/DiceCastManager.jsx'
import DiceCastSetup from './features/DiceCast/DiceCastSetup.jsx'
import HotMicManager from './features/HotMic/HotMicManager.jsx'
import HotMicSetup from './features/HotMic/HotMicSetup.jsx'
import FakeOutManager from './features/FakeOut/FakeOutManager.jsx'
import FakeOutSetup from './features/FakeOut/FakeOutSetup.jsx'
import NewsQuizManager from './features/NewsQuiz/NewsQuizManager.jsx'
import NewsQuizSetup from './features/NewsQuiz/NewsQuizSetup.jsx'
import AdminApp from './features/Admin/AdminApp.jsx'
import { useGameVisibility } from './gameVisibility.js'
import TicTacToe from './features/TicTacToe/TictactoeManager.jsx'
import TicTacToeCreateScreen from './features/TicTacToe/TicTacToeCreateScreen.jsx'
// import TriviaWaitingRoom from './features/Trivia/TriviaWaitingRoom.jsx'
import TriviaManager from './features/Trivia/TriviaManager.jsx'
import TriviaCastManager from './features/TriviaCast/TriviaCastManager.jsx'
import TriviaCastDeckSelect from './features/TriviaCast/TriviaCastDeckSelect.jsx'
import ListCastManager from './features/Lists/ListCastManager.jsx'
import ListCastSetup from './features/Lists/ListCastSetup.jsx'
import ListopiaManager from './features/Lists/ListopiaManager.jsx'
import UniversalJoinScreen from './features/Menu/UniversalJoinForm.jsx'
import PrivacyPolicy from './features/Menu/PrivacyPolicy.jsx'
import Credits from './features/Menu/Credits.jsx'
import PlayerRules from './features/Menu/PlayerRules.jsx'
import Support from './features/Menu/Support.jsx'
import PlayGate from './features/Menu/BeforeYouPlay.jsx'

// 🙈 The page that starts a game: visitors who can't see that game go back to the menu (joining a room stays open)
// `game`: one game's id, or a list (a setup screen that starts either version of a game: open if either is)
function GameGate({ game, children }) {
    const { confirmed, canSeeGame } = useGameVisibility();
    if (confirmed && ![].concat(game).some(canSeeGame)) return <Navigate replace to="/home" state={{ toastMessage: "That game isn't available right now." }} />;
    return children;
}

// 📺 Trivia Cast's page, which is also the news quiz's inside the phone apps (newsQuizCreate.js says why). Trivia Cast's room
// codes start with Q, the news quiz's with N.
const TriviaCastOrNews = () => (/^N/i.test(new URLSearchParams(window.location.search).get('room') || '') ? <NewsQuizManager /> : <TriviaCastManager />);

export default function Contents() {
    const NotFound = () => <h1>Page Not Found</h1>
    
    return (
        <Routes>
            {/* Core Game-Temple Routes */}
            <Route path="/home" element={<GameCastHome />} />
            {/* The old Game-Temple page: its games are on the one menu now (the phone versions start from their setup screens) */}
            <Route path="/temple" element={<Navigate replace to="/home" />} />
            {/* Bar Training moved to topcake.party (its old pages go to the menu) */}
            {['/barhome', '/flashcards', '/flashcardsList', '/flashcardGame', '/employees', '/report'].map((path) => (
                <Route key={path} path={path} element={<Navigate replace to="/home" />} />
            ))}
            <Route path="/join" element={<UniversalJoinScreen />} />
            <Route path="/privacy" element={<PrivacyPolicy />} />
            <Route path="/credits" element={<Credits />} />
            <Route path="/rules" element={<PlayerRules />} />
            <Route path="/support" element={<Support />} />
            
            {/* PlayGate: a phone's first game starts with the player rules and the AI voice question (BeforeYouPlay.jsx) */}
            {/* Direct routing to game board */}
            <Route path="/tictactoe" element={<PlayGate phonesOnly><TicTacToe /></PlayGate>} />
            <Route path="/tictactoe-create" element={<GameGate game="tictactoe"><TicTacToeCreateScreen /></GameGate>} /> 
            <Route path="/trivia" element={<PlayGate phonesOnly><TriviaManager /></PlayGate>} />
            <Route path="/trivia-create" element={<Navigate replace to="/triviacast-decks?play=phones" />} />
            
            {/* Manager Routes */}
            <Route path="/prompt2" element={<PlayGate phonesOnly><Prompt2GameManager /></PlayGate>} />
            <Route path="/prompt2-create" element={<Navigate replace to="/couchcast-decks?play=phones" />} />
            <Route path="/couchcast" element={<PlayGate><CouchCastManager /></PlayGate>} />
            <Route path="/couchcast-setup" element={<PlayGate><CouchCastManager /></PlayGate>} />
            <Route path="/couchcast-decks" element={<GameGate game={['couchcast', 'prompt2']}><CouchCastDeckSelect /></GameGate>} />
            {/* 🎪 Temple Mix Up */}
            <Route path="/mixup" element={<PlayGate><MixupManager /></PlayGate>} />
            <Route path="/mixup-setup" element={<GameGate game="mixup"><MixupSetup /></GameGate>} />
            {/* 🏙️ Temple Town */}
            <Route path="/town" element={<PlayGate><TownManager /></PlayGate>} />
            <Route path="/town-setup" element={<GameGate game="town"><TownSetup /></GameGate>} />
            {/* ♠️ Spades */}
            <Route path="/spades" element={<PlayGate><SpadesManager /></PlayGate>} />
            <Route path="/spades-setup" element={<GameGate game="spades"><SpadesSetup /></GameGate>} />
            {/* 🧶 Word Weave (on a TV or just phones: the TV is role=caster, every phone role=guest) */}
            <Route path="/wordweave" element={<PlayGate><WordWeaveManager /></PlayGate>} />
            <Route path="/wordweave-setup" element={<GameGate game={['wordweave', 'wordweavephones']}><WordWeaveSetup /></GameGate>} />
            {/* 🎲 Dice Cast (on a TV or just phones: the TV is role=caster, every phone role=guest) */}
            <Route path="/dicecast" element={<PlayGate><DiceCastManager /></PlayGate>} />
            <Route path="/dicecast-setup" element={<GameGate game={['dicecast', 'dicecastphones']}><DiceCastSetup /></GameGate>} />
            {/* 🎤 Hot Mic (on a TV or just phones: the TV is role=caster, every phone role=guest) */}
            <Route path="/hotmic" element={<PlayGate><HotMicManager /></PlayGate>} />
            <Route path="/hotmic-setup" element={<GameGate game={['hotmic', 'hotmicphones']}><HotMicSetup /></GameGate>} />
            {/* 🎭 Fake Out (on a TV or just phones: the TV is role=caster, every phone role=guest) */}
            <Route path="/fakeout" element={<PlayGate><FakeOutManager /></PlayGate>} />
            <Route path="/fakeout-setup" element={<GameGate game={['fakeout', 'fakeoutphones']}><FakeOutSetup /></GameGate>} />
            {/* 📰 The news quiz (on a TV: the TV is role=caster, every phone role=guest) */}
            <Route path="/newsquiz" element={<PlayGate><NewsQuizManager /></PlayGate>} />
            <Route path="/newsquiz-setup" element={<GameGate game="newsquiz"><NewsQuizSetup /></GameGate>} />
            {/* 🔐 Admin site (sign-in required; the server checks every request) */}
            <Route path="/admin" element={<AdminApp />} />
            <Route path="/triviacast" element={<PlayGate><TriviaCastOrNews /></PlayGate>} />
            <Route path="/triviacast-decks" element={<GameGate game={['triviacast', 'trivia']}><TriviaCastDeckSelect /></GameGate>} />
            <Route path="/listcast" element={<PlayGate><ListCastManager /></PlayGate>} />
            <Route path="/listcast-setup" element={<GameGate game={['listcast', 'listopia']}><ListCastSetup /></GameGate>} />
            <Route path="/listopia" element={<PlayGate phonesOnly><ListopiaManager /></PlayGate>} />
            <Route path="/listopia-create" element={<Navigate replace to="/listcast-setup?play=phones" />} />

            {/* NEW: Mobile Player Join Route via QR Code */}
            <Route path="/play" element={<PlayGate><CouchCastManager /></PlayGate>} />

            <Route path="/" element={<Navigate replace to="/home" />} />
            
            {/* Catch-All 404 Route */}
            <Route path="*" element={<NotFound />} />
        </Routes>
    )
}