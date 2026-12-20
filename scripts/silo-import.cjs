#!/usr/bin/env node
// Import trường silo từ silo-mapping.csv vào collection `posts`.
//
//   node scripts/silo-import.cjs                                   # DRY-RUN (mặc định, chỉ đọc DB)
//   node scripts/silo-import.cjs --apply --backup=backups/<thư-mục>  # ghi DB (cần backup đã xác minh)
//
// Quy tắc (không suy đoán):
//  - Chỉ khớp theo URL công khai: CSV /bai-viet/<slug> ↔ bài có postPath = /bai-viet/<slug>,
//    CSV /<slug> ↔ bài cấp gốc (isDirectPost) có postPath = /<slug>. Có tra slug cũ trong lib/slugFixes.js.
//  - Dòng CSV có redirect_status = enable_now là alias (URL sẽ 301) → KHÔNG ghi; bài đích có dòng riêng.
//    Dòng wait_for_content_merge vẫn là bài thật đang live → ghi bình thường.
//  - Chỉ $set 5 trường: silo, cluster, isCaseStudy, parentUrl, siloRole. Không đụng trường khác.
//  - Trường đã có giá trị KHÁC CSV → xung đột, KHÔNG ghi trường đó (báo cáo để quyết định).
//  - Trường đã có giá trị GIỐNG CSV → bỏ qua.
//
// Báo cáo: reports/silo-migration/<thời-gian>/ (summary.json + các file CSV).
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { connect, disconnect, timestamp } = require("./lib/db.cjs");
const { readSiloCsv, parsePostUrl } = require("./lib/siloCsv.cjs");
const { POST_SLUG_FIXES, postPath, publicSlug } = require("../lib/slugFixes.js");
const { isSiloKey, OTHER_SPORT_PILLARS } = require("../lib/siloConfig.js");

const APPLY = process.argv.includes("--apply");
const backupArg = (process.argv.find((a) => a.startsWith("--backup=")) || "").slice("--backup=".length);
const FIELDS = ["silo", "cluster", "isCaseStudy", "parentUrl", "siloRole"];

