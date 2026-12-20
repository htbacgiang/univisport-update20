// Chuẩn hoá tên vải viết thường/viết tách có tiền tố Uni/Univi trong `posts`
// ("Uni Quick Dry", "Univi Super Cool", "UniQuickDry"...) -> UNI QUICKDRY / UNI SUPERCOOL.
// Chỉ sửa trong phần chữ hiển thị và thuộc tính alt/title; không đụng href/src/slug.
// Không sửa cụm chung "vải Super Cool" (không có tiền tố Uni) vì là từ khoá SEO.
//   node scripts/fix-fabric-name-case-2026-11-15.cjs          (dry-run)
//   node scripts/fix-fabric-name-case-2026-11-15.cjs --apply
const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");

const APPLY = process.argv.includes("--apply");
const uri = fs.readFileSync(path.join(__dirname, "../.env"), "utf8").match(/MONGODB_URI\s*=\s*(.+)/)[1].trim();

const RE = /\b(?:Univi|Uni)[ \t –-]*(Super[ \t -]*Cool|Quick[ \t -]*Dry)\b/gi;
const canon = (m, name) => (/^super/i.test(name) ? "UNI SUPERCOOL" : "UNI QUICKDRY");
const isCanon = (m) => m === "UNI SUPERCOOL" || m === "UNI QUICKDRY";

function fixText(s, samples) {
  return s.replace(RE, (m, name) => {
    if (isCanon(m)) return m;
    samples.push(m);
    return canon(m, name);
  });
}

// HTML: sửa text node + giá trị alt/title; giữ nguyên mọi thứ khác trong thẻ.
function fixHtml(html, samples) {
  return html.replace(/(<[^>]*>)|([^<]+)/g, (all, tag, text) => {
    if (text) return fixText(text, samples);
    return tag.replace(/(\s(?:alt|title)=")([^"]*)(")/gi, (a, p, v, q) => p + fixText(v, samples) + q);
  });
}

const SKIP = new Set(["_id", "slug", "image", "thumbnail", "featuredImage", "url", "canonical"]);

function walk(v, samples, key) {
  if (typeof v === "string") {
    if (SKIP.has(key) || /^https?:\/\//.test(v)) return v;
    return /<[a-z][^>]*>/i.test(v) ? fixHtml(v, samples) : fixText(v, samples);
  }
  if (Array.isArray(v)) return v.map((x) => walk(x, samples, key));
  if (v && typeof v === "object" && !(v instanceof Date) && !v._bsontype) {
    const o = {};
    for (const [k, x] of Object.entries(v)) o[k] = walk(x, samples, k);
    return o;
  }
  return v;
}

(async () => {
  await mongoose.connect(uri);
  const col = mongoose.connection.db.collection("posts");
  const docs = await col.find({}).toArray();
  let changed = 0, total = 0;
  const variants = {};
  for (const doc of docs) {
    const { _id, ...rest } = doc;
    const samples = [];
    const fixed = walk(rest, samples);
    if (!samples.length) continue;
    changed++; total += samples.length;
    samples.forEach((s) => (variants[s] = (variants[s] || 0) + 1));
    console.log(doc.slug, samples.length);
    if (APPLY) {
      const set = {};
      for (const k of Object.keys(fixed)) if (JSON.stringify(fixed[k]) !== JSON.stringify(rest[k])) set[k] = fixed[k];
      await col.updateOne({ _id }, { $set: set });
    }
  }
  console.log(`\n${APPLY ? "APPLIED" : "DRY-RUN"}: ${changed} bài, ${total} chỗ`);
  console.log("Biến thể:", variants);
  await mongoose.disconnect();
})().catch((e) => { console.error(e.message); process.exit(1); });
