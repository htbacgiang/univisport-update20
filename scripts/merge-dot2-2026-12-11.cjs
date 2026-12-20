#!/usr/bin/env node
// Bước 7 — Đợt 2 (11/12/2026, sau crawl bước 11): gộp 2 cặp bài trùng chủ đề.
//   /bai-viet/vai-super-cool-la-gi-cach-chon-cho-dong-phuc → /bai-viet/vai-super-cool-la-gi
//   /bai-viet/dong-phuc-yoga-mua-he                         → /bai-viet/dong-phuc-yoga-mua-he-6-tieu-chi-cho-studio-nam-2026
// Bài nguồn trùng 77–99% từ với bài đích; chỉ chép phần bài đích chưa có:
//   - Super Cool: bảng thông số nhanh (UNIA02, 89% Polyamide – 11% Elastane, 180 GSM, 78 màu — khớp data/fabrics.ts,
//     docs/knowledge/05, 06) và mục "có bao nhiêu màu"; FAQ MOQ và lưu thông số tái đặt. Bỏ FAQ UNI DRY của bài
//     nguồn vì có khẳng định tuyệt đối "tuyệt đối không thấm ngược".
//   - Yoga mùa hè: góc nhìn giáo viên Yoga 10 năm (cô Hoa); 4 FAQ chưa có ở bài đích.
// Redirect: lib/siloRedirects.js (2 dòng "Đợt 2", bật cùng commit) — chỉ deploy SAU khi --apply.
//
//   node scripts/merge-dot2-2026-12-11.cjs              # xem trước (HTML sau gộp ở reports/silo-merge/preview-dot2/)
//   node scripts/merge-dot2-2026-12-11.cjs --apply      # sao lưu rồi chép vào 2 bài đích
//   node scripts/merge-dot2-2026-12-11.cjs --draft-old  # 2 bài nguồn → nháp (SAU khi deploy redirect và kiểm tra đạt)

const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const { connect, disconnect, timestamp } = require("./lib/db.cjs");

const MARKER = "<!-- merge-dot2-2026-12-11 -->";

// copy: [tiêu đề mục ở bài nguồn (bắt đầu bằng), tiêu đề H3 mới, chèn TRƯỚC H2 ở bài đích bắt đầu bằng]
const PAIRS = [
  {
    from: "vai-super-cool-la-gi-cach-chon-cho-dong-phuc",
    to: "vai-super-cool-la-gi",
    copy: [
      ["1.1. Bảng thông số nhanh", "Bảng thông số nhanh UNI SUPERCOOL", "2. Đặc Tính Của Vải Super Cool Khi Vận Động"],
      ["6.1. UNI SUPERCOOL có bao nhiêu màu?", "UNI SUPERCOOL có bao nhiêu màu?", "6. Vì Sao UNIVI Phát Triển Super Cool"],
    ],
    faqs: [2, 3],
  },
  {
    from: "dong-phuc-yoga-mua-he",
    to: "dong-phuc-yoga-mua-he-6-tieu-chi-cho-studio-nam-2026",
    copy: [["4.3 Góc Nhìn Từ Người Trực Tiếp Đứng Lớp", "Góc nhìn từ người trực tiếp đứng lớp", "5. Sai Lầm Thường Gặp Khi Lựa Chọn"]],
    faqs: [0, 2, 3, 4],
  },
];

