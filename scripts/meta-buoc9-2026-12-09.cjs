#!/usr/bin/env node
// Bước 9 (09/12/2026): phần nằm trong DB.
//   9.1  Meta description cho 7 bài đang bị cắt giữa chữ (meta cũ = 160 ký tự đầu bài, tự sinh khi để trống).
//   9.4b /feedback/feedback-funfit: H1 thứ hai trong overview → H2, giữ nguyên chữ.
// Phần trong code (9.2, 9.3, 9.4, 9.5) đã commit riêng.
//
//   node scripts/meta-buoc9-2026-12-09.cjs              # xem trước (mặc định, giống --dry-run), không ghi
//   node scripts/meta-buoc9-2026-12-09.cjs --apply      # sao lưu rồi ghi
//
// --apply: sao lưu meta/overview cũ vào reports/meta-buoc9/, chỉ ghi nếu bản ghi chưa bị sửa từ lúc đọc.
// Chạy lại an toàn: bản ghi đã đúng giá trị mới thì bỏ qua.
// Không sửa quan-ao-yoga-nu-univi-vai-super-cool-mem-min-co-gian-4-chieu (gộp ở đợt 2).

const fs = require("fs");
const path = require("path");
const { connect, disconnect, timestamp } = require("./lib/db.cjs");

const META = {
  "mau-ao-gym-theo-concept-phong-tap-chon-the-nao-cho-dung":
    "Chọn mẫu áo gym theo concept phòng tập: phối màu, form và chất liệu cho HLV, lễ tân, hội viên. Gợi ý thực tế từ xưởng may đồng phục Univi.",
  "ao-tap-pilates-theo-nhan-dien-thuong-hieu-cho-studio":
    "Thiết kế áo tập Pilates theo nhận diện thương hiệu: đồng bộ màu, logo và form cho HLV, lễ tân, quản lý studio. Univi tư vấn mẫu miễn phí.",
  "may-dong-phuc-yoga-chuyen-dung-cho-studio-va-giao-vien":
    "May đồng phục Yoga cho studio và giáo viên: vải co giãn 4 chiều, legging cạp cao, in logo theo nhận diện. Xưởng Univi nhận mẫu thử, báo giá.",
  "quan-ao-tap-yoga-nu-cao-cap-8-tieu-chi-chon-dung-2026":
    "8 tiêu chí chọn quần áo tập Yoga nữ cao cấp: chất vải, độ co giãn, độ che phủ, form dáng và độ bền. Đọc trước khi mua để không chọn sai.",
  "8-xu-huong-quan-ao-tap-yoga-duoc-yeu-thich-nam-2026":
    "8 xu hướng quần áo tập Yoga năm 2026: set bra và legging cạp cao, croptop gân, jumpsuit, gam màu trung tính, kèm cách chọn cho studio.",
  "may-dong-phuc-yoga-ha-noi-5-tieu-chi-chon-xuong-phu-hop":
    "May đồng phục Yoga tại Hà Nội: 5 tiêu chí chọn xưởng về chất vải, mẫu thử, in logo, số lượng và thời gian giao. Checklist dành cho studio.",
  "ao-bra-the-thao-tap-yoga-7-tieu-chi-chon-chuan-form":
    "7 tiêu chí chọn áo bra thể thao tập Yoga chuẩn form: quai không cấn vai, chân ngực không cuộn, cúp không xô lệch, nâng đỡ vừa đủ.",
};

const FEEDBACK_SLUG = "feedback-funfit";
const H1_TEXT = "Câu chuyện thành công: Đồng Phục Univi đồng hành cùng Hệ thống phòng tập thông minh Funfit";
const H1_RE = /<h1(\s[^>]*)?>([\s\S]*?)<\/h1>/gi;

const len = (s) => [...String(s || "")].length;

