#!/usr/bin/env node
// Quét & sửa link nội bộ trong nội dung MongoDB (chỉ thay GIÁ TRỊ href, không sửa câu chữ / cấu trúc HTML).
//
//   node scripts/fix-internal-links.cjs                       # DRY-RUN (mặc định): xuất report CSV (= báo cáo TRƯỚC)
//   node scripts/fix-internal-links.cjs --check-live          # + kiểm tra HTTP thật URL cũ / URL đích
//   node scripts/fix-internal-links.cjs --apply --backup=backups/<thư-mục>
//
// Phạm vi ghi: posts.content, categoryarticles.content, products.content (products thêm 25/11/2026).
// Chỉ thay khi biết ĐÍCH CHÍNH XÁC:
//   - redirect  : URL đang đi qua redirect thật (next.config.js, gồm lib/siloRedirects.js) → thay bằng đích cuối.
//   - google    : link bọc https://www.google.com/url?q=<URL nội bộ> → URL nội bộ gốc (rồi xử lý redirect nếu có).
//   - Điều kiện thêm: URL đích phải trả HTTP 200 trên site live (dongphucunivi.com). Bắt buộc khi --apply,
//     tuỳ chọn khi dry-run (--check-live). Đích không 200 → chỉ báo cáo (status target_not_200).
// Không thay: not_found (404), draft (bài nháp), unknown → chỉ báo cáo để quyết định.
// Tự kiểm tra: content mới = content cũ khi bỏ giá trị mọi href (structure_ok) — nếu khác, script dừng.
// --apply: cần backup đã xác minh có MỌI collection sẽ ghi; lưu content cũ ra content-before.json; ghi có
// điều kiện (content trong DB phải còn y như lúc đọc); sau khi ghi đọc lại DB → after-report.csv (= báo cáo SAU).
const fs = require("fs");
const path = require("path");
const https = require("https");
const { connect, disconnect, timestamp } = require("./lib/db.cjs");
const { loadContext, parseHref, unwrapGoogle, resolvePath } = require("./lib/linkResolver.cjs");
const { postPath } = require("../lib/slugFixes.js");

const APPLY = process.argv.includes("--apply");
const CHECK_LIVE = APPLY || process.argv.includes("--check-live");
const backupArg = (process.argv.find((a) => a.startsWith("--backup=")) || "").slice("--backup=".length);

const WRITE_COLLECTIONS = ["posts", "categoryarticles", "products"];

