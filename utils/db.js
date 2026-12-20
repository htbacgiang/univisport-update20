import mongoose from "mongoose";

const connection = {};

let cached = global.mongoose;
if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

async function connectDb() {
  if (cached.conn) {
    connection.isConnected = cached.conn.connections[0].readyState;
    return cached.conn;
  }

  if (mongoose.connection.readyState === 1) {
    cached.conn = mongoose;
    connection.isConnected = 1;
    return mongoose;
  }

  if (!cached.promise) {
    const opts = {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    };

    cached.promise = mongoose.connect(process.env.MONGODB_URI, opts).then((m) => {
      console.log("New connection to the database.");
      return m;
    });
  }

  try {
    cached.conn = await cached.promise;
    connection.isConnected = cached.conn.connections[0].readyState;
  } catch (e) {
    cached.promise = null;
    throw e;
  }

  return cached.conn;
}

/**
 * Không làm gì (17/12/2026). Trước đây trên production hàm này gọi mongoose.disconnect(), ngắt kết nối
 * DÙNG CHUNG của cả tiến trình: request khác đang truy vấn cùng lúc (vd. /api/posts/silo-options chạy song song
 * với /api/authors trên trang sửa bài) lỗi "MongoNotConnectedError: Client must be connected before running
 * operations" → 500, hoặc bước kiểm tra quyền đọc DB thất bại → 403 nhầm. Kết nối được giữ và tái sử dụng
 * (connectDb ở trên); giữ hàm để các nơi đang gọi không phải sửa.
 */
async function disconnectDb() {}

const db = { connectDb, disconnectDb };
export default db;