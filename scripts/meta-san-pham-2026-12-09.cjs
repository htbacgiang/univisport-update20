#!/usr/bin/env node
// Meta description riêng cho 31 sản phẩm (30 sản phẩm công sở vừa mở index + Yoga A3007), 09/12/2026.
// Ghi vào trường products.metaDescription (thêm ở Bước 9.5). Trang /san-pham/[slug] dùng trường này
// sau khi deploy commit afab490; trước đó ghi vào DB cũng vô hại (code cũ không đọc trường này).
//
//   node scripts/meta-san-pham-2026-12-09.cjs              # xem trước, không ghi
//   node scripts/meta-san-pham-2026-12-09.cjs --apply      # sao lưu rồi ghi đủ 31 sản phẩm
//
// DATA theo meta-31-san-pham.csv (bản viết lại 6 dòng: vest 01, 05, SunWorld Hạ Long, Cát Bà, Vimico,
// UNI Core hồng pastel). Chi tiết cụ thể của 6 dòng này đã đối chiếu khớp mô tả/nội dung sản phẩm trong DB.
// UNVERIFIED (+ cờ --all) giữ lại để chặn dòng chưa xác minh nếu sau này thêm dữ liệu mới.
// Chỉ ghi khi metaDescription đang trống; sản phẩm đã có meta khác thì bỏ qua, không ghi đè.

const fs = require("fs");
const path = require("path");
const { connect, disconnect, timestamp } = require("./lib/db.cjs");

