#!/usr/bin/env node
// Xoá tài khoản test admin@univisport.com ("Admin Tester", mật khẩu "admin123" từng ghi cứng trong
// scripts/create-admin.js). Không có bài viết nào. Chủ site tự chạy --apply.
//
//   node scripts/delete-test-admin-2026-12-09.cjs            # xem trước (mặc định, giống --dry-run)
//   node scripts/delete-test-admin-2026-12-09.cjs --apply    # sao lưu (không gồm mật khẩu) rồi xoá
//
// Xoá tài khoản KHÔNG thu hồi phiên đăng nhập cũ trên bản đang chạy production (quyền lấy từ JWT).
// Sau khi deploy lib/adminAuth.ts mới, API đọc quyền từ DB nên phiên cũ mất quyền ngay; dashboard (middleware)
// vẫn đọc JWT, nên vẫn cần đổi NEXTAUTH_SECRET.
//
// --orphan-accounts: xoá thêm liên kết đăng nhập (collection accounts) trỏ tới tài khoản không còn tồn tại.

const fs = require("fs");
const path = require("path");
const { connect, disconnect, timestamp } = require("./lib/db.cjs");

const EMAIL = "admin@univisport.com";

(async () => {
  const apply = process.argv.includes("--apply");
  const orphans = process.argv.includes("--orphan-accounts");
  const db = await connect();
  const users = db.collection("users");

  const user = await users.findOne({ email: EMAIL });
  let orphanAccounts = [];
  if (orphans) {
    const all = await db.collection("accounts").find({}).toArray();
    for (const a of all) if (!(await users.findOne({ _id: a.userId }, { projection: { _id: 1 } }))) orphanAccounts.push(a);
  }

  if (!user && !orphanAccounts.length) {
    console.log(`Không còn tài khoản ${EMAIL}${orphans ? " và không có liên kết mồ côi" : ""}. Không có gì để làm.`);
    return disconnect();
  }

  if (user) {
    if (user.name !== "Admin Tester") throw new Error(`Tên tài khoản là "${user.name}", không phải "Admin Tester" — dừng, kiểm tra tay.`);
    const posts = await db.collection("posts").countDocuments({ author: user._id });
    const accounts = await db.collection("accounts").countDocuments({ userId: user._id });
    console.log(`Tài khoản: ${user._id} | ${user.name} | ${EMAIL} | role=${user.role}`);
    console.log(`Bài viết của tài khoản: ${posts} | liên kết đăng nhập: ${accounts}`);
    if (posts > 0) throw new Error("Tài khoản có bài viết — dừng, gán lại tác giả trước khi xoá.");
  }
  if (orphans) console.log(`Liên kết đăng nhập mồ côi: ${orphanAccounts.length} (${orphanAccounts.map((a) => a.provider).join(", ")})`);

  if (!apply) {
    console.log("\nXem trước. Thêm --apply để xoá.");
    return disconnect();
  }

  const dir = path.join(__dirname, "..", "backups", "accounts");
  fs.mkdirSync(dir, { recursive: true });
  const backup = path.join(dir, `deleted-${timestamp()}.json`);
  const { password, ...safeUser } = user || {};
  fs.writeFileSync(
    backup,
    JSON.stringify({ user: user ? safeUser : null, orphanAccounts: orphanAccounts.map(({ access_token, refresh_token, id_token, ...a }) => a) }, null, 1)
  );
  console.log(`Sao lưu (không gồm mật khẩu, token): ${path.relative(process.cwd(), backup)}`);

  if (user) {
    await db.collection("accounts").deleteMany({ userId: user._id });
    const r = await users.deleteOne({ _id: user._id, email: EMAIL });
    console.log(r.deletedCount === 1 ? `Đã xoá ${EMAIL}.` : `Không xoá được ${EMAIL}.`);
  }
  if (orphanAccounts.length) {
    const r = await db.collection("accounts").deleteMany({ _id: { $in: orphanAccounts.map((a) => a._id) } });
    console.log(`Đã xoá ${r.deletedCount} liên kết đăng nhập mồ côi.`);
  }
  await disconnect();
})().catch(async (e) => {
  console.error("Lỗi:", e.message);
  await disconnect().catch(() => {});
  process.exit(1);
});