const csvEscape = (v) => {
  const s = v === undefined || v === null ? "" : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const writeCsv = (file, header, rows) =>
  fs.writeFileSync(file, "﻿" + [header, ...rows].map((r) => r.map(csvEscape).join(",")).join("\r\n") + "\r\n");

const HREF_RE = /href\s*=\s*(["'])(.*?)\1/gi;
/** Bỏ giá trị mọi href — so sánh để chứng minh chỉ href thay đổi. */
const stripHrefs = (html) => html.replace(HREF_RE, (m, q) => `href=${q}${q}`);
/** Anchor text của thẻ <a> chứa href tại vị trí idx (bỏ thẻ con, gộp khoảng trắng). */
function anchorTextAt(html, idx) {
  const open = html.indexOf(">", idx);
  const close = html.indexOf("</a>", idx);
  if (open === -1 || close === -1 || close < open) return "";
  return html.slice(open + 1, close).replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim().slice(0, 160);
}

const headStatus = (url) =>
  new Promise((resolve) => {
    const req = https.request(url, { method: "HEAD", timeout: 30000 }, (res) => {
      resolve(`${res.statusCode}${res.headers.location ? ` → ${res.headers.location}` : ""}`);
      res.resume();
    });
    req.on("timeout", () => { req.destroy(); resolve("timeout"); });
    req.on("error", (e) => resolve(`error ${e.code || e.message}`));
    req.end();
  });

function docLabel(collection, doc) {
  if (collection === "posts") return postPath(doc);
  if (collection === "categoryarticles") return `/${doc.categorySlug || "?"}`;
  if (collection === "products") return `/san-pham/${doc.slug}`;
  return "";
}

/** Quét 1 document → danh sách link có vấn đề. */
function scanDoc(ctx, collection, doc) {
  const out = [];
  const html = doc.content;
  let m;
  HREF_RE.lastIndex = 0;
  while ((m = HREF_RE.exec(html))) {
    const [full, , rawHref] = m;
    const href = rawHref.replace(/&amp;/g, "&");
    let kind = "";
    let target = href;
    const unwrapped = unwrapGoogle(href);
    if (unwrapped) { kind = "google"; target = unwrapped; }
    const parsed = parseHref(target);
    if (!parsed) continue;
    const res = resolvePath(ctx, parsed.pathname);
    let newHref = null;
    let status = res.status;
    if (res.status === "redirect") {
      newHref = `${parsed.origin}${res.to}${parsed.suffix}`;
      kind = kind ? `${kind}+redirect` : "redirect";
    } else if (kind === "google" && res.status === "ok") {
      newHref = target;
      status = "google_wrapped";
    }
    if (status === "ok") continue;
    out.push({
      collection, id: String(doc._id), slug: doc.slug || doc.categorySlug || "", page: docLabel(collection, doc),
      isDraft: doc.isDraft ? "yes" : "no", anchor: anchorTextAt(html, m.index), oldHref: rawHref,
      newHref: newHref || "", status, note: res.note || "",
      action: newHref && WRITE_COLLECTIONS.includes(collection) ? "replace" : "report_only", full,
    });
  }
  return out;
}

(async () => {
  const db = await connect();
  const ctx = await loadContext(db);
  const rows = [];
  const allDocs = new Map(); // collection:_id → doc

  for (const collection of WRITE_COLLECTIONS) {
    const exists = (await db.listCollections({ name: collection }).toArray()).length > 0;
    if (!exists) continue;
    const docs = await db.collection(collection).find({ content: { $type: "string" } }).toArray();
    for (const doc of docs) {
      allDocs.set(`${collection}:${doc._id}`, doc);
      rows.push(...scanDoc(ctx, collection, doc));
    }
  }

  // Tiêu đề trang đích (để đối chiếu nội dung tương đương trong report)
  const titleByPath = new Map();
  for (const doc of allDocs.values()) {
    if (doc.title) titleByPath.set(postPath(doc), doc.title);
  }
  const products = await db.collection("products").find({}, { projection: { slug: 1, name: 1 } }).toArray();
  products.forEach((p) => titleByPath.set(`/san-pham/${p.slug}`, p.name));
  const titleOf = (href) => { const p = href && parseHref(href); return p ? titleByPath.get(p.pathname) || "" : ""; };

  // ── Kiểm tra live ──
  const live = new Map();
  if (CHECK_LIVE) {
    const urls = new Set();
    rows.forEach((r) => {
      const o = parseHref(unwrapGoogle(r.oldHref) || r.oldHref);
      if (o) urls.add(o.pathname);
      const n = r.newHref && parseHref(r.newHref);
      if (n) urls.add(n.pathname);
    });
    for (const u of urls) live.set(u, await headStatus(`https://dongphucunivi.com${encodeURI(decodeURI(u))}`));
  }
  const liveOf = (href) => {
    const p = href && parseHref(unwrapGoogle(href) || href);
    return p ? live.get(p.pathname) || "" : "";
  };

  // ── Gom thay thế theo document; đích phải 200 khi đã kiểm tra live ──
  const replByDoc = new Map();
  for (const r of rows) {
    if (r.action !== "replace") continue;
    if (CHECK_LIVE && liveOf(r.newHref) !== "200") { r.action = "report_only"; r.status = "target_not_200"; continue; }
    const key = `${r.collection}:${r.id}`;
    if (!replByDoc.has(key)) replByDoc.set(key, new Map());
    const newFull = r.full.replace(r.oldHref, r.newHref.replace(/&/g, r.oldHref.includes("&amp;") ? "&amp;" : "&"));
    replByDoc.get(key).set(r.full, newFull);
  }
  const changes = new Map();
  for (const [key, replacements] of replByDoc) {
    const doc = allDocs.get(key);
    const collection = key.split(":")[0];
    let content = doc.content;
    for (const [from, to] of replacements) content = content.split(from).join(to);
    if (stripHrefs(content) !== stripHrefs(doc.content)) throw new Error(`${key}: nội dung ngoài href bị thay đổi — dừng.`);
    changes.set(key, { collection, doc, newContent: content, replacements: [...replacements] });
  }

  const outDir = path.join(__dirname, "..", "reports", "internal-links", `${timestamp()}${APPLY ? "-apply" : "-dry-run"}`);
  fs.mkdirSync(outDir, { recursive: true });
  const header = ["collection", "_id", "slug", "page", "is_draft", "anchor_text", "old_link", "new_link", "new_link_title", "status", "note", "action"];
  if (CHECK_LIVE) header.push("live_old", "live_new");
  writeCsv(path.join(outDir, "links-report.csv"), header, rows.map((r) => {
    const base = [r.collection, r.id, r.slug, r.page, r.isDraft, r.anchor, r.oldHref, r.newHref, titleOf(r.newHref), r.status, r.note, r.action];
    if (CHECK_LIVE) base.push(liveOf(r.oldHref), r.newHref ? liveOf(r.newHref) : "");
    return base;
  }));

  const count = (f) => rows.filter(f).length;
  const summary = {
    mode: APPLY ? "apply" : "dry-run",
    checkLive: CHECK_LIVE,
    linksFlagged: rows.length,
    toReplace: count((r) => r.action === "replace"),
    documentsToChange: changes.size,
    documentsToChangeByCollection: [...changes.values()].reduce((a, c) => ((a[c.collection] = (a[c.collection] || 0) + 1), a), {}),
    structureCheck: "ok (content ngoài giá trị href giữ nguyên cho mọi document)",
    byStatus: rows.reduce((a, r) => ((a[r.status] = (a[r.status] || 0) + 1), a), {}),
    reportOnlyByCollection: rows.filter((r) => r.action === "report_only").reduce((a, r) => ((a[r.collection] = (a[r.collection] || 0) + 1), a), {}),
  };
  console.log(JSON.stringify(summary, null, 2));
  const uniq = (list) => [...new Map(list.map((r) => [`${r.collection}|${r.oldHref}→${r.newHref}`, r])).values()];
  console.log("\nSẼ THAY (duy nhất):");
  uniq(rows.filter((r) => r.action === "replace")).forEach((r) =>
    console.log(`  [${r.collection}/${r.status}] ${r.oldHref}  →  ${r.newHref}${CHECK_LIVE ? `  (đích live: ${liveOf(r.newHref)})` : ""}`));
  console.log("\nCHỈ BÁO CÁO:");
  uniq(rows.filter((r) => r.action === "report_only")).forEach((r) =>
    console.log(`  [${r.collection}/${r.status}] ${r.oldHref}${r.newHref ? `  (→ ${r.newHref})` : ""}`));

  if (!APPLY) {
    fs.writeFileSync(path.join(outDir, "summary.json"), JSON.stringify(summary, null, 2));
    console.log(`\nDRY-RUN — không ghi gì. Report: ${path.join(outDir, "links-report.csv")}`);
    await disconnect();
    return;
  }

  // ── APPLY ──
  if (!backupArg) throw new Error("--apply cần --backup=<thư mục backup đã xác minh>");
  const manifest = JSON.parse(fs.readFileSync(path.resolve(backupArg, "manifest.json"), "utf8"));
  const writing = [...new Set([...changes.values()].map((c) => c.collection))];
  for (const c of writing) {
    if (!manifest.collections?.[c]?.verified) throw new Error(`Backup chưa có / chưa xác minh collection "${c}" — dừng.`);
  }

  const restoreFile = path.join(outDir, "content-before.json");
  fs.writeFileSync(restoreFile, JSON.stringify([...changes.values()].map(({ collection, doc }) => ({
    collection, _id: String(doc._id), slug: doc.slug || doc.categorySlug || "", content: doc.content,
  })), null, 2));

  const results = [];
  for (const collection of writing) {
    const list = [...changes.values()].filter((c) => c.collection === collection);
    const ops = list.map(({ doc, newContent }) => ({
      updateOne: { filter: { _id: doc._id, content: doc.content }, update: { $set: { content: newContent } } },
    }));
    const r = await db.collection(collection).bulkWrite(ops, { ordered: false });
    results.push({ collection, ops: ops.length, matched: r.matchedCount, modified: r.modifiedCount });
  }

  // ── Báo cáo SAU: đọc lại DB ──
  const after = [];
  for (const { collection, doc, newContent, replacements } of changes.values()) {
    const now = await db.collection(collection).findOne({ _id: doc._id }, { projection: { content: 1 } });
    const content = now ? now.content : "";
    after.push([
      collection, String(doc._id), docLabel(collection, doc), replacements.length,
      content === newContent ? "yes" : "NO",
      stripHrefs(content) === stripHrefs(doc.content) ? "yes" : "NO",
      replacements.every(([from]) => !content.includes(from)) ? "yes" : "NO",
    ]);
  }
  writeCsv(path.join(outDir, "after-report.csv"),
    ["collection", "_id", "page", "replacements", "content_as_planned", "only_href_changed", "old_links_gone"], after);
  const affectedPages = [...new Set([...changes.values()].map(({ collection, doc }) => docLabel(collection, doc)))];
  fs.writeFileSync(path.join(outDir, "applied-log.json"), JSON.stringify({ appliedAt: new Date().toISOString(), backup: backupArg, results, affectedPages, restoreFile }, null, 2));
  console.log("\nĐÃ GHI:", results);
  console.log(`Báo cáo sau: ${path.join(outDir, "after-report.csv")}`);
  console.log(`Nội dung cũ: ${restoreFile}`);
  console.log("Trang bị ảnh hưởng (SSR + cache Cloudflare ~5–10 phút, hoặc purge):", affectedPages);
  await disconnect();
})().catch(async (e) => {
  console.error("Lỗi:", e.message);
  await disconnect().catch(() => {});
  process.exit(1);
});
