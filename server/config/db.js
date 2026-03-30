// server/config/db.js — MongoDB connection using Mongoose
// Reads MONGO_URI from .env file via dotenv

const mongoose = require('mongoose');

/**
 * connectDB — Establishes connection to MongoDB Atlas (or local).
 * Logs success with host info, or logs and exits on failure.
 * Call this once at server startup (index.js).
 */
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);

    console.log(`✅ MongoDB Connected: ${conn.connection.host} | DB: ${conn.connection.name}`);
  } catch (error) {
    console.error(`❌ MongoDB Connection Failed: ${error.message}`);
    process.exit(1); // Exit process — server cannot run without DB
  }
};

module.exports = connectDB;
