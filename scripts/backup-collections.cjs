#!/usr/bin/env node
// Sao lưu collection MongoDB ra JSON (Extended JSON canonical — giữ nguyên ObjectId, Date…).
// CHỈ ĐỌC DB. Dùng thay mongodump khi máy chưa cài MongoDB Database Tools.
//
//   node scripts/backup-collections.cjs                       # mặc định: posts, categoryarticles, categoryarticlesettings
//   node scripts/backup-collections.cjs posts categoryarticles
//
// Kết quả: backups/<thời-gian>/<collection>.json + manifest.json (số document, sha256).
// Sau khi ghi, script đọc lại file và đối chiếu số lượng + _id với DB.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { EJSON } = require("bson");
const { connect, disconnect, timestamp } = require("./lib/db.cjs");

const collections = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const targets = collections.length ? collections : ["posts", "categoryarticles", "categoryarticlesettings"];

(async () => {
  const db = await connect();
  const outDir = path.join(__dirname, "..", "backups", timestamp());
  fs.mkdirSync(outDir, { recursive: true });
  const manifest = { createdAt: new Date().toISOString(), database: db.databaseName, collections: {} };
  let ok = true;

  const existing = new Set((await db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name));
  for (const name of targets) {
    if (!existing.has(name)) {
      console.log(`LỖI ${name}: collection không tồn tại trong DB ${db.databaseName}`);
      ok = false;
      continue;
    }
    const coll = db.collection(name);
    const dbCount = await coll.countDocuments({});
    const docs = await coll.find({}).sort({ _id: 1 }).toArray();
    const text = EJSON.stringify(docs, null, 0, { relaxed: false });
    const file = path.join(outDir, `${name}.json`);
    fs.writeFileSync(file, text);

    // Đọc lại file để xác minh
    const reread = EJSON.parse(fs.readFileSync(file, "utf8"), { relaxed: false });
    const dbIds = (await coll.find({}, { projection: { _id: 1 } }).sort({ _id: 1 }).toArray()).map((d) => String(d._id));
    const fileIds = reread.map((d) => String(d._id));
    const idsMatch = dbIds.length === fileIds.length && dbIds.every((id, i) => id === fileIds[i]);
    const sha256 = crypto.createHash("sha256").update(text).digest("hex");
    const verified = dbCount === reread.length && idsMatch;
    if (!verified) ok = false;

    manifest.collections[name] = {
      file: `${name}.json`,
      dbCount,
      fileCount: reread.length,
      idsMatch,
      verified,
      bytes: Buffer.byteLength(text),
      sha256,
    };
    console.log(
      `${verified ? "OK  " : "LỖI"} ${name}: DB ${dbCount} / file ${reread.length} document, _id khớp: ${idsMatch}, ${(Buffer.byteLength(text) / 1024).toFixed(0)} KB`
    );
  }

  fs.writeFileSync(path.join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2));
  console.log(`\nThư mục backup: ${outDir}`);
  console.log(ok ? "Backup đã xác minh: số lượng và _id khớp với DB." : "BACKUP KHÔNG KHỚP — không được chạy --apply.");
  await disconnect();
  process.exit(ok ? 0 : 1);
})().catch(async (e) => {
  console.error("Lỗi backup:", e.message);
  await disconnect().catch(() => {});
  process.exit(1);
});
