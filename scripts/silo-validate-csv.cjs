#!/usr/bin/env node
// Kiểm tra silo-mapping.csv (chỉ đọc, không chạm DB).
// Chạy: node scripts/silo-validate-csv.cjs
const { readSiloCsv, EXPECTED_HEADER } = require("./lib/siloCsv.cjs");
const { SILO_KEYS, OTHER_SPORT_PILLARS } = require("../lib/siloConfig.js");

const { header, rows } = readSiloCsv();
const errors = [];
const warnings = [];
const err = (row, msg) => errors.push(`dòng ${row._line} ${row.url}: ${msg}`);
const warn = (row, msg) => warnings.push(`dòng ${row._line} ${row.url}: ${msg}`);

if (header.join(",") !== EXPECTED_HEADER.join(",")) {
  errors.push(`Header khác mong đợi.\n  có:   ${header.join(",")}\n  cần: ${EXPECTED_HEADER.join(",")}`);
}

const byUrl = new Map();
for (const r of rows) {
  if (r._cellCount !== EXPECTED_HEADER.length) err(r, `có ${r._cellCount} cột, cần ${EXPECTED_HEADER.length}`);
  if (byUrl.has(r.url)) err(r, `URL trùng (đã có ở dòng ${byUrl.get(r.url)._line})`);
  byUrl.set(r.url, r);
}

const redirectSources = new Map(rows.filter((r) => r.redirect_to).map((r) => [r.url, r]));

for (const r of rows) {
  if (!r.url.startsWith("/")) err(r, "url phải bắt đầu bằng /");
  if (!SILO_KEYS.includes(r.silo_key)) err(r, `silo_key không hợp lệ: "${r.silo_key}"`);
  if (!["yes", "no"].includes(r.is_case_study)) err(r, `is_case_study phải là yes/no: "${r.is_case_study}"`);
  if (r.url !== "/" && !r.parent_url) err(r, "thiếu parent_url");
  if (r.parent_url && r.parent_url !== "/" && !byUrl.has(r.parent_url)) {
    warn(r, `parent_url ${r.parent_url} không có dòng riêng trong CSV`);
  }
  if (r.parent_url && redirectSources.has(r.parent_url)) {
    err(r, `parent_url ${r.parent_url} là URL nguồn redirect (sẽ tạo link qua redirect)`);
  }
  if (r.parent_url === r.url) err(r, "parent_url trỏ về chính nó");

  // the-thao-khac: bài viết phải có parent là 1 pillar môn thể thao.
  if (r.silo_key === "the-thao-khac" && r.type === "Bài viết" && !OTHER_SPORT_PILLARS[r.parent_url]) {
    err(r, `silo the-thao-khac cần parent_url là pillar môn thể thao, đang là ${r.parent_url}`);
  }

  // Parent cùng silo (trừ parent là pillar/hub cấp trên hoặc trang chủ).
  const parent = byUrl.get(r.parent_url);
  if (parent && parent.silo_key !== r.silo_key && !["Danh mục", "Trang chủ"].includes(parent.type)) {
    warn(r, `parent ${r.parent_url} thuộc silo khác (${parent.silo_key})`);
  }

  // Redirect
  const hasTo = Boolean(r.redirect_to);
  const hasStatus = Boolean(r.redirect_status);
  if (hasTo !== hasStatus) err(r, "redirect_to và redirect_status phải cùng có hoặc cùng trống");
  if (hasStatus && !["enable_now", "wait_for_content_merge"].includes(r.redirect_status)) {
    err(r, `redirect_status không hợp lệ: "${r.redirect_status}"`);
  }
  if (r.action === "Gộp (301)" && r.redirect_status !== "wait_for_content_merge") {
    err(r, 'action "Gộp (301)" cần redirect_status = wait_for_content_merge');
  }
  if (hasTo) {
    if (r.redirect_to === r.url) err(r, "redirect về chính nó (loop)");
    if (redirectSources.has(r.redirect_to)) err(r, `redirect_to ${r.redirect_to} lại là nguồn redirect (chain/loop)`);
    if (!byUrl.has(r.redirect_to)) warn(r, `redirect_to ${r.redirect_to} không có dòng riêng trong CSV`);
  }
}

const count = (fn) => rows.filter(fn).length;
console.log(`silo-mapping.csv: ${rows.length} dòng`);
console.log(`  Bài viết (/bai-viet/*): ${count((r) => r.url.startsWith("/bai-viet/"))}`);
console.log(`  Trang gốc (bài, type "Trang gốc (bài)"): ${count((r) => r.type === "Trang gốc (bài)")}`);
console.log(`  Redirect enable_now: ${count((r) => r.redirect_status === "enable_now")}`);
console.log(`  Redirect wait_for_content_merge: ${count((r) => r.redirect_status === "wait_for_content_merge")}`);
console.log(`  Case study: ${count((r) => r.is_case_study === "yes")}`);
const perSilo = {};
rows.forEach((r) => { perSilo[r.silo_key] = (perSilo[r.silo_key] || 0) + 1; });
console.log("  Theo silo:", perSilo);

if (warnings.length) {
  console.log(`\nCẢNH BÁO (${warnings.length}):`);
  warnings.forEach((w) => console.log("  - " + w));
}
if (errors.length) {
  console.log(`\nLỖI (${errors.length}):`);
  errors.forEach((e) => console.log("  - " + e));
  process.exit(1);
}
console.log("\nKhông có lỗi.");
