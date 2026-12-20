#!/usr/bin/env node
// Bước 10 (10/12/2026) — chèn câu có link nội bộ (nội dung soạn tay: buoc-10-cau-chen-link.md) và 2 sửa link tay.
//
//   node scripts/internal-links-insert-2026-12-10.cjs            # xem trước (mặc định, = --dry-run): in đoạn trước/sau chỗ chèn
//   node scripts/internal-links-insert-2026-12-10.cjs --apply    # sao lưu rồi ghi
//
// - Mỗi câu là một <p> riêng, chèn TRƯỚC khối có chữ bắt đầu bằng `before` (khối phải là duy nhất trong bài).
// - Bỏ qua (ghi vào báo cáo) nếu: bài đã có link tới URL đích chính; hoặc một đoạn trong 3 khối quanh chỗ chèn
//   chứa ≥ 70% số từ của câu chèn; hoặc không tìm thấy vị trí.
// - Khi --apply: mọi URL đích phải trả 200 trên dongphucunivi.com; sao lưu content cũ vào
//   backups/internal-links-2026-12-10/; chỉ ghi khi content còn y như lúc đọc. Chạy lại không chèn trùng.
// - Không sửa câu nào khác trong bài.

const fs = require("fs");
const path = require("path");
const https = require("https");
const { connect, disconnect, timestamp } = require("./lib/db.cjs");

const APPLY = process.argv.includes("--apply");
const ROOT = path.join(__dirname, "..");
const SITE = "https://dongphucunivi.com";
const a = (href, text) => `<a target="" rel="noopener noreferrer" href="${SITE}${href}">${text}</a>`;

