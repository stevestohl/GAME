import express from 'express'
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url' // 🎣 Required for absolute pathing in ES Modules
import { topcakeApi, TOPCAKE_PREFIX } from './topcakeServer.js'

// .env is loaded first; .env.local is for secrets (API keys) and is never committed
dotenv.config()
dotenv.config({ path: '.env.local' })

// 🎂 TopCake on its own (local development): the page from public/, plus the API that Game Temple's server
// also serves on Render. The live page itself is on iFastNet with game-temple.org's.
const app = express()

// 🛠️ Set up absolute directory pathing
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// 1. Serve Frontend Static Assets with Cache Revalidation Headers
app.use(express.static(path.join(__dirname, 'public'), {
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.html')) {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    } else {
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Pragma', 'no-cache');
    }
  }
}));

// 2. Backend API Routes (/topcake/api/..., as on Render)
app.use(TOPCAKE_PREFIX, topcakeApi())

// 3. Catch-all route to serve your Webpack frontend safely
app.get('*', (req, res, next) => {
    if (req.path.includes('.')) {
        return next();
    }

    res.sendFile(path.join(__dirname, 'public', 'index.html'));
})

export default app
