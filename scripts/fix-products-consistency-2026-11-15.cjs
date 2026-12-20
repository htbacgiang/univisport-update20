// Sửa thông tin mâu thuẫn / tuyên bố chưa xác minh trong collection `products` (15/11/2026).
// Nhóm A: giờ làm việc, tên vải. Nhóm B: spandex 20–25%, "tuyệt đối không thấm ngược",
// "độc quyền", "nhập khẩu", con số hiệu suất chưa kiểm định (theo docs/knowledge/02 + 05).
//   node scripts/fix-products-consistency-2026-11-15.cjs          (dry-run)
//   node scripts/fix-products-consistency-2026-11-15.cjs --apply
const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");

const APPLY = process.argv.includes("--apply");
const uri = fs.readFileSync(path.join(__dirname, "../.env"), "utf8").match(/MONGODB_URI\s*=\s*(.+)/)[1].trim();
const FIELDS = ["name", "description", "content", "faqs"];

// ---------- Nhóm B: câu cụ thể (chạy trước) ----------
const SENTENCES = [
  // AG1
  [/dòng vải Quick Dry nhập khẩu cao cấp/g, "dòng vải UNI QUICKDRY"],
  [/Đây là sự lựa chọn hàng đầu của hàng trăm phòng tập hiện nay khi muốn/g, "Đây là lựa chọn phù hợp cho phòng tập muốn"],
  [/(<strong>(?:UNIVI|UNI) QUICK ?DRY<\/strong>) nhập khẩu\./g, "$1."],
  [/<strong>Tỷ lệ Spandex cao \(20–25%\):<\/strong> Trong khi áo gym thông thường chỉ có 2–5% Spandex \(co giãn hạn chế\), AG1 mang lại độ co giãn 4 chiều gấp 3–5 lần\./g,
    "<strong>Co giãn 4 chiều:</strong> Vải UNI QUICKDRY (88% Polyester – 12% Elastane) co giãn theo mọi hướng, ít gò bó hơn áo thun thông thường."],
  [/<strong>Khô thần tốc:<\/strong> Áo AG1 khô hoàn toàn chỉ trong <strong>10–15 phút<\/strong> \(so với 60–120 phút của vải cotton\/thun thường\)\./g,
    "<strong>Nhanh khô:</strong> Áo AG1 khô nhanh hơn rõ rệt so với áo cotton/thun thường."],
  [/<strong>Kháng khuẩn &amp; Khử mùi:<\/strong> HLV mặc hướng dẫn học viên suốt cả ngày vẫn giữ được sự khô thoáng, không bị bết dính và không lưu giữ mùi mồ hôi\./g,
    "<strong>Khô thoáng cả ngày:</strong> HLV mặc hướng dẫn học viên suốt cả ngày vẫn giữ được sự khô thoáng, hạn chế bết dính."],
  // AG4
  [/AG4 sử dụng chất liệu cao cấp với <strong>Spandex 20–25%<\/strong> - co giãn gấp 3–5 lần so với áo thông thường\./g,
    "AG4 sử dụng chất liệu thể thao co giãn 4 chiều, thoải mái hơn rõ rệt so với áo thông thường."],
  [/Sản phẩm có khả năng khô thoáng trong <strong>10–15 phút<\/strong>, bền màu qua <strong>200–300 lần giặt<\/strong> và giữ form ổn định từ <strong>2–3 năm<\/strong>\./g,
    "Sản phẩm nhanh khô, giữ màu và giữ form tốt khi giặt và bảo quản đúng hướng dẫn."],
  [/<p>Vải được nhập khẩu trực tiếp từ nước ngoài để đảm bảo tiêu chuẩn chuyên dụng thể thao cao cấp\.<\/p>/g, ""],
  [/AG4 sử dụng tỷ lệ Spandex từ 20-25% mang lại độ siêu đàn hồi vượt trội,/g, "AG4 sử dụng vải thể thao co giãn 4 chiều,"],
  // AG11
  [/Kết quả thực tế: áo AG11 khô cực nhanh trong <strong>10–15 phút<\/strong>\./g, "Kết quả: áo AG11 khô nhanh."],
  // AG19 dài tay
  [/Nguồn vải sản xuất AG19 được Univi đặt nhập khẩu trực tiếp nhằm đáp ứng tiêu chuẩn kỹ thuật khắt khe của trang phục thể thao chuyên nghiệp\./g,
    "Vải sản xuất AG19 được Univi lựa chọn theo tiêu chuẩn kỹ thuật của trang phục thể thao chuyên nghiệp."],
];