const DATA = [
  ["dong-phuc-vest-cong-so-univi-01", "Vest đồng phục công sở UNIVI 01: form chuẩn doanh nghiệp, kiểu dáng hiện đại cho văn phòng và lễ tân. May theo size đội ngũ, tư vấn mẫu miễn phí tại Univi."],
  ["dong-phuc-vest-cong-so-univi-02", "Vest đồng phục UNIVI 02 kiểu dáng hiện đại, vải ít nhăn, mặc thoải mái cả ngày làm việc. Giải pháp đồng phục văn phòng chuyên nghiệp, may theo yêu cầu."],
  ["dong-phuc-vest-cong-so-univi-03", "Vest công sở UNIVI 03 phong cách trẻ trung, form tôn dáng, vải cao cấp ít nhăn. Phù hợp văn phòng, đội kinh doanh. Univi may theo size và nhận diện riêng."],
  ["dong-phuc-vest-cong-so-univi-04", "Vest đồng phục UNIVI 04 thanh lịch, form chuẩn tôn dáng, vải cao cấp ít nhăn. Lựa chọn cho doanh nghiệp hiện đại và văn phòng cần hình ảnh chỉn chu."],
  ["dong-phuc-vest-cong-so-univi-05", "Vest công sở UNIVI 05 thiết kế hiện đại, form gọn dáng, phù hợp văn phòng và đội ngũ nhân viên trẻ. May đồng phục vest theo size và nhận diện tại Univi."],
  ["dong-phuc-vest-cong-so-univi-06", "Vest đồng phục UNIVI 06 phối màu beige – nâu sang trọng, form chuẩn doanh nghiệp, vải thoáng nhẹ, hợp văn phòng và đội ngũ quản lý. Tư vấn mẫu miễn phí."],
  ["dong-phuc-vest-cong-so-univi-07", "Vest công sở UNIVI 07 tông xám sang trọng, form chuẩn doanh nghiệp, vải cao cấp thoáng nhẹ. Đồng phục cho văn phòng, ngân hàng, quản lý. May theo yêu cầu."],
  ["dong-phuc-vest-cong-so-univi-08", "Vest đồng phục UNIVI 08 nhiều concept màu: navy, grey, beige. Phù hợp doanh nghiệp, ngân hàng, văn phòng. Univi may theo size và nhận diện thương hiệu."],
  ["ao-so-mi-dong-phuc-cong-so-sm11-classic-shirt", "Áo sơ mi đồng phục công sở SM11 Classic Shirt: kiểu dáng tối giản, thanh lịch cho doanh nghiệp cần hình ảnh chuyên nghiệp. In thêu logo, may theo size."],
  ["ao-so-mi-dong-phuc-ngan-tay-sm10-basic-shirt", "Sơ mi đồng phục ngắn tay SM10 Basic Shirt: thiết kế trung tính, tối giản, dễ dùng cho nhiều loại hình doanh nghiệp. May theo size và nhận diện thương hiệu."],
  ["ao-so-mi-dong-phuc-ngan-tay-sm08", "Sơ mi đồng phục ngắn tay SM08 trẻ trung, thoáng mát, hợp ngân hàng, văn phòng và môi trường làm việc năng động. Univi may theo yêu cầu, in thêu logo."],
  ["ao-so-mi-dong-phuc-ngan-tay-sm07", "Sơ mi đồng phục ngắn tay SM07 thiết kế tối giản, dễ phối cùng vest Univi. Phù hợp doanh nghiệp, ngân hàng, văn phòng. May theo size đội ngũ, tư vấn miễn phí."],
  ["ao-so-mi-dong-phuc-ngan-tay", "Áo sơ mi đồng phục ngắn tay phong cách công sở hiện đại, thanh lịch, mặc thoáng mát hằng ngày. Univi may sơ mi doanh nghiệp theo size, màu và logo riêng."],
  ["ao-so-mi-ngan-tay-soc-cong-so", "Áo sơ mi ngắn tay sọc công sở: thanh lịch mà vẫn thoải mái khi làm việc cả ngày. Đồng phục sơ mi cho văn phòng, cửa hàng, dịch vụ, may theo yêu cầu."],
  ["dong-phuc-so-mi-cong-so-gtel", "Đồng phục sơ mi công sở Gtel do Univi thực hiện: phong cách hiện đại cho doanh nghiệp công nghệ – viễn thông, đồng bộ nhận diện thương hiệu trên toàn đội ngũ."],
  ["dong-phuc-ao-so-mi-hvnest", "Đồng phục áo sơ mi HVNest do Univi may: phong cách công sở trẻ trung, chuyên nghiệp, đúng màu nhận diện thương hiệu. Tham khảo mẫu cho doanh nghiệp của bạn."],
  ["dong-phuc-ao-so-mi-sunworld-ha-nam", "Bộ đồng phục sơ mi SunWorld Hà Nam do Univi thực hiện: phong cách công sở hiện đại, đồng bộ thẩm mỹ thương hiệu và sự chuyên nghiệp trong vận hành."],
  ["ao-polo-dong-phuc-sunworld-ha-long", "Áo polo đồng phục thiết kế riêng cho Sun World Hạ Long: năng động, trẻ trung, chuyên nghiệp cho đội ngũ vận hành. Mẫu polo doanh nghiệp do Univi thực hiện."],
  ["ao-polo-dai-tay-dong-phuc-sunworld-cat-ba", "Áo polo dài tay đồng phục Sun World Cát Bà do Univi thiết kế riêng, đồng bộ nhận diện thương hiệu cho đội ngũ vận hành. Tham khảo mẫu polo doanh nghiệp."],
  ["ao-polo-dong-phuc-sun-bavaria", "Áo polo đồng phục Sun Bavaria màu đỏ, chuẩn phong cách hospitality: sang trọng, chuyên nghiệp, thoải mái khi vận động. Mẫu polo thiết kế riêng từ Univi."],
  ["ao-polo-dong-phuc-netviet-tv", "Áo polo đồng phục NetViet TV màu xanh dương, phong cách đồng phục ngành truyền thông hiện đại, năng động cho đội ngũ sản xuất. Thực hiện bởi Đồng Phục Univi."],
  ["ao-polo-dong-phuc-tong-cong-ty-khoang-san-vimico", "Áo polo đồng phục Tổng Công ty Khoáng sản Vimico: phong cách chuyên nghiệp, chất liệu co giãn kết hợp công nghệ thoát ẩm. Mẫu polo doanh nghiệp từ Univi."],
  ["ao-polo-dong-phuc-xanh-sm", "Áo polo đồng phục Xanh SM màu xanh mint, form chuẩn đồng phục doanh nghiệp, phù hợp đội ngũ dịch vụ. Tham khảo mẫu polo thiết kế riêng từ Đồng Phục Univi."],
  ["ao-polo-univi-black-series", "Áo polo đồng phục Univi Black Series màu đen cho văn phòng và đội ngũ quản lý cần hình ảnh chuyên nghiệp. In thêu logo, may theo size và số lượng."],
  ["ao-polo-uni-white-corporate-premium", "Áo polo UNI White Corporate Premium màu trắng, hình ảnh tinh gọn, hiện đại cho doanh nghiệp. Đồng phục polo công sở in thêu logo theo yêu cầu tại Univi."],
  ["ao-polo-red-corporate-signature-series", "Áo polo đồng phục Red Signature Series màu đỏ nổi bật, vải thoáng khí, co giãn nhẹ, giữ form tốt. Hợp văn phòng, bán hàng, sự kiện. May theo yêu cầu."],
  ["ao-polo-univi-sky-blue-corporate", "Áo polo đồng phục Sky Blue màu xanh pastel, vải thoáng khí, co giãn nhẹ, giữ form tốt. Thiết kế tối giản cho văn phòng và đội ngũ dịch vụ. In thêu logo."],
  ["ao-polo-uni-core-hong-pastel", "Áo polo UNI Core hồng pastel: phom dáng hiện đại, sắc màu thanh lịch cho đồng phục doanh nghiệp. Univi may polo công sở theo màu nhận diện, in thêu logo."],
  ["ao-polo-uni-navy-corporate", "Áo polo UNI Navy Corporate thuộc hệ UNI CORPORATE của Univi: màu navy lịch sự cho doanh nghiệp cần hình ảnh chuyên nghiệp. In thêu logo, may theo size."],
  ["ao-polo-uni-core-teal-signature", "Áo polo UNI Core màu teal signature: đồng phục doanh nghiệp hiện đại, tối giản, cao cấp. Univi may polo công sở theo màu nhận diện, in thêu logo theo yêu cầu."],
  ["dong-phuc-yoga-a3007", "Set đồng phục Yoga A3007 gồm bra và legging cạp cao, co giãn tốt, êm ái khi tập. Univi may đồng phục yoga cho studio, in logo theo nhận diện thương hiệu."],
];

