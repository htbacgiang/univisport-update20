// Migrate trường boolean `allowIndex` cho collection `products`:
// - Sản phẩm thể thao đang được index (có nội dung chi tiết >= 250 chữ) → `allowIndex: true` để không bị rớt index.
// - Các sản phẩm còn lại chưa có trường `allowIndex` (sp doanh nghiệp, sp chưa đủ nội dung) → `allowIndex: false`.
//
// Chạy thử (dry-run):
//   node scripts/migrate-product-allow-index.cjs
// Áp dụng vào DB:
//   node scripts/migrate-product-allow-index.cjs --apply

const db = require("./lib/db.cjs");

const APPLY = process.argv.includes("--apply");
const MIN_WORDS = 250;

const SPORT_CATEGORIES = new Set([
  "dong-phuc-gym",
  "dong-phuc-yoga",
  "dong-phuc-pilates",
  "dong-phuc-pickleball",
  "dong-phuc-chay-bo",
  "dong-phuc-mma",
  "dong-phuc-golf-tennis",
  "dong-phuc-ao-gio",
  "dong-phuc-ao-polo",
  "dong-phuc-ao-thun",
]);

function countWords(html) {
  if (!html || typeof html !== "string") return 0;
  const text = html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, " ")
    .trim();
  return text ? text.split(" ").filter(Boolean).length : 0;
}

(async () => {
  const conn = await db.connect();
  const col = conn.collection("products");
  const docs = await col
    .find({}, { projection: { _id: 1, slug: 1, maSanPham: 1, category: 1, content: 1, allowIndex: 1 } })
    .toArray();

  const toTrueIds = [];
  const toFalseIds = [];
  const summaryByCategory = {};

  for (const doc of docs) {
    const cat = doc.category || "(empty)";
    if (!summaryByCategory[cat]) {
      summaryByCategory[cat] = { total: 0, setTrue: 0, setFalse: 0, alreadyTrue: 0, alreadyFalse: 0 };
    }
    summaryByCategory[cat].total++;

    const words = countWords(doc.content);
    const isSport = SPORT_CATEGORIES.has(doc.category);
    const shouldAllowIndex = isSport && words >= MIN_WORDS;

    if (shouldAllowIndex) {
      if (doc.allowIndex === true) {
        summaryByCategory[cat].alreadyTrue++;
      } else {
        toTrueIds.push(doc._id);
        summaryByCategory[cat].setTrue++;
      }
    } else if (typeof doc.allowIndex !== "boolean") {
      toFalseIds.push(doc._id);
      summaryByCategory[cat].setFalse++;
    } else if (doc.allowIndex === true) {
      summaryByCategory[cat].alreadyTrue++;
    } else {
      summaryByCategory[cat].alreadyFalse++;
    }
  }

  if (APPLY) {
    if (toTrueIds.length > 0) {
      await col.updateMany({ _id: { $in: toTrueIds } }, { $set: { allowIndex: true } });
    }
    if (toFalseIds.length > 0) {
      await col.updateMany({ _id: { $in: toFalseIds } }, { $set: { allowIndex: false } });
    }
  }

  console.log(`${APPLY ? "APPLIED" : "DRY-RUN"} | Tổng sản phẩm: ${docs.length}`);
  console.log(`- Set allowIndex = true  (thể thao đang index, >= ${MIN_WORDS} chữ): ${toTrueIds.length}`);
  console.log(`- Set allowIndex = false (còn lại chưa có trường allowIndex): ${toFalseIds.length}`);
  console.log("Chi tiết theo danh mục:");
  for (const [cat, st] of Object.entries(summaryByCategory).sort()) {
    console.log(
      `  ${cat}: total=${st.total}, setTrue=${st.setTrue}, setFalse=${st.setFalse}, alreadyTrue=${st.alreadyTrue}, alreadyFalse=${st.alreadyFalse}`
    );
  }

  await db.disconnect();
})().catch((err) => {
  console.error("Migration error:", err);
  process.exit(1);
});
