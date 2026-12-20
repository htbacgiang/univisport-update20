#!/usr/bin/env node
// Sau crawl bước 11 (11/12/2026):
//  1. H1 thừa trong nội dung: trang sản phẩm / feedback đã có H1 (tên sản phẩm, tiêu đề dự án) nên mọi <h1> trong
//     products.content và feedbacks.overview đổi thành <h2> (giữ nguyên chữ và thuộc tính). Hiện có 12 sản phẩm
//     (kể cả dong-phuc-cong-nhan-lilama) + feedback Funfit (Funfit cũng nằm trong meta-buoc9; chạy script nào trước
//     cũng được, script sau sẽ thấy không còn H1 và bỏ qua).
//  2. "Kichfit" → "Kickfit" ở title, customer, description, metaDescription, overview của feedback Kickfit Sport
//     (giữ slug feedback-dong-phuc-kickfit-sport).
//
//   node scripts/fix-h1-kickfit-2026-12-11.cjs            # xem trước
//   node scripts/fix-h1-kickfit-2026-12-11.cjs --apply    # sao lưu rồi ghi (chỉ khi bản ghi chưa bị sửa từ lúc đọc)

const fs = require("fs");
const path = require("path");
const { connect, disconnect, timestamp } = require("./lib/db.cjs");

const H1_RE = /<(\/?)h1\b/gi;
const demote = (html) => String(html).replace(H1_RE, "<$1h2");
const textOf = (h) => String(h || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const KICKFIT_SLUG = "feedback-dong-phuc-kickfit-sport";
const KICKFIT_FIELDS = ["title", "customer", "description", "metaDescription", "overview"];
const fixKickfit = (s) => String(s).replace(/Kichfit/g, "Kickfit").replace(/KICHFIT/g, "KICKFIT").replace(/kichfit/g, "kickfit");

(async () => {
  const apply = process.argv.includes("--apply");
  const db = await connect();
  const plan = []; // { coll, doc, set }

  console.log("══ H1 → H2 ══");
  for (const [coll, field] of [["products", "content"], ["feedbacks", "overview"]]) {
    const docs = await db.collection(coll).find({ [field]: { $regex: "<h1\\b", $options: "i" } }, { projection: { slug: 1, [field]: 1 } }).toArray();
    for (const d of docs) {
      const h1s = String(d[field]).match(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi) || [];
      console.log(`+ ${coll}/${d.slug}: ${h1s.length} H1 → H2: ${h1s.map((h) => `"${textOf(h).slice(0, 70)}"`).join(", ")}`);
      plan.push({ coll, doc: d, set: { [field]: demote(d[field]) } });
    }
  }

  console.log("\n══ Kichfit → Kickfit ══");
  const kf = await db.collection("feedbacks").findOne({ slug: KICKFIT_SLUG });
  if (!kf) throw new Error(`Không thấy ${KICKFIT_SLUG}`);
  const existing = plan.find((p) => p.coll === "feedbacks" && String(p.doc._id) === String(kf._id));
  if (existing) existing.doc = kf; // giữ bản đầy đủ để sao lưu và đặt điều kiện ghi
  const set = existing ? existing.set : {};
  for (const f of KICKFIT_FIELDS) {
    const cur = f in set ? set[f] : kf[f];
    if (typeof cur !== "string" || !/kichfit/i.test(cur)) continue;
    set[f] = fixKickfit(cur);
    console.log(`+ ${f}: ${(cur.match(/kichfit/gi) || []).length} chỗ${f === "overview" ? "" : `: "${textOf(cur).slice(0, 60)}" → "${textOf(set[f]).slice(0, 60)}"`}`);
  }
  if (!existing && Object.keys(set).length) plan.push({ coll: "feedbacks", doc: kf, set });
  if (!Object.keys(set).length) console.log("= không còn chữ Kichfit.");

  if (!apply) {
    console.log(`\nXem trước: ${plan.length} bản ghi sẽ được ghi. Thêm --apply để ghi.`);
    return disconnect();
  }
  if (!plan.length) { console.log("Không có gì để ghi."); return disconnect(); }

  const dir = path.join(__dirname, "..", "backups", "fix-h1-kickfit-2026-12-11");
  fs.mkdirSync(dir, { recursive: true });
  const backup = path.join(dir, `before-${timestamp()}.json`);
  fs.writeFileSync(backup, JSON.stringify(plan.map(({ coll, doc, set }) => ({ coll, _id: doc._id, slug: doc.slug, before: Object.fromEntries(Object.keys(set).map((k) => [k, doc[k]])) })), null, 1));
  console.log(`\nSao lưu: ${path.relative(process.cwd(), backup)}`);

  for (const { coll, doc, set } of plan) {
    // Điều kiện: các trường sắp ghi còn y như lúc đọc.
    const filter = { _id: doc._id, ...Object.fromEntries(Object.keys(set).map((k) => [k, doc[k]])) };
    const res = await db.collection(coll).updateOne(filter, { $set: { ...set, updatedAt: new Date() } });
    if (res.modifiedCount !== 1) throw new Error(`${coll}/${doc.slug} vừa bị sửa ở nơi khác — dừng. Chạy lại.`);
    console.log(`Đã ghi ${coll}/${doc.slug}`);
  }
  await disconnect();
})().catch(async (e) => {
  console.error("Lỗi:", e.message);
  await disconnect().catch(() => {});
  process.exit(1);
});