// ---------- Nhóm B: bảng so sánh ----------
const FLAG = /20\s*[–-]\s*25\s*%|10\s*[–-]\s*15 phút|200\s*[–-]\s*300 lần|90\s*[–-]\s*100\s*g|UPF|nhập khẩu/i;
const txt = (h) => h.replace(/<[^>]+>/g, "").trim();
function setCell(td, text) {
  const open = td.match(/^<td[^>]*>/)[0];
  const bold = /<strong>/.test(td);
  return `${open}<p>${bold ? `<strong>${text}</strong>` : text}</p></td>`;
}
function fixRow(row) {
  if (!FLAG.test(row)) return row;
  const tds = row.match(/<td[^>]*>[\s\S]*?<\/td>/g);
  if (!tds || tds.length !== 3) return row;
  const label = txt(tds[0]);
  let out;
  if (/UPF|nguồn vải|nguồn gốc/i.test(label)) return "";
  if (/spandex/i.test(label)) out = [setCell(tds[0], "Elastane (Spandex)"), setCell(tds[1], "Thấp, co giãn hạn chế"), setCell(tds[2], "7–14% tùy dòng vải, co giãn 4 chiều")];
  else if (/thời gian khô|tốc độ khô/i.test(label)) out = [tds[0], setCell(tds[1], "Lâu khô"), setCell(tds[2], "Nhanh khô (UNI DRY)")];
  else if (/độ bền màu/i.test(label)) out = [tds[0], setCell(tds[1], "Dễ phai sau nhiều lần giặt"), setCell(tds[2], "Giữ màu tốt khi giặt đúng hướng dẫn")];
  else if (/trọng lượng/i.test(label)) out = [tds[0], setCell(tds[1], "Nặng hơn"), setCell(tds[2], "Nhẹ (150–180 GSM)")];
  else return row;
  let i = 0;
  return row.replace(/<td[^>]*>[\s\S]*?<\/td>/g, () => out[i++]);
}
const fixTables = (s) => s.replace(/<tr>[\s\S]*?<\/tr>/g, fixRow);

// ---------- Nhóm B: cụm lặp lại ----------
const PHRASES = [
  // thấm ngược
  // đầu đoạn/ô/mục → viết hoa
  [/(<(?:p|li|td|h\d)[^>]*>\s*)(?:<strong>)?tuyệt đối(?:<\/strong>)?\s+không thấm ngược/gi, "$1Hạn chế thấm ngược"],
  [/(?:<strong>)?tuyệt đối(?:<\/strong>)?\s+không thấm ngược/gi, "hạn chế thấm ngược"],
  // an toàn tuyệt đối cho da
  [/<strong>An toàn tuyệt đối cho da:<\/strong>/g, "<strong>An toàn cho da:</strong>"],
  [/(an toàn,? lành tính|lành tính,? an toàn|lành tính|an toàn) tuyệt đối/gi, "$1"],
  [/tuyệt đối không gây kích ứng/gi, "hạn chế gây kích ứng"],
  // độc quyền
  [/Công Nghệ Thoát Ẩm UNI DRY Độc Quyền<\/h2>/g, "Công Nghệ Thoát Ẩm UNI DRY</h2>"],
  [/<strong>Công nghệ UNI DRY độc quyền:<\/strong>/g, "<strong>Công nghệ UNI DRY:</strong>"],
  [/(UNI DRY(?:<\/strong>)?) độc quyền từ Đồng Phục Univi/g, "$1 do Đồng Phục Univi phát triển"],
  [/(UNI DRY(?:<\/strong>)?) độc quyền/g, "$1 do Univi phát triển"],
  [/công nghệ thoát ẩm độc quyền (<strong>UNI DRY<\/strong>)/g, "công nghệ thoát ẩm $1 do Univi phát triển"],
  [/công nghệ thoát ẩm độc quyền/g, "công nghệ thoát ẩm UNI DRY"],
  [/công nghệ độc quyền từ Univi/g, "công nghệ do Univi phát triển"],
  [/công nghệ độc quyền/g, "công nghệ do Univi phát triển"],
  [/dòng vải thể thao độc quyền/g, "dòng vải thể thao do Univi phát triển"],
  [/(thiết kế(?: mẫu)?|mã màu|bộ đồng phục) độc quyền/g, "$1 riêng"],
];

