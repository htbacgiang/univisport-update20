#!/usr/bin/env node
// Kiểm tra hàng loạt redirect từ file CSV 404 (univi-redirect-301-404.csv, 08/12/2026).
//
//   node scripts/check-redirects-csv.cjs <file.csv> [base_url]
//   vd: node scripts/check-redirects-csv.cjs ~/Downloads/univi-redirect-301-404.csv
//       node scripts/check-redirects-csv.cjs file.csv http://localhost:3000
//
// Mỗi dòng có cột goi_y_301_toi: URL cũ phải trả 301/308, Location = đích (1 hop), và đích trả 200.
// Dòng không có đích: chỉ cần 404/410.
// Mã thoát 1 nếu có dòng FAIL.

const fs = require("fs");

// Đích cố ý khác CSV (đã quyết trong code) — vẫn kiểm tra 1 hop + 200, chỉ đổi đích mong đợi.
const OVERRIDES = {
  // lib/siloRedirects.js: giữ đích bài PT thay vì /dong-phuc-gym
  "/dong-phuc-pt": "/bai-viet/dong-phuc-pt-chuyen-nghiep-giai-phap-xay-dung-hinh-anh-huan-luyen-vien-hien-dai",
  // Gộp bài Bước 7 – đợt 1 (08/12/2026): đích cũ trong CSV đã bị gộp → đổi sang đích mới để giữ 1 hop
  "/bai-viet/may-dong-phuc-pickleball": "/dong-phuc-pickleball",
  "/bai-viet/quan-ao-tap-gym-univi": "/bai-viet/ao-gym-cach-chon-ao-tap-phu-hop-cho-hlv-va-phong-gym",
};
// Dòng không có đích (/san-pham/[slug], /bai-viet/dsadsa, /cdn-cgi/…) vẫn được kiểm tra: phải trả 404/410.

function parseCsv(text) {
  const rows = [];
  for (const line of text.replace(/^﻿/, "").split(/\r?\n/)) {
    if (!line.trim()) continue;
    const cells = [];
    let cur = "", q = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (q) {
        if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; }
        else if (c === '"') q = false;
        else cur += c;
      } else if (c === '"') q = true;
      else if (c === ",") { cells.push(cur); cur = ""; }
      else cur += c;
    }
    cells.push(cur);
    rows.push(cells);
  }
  return rows;
}

async function head(url) {
  const res = await fetch(url, { redirect: "manual", headers: { "User-Agent": "univi-redirect-check" } });
  return { status: res.status, location: res.headers.get("location") };
}

(async () => {
  const [file, baseArg] = process.argv.slice(2);
  if (!file) {
    console.error("Cách dùng: node scripts/check-redirects-csv.cjs <file.csv> [base_url]");
    process.exit(2);
  }
  const rows = parseCsv(fs.readFileSync(file, "utf8"));
  const header = rows.shift();
  const iFrom = header.indexOf("url_404");
  const iTo = header.indexOf("goi_y_301_toi");

  let ok = 0, fail = 0;
  for (const r of rows) {
    const oldUrl = new URL(r[iFrom]);
    const path = oldUrl.pathname;
    const base = baseArg ? baseArg.replace(/\/$/, "") : oldUrl.origin;
    const expected = OVERRIDES[path] || (r[iTo] ? new URL(r[iTo]).pathname : null);
    try {
      const a = await head(base + path);
      let problem = null;
      if (!expected) {
        if (![404, 410].includes(a.status)) problem = `mong đợi 404/410, nhận ${a.status}`;
      } else if (![301, 308].includes(a.status)) {
        problem = `mong đợi 301/308, nhận ${a.status}`;
      } else {
        const loc = new URL(a.location, base + path);
        if (loc.pathname !== expected) problem = `Location ${loc.pathname} ≠ ${expected}`;
        else {
          const b = await head(base + loc.pathname);
          if (b.status !== 200) problem = `đích trả ${b.status}${b.location ? " → " + b.location : ""} (không phải 1 hop)`;
        }
      }
      if (problem) { fail++; console.log(`FAIL  ${path}  — ${problem}`); }
      else { ok++; console.log(`OK    ${path}${expected ? "  → " + expected : "  (404)"}`); }
    } catch (e) {
      fail++;
      console.log(`FAIL  ${path}  — ${e.message}`);
    }
  }
  console.log(`\n${ok}/${rows.length} OK, ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
})();
