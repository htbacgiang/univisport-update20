#!/usr/bin/env node
// Phần DB của đợt tối ưu modifier trang /dong-phuc-pilates (07/12/2026):
//  1. Đổi tên 2 sản phẩm thành "Set đồng phục Pilates …" (tên hiện thành H3 trên lưới sản phẩm).
//  2. Bỏ "10/2026" khỏi title bài báo giá; bỏ "Đồng Phục Pilates" khỏi title bài "Cách chọn" (trùng từ khóa trang danh mục).
//  3. Mỗi bài Pilates giữ đúng MỘT link về /dong-phuc-pilates, anchor khác nhau giữa các bài.
//
//   node scripts/pilates-modifier-db-2026-12-07.cjs           # DRY-RUN (mặc định): chỉ đọc DB, in việc sẽ làm
//   node scripts/pilates-modifier-db-2026-12-07.cjs --apply   # ghi DB (backup tài liệu bị đổi ra backups/<thời-gian>/)
//
// An toàn: mỗi thay thế phải khớp đúng 1 lần (không thì dừng, không ghi gì); ghi có điều kiện (trường trong DB
// phải còn đúng giá trị đã đọc); slug không đổi nên không cần 301.
const fs = require("fs");
const path = require("path");
const { EJSON } = require("bson");
const { connect, disconnect, timestamp } = require("./lib/db.cjs");

const APPLY = process.argv.includes("--apply");

// Thẻ <a> trỏ về trang danh mục (href tuyệt đối, thuộc tính bất kỳ). Nhóm 1 = thẻ mở.
const A = '(<a\\b[^>]*href="https://dongphucunivi\\.com/dong-phuc-pilates"[^>]*>)';
const NEW_A = '<a target="" rel="noopener noreferrer" href="https://dongphucunivi.com/dong-phuc-pilates">';

const PRODUCT_NAMES = {
  "dong-phuc-pilates-bdcv": ["Đồng Phục Pilates BDCV", "Set đồng phục Pilates BDCV"],
  "dong-phuc-pilates-act1": ["Đồng phục Pilates ACT1", "Set đồng phục Pilates ACT1"],
};

// slug → { title?: [cũ, mới], content: [[regex, thay thế, mô tả]] }
const POSTS = {
  "dong-phuc-pilates-cach-chon-dung-cho-studio": {
    title: ["Đồng Phục Pilates: Cách Chọn Đúng Cho Studio", "Cách chọn trang phục Pilates cho studio: form, vải và vai trò"],
    content: [
      [new RegExp(`${A}đồng phục Yoga Pilates</a>( hiệu quả phải bắt đầu)`), "đồng phục Yoga Pilates$2", "bỏ link thứ nhất (giữ chữ)"],
      [
        new RegExp(`Bạn có thể xem lại hệ ${A}đồng phục Yoga Pilates</a> trước khi chốt`),
        "Bạn có thể xem các mẫu $1đồng phục Pilates theo yêu cầu</a> trước khi chốt",
        'anchor → "đồng phục Pilates theo yêu cầu"',
      ],
    ],
  },
  "dong-phuc-hlv-pilates-giai-phap-thiet-ke-rieng-and-chat-lieu-cao-cap-cho-studio": {
    content: [
      [
        new RegExp(`giải pháp${A} <strong>Custom Pilates Trainer Uniform System</strong> </a>- `),
        "giải pháp <strong>Custom Pilates Trainer Uniform System</strong> - ",
        "bỏ link thứ nhất (giữ chữ)",
      ],
      [
        new RegExp(`tham khảo thêm ${A}đồng phục Pilates của UNIVI</a> để`),
        "tham khảo thêm $1đồng phục Pilates cho studio</a> của UNIVI để",
        'anchor → "đồng phục Pilates cho studio"',
      ],
    ],
  },
  "bao-gia-dong-phuc-pilates-10-2026-cho-studio": {
    title: ["Báo giá đồng phục Pilates 10/2026 cho studio", "Báo giá đồng phục Pilates cho studio"],
    content: [
      [
        new RegExp(`Xem toàn bộ mẫu tại ${A}đồng phục Yoga – Pilates</a>\\.`),
        "Xem toàn bộ mẫu và nhận báo giá từ $1xưởng may đồng phục Pilates</a> Univi.",
        'anchor → "xưởng may đồng phục Pilates"',
      ],
    ],
  },
  "ao-tap-pilates-cach-chon-form-vai-va-mau-phu-hop": {
    content: [
      [
        /<p>Univi làm việc với studio, đội HLV, nhóm và lớp học, theo đơn đặt theo nhóm\./,
        `<p>Univi nhận ${NEW_A}may đồng phục Pilates</a> cho studio, đội HLV, nhóm và lớp học, theo đơn đặt theo nhóm.`,
        'thêm link, anchor "may đồng phục Pilates"',
      ],
    ],
  },
  "ao-tap-pilates-theo-nhan-dien-thuong-hieu-cho-studio": {
    content: [
      [
        new RegExp(`dù đang nằm chung nhóm ${A}đồng phục Yoga Pilates</a>\\.</p>`),
        "dù đang nằm chung nhóm đồ tập Yoga – Pilates. Xem cách Univi làm $1đồng phục Pilates in logo</a> cho studio.</p>",
        'anchor → "đồng phục Pilates in logo"',
      ],
    ],
  },
};