// ---------- Nhóm A ----------
const HOURS = [/Thứ 2(\s*[–-]\s*)Chủ nhật/gi, "Thứ 2$1Thứ 7"];
function fixNamesText(s) {
  // chỉ đổi khi có tiền tố Uni/Univi, hoặc dạng VIẾT HOA tách rời
  return s
    .replace(/\b(?:Univi|Uni)[ \t –-]*(Super[ \t -]*Cool|Quick[ \t -]*Dry)\b/gi, (m, n) =>
      m === "UNI SUPERCOOL" || m === "UNI QUICKDRY" ? m : /^super/i.test(n) ? "UNI SUPERCOOL" : "UNI QUICKDRY")
    .replace(/\bSUPER COOL\b/g, "SUPERCOOL")
    .replace(/\bQUICK DRY\b/g, "QUICKDRY");
}
const fixNamesHtml = (h) =>
  h.replace(/(<[^>]*>)|([^<]+)/g, (a, tag, text) =>
    text ? fixNamesText(text) : tag.replace(/(\s(?:alt|title)=")([^"]*)(")/gi, (x, p, v, q) => p + fixNamesText(v) + q));

function fixString(s) {
  let o = s;
  for (const [re, to] of SENTENCES) o = o.replace(re, to);
  o = fixTables(o);
  for (const [re, to] of PHRASES) o = o.replace(re, to);
  o = o.replace(HOURS[0], HOURS[1]);
  o = /<[a-z][^>]*>/i.test(o) ? fixNamesHtml(o) : fixNamesText(o);
  return o;
}
function walk(v) {
  if (typeof v === "string") return fixString(v);
  if (Array.isArray(v)) return v.map(walk);
  if (v && typeof v === "object" && !(v instanceof Date) && !v._bsontype) {
    const o = {};
    for (const [k, x] of Object.entries(v)) o[k] = k === "_id" ? x : walk(x);
    return o;
  }
  return v;
}

const CHECKS = {
  hours: /Thứ 2\s*[–-]\s*Chủ nhật/gi,
  spandex2025: /20\s*[–-]\s*25\s*%/g,
  "10–15 phút": /10\s*[–-]\s*15 phút/gi,
  "200–300 lần": /200\s*[–-]\s*300 lần/gi,
  "gấp 3–5": /gấp 3\s*[–-]\s*5 lần/gi,
  UPF: /UPF/g,
  "kháng khuẩn": /kháng khuẩn/gi,
  "nhập khẩu": /nhập khẩu|nước ngoài/gi,
  "độc quyền": /độc quyền/gi,
  "tđ thấm ngược": /tuyệt đối(?:<\/strong>)?\s+không thấm ngược/gi,
  "hàng trăm phòng tập": /hàng trăm phòng tập/gi,
  "tên vải sai": /\b(?:Univi|Uni)[ \t –-]*(?:Super[ \t -]*Cool|Quick[ \t -]*Dry)\b|SUPER COOL|QUICK DRY/g,
};
const count = (s) => {
  const r = {};
  for (const [k, re] of Object.entries(CHECKS)) {
    const m = (s.match(re) || []).filter((x) => x !== "UNI SUPERCOOL" && x !== "UNI QUICKDRY");
    if (m.length) r[k] = m.length;
  }
  return r;
};

(async () => {
  await mongoose.connect(uri);
  const col = mongoose.connection.db.collection("products");
  const docs = await col.find({}).toArray();
  let changed = 0;
  const before = {}, after = {};
  const add = (t, c) => Object.entries(c).forEach(([k, v]) => (t[k] = (t[k] || 0) + v));
  for (const d of docs) {
    const set = {};
    for (const f of FIELDS) {
      if (d[f] == null) continue;
      const nv = walk(d[f]);
      if (JSON.stringify(nv) !== JSON.stringify(d[f])) set[f] = nv;
    }
    add(before, count(JSON.stringify(FIELDS.map((f) => d[f]))));
    add(after, count(JSON.stringify(FIELDS.map((f) => (f in set ? set[f] : d[f])))));
    if (!Object.keys(set).length) continue;
    changed++;
    if (APPLY) await col.updateOne({ _id: d._id }, { $set: { ...set, updatedAt: new Date() } });
  }
  console.log(`${APPLY ? "APPLIED" : "DRY-RUN"}: ${changed}/${docs.length} sản phẩm thay đổi`);
  console.log("Trước:", before);
  console.log("Sau  :", after);
  await mongoose.disconnect();
})().catch((e) => { console.error(e.message); process.exit(1); });
