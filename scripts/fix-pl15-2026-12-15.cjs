#!/usr/bin/env node
// Sửa trang /san-pham/dong-phuc-pilates-pl15 theo tài liệu "Dựng lại trang sản phẩm AGPL15" (15/12/2026).
// Anh Trường chọn: giữ trang là Pilates, chỉ sửa lỗi; màu chuẩn lấy theo 4 màu trong ô chọn màu.
//  1. maSanPham "AGPL15" → "PL15" (nội dung trang vốn ghi "Mã sản phẩm: PL15"; để trống mã AGPL15 cho trang gym).
//     Schema productGroupID/SKU sinh từ maSanPham nên sẽ thành PL15, PL15-DEN…
//  2. Nội dung ghi "3 màu tiêu chuẩn gồm hồng, đỏ và đen" lệch với ô chọn màu và schema
//     (Đen, Đỏ thẫm, Xanh da trời, Tím nhạt) → sửa 2 chỗ trong content cho khớp 4 màu.
//
//   node scripts/fix-pl15-2026-12-15.cjs            # xem trước
//   node scripts/fix-pl15-2026-12-15.cjs --apply    # sao lưu rồi ghi (chỉ khi bản ghi chưa bị sửa từ lúc đọc)

const fs = require("fs");
const path = require("path");
const { connect, disconnect, timestamp } = require("./lib/db.cjs");

const SLUG = "dong-phuc-pilates-pl15";
const OLD_CODE = "AGPL15";
const NEW_CODE = "PL15";
const CONTENT_REPLACEMENTS = [
  ["PL15 sở hữu 3 màu tiêu chuẩn gồm hồng, đỏ và đen.", "PL15 có 4 màu tiêu chuẩn gồm đen, đỏ thẫm, xanh da trời và tím nhạt."],
  ["Hồng, đỏ, đen; nhận làm theo màu thương hiệu", "Đen, đỏ thẫm, xanh da trời, tím nhạt; nhận làm theo màu thương hiệu"],
];

(async () => {
  const apply = process.argv.includes("--apply");
  const db = await connect();
  const products = db.collection("products");

  const doc = await products.findOne({ slug: SLUG });
  if (!doc) throw new Error(`Không thấy sản phẩm ${SLUG}`);
  const set = {};

  if (doc.maSanPham === OLD_CODE) {
    const clash = await products.findOne({ maSanPham: NEW_CODE, _id: { $ne: doc._id } }, { projection: { slug: 1 } });
    if (clash) throw new Error(`Mã ${NEW_CODE} đã thuộc về ${clash.slug} — dừng.`);
    set.maSanPham = NEW_CODE;
    console.log(`+ maSanPham: ${OLD_CODE} → ${NEW_CODE}`);
  } else {
    console.log(`= maSanPham đang là "${doc.maSanPham}", bỏ qua.`);
  }

  let content = String(doc.content || "");
  for (const [from, to] of CONTENT_REPLACEMENTS) {
    const n = content.split(from).length - 1;
    if (n === 1) {
      content = content.replace(from, to);
      console.log(`+ content: "${from}"\n         → "${to}"`);
    } else if (content.includes(to)) {
      console.log(`= content đã có: "${to}"`);
    } else {
      throw new Error(`Chuỗi "${from}" xuất hiện ${n} lần (cần đúng 1) — dừng.`);
    }
  }
  if (content !== doc.content) set.content = content;

  if (!Object.keys(set).length) { console.log("Không có gì để ghi."); return disconnect(); }
  if (!apply) {
    console.log(`\nXem trước: sẽ ghi ${Object.keys(set).join(", ")} cho ${SLUG}. Thêm --apply để ghi.`);
    return disconnect();
  }

  const dir = path.join(__dirname, "..", "backups", "fix-pl15-2026-12-15");
  fs.mkdirSync(dir, { recursive: true });
  const backup = path.join(dir, `before-${timestamp()}.json`);
  fs.writeFileSync(backup, JSON.stringify({ coll: "products", _id: doc._id, slug: doc.slug, before: Object.fromEntries(Object.keys(set).map((k) => [k, doc[k]])) }, null, 1));
  console.log(`\nSao lưu: ${path.relative(process.cwd(), backup)}`);

  const filter = { _id: doc._id, ...Object.fromEntries(Object.keys(set).map((k) => [k, doc[k]])) };
  const res = await products.updateOne(filter, { $set: { ...set, updatedAt: new Date() } });
  if (res.modifiedCount !== 1) throw new Error(`${SLUG} vừa bị sửa ở nơi khác — dừng. Chạy lại.`);
  console.log(`Đã ghi products/${SLUG}`);
  await disconnect();
})().catch(async (e) => {
  console.error("Lỗi:", e.message);
  await disconnect().catch(() => {});
  process.exit(1);
});
