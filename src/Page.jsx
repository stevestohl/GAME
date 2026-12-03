import React, { useState } from 'react'
import Contents from './Contents.jsx'
import './styles/cards.css'
import './styles/bar.css'

// 🌌 Animated background + 🧭 glass nav bar
import AnimatedBackground from './features/Menu/AnimatedBackground.jsx'
import NavBar from './features/Menu/NavBar.jsx'

// 🔞 Adult content warning shown before anything else
import AgeGate, { hasConfirmedAge } from './features/Menu/AgeGate.jsx'

import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

export default function Page() {
    const [isAdult, setIsAdult] = useState(hasConfirmedAge);

    // Nothing on the site loads until the visitor confirms their age.
    // (A join link scanned from a QR code lands here first, then carries on to the game.)
    if (!isAdult) {
        return (
            <div style={{ minHeight: '100vh', width: '100%' }}>
                <AnimatedBackground />
                <AgeGate onConfirm={() => setIsAdult(true)} />
            </div>
        )
    }

    return (
        <div style={{ minHeight: '100vh', width: '100%' }}>
            <AnimatedBackground />
            <NavBar />
            <Contents />

            <ToastContainer />
        </div>
    )
}
