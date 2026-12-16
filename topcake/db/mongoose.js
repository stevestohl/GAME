import { Mongoose } from 'mongoose';

// 🎂 TopCake's own Mongoose, apart from Game Temple's. TopCake's server runs inside Game Temple's on Render, and
// both sites have models with the same names (TriviaAnswer, SiteSettings, ...) in different databases, so every
// TopCake file imports this instead of 'mongoose'. It connects to the "topcake" database (see topcakeServer.js).
const mongoose = new Mongoose();

export default mongoose;
