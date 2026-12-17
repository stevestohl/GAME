import React from 'react'
import { Route, Routes, Navigate, useLocation } from 'react-router-dom'

// --- Menu Imports ---
import Home from './features/Menu/Home.jsx'
import TopCastHome from './features/Menu/TopCastHome.jsx'
import ListCastManager from './features/Lists/ListCastManager.jsx'
import ListCastSetup from './features/Lists/ListCastSetup.jsx'
import ListopiaManager from './features/Lists/ListopiaManager.jsx'
import ListopiaCreate from './features/Lists/ListopiaCreate.jsx'

// --- Game Imports ---
import Prompt2GameManager from './features/Prompt2/Prompt2GameManager.jsx'
import Prompt2CreateScreen from './features/Prompt2/Prompt2CreateButton.jsx'
import CouchCastManager from './features/CouchCast/CouchCastManagerTV.jsx'
import CouchCastDeckSelect from './features/CouchCast/CouchCastDeckSelect.jsx'
import ReflippedManager from './features/Reflipped/ReflippedManagerTV.jsx'
import ReflippedDeckSelect from './features/Reflipped/ReflippedDeckSelect.jsx'
import ThroupleManager from './features/Throuple/ThroupleManager.jsx'
import ThroupleSetup from './features/Throuple/ThroupleSetup.jsx'
import TicTacToe from './features/TicTacToe/TictactoeManager.jsx'
import TicTacToeCreateScreen from './features/TicTacToe/TicTacToeCreateScreen.jsx'
// import TriviaWaitingRoom from './features/Trivia/TriviaWaitingRoom.jsx'
import TriviaCreateScreen from './features/Trivia/TriviaCreateButton.jsx'
import TriviaManager from './features/Trivia/TriviaManager.jsx'
import TriviaCastManager from './features/TriviaCast/TriviaCastManager.jsx'
import TriviaCastDeckSelect from './features/TriviaCast/TriviaCastDeckSelect.jsx'
import UniversalJoinScreen from './features/Menu/UniversalJoinForm.jsx'
import SignIn from './features/Menu/SignIn.jsx'
import BarHome from './features/Bar/BarHome.jsx'
import DrinkQuiz from './features/Bar/DrinkQuiz.jsx'
import DrinkList from './features/Bar/DrinkList.jsx'
import BarFlashcards from './features/Bar/BarFlashcards.jsx'
import SpadesManager from './features/Spades/SpadesManager.jsx'
import SpadesCreate from './features/Spades/SpadesCreate.jsx'
import { useGameVisibility } from './gameVisibility.js'

// Redirect that keeps the ?room=... part of the address
function KeepQueryRedirect({ to }) {
    const { search } = useLocation();
    return <Navigate replace to={`${to}${search}`} />;
}

// A hidden game's setup page goes back to the menu (the owner, signed in, still gets through)
function GameGate({ game, children }) {
    const { confirmed, canSeeGame } = useGameVisibility();
    if (confirmed && !canSeeGame(game)) return <Navigate replace to="/home" state={{ toastMessage: "That game isn't available right now." }} />;
    return children;
}

export default function Contents() {
    const NotFound = () => <h1>Page Not Found</h1>
    
    return (
        <Routes>
            {/* Core Routes */}
            <Route path="/topcast" element={<TopCastHome />} />

            {/* The Gay Agenda: on the TV (Cast) or phones only */}
            <Route path="/gay-agenda-cast" element={<ListCastManager />} />
            <Route path="/gay-agenda-cast-setup" element={<GameGate game="listcast"><ListCastSetup /></GameGate>} />
            <Route path="/gay-agenda" element={<ListopiaManager />} />
            <Route path="/gay-agenda-create" element={<GameGate game="listopia"><ListopiaCreate /></GameGate>} />
            <Route path="/home" element={<Home />} />
            <Route path="/join" element={<UniversalJoinScreen />} />
            <Route path="/signin" element={<SignIn />} />

            {/* 🍸 Bar Training (moved here from Game Temple) */}
            <Route path="/bar" element={<BarHome />} />
            <Route path="/bar-quiz" element={<DrinkQuiz />} />
            <Route path="/bar-list" element={<DrinkList />} />
            <Route path="/bar-flashcards" element={<BarFlashcards />} />
            
            {/* Direct routing to game board */}
            <Route path="/tictactoe" element={<TicTacToe />} />
            <Route path="/tictactoe-create" element={<GameGate game="tictactoe"><TicTacToeCreateScreen /></GameGate>} /> 
            <Route path="/trivia" element={<TriviaManager />} />
            <Route path="/trivia-create" element={<GameGate game="trivia"><TriviaCreateScreen /></GameGate>} />
            {/* ♠️ Spades (phones only, bots fill empty seats) */}
            <Route path="/spades" element={<SpadesManager />} />
            <Route path="/spades-create" element={<GameGate game="spades"><SpadesCreate /></GameGate>} />
            
            {/* Manager Routes */}
            <Route path="/prompt2" element={<Prompt2GameManager />} />
            <Route path="/prompt2-create" element={<GameGate game="prompt2"><Prompt2CreateScreen /></GameGate>} />
            <Route path="/cast-around-bottom" element={<CouchCastManager />} />
            <Route path="/cast-around-bottom-setup" element={<CouchCastManager />} />
            <Route path="/cast-around-bottom-decks" element={<GameGate game="couchcast"><CouchCastDeckSelect /></GameGate>} />
            {/* 🔄 Cast Around Bottom Re-Flipped (experimental) */}
            <Route path="/reflipped" element={<ReflippedManager />} />
            <Route path="/reflipped-decks" element={<GameGate game="reflipped"><ReflippedDeckSelect /></GameGate>} />
            {/* 💪 Throuple Trouble */}
            <Route path="/throuple" element={<ThroupleManager />} />
            <Route path="/throuple-setup" element={<GameGate game="throuple"><ThroupleSetup /></GameGate>} />
            {/* Old Couch Cast links (bookmarks, open TVs) forward to the new addresses */}
            <Route path="/couchcast" element={<KeepQueryRedirect to="/cast-around-bottom" />} />
            <Route path="/couchcast-setup" element={<KeepQueryRedirect to="/cast-around-bottom-setup" />} />
            <Route path="/couchcast-decks" element={<KeepQueryRedirect to="/cast-around-bottom-decks" />} />
            <Route path="/questioning-cast" element={<TriviaCastManager />} />
            <Route path="/questioning-cast-decks" element={<GameGate game="triviacast"><TriviaCastDeckSelect /></GameGate>} />
            {/* Old Trivia Cast addresses (bookmarks, half-finished games) carry on to the new name */}
            <Route path="/triviacast" element={<KeepQueryRedirect to="/questioning-cast" />} />
            <Route path="/triviacast-decks" element={<KeepQueryRedirect to="/questioning-cast-decks" />} />

            {/* NEW: Mobile Player Join Route via QR Code */}
            <Route path="/play" element={<CouchCastManager />} />

            {/* TopCake.party opens on Top Cast */}
            <Route path="/" element={<Navigate replace to="/topcast" />} />
            
            {/* Catch-All 404 Route */}
            <Route path="*" element={<NotFound />} />
        </Routes>
    )
}