const countLinks = (html) => (html.match(new RegExp(A, "g")) || []).length;

async function main() {
  const db = await connect();
  const products = db.collection("products");
  const posts = db.collection("posts");
  const plan = [];

  for (const [slug, [oldName, newName]] of Object.entries(PRODUCT_NAMES)) {
    const doc = await products.findOne({ slug });
    if (!doc) throw new Error(`Không thấy SP ${slug}`);
    if (doc.name === newName) { console.log(`- SP ${slug}: đã đổi tên trước đó → bỏ qua`); continue; }
    if (doc.name !== oldName) throw new Error(`SP ${slug}: tên hiện tại "${doc.name}" khác dự kiến "${oldName}" — dừng.`);
    plan.push({ col: products, doc, filter: { _id: doc._id, name: oldName }, set: { name: newName } });
    console.log(`• SP ${slug}: "${oldName}" → "${newName}"`);
  }

  for (const [slug, spec] of Object.entries(POSTS)) {
    const doc = await posts.findOne({ slug });
    if (!doc) throw new Error(`Không thấy bài ${slug}`);
    const set = {};
    const filter = { _id: doc._id };
    if (spec.title) {
      const [oldT, newT] = spec.title;
      if (doc.title === newT) console.log(`- ${slug}: title đã đổi trước đó`);
      else if (doc.title !== oldT) throw new Error(`${slug}: title hiện tại "${doc.title}" khác dự kiến — dừng.`);
      else { set.title = newT; filter.title = oldT; }
    }
    let html = doc.content || "";
    const notes = [];
    for (const [re, repl, note] of spec.content) {
      const n = (html.match(new RegExp(re.source, "g")) || []).length;
      if (n !== 1) throw new Error(`${slug}: mẫu "${note}" khớp ${n} lần (cần 1) — có thể đã chạy rồi hoặc nội dung đã đổi. Dừng.`);
      html = html.replace(re, repl);
      notes.push(note);
    }
    const links = countLinks(html);
    if (links !== 1) throw new Error(`${slug}: sau khi sửa còn ${links} link về /dong-phuc-pilates (cần 1) — dừng.`);
    set.content = html;
    filter.content = doc.content;
    plan.push({ col: posts, doc, filter, set });
    console.log(`• Bài ${slug}`);
    if (set.title) console.log(`    title: "${doc.title}" → "${set.title}"`);
    notes.forEach((n) => console.log(`    content: ${n}`));
  }

  if (!plan.length) return console.log("Không có gì để đổi.");
  if (!APPLY) return console.log(`\nDRY-RUN: ${plan.length} tài liệu. Chạy lại với --apply để ghi DB.`);

  const dir = path.resolve(__dirname, "..", "backups", `${timestamp()}_pilates-modifier-db`);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "docs-before.json");
  fs.writeFileSync(file, EJSON.stringify(plan.map((p) => ({ collection: p.col.collectionName, doc: p.doc })), null, 2, { relaxed: false }));
  console.log(`✓ Backup: ${path.relative(process.cwd(), file)}`);

  for (const p of plan) {
    const r = await p.col.updateOne(p.filter, { $set: { ...p.set, updatedAt: new Date() } });
    if (r.modifiedCount !== 1) throw new Error(`Ghi thất bại cho ${p.doc.slug} (tài liệu đã đổi giữa chừng?).`);
    const after = await p.col.findOne({ _id: p.doc._id });
    for (const [k, v] of Object.entries(p.set)) if (after[k] !== v) throw new Error(`Đọc lại ${p.doc.slug}.${k} không khớp.`);
    console.log(`✓ Đã ghi ${p.doc.slug}`);
  }
}

main()
  .catch((e) => { console.error("✗", e.message); process.exitCode = 1; })
  .finally(disconnect);