(async () => {
  const apply = process.argv.includes("--apply");
  const db = await connect();
  const posts = db.collection("posts");
  const feedbacks = db.collection("feedbacks");

  // ── Đọc và kiểm tra hết trước, chỉ ghi khi mọi bản ghi đều qua kiểm tra ──
  const postPlan = [];
  for (const [slug, meta] of Object.entries(META)) {
    const post = await posts.findOne({ slug }, { projection: { slug: 1, meta: 1, isDraft: 1 } });
    if (!post) throw new Error(`Không thấy bài ${slug}`);
    if (post.meta === meta) {
      console.log(`= ${slug}: meta đã đúng, bỏ qua.`);
      continue;
    }
    console.log(`+ ${slug}${post.isDraft ? " (NHÁP)" : ""}\n    cũ (${len(post.meta)}): ${post.meta}\n    mới (${len(meta)}): ${meta}`);
    postPlan.push({ post, meta });
  }

  let fbPlan = null;
  const fb = await feedbacks.findOne({ slug: FEEDBACK_SLUG }, { projection: { slug: 1, overview: 1 } });
  if (!fb) throw new Error(`Không thấy feedback ${FEEDBACK_SLUG}`);
  const h1s = [...(fb.overview || "").matchAll(H1_RE)];
  if (h1s.length === 0) {
    console.log(`= ${FEEDBACK_SLUG}: overview không còn H1, bỏ qua.`);
  } else {
    if (h1s.length !== 1) throw new Error(`${FEEDBACK_SLUG}: overview có ${h1s.length} thẻ H1 (cần 1) — dừng, kiểm tra tay.`);
    const [whole, attrs = "", inner] = h1s[0];
    if (inner.replace(/<[^>]+>/g, "").trim() !== H1_TEXT) throw new Error(`${FEEDBACK_SLUG}: chữ trong H1 khác dự kiến: ${inner}`);
    const overview = fb.overview.replace(whole, `<h2${attrs}>${inner}</h2>`);
    console.log(`+ ${FEEDBACK_SLUG}: overview\n    cũ: ${whole}\n    mới: <h2${attrs}>${inner}</h2>`);
    fbPlan = { fb, overview };
  }

  if (!postPlan.length && !fbPlan) {
    console.log("Không có gì cần ghi.");
  } else if (!apply) {
    console.log(`\nXem trước: ${postPlan.length} bài, ${fbPlan ? 1 : 0} feedback. Thêm --apply để ghi.`);
  } else {
    const dir = path.join(__dirname, "..", "reports", "meta-buoc9");
    fs.mkdirSync(dir, { recursive: true });
    const backup = path.join(dir, `backup-${timestamp()}.json`);
    fs.writeFileSync(
      backup,
      JSON.stringify(
        {
          posts: postPlan.map(({ post }) => ({ _id: post._id, slug: post.slug, meta: post.meta })),
          feedback: fbPlan ? { _id: fbPlan.fb._id, slug: fbPlan.fb.slug, overview: fbPlan.fb.overview } : null,
        },
        null,
        1
      )
    );
    console.log(`\nSao lưu: ${path.relative(process.cwd(), backup)}`);

    for (const { post, meta } of postPlan) {
      const res = await posts.updateOne({ _id: post._id, meta: post.meta }, { $set: { meta, updatedAt: new Date() } });
      if (res.modifiedCount !== 1) throw new Error(`${post.slug} vừa bị sửa ở nơi khác — dừng. Chạy lại.`);
      console.log(`Đã ghi meta ${post.slug}`);
    }
    if (fbPlan) {
      const res = await feedbacks.updateOne(
        { _id: fbPlan.fb._id, overview: fbPlan.fb.overview },
        { $set: { overview: fbPlan.overview, updatedAt: new Date() } }
      );
      if (res.modifiedCount !== 1) throw new Error(`${FEEDBACK_SLUG} vừa bị sửa ở nơi khác — dừng. Chạy lại.`);
      console.log(`Đã đổi H1 → H2 trong ${FEEDBACK_SLUG}`);
    }
  }
  await disconnect();
})().catch(async (e) => {
  console.error("Lỗi:", e.message);
  await disconnect().catch(() => {});
  process.exit(1);
});
