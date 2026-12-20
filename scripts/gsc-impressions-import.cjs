#!/usr/bin/env node
// Nhập file Search Console "trang + lượt hiển thị" → data/gscImpressions.js (dùng để xếp khối bài liên quan
// và khối "Dự án thực tế" trên trang danh mục theo lượt hiển thị thật).
//
//   node scripts/gsc-impressions-import.cjs <file.csv> [--period="3 tháng đến 10/12/2026"]
//
// CSV cần cột url, luot_hien_thi (luot_nhap tuỳ chọn). URL được chuẩn hoá: bỏ #mục và ?query, bỏ / cuối,
// đi theo redirect (next.config.js, siloRedirects, POSTS_MOVED_TO_BLOG, collection redirects) tới URL hiện tại;
// lượt hiển thị của URL cũ cộng vào URL đích.
const fs = require("fs");
const path = require("path");
const { connect, disconnect } = require("./lib/db.cjs");
const { loadContext, resolvePath } = require("./lib/linkResolver.cjs");
const { postPath } = require("../lib/slugFixes.js");

const file = process.argv[2];
const period = (process.argv.find((a) => a.startsWith("--period=")) || "").slice(9) || "3 tháng";
if (!file) throw new Error("Thiếu đường dẫn file CSV");

function parseCsv(text) {
  const lines = text.replace(/^﻿/, "").replace(/\r/g, "").trim().split("\n");
  const head = lines.shift().split(",");
  return lines.map((l) => Object.fromEntries(l.split(",").map((v, i) => [head[i], v])));
}

(async () => {
  const rows = parseCsv(fs.readFileSync(file, "utf8"));
  const db = await connect();
  const ctx = await loadContext(db);
  const dbRedirects = new Map();
  const posts = new Map((await db.collection("posts").find({}, { projection: { slug: 1, isDirectPost: 1, isDraft: 1 } }).toArray()).map((p) => [String(p._id), p]));
  for (const r of await db.collection("redirects").find({}).toArray()) {
    const p = posts.get(String(r.post));
    if (p && !p.isDraft && p.slug !== r.from) dbRedirects.set(r.from, postPath(p));
  }
  await disconnect();

  const resolve = (p) => {
    for (let i = 0; i < 6; i++) {
      const r = resolvePath(ctx, p);
      if (r.status === "redirect") { p = r.to; continue; }
      const m = /^\/(?:bai-viet\/)?([^/]+)$/.exec(p);
      const to = r.status === "not_found" && m ? dbRedirects.get(m[1]) : null;
      if (to && to !== p) { p = to; continue; }
      return { path: p, status: r.status };
    }
    return { path: p, status: "unknown" };
  };

  const pages = {};
  const merged = [];
  for (const row of rows) {
    let u;
    try { u = new URL(row.url); } catch { continue; }
    if (!/dongphucunivi\.com$/i.test(u.hostname)) continue;
    const raw = (u.pathname.replace(/\/+$/, "") || "/");
    const { path: p, status } = resolve(raw);
    if (status !== "ok") continue; // 404/nháp: không có trang để xếp
    const imp = Number(row.luot_hien_thi) || 0;
    pages[p] = (pages[p] || 0) + imp;
    if (p !== raw) merged.push(`${raw} → ${p} (+${imp})`);
  }

  const sorted = Object.fromEntries(Object.entries(pages).sort((a, b) => b[1] - a[1]));
  const out = path.join(__dirname, "..", "data", "gscImpressions.js");
  fs.writeFileSync(
    out,
    `// Lượt hiển thị Search Console theo trang (${period}). Sinh bởi scripts/gsc-impressions-import.cjs — đừng sửa tay.\n` +
      `// URL đã chuẩn hoá (bỏ #mục, đi theo redirect tới URL hiện tại). Dùng để xếp khối bài/dự án liên quan.\n` +
      `const GSC_PERIOD = ${JSON.stringify(period)};\n` +
      `const GSC_IMPRESSIONS = ${JSON.stringify(sorted, null, 2)};\n\n` +
      `/** Lượt hiển thị của một đường dẫn (vd "/bai-viet/abc"); 0 nếu không có dữ liệu. */\n` +
      `const impressionsOf = (urlPath) => GSC_IMPRESSIONS[urlPath] || 0;\n\n` +
      `module.exports = { GSC_PERIOD, GSC_IMPRESSIONS, impressionsOf };\n`
  );
  console.log(`${rows.length} dòng CSV → ${Object.keys(sorted).length} trang. Ghi ${path.relative(process.cwd(), out)}`);
  console.log(`${merged.length} URL cũ/có #mục được cộng vào URL hiện tại, ví dụ:`);
  merged.slice(0, 12).forEach((m) => console.log("  " + m));
})().catch(async (e) => {
  console.error("Lỗi:", e.message);
  await disconnect().catch(() => {});
  process.exit(1);
});
