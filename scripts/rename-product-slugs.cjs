#!/usr/bin/env node
// Đổi slug sản phẩm trong DB theo PRODUCT_SLUG_FIXES (lib/slugFixes.js) — bước 3 của quy trình đổi slug
// (docs/knowledge/22-quy-tac-seo.md mục 5). Kèm sửa tên SP theo NAME_FIXES.
//
//   node scripts/rename-product-slugs.cjs           # DRY-RUN (mặc định): chỉ đọc DB, in việc sẽ làm
//   node scripts/rename-product-slugs.cjs --apply   # ghi DB (tự backup các SP bị đổi ra backups/<thời-gian>/)
//
// An toàn:
//  - --apply CHỈ chạy khi site live đã có 301 slug cũ → slug mới (tức code đã deploy). Nếu đổi DB trước khi
//    deploy, URL cũ đang index sẽ 404. Bỏ qua kiểm tra (không khuyến nghị): --skip-live-check.
//  - Từ chối nếu slug mới đã có SP khác dùng.
//  - Ghi có điều kiện (slug trong DB phải còn là slug cũ), đọc lại sau khi ghi.
const fs = require("fs");
const path = require("path");
const { EJSON } = require("bson");
const { connect, disconnect, timestamp } = require("./lib/db.cjs");
const { PRODUCT_SLUG_FIXES } = require("../lib/slugFixes.js");

const SITE = "https://dongphucunivi.com";
const APPLY = process.argv.includes("--apply");
const SKIP_LIVE = process.argv.includes("--skip-live-check");

// Sửa tên SP đi kèm (theo maSanPham): [chuỗi cũ, chuỗi mới] trong trường name.
const NAME_FIXES = {
  APL29: ["AG29", "APL29"],
};

async function liveRedirectOk(oldSlug, newSlug) {
  const res = await fetch(`${SITE}/san-pham/${oldSlug}`, { method: "HEAD", redirect: "manual" });
  const loc = res.headers.get("location") || "";
  return res.status === 301 && loc.replace(SITE, "") === `/san-pham/${newSlug}`;
}

async function main() {
  const db = await connect();
  const products = db.collection("products");
  const plan = [];

  for (const [oldSlug, newSlug] of Object.entries(PRODUCT_SLUG_FIXES)) {
    const doc = await products.findOne({ slug: oldSlug });
    if (!doc) {
      console.log(`- ${oldSlug}: không còn trong DB (đã đổi trước đó) → bỏ qua`);
      continue;
    }
    const taken = await products.findOne(
      { slug: newSlug, _id: { $ne: doc._id } },
      { collation: { locale: "en", strength: 2 } }
    );
    if (taken) throw new Error(`Slug mới ${newSlug} đã có SP khác dùng (_id ${taken._id}) — dừng.`);

    const set = { slug: newSlug };
    const nf = NAME_FIXES[doc.maSanPham];
    if (nf && typeof doc.name === "string" && doc.name.includes(nf[0]) && !doc.name.includes(nf[1])) {
      set.name = doc.name.replace(nf[0], nf[1]);
    }
    plan.push({ doc, oldSlug, newSlug, set });
    console.log(
      `• ${doc.maSanPham}: slug ${oldSlug} → ${newSlug}` +
        (set.name ? ` | tên "${doc.name}" → "${set.name}"` : "")
    );
  }

  if (!plan.length) return console.log("Không có gì để đổi.");
  if (!APPLY) return console.log(`\nDRY-RUN: ${plan.length} SP. Chạy lại với --apply SAU KHI đã deploy để ghi DB.`);

  if (!SKIP_LIVE) {
    for (const p of plan) {
      if (!(await liveRedirectOk(p.oldSlug, p.newSlug))) {
        throw new Error(
          `Site live chưa 301 /san-pham/${p.oldSlug} → /san-pham/${p.newSlug}. Deploy code trước (lib/slugFixes.js), rồi chạy lại.`
        );
      }
    }
    console.log("✓ Site live đã có 301 cho mọi slug cũ.");
  }

  const dir = path.resolve(__dirname, "..", "backups", `${timestamp()}_rename-product-slugs`);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "products-before.json");
  fs.writeFileSync(file, EJSON.stringify(plan.map((p) => p.doc), null, 2, { relaxed: false }));
  console.log(`✓ Backup ${plan.length} SP: ${path.relative(process.cwd(), file)}`);

  for (const p of plan) {
    const r = await products.updateOne(
      { _id: p.doc._id, slug: p.oldSlug },
      { $set: { ...p.set, updatedAt: new Date() } }
    );
    const after = await products.findOne({ _id: p.doc._id }, { projection: { slug: 1, name: 1 } });
    const ok = r.modifiedCount === 1 && after.slug === p.newSlug && (!p.set.name || after.name === p.set.name);
    console.log(`${ok ? "✓" : "✗"} ${p.doc.maSanPham}: slug=${after.slug} | name=${after.name}`);
    if (!ok) throw new Error("Đọc lại không khớp — kiểm tra thủ công, backup ở trên.");
  }
  console.log("\nXong. Kiểm tra: /san-pham/<slug-mới> trả 200; trang Pilates không còn link slug cũ (chờ cache ~5 phút).");
}

main()
  .catch((e) => {
    console.error("✗", e.message);
    process.exitCode = 1;
  })
  .finally(disconnect);
