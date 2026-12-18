import app from './app.js';
import http from 'http';
import { Server } from 'socket.io';
import 'dotenv/config';
import mongoose from 'mongoose';

// Import Namespace Controllers
import registerTriviaNamespace from './sockets/trivia_handler.js';
import registerTicTacToeNamespace from './sockets/tictactoe_handler.js';
import registerPrompt2Namespace from './sockets/prompt2_handler.js';
import registerCCNamespace from './sockets/couchcast_handler.js';
import registerTriviaCastNamespace from './sockets/triviacast_handler.js';
import registerListsNamespace from './sockets/lists_handler.js';
import registerMixupNamespace from './sockets/mixup_handler.js';
import registerTownNamespace from './sockets/town_handler.js';
import registerSpadesNamespace from './sockets/spades_handler.js';
import registerWordWeaveNamespace from './sockets/wordweave_handler.js';
import registerDiceCastNamespace from './sockets/dicecast_handler.js';
import registerHotMicNamespace from './sockets/hotmic_handler.js';
import registerFakeOutNamespace from './sockets/fakeout_handler.js';
import registerNewsQuizNamespace from './sockets/newsquiz_handler.js';
import { startTopCake } from './topcakeHost.js';

const PORT = process.env.PORT || 5005;
const server = http.createServer(app); 

const io = new Server(server, {
  cors: {
    origin:    
    [
      "http://localhost:3000",
      "http://localhost:5000",
      "http://localhost:5001",
      "http://localhost:5001/home",
      "https://game-temple.org",
      "https://www.game-temple.org",
      "https://game-temple-backend.onrender.com"
    ], 
    methods: ["GET", "POST"],
    credentials: true
  }
});

// Initialize Namespaces
const triviaNS = io.of('/trivia');
registerTriviaNamespace(triviaNS); 
console.log("Namespace '/trivia' registered.");

const tttNS = io.of('/tictactoe');
registerTicTacToeNamespace(tttNS); 
console.log("Namespace '/tictactoe' registered.");

const promptNS = io.of('/prompt2');
registerPrompt2Namespace(promptNS); 
console.log("Namespace '/prompt2' registered.");

const CCNS = io.of('/couchcast');
registerCCNamespace(CCNS); 
console.log("Namespace '/couchcast' registered.");

const TCNS = io.of('/triviacast');
registerTriviaCastNamespace(TCNS);
console.log("Namespace '/triviacast' registered.");

// List Cast (TV) and Listopia (phones only) share one namespace
const LNS = io.of('/lists');
registerListsNamespace(LNS);
console.log("Namespace '/lists' registered.");


// 🎪 Temple Mix Up (memes, Pictionary and trivia)
const MXNS = io.of('/mixup');
registerMixupNamespace(MXNS);
console.log("Namespace '/mixup' registered.");

// 🏙️ Temple Town (buy lots, build, charge rent)
const TTNS = io.of('/town');
registerTownNamespace(TTNS);
console.log("Namespace '/town' registered.");

// ♠️ Spades (two teams of two; bots fill the empty seats)
const SPNS = io.of('/spades');
registerSpadesNamespace(SPNS);
console.log("Namespace '/spades' registered.");

// 🧶 Word Weave (a word-grid game, on a TV or just phones)
const WWNS = io.of('/wordweave');
registerWordWeaveNamespace(WWNS);
console.log("Namespace '/wordweave' registered.");

// 🎲 Dice Cast (a five-dice scoring game, on a TV or just phones)
const DCNS = io.of('/dicecast');
registerDiceCastNamespace(DCNS);
console.log("Namespace '/dicecast' registered.");

// 🎤 Hot Mic (a pass-the-mic word game for two teams, on a TV or just phones)
const HMNS = io.of('/hotmic');
registerHotMicNamespace(HMNS);
console.log("Namespace '/hotmic' registered.");

// 🎭 Fake Out (a bluffing trivia game: write a fake answer, spot the real one; on a TV or just phones)
const FONS = io.of('/fakeout');
registerFakeOutNamespace(FONS);
console.log("Namespace '/fakeout' registered.");

// 📰 The comedy news quiz (a week's headlines, on a TV; its name is in shared/newsQuiz.js)
const NQNS = io.of('/newsquiz');
registerNewsQuizNamespace(NQNS);
console.log("Namespace '/newsquiz' registered.");

// 🎂 topcake.party's games run on this server too, with their own sockets path and database (see topcakeHost.js)
startTopCake(server);

// Database Connection & Server Startup
mongoose.connect(process.env.DB || process.env.DATABASE_ACCESS)
  .then(() => {
    console.log("Connected to MongoDB successfully.");
    server.listen(PORT, () => {
      console.log(`Game-Temple server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("It must have been the water Jeff spilled...Database connection failed:", err.message);
  });