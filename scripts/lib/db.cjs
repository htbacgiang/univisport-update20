// Kết nối MongoDB cho script Node (đọc MONGODB_URI từ biến môi trường hoặc .env). Không in URI.
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");

function readMongoUri() {
  if (process.env.MONGODB_URI) return process.env.MONGODB_URI.trim();
  const envFile = path.join(__dirname, "..", "..", ".env");
  const m = fs.readFileSync(envFile, "utf8").match(/^\s*MONGODB_URI\s*=\s*["']?([^"'\r\n]+)["']?/m);
  if (!m) throw new Error("Không tìm thấy MONGODB_URI trong biến môi trường hoặc .env");
  return m[1].trim();
}

async function connect() {
  await mongoose.connect(readMongoUri(), { serverSelectionTimeoutMS: 20000 });
  return mongoose.connection.db;
}

async function disconnect() {
  await mongoose.disconnect();
}

const timestamp = () => new Date().toISOString().replace(/[:.]/g, "-").replace("T", "_").slice(0, 19);

module.exports = { connect, disconnect, timestamp };
