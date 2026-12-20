#!/usr/bin/env node
// 08/12/2026: Univi chưa từng có xưởng ở Đan Phượng — xưởng chính ở Chương Mỹ, Hà Nội
// (docs/knowledge/27-can-xac-minh.md #6). Thay "Đan Phượng" / "xã Thọ An, huyện Đan Phượng" trong bài viết
// (content, faqs[].answer, meta, title) — chủ yếu là alt ảnh.
//
//   node --env-file=.env scripts/fix-dan-phuong-2026-12-08.cjs           # xem trước
//   node --env-file=.env scripts/fix-dan-phuong-2026-12-08.cjs --apply   # ghi (sao lưu vào reports/content-fixes/)

const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");

const RULES = [
  [/[Xx]ã Thọ An,\s*[Hh]uyện Đan Phượng/g, "Chương Mỹ"],
  [/Đan Phượng/g, "Chương Mỹ"],
];
const fix = (s) => RULES.reduce((acc, [re, to]) => acc.replace(re, to), s);
const FIELDS = ["content", "meta", "title"];

(async () => {
  const apply = process.argv.includes("--apply");
  if (!process.env.MONGODB_URI) throw new Error("Thiếu MONGODB_URI (chạy với --env-file=.env)");
  await mongoose.connect(process.env.MONGODB_URI);
  const posts = mongoose.connection.db.collection("posts");
  const docs = await posts
    .find({ $or: [...FIELDS.map((f) => ({ [f]: /Đan Phượng/ })), { "faqs.answer": /Đan Phượng/ }] })
    .toArray();

  const backup = [];
  let written = 0;
  for (const d of docs) {
    const set = {};
    for (const f of FIELDS) if (typeof d[f] === "string" && /Đan Phượng/.test(d[f])) set[f] = fix(d[f]);
    if ((d.faqs || []).some((q) => /Đan Phượng/.test(q.answer || "")))
      set.faqs = d.faqs.map((q) => ({ ...q, answer: fix(q.answer || "") }));
    const n = JSON.stringify(Object.keys(set).map((k) => d[k])).split("Đan Phượng").length - 1;
    console.log(`${d.slug}${d.isDraft ? " (nháp)" : ""}: ${n} chỗ trong ${Object.keys(set).join(", ")}`);
    if (!apply) continue;
    backup.push({ _id: d._id, slug: d.slug, ...Object.fromEntries(Object.keys(set).map((k) => [k, d[k]])) });
    const guard = { _id: d._id, ...Object.fromEntries(Object.keys(set).map((k) => [k, d[k]])) };
    const res = await posts.updateOne(guard, { $set: { ...set, updatedAt: new Date() } });
    if (res.modifiedCount === 1) written++;
    else console.log(`  ! ${d.slug} vừa bị sửa ở nơi khác — bỏ qua, chạy lại sau.`);
  }

  if (apply && backup.length) {
    const dir = path.join(__dirname, "..", "reports", "content-fixes");
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `backup-dan-phuong-${Date.now()}.json`);
    fs.writeFileSync(file, JSON.stringify(backup, null, 1));
    console.log(`\nĐã ghi ${written}/${docs.length} bài. Sao lưu: ${path.relative(process.cwd(), file)}`);
  } else console.log(`\n${docs.length} bài cần sửa.${apply ? "" : " Xem trước — thêm --apply để ghi."}`);
  await mongoose.disconnect();
})().catch(async (e) => {
  console.error("Lỗi:", e.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
