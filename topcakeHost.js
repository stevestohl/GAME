// 🎂 topcake.party's game server runs inside this one, so both sites share one Render service. Its code is in
// topcake/ (with its own Mongoose and database): its API answers at /topcake/api/... and its sockets at the path
// /topcake/socket.io. It's loaded on its own, so if anything in it breaks, Game Temple keeps running and the log says why.

let topcakeApi = null;

/** For app.js: everything under /topcake goes to TopCake's API once it's loaded */
export const topcakeRoutes = (req, res, next) => {
    if (topcakeApi) return topcakeApi(req, res, next);
    res.status(503).json({ message: 'TopCake is not running right now.' });
};

/** For server.js: start TopCake's API, sockets and database connection on the same http server */
export const startTopCake = async (httpServer) => {
    try {
        const topcake = await import('./topcake/topcakeServer.js');
        topcakeApi = topcake.topcakeApi();
        topcake.attachTopCakeSockets(httpServer);
        // The same name Game Temple's admin uses to read TopCake's content (db/topcakeDb.js)
        await topcake.connectTopCakeDb(process.env.TOPCAKE_DB_NAME || 'topcake');
    } catch (err) {
        console.error('🎂 TopCake did not start (Game Temple is fine):', err);
    }
};
