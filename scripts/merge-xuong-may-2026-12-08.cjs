#!/usr/bin/env node
// Gộp 08/12/2026: chép phần còn giá trị của /bai-viet/xuong-may-dong-phuc-the-thao-univi-2000m2-tai-ha-noi
// sang pillar /xuong-may-dong-phuc-univi (bài cấp gốc trong collection posts).
// Lý do chọn/bỏ từng đoạn: reports/silo-merge/2026-12-08-gop-hub-the-thao-xuong-may.md
//
//   node --env-file=.env scripts/merge-xuong-may-2026-12-08.cjs              # xem trước, không ghi
//   node --env-file=.env scripts/merge-xuong-may-2026-12-08.cjs --apply      # chép nội dung vào bài đích
//   node --env-file=.env scripts/merge-xuong-may-2026-12-08.cjs --draft-old  # chuyển 3 bài cũ sang nháp (SAU khi deploy redirect)
//
// --apply: sao lưu nội dung cũ vào reports/silo-merge/, chỉ ghi nếu nội dung chưa bị sửa từ lúc đọc, chạy lại không chèn trùng.

const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");

const TARGET_SLUG = "xuong-may-dong-phuc-univi";
const OLD_SLUGS = [
  "dong-phuc-the-thao-chuyen-dung-univi",
  "dong-phuc-the-thao-chuyen-dung-hieu-suat-cao-tu-univi",
  "xuong-may-dong-phuc-the-thao-univi-2000m2-tai-ha-noi",
];
const MARKER = "<!-- merge-2026-12-08 -->";

const img = (id, alt) =>
  `<img class="mx-auto" src="https://live.staticflickr.com/65535/${id}_b.jpg" alt="${alt}" data-width="100%" data-aspect-ratio="auto" data-alignment="center" data-object-fit="cover" data-object-position="50% 50%" style="width: 100%; max-width: 100%; height: auto; margin: 1.5em auto; display: block; border-radius: 12px;">`;

// [anchor duy nhất trong bài đích, HTML chèn NGAY TRƯỚC anchor]
const INSERTS = [
  // Mục 2 (vải): ảnh R&D trước khối 5 dòng vải
  [
    "<h3>Năm Dòng Vải Chuyên Dụng Của Univi</h3>",
    img("55260155236_1052c9e90c", "R&amp;D chất liệu đồng phục thể thao tại Univi"),
  ],
  // Mục 3 (quy trình): danh sách lỗi QC + ảnh máy in/dập, sau Bước 4
  [
    "<h2>4. Tại Sao Các Chuỗi Phòng Tập Lớn Chọn Xưởng May Đồng Phục Univi?</h2>",
    MARKER +
      "<p>Khâu QC kiểm từ bán thành phẩm đến thành phẩm trước mỗi công đoạn tiếp theo. Với đồng phục phòng tập, các nhóm lỗi cần chặn trước khi đóng gói gồm:</p>" +
      "<ul>" +
      "<li><p>Sai màu hoặc lệch màu so với mẫu duyệt.</p></li>" +
      "<li><p>Sai size, sai tỷ lệ form hoặc lệch bảng thông số.</p></li>" +
      "<li><p>Logo sai vị trí, sai màu, bong, cứng hoặc nhăn bề mặt vải.</p></li>" +
      "<li><p>Đường may lỗi, chỉ thừa, cổ áo hoặc lai áo không phẳng.</p></li>" +
      "<li><p>Đóng gói không đúng cơ sở, phòng ban hoặc nhóm người mặc.</p></li>" +
      "</ul>" +
      "<p>Công suất lớn chỉ có ích khi đi cùng kiểm soát này; nếu không, lỗi sẽ lặp lại nhanh hơn theo từng lô.</p>" +
      img("55354679469_25c9eaa5a4", "Hệ thống máy in và máy dập logo tại xưởng Univi"),
  ],
  // Mục mới 6: checklist trước khi đặt may, trước phần Liên hệ
  [
    "<h2>Liên Hệ Với Xưởng May Đồng Phục Univi Ngay Hôm Nay</h2>",
    "<h2>6. Checklist Trước Khi Đặt May Đồng Phục Thể Thao Với Xưởng</h2>" +
      "<p>Brief càng cụ thể, báo giá càng ít mơ hồ và rủi ro sai mẫu càng thấp. Nên chuẩn bị trước:</p>" +
      "<ul>" +
      "<li><p><strong>Người mặc:</strong> tách HLV, PT, lễ tân, quản lý, hội viên, đội sự kiện; ghi rõ mức vận động, trong nhà hay ngoài trời, cần polo hay T-shirt.</p></li>" +
      "<li><p><strong>Nhận diện:</strong> logo, mã màu thương hiệu, vị trí logo, cách phân biệt vai trò.</p></li>" +
      "<li><p><strong>Phân bổ:</strong> nếu có nhiều cơ sở, báo cách chia hàng theo cơ sở để xưởng đóng gói đúng ngay từ đầu.</p></li>" +
      "</ul>" +
      "<p>Khi làm việc với bất kỳ xưởng nào, nên hỏi:</p>" +
      "<ul>" +
      "<li><p>Có mẫu vải thật để chạm, kéo giãn và mặc thử không?</p></li>" +
      "<li><p>Có giải thích được vì sao mỗi vị trí nên dùng chất liệu khác nhau không?</p></li>" +
      "<li><p>Có mockup để duyệt trước khi sản xuất không?</p></li>" +
      "<li><p>Có lưu thông số màu, size, logo và kỹ thuật hoàn thiện cho lần đặt sau không?</p></li>" +
      "<li><p>Có quy trình QC trước khi đóng gói không?</p></li>" +
      "</ul>" +
      "<p>Đừng chốt chỉ bằng ảnh: ảnh cho thấy màu và kiểu dáng, nhưng không cho biết cảm giác vải, độ thoáng và độ co giãn khi vận động.</p>" +
      img("55237858841_2327afd407", "Bàn tư vấn với mẫu vải, bảng màu và logo thương hiệu tại Univi"),
  ],
];

