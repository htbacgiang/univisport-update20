#!/usr/bin/env node
// Chuyển mọi link video trong MongoDB sang https://media.dongphucunivi.com/video/...
//
//   node scripts/video-to-media-r2-2026-12-10.cjs                       # xem trước (mặc định), không ghi DB
//   node scripts/video-to-media-r2-2026-12-10.cjs --map map.json        # xem trước, có bảng đổi link Cloudinary
//   node scripts/video-to-media-r2-2026-12-10.cjs --map map.json --apply # sao lưu document rồi ghi DB
//
// Hai loại link được đổi, ở mọi trường chuỗi của mọi collection (kể cả HTML bài viết):
//  1. https://img.dongphucunivi.com/video(s)/<ten>  → https://media.dongphucunivi.com/video/<ten>   (tự động)
//  2. Link video Cloudinary (res.cloudinary.com/.../video/upload/...) → chỉ đổi khi có trong --map.
//     Cloudinary đã khoá, không tải file về được: anh upload file gốc lên R2 thư mục video/ trước,
//     rồi điền tên file vào map. Lần chạy xem trước sẽ ghi sẵn file mẫu reports/video-cloudinary-map-<time>.json
//     liệt kê toàn bộ link Cloudinary còn sót, giá trị để trống — điền "ten-video.mp4" (hoặc "video/ten-video.mp4")
//     cho từng dòng; dòng để trống thì giữ nguyên link cũ.
//
// Sao lưu: backups/video-to-media-<time>/<collection>.json (document gốc trước khi sửa).

const fs = require("fs");
const path = require("path");
const { connect, disconnect, timestamp } = require("./lib/db.cjs");

const MEDIA_BASE = "https://media.dongphucunivi.com/video/";
const LEGACY_RE = /https?:\/\/img\.dongphucunivi\.com\/videos?\//g;
const CLOUDINARY_VIDEO_RE = /https?:\/\/res\.cloudinary\.com\/[^/\s"'<>]+\/video\/upload\/[^\s"'<>)]+/g;

const argValue = (name) => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
};

function loadMap(file) {
  if (!file) return {};
  const raw = JSON.parse(fs.readFileSync(path.resolve(file), "utf8"));
  const map = {};
  for (const [from, to] of Object.entries(raw)) {
    const name = String(to || "").trim().replace(/^\/+/, "").replace(/^videos?\//, "");
    if (name) map[from] = MEDIA_BASE + name;
  }
  return map;
}

// Đổi link trong 1 chuỗi; ghi nhận link Cloudinary chưa có trong map.
function rewrite(str, map, unmapped) {
  let out = str.replace(LEGACY_RE, MEDIA_BASE);
  out = out.replace(CLOUDINARY_VIDEO_RE, (url) => {
    if (map[url]) return map[url];
    unmapped.add(url);
    return url;
  });
  return out;
}

// Duyệt sâu document, trả về { $set } cho các đường dẫn trường bị đổi.
function collectChanges(value, prefix, map, unmapped, set) {
  if (typeof value === "string") {
    const next = rewrite(value, map, unmapped);
    if (next !== value) set[prefix] = next;
  } else if (Array.isArray(value)) {
    value.forEach((v, i) => collectChanges(v, `${prefix}.${i}`, map, unmapped, set));
  } else if (value && typeof value === "object" && value.constructor?.name === "Object") {
    for (const [k, v] of Object.entries(value)) {
      if (prefix === "" && k === "_id") continue;
      collectChanges(v, prefix ? `${prefix}.${k}` : k, map, unmapped, set);
    }
  }
}

(async () => {
  const apply = process.argv.includes("--apply");
  const map = loadMap(argValue("--map"));
  const db = await connect();
  const time = timestamp();
  const unmapped = new Set();
  const plan = []; // { collection, _id, set, original }

  const collections = (await db.listCollections({}, { nameOnly: true }).toArray())
    .map((c) => c.name)
    .filter((n) => !n.startsWith("system."));

  for (const name of collections) {
    const cursor = db.collection(name).find({});
    for await (const doc of cursor) {
      const set = {};
      collectChanges(doc, "", map, unmapped, set);
      if (Object.keys(set).length) plan.push({ collection: name, _id: doc._id, set, original: doc });
    }
  }

  const byCollection = {};
  for (const p of plan) byCollection[p.collection] = (byCollection[p.collection] || 0) + 1;
  console.log("Document sẽ đổi link video:", plan.length ? byCollection : "không có");
  for (const p of plan.slice(0, 40)) {
    for (const field of Object.keys(p.set)) console.log(`  ${p.collection} ${p._id} → ${field}`);
  }
  if (plan.length > 40) console.log(`  ... và ${plan.length - 40} document nữa`);

  if (unmapped.size) {
    const dir = path.join(__dirname, "..", "reports");
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `video-cloudinary-map-${time}.json`);
    const template = {};
    for (const url of [...unmapped].sort()) template[url] = "";
    fs.writeFileSync(file, JSON.stringify(template, null, 2));
    console.log(`\n${unmapped.size} link video Cloudinary chưa có tên file R2 (giữ nguyên). Mẫu để điền: ${path.relative(process.cwd(), file)}`);
  }

  if (!apply) {
    console.log("\nXem trước, chưa ghi DB. Thêm --apply để sao lưu rồi ghi.");
    return disconnect();
  }
  if (!plan.length) return disconnect();

  const backupDir = path.join(__dirname, "..", "backups", `video-to-media-${time}`);
  fs.mkdirSync(backupDir, { recursive: true });
  for (const name of Object.keys(byCollection)) {
    const docs = plan.filter((p) => p.collection === name).map((p) => p.original);
    fs.writeFileSync(path.join(backupDir, `${name}.json`), JSON.stringify(docs, null, 1));
  }
  console.log(`Đã sao lưu: ${path.relative(process.cwd(), backupDir)}`);

  for (const p of plan) {
    await db.collection(p.collection).updateOne({ _id: p._id }, { $set: p.set });
  }
  console.log(`Đã ghi ${plan.length} document.`);
  await disconnect();
})().catch(async (err) => {
  console.error(err);
  await disconnect();
  process.exit(1);
});