const UNVERIFIED = {};

const len = (s) => [...String(s || "")].length;

(async () => {
  const apply = process.argv.includes("--apply");
  const all = process.argv.includes("--all");
  const db = await connect();
  const products = db.collection("products");

  const plan = [];
  for (const [slug, meta] of DATA) {
    const n = len(meta);
    if (n < 120 || n > 160) throw new Error(`${slug}: meta ${n} ký tự, ngoài 120–160`);
    const p = await products.findOne({ slug }, { projection: { slug: 1, name: 1, metaDescription: 1 } });
    if (!p) throw new Error(`Không thấy sản phẩm ${slug}`);
    const cur = String(p.metaDescription || "").trim();
    if (cur === meta) { console.log(`= ${slug}: đã đúng, bỏ qua.`); continue; }
    if (cur) { console.log(`! ${slug}: đã có meta khác, KHÔNG ghi đè:\n    ${cur}`); continue; }
    if (UNVERIFIED[slug] && !all) { console.log(`? ${slug}: chưa xác minh ${UNVERIFIED[slug]} — bỏ qua (dùng --all để ghi).`); continue; }
    console.log(`+ ${slug} (${n})${UNVERIFIED[slug] ? " [chưa xác minh: " + UNVERIFIED[slug] + "]" : ""}\n    ${meta}`);
    plan.push({ p, meta });
  }

  if (!plan.length) console.log("Không có gì cần ghi.");
  else if (!apply) console.log(`\nXem trước: ${plan.length} sản phẩm sẽ được ghi. Thêm --apply để ghi.`);
  else {
    const dir = path.join(__dirname, "..", "reports", "meta-san-pham");
    fs.mkdirSync(dir, { recursive: true });
    const backup = path.join(dir, `backup-${timestamp()}.json`);
    fs.writeFileSync(backup, JSON.stringify(plan.map(({ p }) => ({ _id: p._id, slug: p.slug, metaDescription: p.metaDescription ?? null })), null, 1));
    console.log(`\nSao lưu: ${path.relative(process.cwd(), backup)}`);
    for (const { p, meta } of plan) {
      const res = await products.updateOne(
        { _id: p._id, $or: [{ metaDescription: { $exists: false } }, { metaDescription: null }, { metaDescription: "" }] },
        { $set: { metaDescription: meta, updatedAt: new Date() } }
      );
      if (res.modifiedCount !== 1) throw new Error(`${p.slug} vừa bị sửa ở nơi khác — dừng. Chạy lại.`);
      console.log(`Đã ghi ${p.slug}`);
    }
  }
  await disconnect();
})().catch(async (e) => {
  console.error("Lỗi:", e.message);
  await disconnect().catch(() => {});
  process.exit(1);
});
