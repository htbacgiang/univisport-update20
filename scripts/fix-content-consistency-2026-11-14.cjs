// Sửa các thông tin mâu thuẫn trong collection `posts` (14/11/2026).
// Mặc định chỉ DRY-RUN (in ra số thay đổi). Thêm --apply để ghi vào DB.
//   node scripts/fix-content-consistency-2026-11-14.cjs
//   node scripts/fix-content-consistency-2026-11-14.cjs --apply
const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");

const APPLY = process.argv.includes("--apply");
const uri = fs
  .readFileSync(path.join(__dirname, "../.env"), "utf8")
  .match(/MONGODB_URI\s*=\s*(.+)/)[1]
  .trim();

const RULES = [
  // Giờ làm việc: chốt Thứ 2 – Thứ 7 (lib/companyInfo.ts)
  { name: "hours", re: /Thứ 2(\s*[–-]\s*)Chủ nhật/gi, to: "Thứ 2$1Thứ 7" },
  // Mã COOL PIQUÉ: chuẩn UNIA114 (data/fabricMaterials.ts)
  { name: "UNIA14", re: /\bUNIA14\b/g, to: "UNIA114" },
  // Tên vải: chuẩn UNI SUPERCOOL / UNI QUICKDRY (chỉ dạng viết hoa)
  { name: "supercool", re: /\b(UNIVI|UNI)(\s*[–-]\s*|\s+)SUPER COOL\b/g, to: "UNI$2SUPERCOOL" },
  { name: "quickdry", re: /\b(UNIVI|UNI)(\s*[–-]\s*|\s+)QUICK DRY\b/g, to: "UNI$2QUICKDRY" },
  { name: "supercool-bare", re: /\bSUPER COOL\b/g, to: "SUPERCOOL" },
  { name: "quickdry-bare", re: /\bQUICK DRY\b/g, to: "QUICKDRY" },
];

function fix(value, counts) {
  if (typeof value === "string") {
    let s = value;
    for (const r of RULES) {
      const n = (s.match(r.re) || []).length;
      if (n) {
        counts[r.name] = (counts[r.name] || 0) + n;
        s = s.replace(r.re, r.to);
      }
    }
    return s;
  }
  if (Array.isArray(value)) return value.map((v) => fix(v, counts));
  if (value && typeof value === "object" && !(value instanceof Date) && !value._bsontype) {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = k === "slug" || k === "_id" ? v : fix(v, counts);
    return out;
  }
  return value;
}

(async () => {
  await mongoose.connect(uri);
  const col = mongoose.connection.db.collection("posts");
  const docs = await col.find({}).toArray();
  const total = {};
  let changed = 0;
  for (const doc of docs) {
    const counts = {};
    const { _id, ...rest } = doc;
    const fixed = fix(rest, counts);
    if (!Object.keys(counts).length) continue;
    changed++;
    for (const [k, v] of Object.entries(counts)) total[k] = (total[k] || 0) + v;
    console.log(doc.slug, JSON.stringify(counts));
    if (APPLY) {
      const set = {};
      for (const k of Object.keys(fixed)) if (JSON.stringify(fixed[k]) !== JSON.stringify(rest[k])) set[k] = fixed[k];
      await col.updateOne({ _id }, { $set: set });
    }
  }
  console.log(`\n${APPLY ? "APPLIED" : "DRY-RUN"}: ${changed} bài, tổng`, total);
  await mongoose.disconnect();
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
