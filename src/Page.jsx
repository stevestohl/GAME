import React, { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import Contents from './Contents.jsx'
import { trackPageSoon } from './analytics.js'
import './styles/cards.css'

// 🌌 New animated background + 🧭 glass nav bar
import AnimatedBackground from './features/Menu/AnimatedBackground.jsx'
import NavBar from './features/Menu/NavBar.jsx'
// 🪧 Why the narrator isn't the AI voice (only on the screen that talks)
import VoiceNotice from './features/Menu/VoiceNotice.jsx'
// 📺 Casting from Chrome to a Chromecast or Google TV: what the TV shows (the cast button is in the nav bar)
import CastCoordinator from './cast/CastCoordinator.jsx'

// 👈 Imports are perfect here!
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

export default function Page() {
    // 📊 A page view in Google Analytics for each page (analytics.js leaves nicknames and room codes out of the address)
    const location = useLocation();
    useEffect(() => { trackPageSoon(); }, [location.pathname, location.search]);

    // 100dvh, not 100vh: on an iPhone 100vh is taller than the screen while Safari's toolbar shows, which made short pages scroll
    return (
        <div style={{ minHeight: '100dvh', width: '100%' }}>
            <AnimatedBackground />
            <NavBar />
            <Contents />
            <VoiceNotice />
            <CastCoordinator />

            <ToastContainer />
        </div>
    )
}
