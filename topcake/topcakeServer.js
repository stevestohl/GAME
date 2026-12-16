import express from 'express';
import cors from 'cors';
import { Server } from 'socket.io';
import mongoose from './db/mongoose.js';
import routes from './routes/routes.js';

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

// 🎂 TopCake's game server, ready to run inside another one. On Render it runs inside Game Temple's server
// (one service for both sites, see ../topcakeHost.js); `npm start` here runs it on its own (server.js).
// Everything sits under /topcake, so nothing clashes with Game Temple's own games of the same names:
//   the API at /topcake/api/...   and   the sockets at path /topcake/socket.io (namespaces /trivia, /spades, ...)

export const TOPCAKE_PREFIX = '/topcake';
export const TOPCAKE_SOCKET_PATH = `${TOPCAKE_PREFIX}/socket.io`;

// Only TopCake's own pages may use this server
const ORIGINS = ['https://topcake.party', 'https://www.topcake.party', 'http://localhost:5006'];

/** TopCake's API, to mount at TOPCAKE_PREFIX: `app.use(TOPCAKE_PREFIX, topcakeApi())` */
export const topcakeApi = () => {
    const router = express.Router();
    router.use(cors({ origin: ORIGINS, methods: ['GET', 'POST', 'PATCH', 'DELETE'], credentials: true }));
    router.use(express.json());
    router.use(express.urlencoded({ extended: false }));
    router.use('/api', routes);
    return router;
};

// A mistake in one of TopCake's socket events is logged, instead of stopping the whole server (and Game Temple with it)
const guardEvents = (namespace) => {
    namespace.use((socket, next) => {
        const on = socket.on.bind(socket);
        socket.on = (event, handler) => on(event, (...args) => {
            const oops = (err) => console.error(`[TopCake ${namespace.name}] "${event}" failed:`, err);
            try {
                const result = handler(...args);
                if (result && typeof result.catch === 'function') result.catch(oops);
            } catch (err) {
                oops(err);
            }
        });
        next();
    });
    return namespace;
};

/** TopCake's sockets, on the same http server as the API (their own path, so another socket.io server can share it) */
export const attachTopCakeSockets = (httpServer) => {
    const io = new Server(httpServer, {
        path: TOPCAKE_SOCKET_PATH,
        cors: { origin: ORIGINS, methods: ['GET', 'POST'], credentials: true },
    });

    registerTriviaNamespace(guardEvents(io.of('/trivia')));
    registerTicTacToeNamespace(guardEvents(io.of('/tictactoe')));
    registerPrompt2Namespace(guardEvents(io.of('/prompt2')));
    registerCCNamespace(guardEvents(io.of('/couchcast')));
    registerTriviaCastNamespace(guardEvents(io.of('/triviacast')));
    // The Gay Agenda Cast (TV) and The Gay Agenda (phones only) share one namespace
    registerListsNamespace(guardEvents(io.of('/lists')));
    // 🔄 Cast Around Bottom Re-Flipped (experimental; its own cards database)
    registerReflippedNamespace(guardEvents(io.of('/reflipped')));
    // 💪 Throuple Trouble (memes, Pictionary and trivia)
    registerThroupleNamespace(guardEvents(io.of('/throuple')));
    registerSpadesNamespace(guardEvents(io.of('/spades')));

    console.log(`[TopCake] Sockets ready at ${TOPCAKE_SOCKET_PATH}`);
    return io;
};

/**
 * TopCake keeps its cards, questions and saved answers in its OWN database (Re-Flipped's cards in topcake_reflipped),
 * on the same MongoDB cluster as Game Temple, so nothing can ever mix with the other site.
 */
export const connectTopCakeDb = async (dbName = 'topcake') => {
    mongoose.connection.on('error', (err) => console.error('[TopCake] MongoDB:', err.message));
    await mongoose.connect(process.env.DB || process.env.DATABASE_ACCESS, { dbName });
    console.log(`[TopCake] Connected to MongoDB (database: ${dbName}).`);
};
