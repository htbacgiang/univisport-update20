#!/usr/bin/env node
// Kiểm tra một thư mục backup (scripts/backup-collections.cjs) — CHỈ ĐỌC DB và file.
//
//   node scripts/verify-backup.cjs --dir=backups/<thư-mục> [--require=posts,categoryarticles]
//
// Với mỗi collection trong manifest:
//   - file tồn tại, không rỗng, sha256 khớp manifest, đọc lại được bằng EJSON (canonical);
//   - số document + danh sách _id trong file khớp manifest và khớp DB HIỆN TẠI;
//   - so từng document file ↔ DB (EJSON canonical): liệt kê document đã đổi / thêm / mất SAU thời điểm backup.
// --require: các collection bắt buộc phải có và đạt (mặc định: posts,categoryarticles).
// Exit 0 khi mọi kiểm tra đạt; 1 khi có lỗi. Kết quả ghi thêm ra <dir>/verify-<thời-gian>.json.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { EJSON } = require("bson");
const { connect, disconnect, timestamp } = require("./lib/db.cjs");

const arg = (name) => (process.argv.find((a) => a.startsWith(`--${name}=`)) || "").slice(name.length + 3);
const dir = arg("dir");
const required = (arg("require") || "posts,categoryarticles").split(",").map((s) => s.trim()).filter(Boolean);

(async () => {
  if (!dir) throw new Error("Thiếu --dir=backups/<thư-mục>");
  const abs = path.resolve(dir);
  const manifestFile = path.join(abs, "manifest.json");
  if (!fs.existsSync(manifestFile)) throw new Error(`Không thấy ${manifestFile}`);
  const manifest = JSON.parse(fs.readFileSync(manifestFile, "utf8"));
  const db = await connect();
  const result = { dir: abs, backupCreatedAt: manifest.createdAt, database: manifest.database, checkedAt: new Date().toISOString(), collections: {} };
  let ok = manifest.database === db.databaseName;
  if (!ok) console.log(`LỖI database: manifest ${manifest.database} ≠ DB đang nối ${db.databaseName}`);

  for (const name of required) {
    if (!manifest.collections?.[name]) { console.log(`LỖI ${name}: không có trong manifest`); ok = false; }
  }

  for (const [name, info] of Object.entries(manifest.collections || {})) {
    const r = { checks: {}, changedAfterBackup: [], missingInDb: [], newInDb: [] };
    const file = path.join(abs, info.file);
    const exists = fs.existsSync(file);
    const text = exists ? fs.readFileSync(file, "utf8") : "";
    r.checks.fileExists = exists;
    r.checks.fileNotEmpty = text.length > 0;
    r.checks.sha256Match = exists && crypto.createHash("sha256").update(text).digest("hex") === info.sha256;
    let docs = [];
    try { docs = EJSON.parse(text, { relaxed: false }); r.checks.ejsonReadable = Array.isArray(docs); } catch (e) { r.checks.ejsonReadable = false; }
    r.fileCount = docs.length;
    r.checks.countMatchesManifest = docs.length === info.fileCount && info.fileCount === info.dbCount;

    const dbDocs = await db.collection(name).find({}).sort({ _id: 1 }).toArray();
    r.dbCountNow = dbDocs.length;
    r.checks.countMatchesDbNow = dbDocs.length === docs.length;
    const fileById = new Map(docs.map((d) => [String(d._id), d]));
    const dbById = new Map(dbDocs.map((d) => [String(d._id), d]));
    for (const [id, d] of dbById) {
      const f = fileById.get(id);
      if (!f) r.newInDb.push(id);
      else if (EJSON.stringify(f, { relaxed: false }) !== EJSON.stringify(d, { relaxed: false })) {
        r.changedAfterBackup.push({ _id: id, slug: d.slug || "", updatedAt: d.updatedAt || null });
      }
    }
    for (const id of fileById.keys()) if (!dbById.has(id)) r.missingInDb.push(id);
    r.checks.idsMatchDbNow = !r.newInDb.length && !r.missingInDb.length;
    r.checks.contentIdenticalToDbNow = r.checks.idsMatchDbNow && !r.changedAfterBackup.length;
    r.emptyCollection = docs.length === 0;

    const pass = Object.values(r.checks).every(Boolean);
    if (!pass) ok = false;
    result.collections[name] = { ...r, pass };
    console.log(`${pass ? "OK  " : "LỖI"} ${name}: file ${docs.length} / DB hiện tại ${dbDocs.length}` +
      `${r.emptyCollection ? " (collection rỗng)" : ""} | sha256 ${r.checks.sha256Match ? "khớp" : "KHÔNG khớp"}` +
      ` | đổi sau backup: ${r.changedAfterBackup.length}, thêm: ${r.newInDb.length}, mất: ${r.missingInDb.length}`);
    r.changedAfterBackup.slice(0, 10).forEach((c) => console.log(`     đã đổi: ${c._id} ${c.slug}`));
  }

  result.pass = ok;
  const out = path.join(abs, `verify-${timestamp()}.json`);
  fs.writeFileSync(out, JSON.stringify(result, null, 2));
  console.log(`\n${ok ? "BACKUP HỢP LỆ và trùng khớp DB hiện tại." : "BACKUP CÓ VẤN ĐỀ — không chạy --apply."}  Chi tiết: ${out}`);
  await disconnect();
  process.exit(ok ? 0 : 1);
})().catch(async (e) => {
  console.error("Lỗi:", e.message);
  await disconnect().catch(() => {});
  process.exit(1);
});
