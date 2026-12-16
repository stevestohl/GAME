import 'dotenv/config';
import http from 'http';
import app from './app.js';
import { attachTopCakeSockets, connectTopCakeDb, TOPCAKE_PREFIX } from './topcakeServer.js';

// 🎂 TopCake on its own, for working on it locally: `npm start` here, then http://localhost:5006.
// On Render it runs inside Game Temple's server instead (../topcakeHost.js), with the same API and sockets
// under /topcake, so the page talks to both the same way.
const PORT = process.env.PORT || 5006;

const server = http.createServer(app);
attachTopCakeSockets(server);

connectTopCakeDb(process.env.DB_NAME || 'topcake')
  .then(() => {
    server.listen(PORT, () => {
      console.log(`TopCake server running on port ${PORT} (API and sockets under ${TOPCAKE_PREFIX})`);
    });
  })
  .catch((err) => {
    console.error("Database connection failed:", err.message);
  });
