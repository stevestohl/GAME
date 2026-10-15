import React from 'react'
import { Route, Routes, Navigate, useLocation } from 'react-router-dom'

// --- Menu Imports ---
import Home from './features/Menu/Home.jsx'

// --- Game Imports ---
import Prompt2GameManager from './features/Prompt2/Prompt2GameManager.jsx'
import Prompt2CreateScreen from './features/Prompt2/Prompt2CreateButton.jsx'
import CouchCastManager from './features/CouchCast/CouchCastManagerTV.jsx'
import CouchCastDeckSelect from './features/CouchCast/CouchCastDeckSelect.jsx'
import TicTacToe from './features/TicTacToe/TictactoeManager.jsx'
import TicTacToeCreateScreen from './features/TicTacToe/TicTacToeCreateScreen.jsx'
// import TriviaWaitingRoom from './features/Trivia/TriviaWaitingRoom.jsx'
import TriviaCreateScreen from './features/Trivia/TriviaCreateButton.jsx'
import TriviaManager from './features/Trivia/TriviaManager.jsx'
import TriviaCastManager from './features/TriviaCast/TriviaCastManager.jsx'
import TriviaCastDeckSelect from './features/TriviaCast/TriviaCastDeckSelect.jsx'
import UniversalJoinScreen from './features/Menu/UniversalJoinForm.jsx'

// Redirect that keeps the ?room=... part of the address
function KeepQueryRedirect({ to }) {
    const { search } = useLocation();
    return <Navigate replace to={`${to}${search}`} />;
}

export default function Contents() {
    const NotFound = () => <h1>Page Not Found</h1>
    
    return (
        <Routes>
            {/* Core Routes */}
            <Route path="/home" element={<Home />} />
            <Route path="/join" element={<UniversalJoinScreen />} />
            
            {/* Direct routing to game board */}
            <Route path="/tictactoe" element={<TicTacToe />} />
            <Route path="/tictactoe-create" element={<TicTacToeCreateScreen />} /> 
            <Route path="/trivia" element={<TriviaManager />} />
            <Route path="/trivia-create" element={<TriviaCreateScreen />} />
            
            {/* Manager Routes */}
            <Route path="/prompt2" element={<Prompt2GameManager />} />
            <Route path="/prompt2-create" element={<Prompt2CreateScreen />} />
            <Route path="/cast-around-bottom" element={<CouchCastManager />} />
            <Route path="/cast-around-bottom-setup" element={<CouchCastManager />} />
            <Route path="/cast-around-bottom-decks" element={<CouchCastDeckSelect />} />
            {/* Old Couch Cast links (bookmarks, open TVs) forward to the new addresses */}
            <Route path="/couchcast" element={<KeepQueryRedirect to="/cast-around-bottom" />} />
            <Route path="/couchcast-setup" element={<KeepQueryRedirect to="/cast-around-bottom-setup" />} />
            <Route path="/couchcast-decks" element={<KeepQueryRedirect to="/cast-around-bottom-decks" />} />
            <Route path="/triviacast" element={<TriviaCastManager />} />
            <Route path="/triviacast-decks" element={<TriviaCastDeckSelect />} />

            {/* NEW: Mobile Player Join Route via QR Code */}
            <Route path="/play" element={<CouchCastManager />} />

            <Route path="/" element={<Navigate replace to="/home" />} />
            
            {/* Catch-All 404 Route */}
            <Route path="*" element={<NotFound />} />
        </Routes>
    )
}