// Sửa cùng lượt: alt ảnh đầu bài ghi "Đan Phượng" — xưởng ở Chương Mỹ (đã xác nhận 08/12/2026, khớp /ho-so-nang-luc).
const REPLACEMENTS = [
  [
    'alt="Xưởng may Đồng phục Univi quy mô 2.000m² tại Đan Phượng, Hà Nội"',
    'alt="Xưởng may Đồng phục Univi quy mô 2.000m² tại Chương Mỹ, Hà Nội"',
  ],
];

function merged(content) {
  let out = content;
  const changes = [];
  if (!out.includes(MARKER)) {
    for (const [anchor, html] of INSERTS) {
      const n = out.split(anchor).length - 1;
      if (n !== 1) throw new Error(`Anchor xuất hiện ${n} lần (cần đúng 1): ${anchor}`);
      out = out.replace(anchor, html + anchor);
    }
    changes.push(`chèn ${INSERTS.length} khối`);
  }
  for (const [from, to] of REPLACEMENTS) {
    if (out.includes(from)) {
      out = out.split(from).join(to);
      changes.push(`sửa ${to}`);
    }
  }
  return changes.length ? { content: out, changes } : { already: true };
}

(async () => {
  const apply = process.argv.includes("--apply");
  const draftOld = process.argv.includes("--draft-old");
  if (!process.env.MONGODB_URI) throw new Error("Thiếu MONGODB_URI (chạy với --env-file=.env)");
  await mongoose.connect(process.env.MONGODB_URI);
  const posts = mongoose.connection.db.collection("posts");

  const target = await posts.findOne({ slug: TARGET_SLUG });
  if (!target) throw new Error(`Không thấy bài ${TARGET_SLUG}`);
  const r = merged(target.content || "");
  if (r.already) console.log("Bài đích đã được gộp và sửa alt — không có gì để ghi.");
  else {
    console.log(`Bài đích: ${target.content.length} → ${r.content.length} ký tự; ${r.changes.join("; ")}.`);
    if (apply) {
      const dir = path.join(__dirname, "..", "reports", "silo-merge");
      fs.mkdirSync(dir, { recursive: true });
      const backup = path.join(dir, `backup-${TARGET_SLUG}-${Date.now()}.json`);
      fs.writeFileSync(backup, JSON.stringify({ _id: target._id, slug: TARGET_SLUG, content: target.content }, null, 1));
      const res = await posts.updateOne(
        { _id: target._id, content: target.content },
        { $set: { content: r.content, updatedAt: new Date() } }
      );
      if (res.modifiedCount !== 1) throw new Error("Bài đích vừa bị sửa ở nơi khác — không ghi. Chạy lại.");
      console.log(`Đã ghi. Sao lưu: ${path.relative(process.cwd(), backup)}`);
    } else console.log("Xem trước — thêm --apply để ghi.");
  }

  const old = await posts.find({ slug: { $in: OLD_SLUGS } }, { projection: { slug: 1, isDraft: 1 } }).toArray();
  for (const p of old) console.log(`Bài cũ ${p.slug}: ${p.isDraft ? "nháp" : "đang đăng"}`);
  if (draftOld) {
    const res = await posts.updateMany({ slug: { $in: OLD_SLUGS } }, { $set: { isDraft: true } });
    console.log(`Đã chuyển ${res.modifiedCount} bài cũ sang nháp (không xoá).`);
  }
  await mongoose.disconnect();
})().catch(async (e) => {
  console.error("Lỗi:", e.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