// slug bài | URL đích chính (để kiểm tra bài đã có link chưa) | câu (HTML) | chèn trước khối bắt đầu bằng
const INSERTS = [
  // ── /dong-phuc-gym (không dùng chữ "PT" trong anchor) ──
  ["dia-chi-dat-may-ao-pt-gym-tai-ha-noi-chat-luong", "/dong-phuc-gym",
    `Ngoài áo PT, phòng tập có thể xem thêm các mẫu ${a("/dong-phuc-gym", "đồng phục gym")} cho lễ tân, quản lý và nhân viên để cả đội dùng chung một bộ nhận diện.`,
    "4.Tại Sao Chọn Đồng Phục Univi May Áo PT Gym?"],
  ["dong-phuc-phong-tap-theo-yeu-cau-7-buoc-trien-khai-dung", "/dong-phuc-gym",
    `Trước khi bắt đầu, nên xem qua các ${a("/dong-phuc-gym", "mẫu đồng phục gym cho phòng tập")} để hình dung form áo, cách phối màu và vị trí in logo.`,
    "6.1 Từ Brief Vận Hành Đến Mẫu Duyệt"],
  ["bao-gia-may-dong-phuc-phong-tap-8-yeu-to-can-biet", "/dong-phuc-gym",
    `Để có báo giá sát hơn, nên chọn trước mẫu áo và chất liệu từ danh mục ${a("/dong-phuc-gym", "đồng phục phòng gym")}, rồi gửi kèm số lượng dự kiến.`,
    "Một bộ đồng phục phòng tập theo yêu cầu đúng chuẩn"],
  ["feedback-the-one-kickfit-ao-gym-pt-thoang-nhe-univi", "/dong-phuc-gym",
    `Phòng tập muốn làm mẫu tương tự có thể xem thêm những kiểu ${a("/dong-phuc-gym", "đồng phục gym")} khác Univi đang may cho HLV và nhân viên.`,
    "Khi làm đúng từ đầu, đồng phục không chỉ"],
  ["feedback-dong-phuc-a100-gym-dabaco-tu-son", "/dong-phuc-gym",
    `Ngoài hai mẫu AG1 và AG29, Univi còn nhiều ${a("/dong-phuc-gym", "mẫu áo đồng phục gym")} khác cho HLV, lễ tân và hội viên.`,
    "Liên hệ Đồng Phục Univi để trao đổi về mẫu áo"],
  ["mau-ao-gym-theo-concept-phong-tap-chon-the-nao-cho-dung", "/dong-phuc-gym",
    `Sau khi chốt concept, có thể đối chiếu với các ${a("/dong-phuc-gym", "mẫu đồng phục gym")} có sẵn để chọn kiểu cổ, chất vải và cách phối màu gần nhất.`,
    "Chọn mẫu áo gym theo concept phòng tập bắt đầu từ người mặc"],

  // ── /dong-phuc-yoga ──
  ["dong-phuc-yoga-cao-cap-vai-super-cool-mem-min-or-univi", "/dong-phuc-yoga",
    `Ngoài dòng vải Super Cool, Univi còn may ${a("/dong-phuc-yoga", "đồng phục yoga")} theo yêu cầu với nhiều kiểu bra, croptop và legging cho studio.`,
    "6. Lựa Chọn Đúng Đồng Phục - Đầu Tư Đúng Chỗ"],
  ["8-xu-huong-quan-ao-tap-yoga-duoc-yeu-thich-nam-2026", "/dong-phuc-yoga",
    `Các xu hướng trên đều có thể áp dụng khi may ${a("/dong-phuc-yoga", "đồng phục yoga cho studio")}, từ gam màu đến kiểu legging cạp cao.`,
    "5. Đồng Phục Univi - Giải Pháp Yoga Wear Theo Nhận Diện Studio"],

  // ── /dong-phuc-pilates ──
  ["ao-tap-pilates-cach-chon-form-vai-va-mau-phu-hop", "/dong-phuc-pilates",
    `Khi đã chọn được form, vải và màu, studio có thể xem các mẫu ${a("/dong-phuc-pilates", "đồng phục Pilates")} Univi đang may cho HLV và lễ tân.`,
    "Studio có thể gửi trước logo, màu, số người"],

  // ── /dong-phuc-pickleball ──
  ["dong-phuc-pickleball-3-van-de-doi-nhom-can-tranh-khi-may", "/dong-phuc-pickleball",
    `Để tránh ba vấn đề trên ngay từ đầu, đội nhóm có thể chọn từ các mẫu ${a("/dong-phuc-pickleball", "đồng phục pickleball")} của Univi, in tên, số áo và logo CLB theo yêu cầu.`,
    "Ba vấn đề khiến đội nhóm đau đầu khi chọn"],

  // ── /dong-phuc-the-thao ──
  ["diem-danh-cac-chuoi-phong-tap-team-doi-nhom-da-lua-chon-dong-phuc-the-thao-univi", "/dong-phuc-the-thao",
    `Với chuỗi có nhiều chi nhánh, may ${a("/dong-phuc-the-thao", "đồng phục thể thao")} đồng bộ giúp HLV và nhân viên ở mọi cơ sở có cùng một nhận diện. Xem thêm cách triển khai ${a("/bai-viet/dong-phuc-chuoi-phong-tap", "đồng phục cho chuỗi phòng tập")}.`,
    "8. Kết Luận"],

  // ── /dong-phuc-mma ──
  ["univi-dong-hanh-cung-kickfit-sports-tai-lion-championship", "/dong-phuc-mma",
    `Ngoài trang phục cho giải đấu, Univi còn may ${a("/dong-phuc-mma", "đồng phục MMA")} cho CLB và phòng tập võ. Xem thêm ${a("/feedback/feedback-dong-phuc-kickfit-sport", "dự án đồng phục Kickfit Sport")}.`,
    "9. Kết luận"],

  // ── Doanh nghiệp ──
  ["xuong-may-ao-polo-doanh-nghiep-nhan-bao-gia-tan-xuong", "/dong-phuc-polo",
    `Xem các mẫu ${a("/dong-phuc-polo", "áo polo đồng phục doanh nghiệp")} để chọn kiểu cổ, màu và vị trí in logo trước khi gửi yêu cầu báo giá.`,
    "5. Báo Giá Tận Xưởng Được Xây Dựng Như Thế Nào?"],
  // Bài GHT nói về áo sơ mi → link /dong-phuc-so-mi (thay cho /dong-phuc-polo trong bản soạn).
  ["dong-phuc-cong-ty-ght-group-or-univi", "/dong-phuc-so-mi",
    `Doanh nghiệp muốn may đồng phục tương tự có thể tham khảo các mẫu ${a("/dong-phuc-so-mi", "đồng phục sơ mi công ty")} của Univi, hoặc xem lại ${a("/feedback/ght-group", "dự án GHT Group")}.`,
    "Đang cần tư vấn đồng phục công ty?"],

  // ── /chat-lieu-vai (trang liệt kê 5 dòng vải) ──
  ["cong-nghe-uni-dry", "/chat-lieu-vai",
    `Xem các dòng ${a("/chat-lieu-vai", "chất liệu vải đồng phục")} khác của Univi để chọn đúng vải cho từng môn tập và vị trí công việc.`,
    "Kết Luận"],
  ["vai-super-cool-la-gi", "/chat-lieu-vai",
    `Để so sánh UNI SUPERCOOL với UNI QUICKDRY, UNI COOL PIQUÉ và UNI AIR, xem trang tổng hợp ${a("/chat-lieu-vai", "chất liệu vải thể thao Univi")}.`,
    "Đồng phục Univi - hơn 9 năm kinh nghiệm"],
  ["vai-quick-dry-la-gi-uni-quickdry-cho-dong-phuc-the-thao", "/chat-lieu-vai",
    `UNI QUICKDRY là một trong năm dòng vải Univi đang dùng; xem trang ${a("/chat-lieu-vai", "chất liệu vải")} để so sánh với các dòng còn lại.`,
    "Vải Quick Dry là cách gọi nhóm chất liệu"],
  ["vai-pique-the-thao-uni-cool-pique-mem-mat-co-gian", "/chat-lieu-vai",
    `Để so sánh UNI COOL PIQUÉ với các dòng vải khác, xem trang ${a("/chat-lieu-vai", "chất liệu vải Univi")}.`,
    "Một chiếc áo đồng phục đẹp không chỉ nằm ở kiểu dáng"],

  // ── /xuong-may-dong-phuc-univi (xưởng ở Chương Mỹ) ──
  ["nguon-hang-dong-phuc-the-thao-si-7-tieu-chi-can-biet", "/xuong-may-dong-phuc-univi",
    `Xem quy trình và năng lực sản xuất tại ${a("/xuong-may-dong-phuc-univi", "xưởng may đồng phục Univi")} ở Chương Mỹ, Hà Nội.`,
    "7.2 Hai Phương Án Hợp Tác"],
  ["phoi-ao-the-thao-gia-xuong", "/xuong-may-dong-phuc-univi",
    `Tìm hiểu thêm về ${a("/xuong-may-dong-phuc-univi", "xưởng may đồng phục Univi")} ở Chương Mỹ, Hà Nội, nơi trực tiếp sản xuất các đơn đồng phục.`,
    "7. Quy trình đặt phôi áo thể thao"],
  // Nằm trong nhóm gộp đợt 2; đợt 2 chưa làm nên vẫn chèn.
  ["bao-gia-dong-phuc-the-thao-thang-102026", "/xuong-may-dong-phuc-univi",
    `Để xem quy trình sản xuất phía sau các mức giá trên, tham khảo trang ${a("/xuong-may-dong-phuc-univi", "xưởng may Univi")}.`,
    "5. Vì sao cùng kiểu áo nhưng giá khác nhau?"],

  // ── Bài sáng lập ("hơn 1.000 dự án" theo H1 trang /feedback). Bài đã có link /feedback → chỉ link trang xưởng. ──
  // Bài đã có link /feedback; link còn thiếu là trang xưởng.
  ["dong-sang-lap-univi-sport-tran-hien", "/xuong-may-dong-phuc-univi",
    `Đến nay Univi đã đồng hành cùng hơn 1.000 dự án đồng phục, với các đơn hàng được sản xuất trực tiếp tại ${a("/xuong-may-dong-phuc-univi", "xưởng may ở Chương Mỹ")}.`,
    "7. Đồng hành cùng Univi Sport"],

  // ── Mục 3: gỡ trang đang có 0 link trỏ tới ──
  ["dong-phuc-pt-chuyen-nghiep-giai-phap-xay-dung-hinh-anh-huan-luyen-vien-hien-dai", "/bai-viet/dia-chi-dat-may-ao-pt-gym-tai-ha-noi-chat-luong",
    `Phòng tập ở Hà Nội có thể xem thêm ${a("/bai-viet/dia-chi-dat-may-ao-pt-gym-tai-ha-noi-chat-luong", "địa chỉ đặt may áo PT tại Hà Nội")} để biết năng lực xưởng và quy trình làm việc với Univi.`,
    "🎁 ƯU ĐÃI ĐẶC BIỆT CHO CHUỖI PHÒNG TẬP"],
];