const textOf = (h) => String(h || "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const words = (h) => textOf(h).split(" ").filter(Boolean).length;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const HEAD_RE = /<(h[23])\b[^>]*>[\s\S]*?<\/\1>/gi;

/** Thân của mục có tiêu đề (H2/H3) bắt đầu bằng `title`, tới tiêu đề H2/H3 kế tiếp. */
function sectionBody(html, title) {
  const heads = [...html.matchAll(HEAD_RE)];
  const i = heads.findIndex((m) => textOf(m[0]).startsWith(title));
  if (i < 0) return null;
  const start = heads[i].index + heads[i][0].length;
  const end = i + 1 < heads.length ? heads[i + 1].index : html.length;
  return html.slice(start, end);
}

/** Vị trí H2 ở bài đích có chữ bắt đầu bằng `title` (phải duy nhất). */
function h2At(html, title) {
  const hits = [...html.matchAll(/<h2\b[^>]*>[\s\S]*?<\/h2>/gi)].filter((m) => textOf(m[0]).startsWith(title));
  return hits.length === 1 ? hits[0].index : -1;
}

(async () => {
  const apply = process.argv.includes("--apply");
  const draftOld = process.argv.includes("--draft-old");
  const db = await connect();
  const posts = db.collection("posts");
  const dir = path.join(__dirname, "..", "reports", "silo-merge");

  if (draftOld) {
    const res = await posts.updateMany({ slug: { $in: PAIRS.map((p) => p.from) }, isDraft: { $ne: true } }, { $set: { isDraft: true } });
    console.log(`Đã chuyển ${res.modifiedCount} bài nguồn sang nháp (không xoá).`);
    return disconnect();
  }

  const plan = [];
  for (const cfg of PAIRS) {
    const src = await posts.findOne({ slug: cfg.from });
    const dst = await posts.findOne({ slug: cfg.to });
    if (!src || !dst) throw new Error(`Thiếu bài ${!src ? cfg.from : cfg.to}`);
    if (dst.isDraft) throw new Error(`Bài đích ${cfg.to} đang là nháp`);
    if (dst.content.includes(MARKER)) { console.log(`= ${cfg.to}: đã gộp trước đó, bỏ qua.`); continue; }

    let html = dst.content;
    const notes = [];
    // Chèn từ cuối lên để vị trí các mốc phía trước không đổi.
    const inserts = cfg.copy.map(([srcTitle, newTitle, beforeH2]) => {
      const body = sectionBody(src.content, srcTitle);
      if (!body) throw new Error(`[${cfg.from}] không thấy mục "${srcTitle}"`);
      const at = h2At(html, beforeH2);
      if (at < 0) throw new Error(`[${cfg.to}] không thấy (hoặc trùng) H2 "${beforeH2}"`);
      notes.push(`"${newTitle}" (${words(body)} chữ) trước "${beforeH2}"`);
      return { at, block: `<h3>${esc(newTitle)}</h3>${body}` };
    }).sort((a, b) => b.at - a.at);
    inserts.forEach(({ at, block }, i) => {
      html = html.slice(0, at) + (i === inserts.length - 1 ? MARKER : "") + block + html.slice(at);
    });

    const have = new Set((dst.faqs || []).map((f) => f.question.trim().toLowerCase()));
    const newFaqs = cfg.faqs.map((i) => src.faqs[i]).filter((f) => f && !have.has(f.question.trim().toLowerCase()))
      .map((f) => ({ _id: new mongoose.Types.ObjectId(), question: f.question.trim(), answer: f.answer }));

    console.log(`+ /bai-viet/${cfg.to} ← /bai-viet/${cfg.from}`);
    console.log(`    ${words(dst.content)} → ${words(html)} chữ; ${notes.join("; ")}`);
    console.log(`    FAQ ${(dst.faqs || []).length} → ${(dst.faqs || []).length + newFaqs.length}: ${newFaqs.map((f) => `"${f.question}"`).join(", ")}`);
    plan.push({ dst, content: html, faqs: [...(dst.faqs || []), ...newFaqs] });
  }

  if (!apply) {
    const prev = path.join(dir, "preview-dot2");
    fs.mkdirSync(prev, { recursive: true });
    for (const p of plan) fs.writeFileSync(path.join(prev, `${p.dst.slug}.html`), p.content);
    console.log(`\nXem trước — HTML sau gộp ở ${path.relative(process.cwd(), prev)}/ (không commit). Thêm --apply để ghi.`);
    return disconnect();
  }

  fs.mkdirSync(dir, { recursive: true });
  const backup = path.join(dir, `backup-dot2-${timestamp()}.json`);
  fs.writeFileSync(backup, JSON.stringify(plan.map(({ dst }) => ({ _id: dst._id, slug: dst.slug, content: dst.content, faqs: dst.faqs })), null, 1));
  console.log(`Sao lưu: ${path.relative(process.cwd(), backup)}`);
  for (const p of plan) {
    const res = await posts.updateOne({ _id: p.dst._id, content: p.dst.content }, { $set: { content: p.content, faqs: p.faqs, updatedAt: new Date() } });
    if (res.modifiedCount !== 1) throw new Error(`${p.dst.slug} vừa bị sửa ở nơi khác — dừng. Chạy lại.`);
    console.log(`Đã ghi ${p.dst.slug}`);
  }
  await disconnect();
})().catch(async (e) => {
  console.error("Lỗi:", e.message);
  await disconnect().catch(() => {});
  process.exit(1);
});
