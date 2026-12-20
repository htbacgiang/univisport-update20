// Đọc silo-mapping.csv (nguồn dữ liệu chuẩn của cấu trúc silo). Dùng chung cho các script Node.
const fs = require("fs");
const path = require("path");

const CSV_PATH = path.join(__dirname, "..", "..", "silo-mapping.csv");

const EXPECTED_HEADER = [
  "url", "type", "silo_key", "silo_name", "cluster", "role", "is_case_study",
  "parent_url", "action", "redirect_to", "redirect_status",
];

/** Tách 1 dòng CSV, hỗ trợ trường có dấu ngoặc kép. */
function splitCsvLine(line) {
  const out = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { out.push(cur); cur = ""; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}

/** @returns {{ header: string[], rows: Record<string,string>[] }} */
function readSiloCsv(file = CSV_PATH) {
  const text = fs.readFileSync(file, "utf8").replace(/^﻿/, "");
  const lines = text.split(/\r?\n/).filter((l) => l.trim() !== "");
  const header = splitCsvLine(lines[0]).map((h) => h.trim());
  const rows = lines.slice(1).map((line, idx) => {
    const cells = splitCsvLine(line);
    const row = { _line: idx + 2 };
    header.forEach((h, i) => { row[h] = (cells[i] ?? "").trim(); });
    row._cellCount = cells.length;
    return row;
  });
  return { header, rows };
}

/** URL bài viết → { slug, location: "blog" | "root" } ; null nếu không phải URL 1 cấp/2 cấp dạng bài. */
function parsePostUrl(url) {
  let m = /^\/bai-viet\/([^/?#]+)$/.exec(url);
  if (m) return { slug: m[1], location: "blog" };
  m = /^\/([^/?#]+)$/.exec(url);
  if (m) return { slug: m[1], location: "root" };
  return null;
}

module.exports = { CSV_PATH, EXPECTED_HEADER, readSiloCsv, parsePostUrl, splitCsvLine };