// Mục 1 — sửa link tay trong sản phẩm: [slug, href cũ, href mới (null = bỏ thẻ <a>, giữ chữ)]
const PRODUCT_LINK_FIXES = [
  ["ao-polo-uni-core-hong-pastel", `${SITE}/du-an`, `${SITE}/feedback`],
  ["ao-polo-uni-core-teal-signature", `${SITE}/du-an`, `${SITE}/feedback`],
  ["ao-polo-uni-white-corporate-premium", `${SITE}/du-an`, `${SITE}/feedback`],
  ["ao-polo-dong-phuc-tong-cong-ty-khoang-san-vimico", `${SITE}/case-study/tong-cong-ty-khoang-san-tkv`, null],
];

const BLOCK_RE = /<(h[1-6]|p|ul|ol|table|blockquote)\b[^>]*>[\s\S]*?<\/\1>/gi;
const textOf = (h) => String(h || "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const words = (s) => new Set(textOf(s).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 1));
// Tỉ lệ từ của câu chèn đã có trong đoạn kia.
const similarity = (paragraph, sentence) => {
  const A = words(sentence), B = words(paragraph);
  if (!A.size || !B.size) return 0;
  let n = 0;
  for (const w of A) if (B.has(w)) n++;
  return n / A.size;
};
const hasLinkTo = (html, target) => {
  const esc = target.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`href\\s*=\\s*["'](?:https?://(?:www\\.)?dongphucunivi\\.com)?${esc}/?(?:[?#][^"']*)?["']`, "i").test(html);
};
const allHrefs = (html) => [...String(html).matchAll(/href="([^"]+)"/g)].map((m) => m[1]);

