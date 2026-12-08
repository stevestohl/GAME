import React from 'react'
import { createRoot } from 'react-dom/client'
// import EmployeeList from './EmployeeList.jsx'
import Page from './Page.jsx'
import { BrowserRouter as Router } from 'react-router-dom'
import { startAnalytics } from './analytics.js'

// 📊 Google Analytics, on game-temple.org only (see analytics.js; Page.jsx sends the page views)
startAnalytics()


// 👆 iPhones only show a button's pressed look (:active) on pages that listen for touches
document.addEventListener('touchstart', () => {}, { passive: true })

const root = createRoot(document.getElementById('content'))
root.render(
    <Router>
        <React.StrictMode>
            <Page />
        </React.StrictMode>
    </Router>
)