const csvEscape = (v) => {
  const s = v === undefined || v === null ? "" : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const writeCsv = (file, header, rows) =>
  fs.writeFileSync(file, "﻿" + [header, ...rows].map((r) => r.map(csvEscape).join(",")).join("\r\n") + "\r\n");

const isEmpty = (v) => v === undefined || v === null || v === "";

function checkBackup(currentPostCount) {
  if (!backupArg) throw new Error("--apply cần --backup=<thư mục backup> (chạy scripts/backup-collections.cjs trước).");
  const manifestFile = path.resolve(backupArg, "manifest.json");
  if (!fs.existsSync(manifestFile)) throw new Error(`Không thấy ${manifestFile}`);
  const m = JSON.parse(fs.readFileSync(manifestFile, "utf8"));
  const p = m.collections && m.collections.posts;
  if (!p || !p.verified) throw new Error("Backup posts chưa được xác minh trong manifest.");
  // File backup phải còn nguyên vẹn (sha256 khớp manifest).
  const file = path.resolve(backupArg, p.file);
  if (!fs.existsSync(file)) throw new Error(`Thiếu file backup ${file}`);
  const sha = crypto.createHash("sha256").update(fs.readFileSync(file, "utf8")).digest("hex");
  if (sha !== p.sha256) throw new Error("posts.json không khớp sha256 trong manifest — backup bị thay đổi.");
  if (p.dbCount !== currentPostCount) {
    throw new Error(`Số bài hiện tại (${currentPostCount}) khác backup (${p.dbCount}). Chạy backup mới.`);
  }
  return manifestFile;
}

(async () => {
  const { rows } = readSiloCsv();
  const db = await connect();
  const coll = db.collection("posts");
  const posts = await coll
    .find({}, { projection: { slug: 1, title: 1, isDirectPost: 1, isDraft: 1, category: 1, ...Object.fromEntries(FIELDS.map((f) => [f, 1])) } })
    .toArray();

  // URL công khai → bài
  const byPublicUrl = new Map();
  const urlCollisions = [];
  for (const p of posts) {
    const url = postPath(p);
    if (byPublicUrl.has(url)) urlCollisions.push([url, String(byPublicUrl.get(url)._id), String(p._id)]);
    else byPublicUrl.set(url, p);
  }
  // slug công khai → bài (để phát hiện bài tồn tại nhưng ở URL khác CSV)
  const bySlug = new Map(posts.map((p) => [publicSlug(POST_SLUG_FIXES, p.slug), p]));

  const plan = [];            // { post, row, set, same, conflicts }
  const conflicts = [];       // [_id, slug, url, field, db, csv]
  const csvNotPost = [];      // dòng CSV không phải bài DB (trang code, danh mục…)
  const csvUnmatched = [];    // dòng CSV dạng bài nhưng không tìm thấy bài
  const csvAlias = [];        // dòng CSV là URL nguồn redirect → bỏ qua
  const locationMismatch = []; // bài có slug đó nhưng ở URL khác
  const matchedIds = new Map(); // _id → row

  for (const row of rows) {
    const parsed = parsePostUrl(row.url);
    // Chỉ dòng redirect ĐANG BẬT là alias (URL đó sẽ 301). Dòng wait_for_content_merge vẫn là bài thật
    // đang hoạt động cho đến khi gộp nội dung → vẫn gán silo theo CSV.
    if (row.redirect_to && row.redirect_status === "enable_now") {
      csvAlias.push([row.url, row.redirect_to, row.redirect_status, row.action]);
      continue;
    }
    if (!parsed) { csvNotPost.push([row.url, row.type, "không phải URL bài"]); continue; }

    const post = byPublicUrl.get(row.url);
    if (!post) {
      const sameSlug = bySlug.get(parsed.slug);
      if (sameSlug) {
        locationMismatch.push([row.url, String(sameSlug._id), postPath(sameSlug), row.type]);
      } else if (row.type === "Bài viết" || row.type === "Trang gốc (bài)") {
        csvUnmatched.push([row.url, row.type, row.silo_key, "không có bài nào với slug này"]);
      } else {
        csvNotPost.push([row.url, row.type, "trang code / danh mục (không phải bài DB)"]);
      }
      continue;
    }

    const id = String(post._id);
    if (matchedIds.has(id)) {
      conflicts.push([id, post.slug, row.url, "(dòng CSV)", `đã khớp dòng ${matchedIds.get(id)._line}`, `dòng ${row._line}`]);
      continue;
    }
    matchedIds.set(id, row);

    if (!isSiloKey(row.silo_key)) {
      conflicts.push([id, post.slug, row.url, "silo", "", `silo_key không hợp lệ: ${row.silo_key}`]);
      continue;
    }
    if (row.silo_key === "the-thao-khac" && !OTHER_SPORT_PILLARS[row.parent_url]) {
      conflicts.push([id, post.slug, row.url, "parentUrl", "", `the-thao-khac cần pillar môn thể thao: ${row.parent_url}`]);
      continue;
    }

    const csvValues = {
      silo: row.silo_key,
      cluster: row.cluster,
      isCaseStudy: row.is_case_study === "yes",
      parentUrl: row.parent_url,
      siloRole: row.role,
    };
    const set = {};
    const same = [];
    const rowConflicts = [];
    for (const f of FIELDS) {
      const dbVal = post[f];
      const csvVal = csvValues[f];
      if (isEmpty(dbVal)) set[f] = csvVal;
      else if (dbVal === csvVal) same.push(f);
      else rowConflicts.push([id, post.slug, row.url, f, dbVal, csvVal]);
    }
    conflicts.push(...rowConflicts);
    plan.push({ post, row, set, same, csvValues, conflicts: rowConflicts.length });
  }

  // Kiểm tra idempotent: giả lập DB sau khi ghi (chỉ trong bộ nhớ) rồi lập kế hoạch lại → phải còn 0 trường cần ghi,
  // 0 xung đột. Lệnh ghi thật cũng có điều kiện "trường còn trống" nên chạy --apply lần 2 không đổi gì.
  const rerun = { fieldsToWrite: 0, conflicts: 0 };
  for (const { post, set, csvValues } of plan) {
    const sim = { ...post, ...set };
    for (const f of FIELDS) {
      if (isEmpty(sim[f])) rerun.fieldsToWrite++;
      else if (sim[f] !== csvValues[f]) rerun.conflicts++; // chỉ có thể là xung đột sẵn có (không bao giờ được ghi)
    }
  }

  // Bài trong DB không có trong CSV (chưa phân loại)
  const unclassified = posts
    .filter((p) => !matchedIds.has(String(p._id)))
    .map((p) => [String(p._id), p.slug, postPath(p), p.isDraft ? "nháp" : "công khai", p.title, p.category || "", p.silo || ""]);

  // parentUrl trỏ tới bài không tồn tại / nháp
  const parentWarnings = [];
  for (const { post, row } of plan) {
    const parent = row.parent_url;
    if (parent && parsePostUrl(parent) && parent.startsWith("/bai-viet/")) {
      const pp = byPublicUrl.get(parent);
      if (!pp) parentWarnings.push([String(post._id), row.url, parent, "parent không tồn tại trong DB"]);
      else if (pp.isDraft) parentWarnings.push([String(post._id), row.url, parent, "parent đang là nháp"]);
    }
  }

  // ── Báo cáo ──
  const outDir = path.join(__dirname, "..", "reports", "silo-migration", `${timestamp()}${APPLY ? "-apply" : "-dry-run"}`);
  fs.mkdirSync(outDir, { recursive: true });
  const toWrite = plan.filter((p) => Object.keys(p.set).length);
  writeCsv(path.join(outDir, "plan.csv"),
    ["_id", "slug", "url", "isDraft", ...FIELDS.map((f) => `set_${f}`), "unchanged_fields", "conflict_fields"],
    plan.map(({ post, row, set, same, conflicts: c }) => [
      String(post._id), post.slug, row.url, post.isDraft ? "yes" : "no",
      ...FIELDS.map((f) => (f in set ? set[f] : "")), same.join("|"), c,
    ]));
  writeCsv(path.join(outDir, "conflicts.csv"), ["_id", "slug", "url", "field", "db_value", "csv_value"], conflicts);
  writeCsv(path.join(outDir, "unclassified-posts.csv"), ["_id", "slug", "public_url", "status", "title", "old_category", "current_silo"], unclassified);
  writeCsv(path.join(outDir, "csv-unmatched.csv"), ["csv_url", "type", "silo_key", "reason"], csvUnmatched);
  writeCsv(path.join(outDir, "csv-location-mismatch.csv"), ["csv_url", "_id", "actual_public_url", "type"], locationMismatch);
  writeCsv(path.join(outDir, "csv-alias-rows-skipped.csv"), ["csv_url", "redirect_to", "redirect_status", "action"], csvAlias);
  writeCsv(path.join(outDir, "csv-non-post-rows.csv"), ["csv_url", "type", "note"], csvNotPost);
  writeCsv(path.join(outDir, "parent-warnings.csv"), ["_id", "url", "parent_url", "warning"], parentWarnings);

  const summary = {
    mode: APPLY ? "apply" : "dry-run",
    postsInDb: posts.length,
    csvRows: rows.length,
    matchedPosts: plan.length,
    postsToWrite: toWrite.length,
    fieldsToWrite: toWrite.reduce((n, p) => n + Object.keys(p.set).length, 0),
    postsAlreadyUpToDate: plan.filter((p) => !Object.keys(p.set).length && !p.conflicts).length,
    conflicts: conflicts.length,
    unclassifiedPosts: unclassified.length,
    csvUnmatched: csvUnmatched.length,
    csvLocationMismatch: locationMismatch.length,
    csvAliasRowsSkipped: csvAlias.length,
    csvNonPostRows: csvNotPost.length,
    parentWarnings: parentWarnings.length,
    publicUrlCollisions: urlCollisions,
    idempotency: {
      secondRunFieldsToWrite: rerun.fieldsToWrite,
      secondRunConflicts: rerun.conflicts,
      ok: rerun.fieldsToWrite === 0,
    },
  };

  console.log(JSON.stringify(summary, null, 2));
  if (unclassified.length) {
    console.log("\nBài trong DB không có trong CSV (chưa phân loại):");
    unclassified.forEach((u) => console.log(`  - [${u[3]}] ${u[2]}  (${u[4]})`));
  }
  if (csvUnmatched.length) {
    console.log("\nDòng CSV không khớp bài nào:");
    csvUnmatched.forEach((u) => console.log(`  - ${u[0]}`));
  }
  if (locationMismatch.length) {
    console.log("\nSlug có trong DB nhưng ở URL khác CSV:");
    locationMismatch.forEach((u) => console.log(`  - CSV ${u[0]} ↔ thực tế ${u[2]}`));
  }
  if (conflicts.length) {
    console.log("\nXung đột (không ghi):");
    conflicts.forEach((c) => console.log(`  - ${c[2]} ${c[3]}: DB="${c[4]}" CSV="${c[5]}"`));
  }

  if (!APPLY) {
    fs.writeFileSync(path.join(outDir, "summary.json"), JSON.stringify(summary, null, 2));
    console.log(`\nDRY-RUN — không ghi gì. Báo cáo: ${outDir}`);
    await disconnect();
    return;
  }

  // ── APPLY ──
  const manifestFile = checkBackup(posts.length);
  // Điều kiện lọc: các trường sắp $set vẫn đang trống (tránh ghi đè nếu có ai sửa trong lúc chạy).
  const ops = toWrite.map(({ post, set }) => ({
    updateOne: {
      filter: {
        _id: post._id /* ObjectId của chính driver */,
        $and: Object.keys(set).map((f) => ({ $or: [{ [f]: { $exists: false } }, { [f]: null }, { [f]: "" }] })),
      },
      update: { $set: set },
    },
  }));
  // Lỗi giữa chừng (BulkWriteError, mất kết nối…) vẫn ghi log: số đã ghi + lỗi từng lệnh, rồi xác minh lại DB.
  let result = { matchedCount: 0, modifiedCount: 0 };
  let writeError = null;
  if (ops.length) {
    try {
      result = await coll.bulkWrite(ops, { ordered: false });
    } catch (e) {
      writeError = {
        message: e.message,
        writeErrors: (e.writeErrors || []).map((w) => ({ index: w.index, code: w.code, message: w.errmsg, _id: String(toWrite[w.index]?.post._id || "") })),
      };
      const partial = e.result || {};
      result = { matchedCount: partial.nMatched ?? partial.matchedCount ?? 0, modifiedCount: partial.nModified ?? partial.modifiedCount ?? 0 };
    }
  }

  // Xác minh sau khi ghi: đọc lại từng bài, so 5 trường với kế hoạch.
  const verify = [];
  for (const { post, row, set } of toWrite) {
    const now = await coll.findOne({ _id: post._id /* ObjectId của chính driver */ }, { projection: Object.fromEntries(FIELDS.map((f) => [f, 1])) });
    const mismatched = Object.keys(set).filter((f) => !now || now[f] !== set[f]);
    verify.push({ _id: String(post._id), url: row.url, ok: mismatched.length === 0, mismatched });
  }
  const verifiedOk = verify.filter((v) => v.ok).length;

  const log = {
    appliedAt: new Date().toISOString(),
    backupManifest: manifestFile,
    planned: ops.length,
    matchedCount: result.matchedCount,
    modifiedCount: result.modifiedCount,
    verifiedOk,
    verifyFailed: verify.filter((v) => !v.ok),
    error: writeError,
    written: toWrite.map(({ post, row, set }) => ({ _id: String(post._id), slug: post.slug, url: row.url, set })),
  };
  fs.writeFileSync(path.join(outDir, "applied-log.json"), JSON.stringify(log, null, 2));
  fs.writeFileSync(path.join(outDir, "summary.json"), JSON.stringify({ ...summary, applied: { planned: ops.length, matchedCount: result.matchedCount, modifiedCount: result.modifiedCount, verifiedOk, error: writeError ? writeError.message : null } }, null, 2));
  console.log(`\nĐÃ GHI: matched ${result.matchedCount}, modified ${result.modifiedCount} / ${ops.length} lệnh. Đọc lại DB: ${verifiedOk}/${toWrite.length} bài đúng kế hoạch. Log: ${outDir}`);
  if (writeError) console.log(`LỖI KHI GHI: ${writeError.message} (${writeError.writeErrors.length} lệnh lỗi — xem applied-log.json)`);
  if (result.matchedCount !== ops.length) console.log("CẢNH BÁO: một số bài không khớp điều kiện lọc (đã có giá trị khác lúc ghi).");
  await disconnect();
  if (writeError || verifiedOk !== toWrite.length) process.exit(2);
})().catch(async (e) => {
  console.error("Lỗi:", e.message);
  await disconnect().catch(() => {});
  process.exit(1);
});
