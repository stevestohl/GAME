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
import registerReflippedNamespace from './sockets/reflipped_handler.js';
import registerThroupleNamespace from './sockets/throuple_handler.js';
import registerSpadesNamespace from './sockets/spades_handler.js';

const PORT = process.env.PORT || 5006;

// TopCake keeps its cards, questions and saved answers in its OWN database,
// so nothing can ever mix with another site that shares the same MongoDB cluster.
const DB_NAME = process.env.DB_NAME || 'topcake';
const server = http.createServer(app); 

const io = new Server(server, {
  cors: {
    origin: [
      "http://localhost:5006",
      "https://topcake.party",
      "https://www.topcake.party"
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

// The Gay Agenda Cast (TV) and The Gay Agenda (phones only) share one namespace
const LNS = io.of('/lists');
registerListsNamespace(LNS);
console.log("Namespace '/lists' registered.");

// 🔄 Cast Around Bottom Re-Flipped (experimental; its own cards database)
const RFNS = io.of('/reflipped');
registerReflippedNamespace(RFNS);
console.log("Namespace '/reflipped' registered.");

// 💪 Throuple Trouble (memes, Pictionary and trivia)
const THNS = io.of('/throuple');
registerThroupleNamespace(THNS);
console.log("Namespace '/throuple' registered.");

const SPADES_NS = io.of('/spades');
registerSpadesNamespace(SPADES_NS);
console.log("Namespace '/spades' registered.");

// Database Connection & Server Startup
mongoose.connect(process.env.DB || process.env.DATABASE_ACCESS, { dbName: DB_NAME })
  .then(() => {
    console.log(`Connected to MongoDB successfully (database: ${DB_NAME}).`);
    server.listen(PORT, () => {
      console.log(`TopCake server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Database connection failed:", err.message);
  });