function headStatus(url) {
  return new Promise((resolve) => {
    const req = https.request(url, { method: "HEAD", timeout: 30000, headers: { "User-Agent": "univi-internal-links-check" } }, (res) => {
      res.resume();
      resolve(res.statusCode);
    });
    req.on("timeout", () => { req.destroy(); resolve(0); });
    req.on("error", () => resolve(0));
    req.end();
  });
}

(async () => {
  const db = await connect();
  const posts = db.collection("posts");
  const products = db.collection("products");
  const plan = []; // { coll, doc, newContent, label }
  const skipped = [];

  console.log("══ CHÈN CÂU CÓ LINK ══");
  const byPost = new Map();
  for (const ins of INSERTS) {
    if (!byPost.has(ins[0])) byPost.set(ins[0], []);
    byPost.get(ins[0]).push(ins);
  }
  for (const [slug, list] of byPost) {
    const doc = await posts.findOne({ slug }, { projection: { slug: 1, content: 1, isDraft: 1 } });
    if (!doc) { skipped.push([slug, "không thấy bài"]); continue; }
    if (doc.isDraft) { skipped.push([slug, "bài đang nháp"]); continue; }
    let html = doc.content || "";
    let changed = false;
    for (const [, target, sentence, before] of list) {
      const p = `<p>${sentence}</p>`;
      if (html.includes(p)) { skipped.push([slug, "đã chèn trước đó"]); continue; }
      if (hasLinkTo(html, target)) { skipped.push([slug, `bài đã có link tới ${target}`]); continue; }
      const blocks = [...html.matchAll(BLOCK_RE)];
      const hits = blocks.filter((m) => textOf(m[0]).startsWith(before));
      if (hits.length !== 1) { skipped.push([slug, `vị trí "${before.slice(0, 40)}…" khớp ${hits.length} khối (cần 1)`]); continue; }
      const idx = blocks.indexOf(hits[0]);
      const near = blocks.slice(Math.max(0, idx - 2), idx + 2).find((m) => similarity(m[0], p) >= 0.7);
      if (near) { skipped.push([slug, `đã có câu gần giống: "${textOf(near[0]).slice(0, 80)}…"`]); continue; }
      const at = hits[0].index;
      html = html.slice(0, at) + p + html.slice(at);
      changed = true;
      const prev = idx > 0 ? textOf(blocks[idx - 1][0]) : "(đầu bài)";
      console.log(`\n▸ ${slug}`);
      console.log(`   … ${prev.slice(-160)}`);
      console.log(`   + ${textOf(p)}`);
      console.log(`   ${textOf(hits[0][0]).slice(0, 160)} …`);
    }
    if (changed) plan.push({ coll: posts, collName: "posts", doc, field: "content", newContent: html, label: slug });
  }

  console.log("\n══ SỬA LINK TRONG SẢN PHẨM ══");
  for (const [slug, from, to] of PRODUCT_LINK_FIXES) {
    const doc = await products.findOne({ slug }, { projection: { slug: 1, content: 1 } });
    if (!doc) { skipped.push([slug, "không thấy sản phẩm"]); continue; }
    const html = doc.content || "";
    const esc = from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`<a\\b[^>]*href="${esc}"[^>]*>((?:(?!<\\/a>)[\\s\\S])*)<\\/a>`, "g");
    const n = (html.match(re) || []).length;
    if (!n) { skipped.push([slug, `không còn link ${from.replace(SITE, "")} (có thể đã sửa tay)`]); continue; }
    const next = to ? html.replace(re, (m) => m.replace(`href="${from}"`, `href="${to}"`)) : html.replace(re, "$1");
    console.log(`▸ ${slug}: ${n} link ${from.replace(SITE, "")} → ${to ? to.replace(SITE, "") : "bỏ thẻ <a>, giữ chữ"}`);
    plan.push({ coll: products, collName: "products", doc, field: "content", newContent: next, label: slug });
  }

  console.log("\n══ BỎ QUA ══");
  if (!skipped.length) console.log("  (không có)");
  skipped.forEach(([s, why]) => console.log(`  ${s}: ${why}`));

  if (!APPLY) {
    console.log(`\nXem trước: ${plan.length} bản ghi sẽ được ghi. Đọc lại các đoạn trên rồi chạy --apply.`);
    return disconnect();
  }

  // Mọi URL đích mới phải trả 200.
  const targets = new Set();
  for (const p of plan) {
    const before = new Set(allHrefs(p.doc.content));
    for (const h of allHrefs(p.newContent)) if (!before.has(h) && h.startsWith(SITE)) targets.add(h);
  }
  const bad = [];
  for (const u of targets) { const s = await headStatus(u); if (s !== 200) bad.push(`${s || "lỗi"} ${u}`); }
  if (bad.length) throw new Error(`URL đích không trả 200 — dừng, không ghi gì:\n  ${bad.join("\n  ")}`);

  const dir = path.join(ROOT, "backups", "internal-links-2026-12-10");
  fs.mkdirSync(dir, { recursive: true });
  const backup = path.join(dir, `insert-before-${timestamp()}.json`);
  fs.writeFileSync(backup, JSON.stringify(plan.map((p) => ({ collection: p.collName, _id: p.doc._id, slug: p.doc.slug, content: p.doc.content })), null, 1));
  console.log(`Sao lưu: ${path.relative(ROOT, backup)}`);

  for (const p of plan) {
    const res = await p.coll.updateOne({ _id: p.doc._id, content: p.doc.content }, { $set: { content: p.newContent, updatedAt: new Date() } });
    if (res.modifiedCount !== 1) throw new Error(`${p.label} vừa bị sửa ở nơi khác — dừng. Chạy lại.`);
    console.log(`Đã ghi ${p.collName}/${p.label}`);
  }
  await disconnect();
})().catch(async (e) => {
  console.error("Lỗi:", e.message);
  await disconnect().catch(() => {});
  process.exit(1);
});
