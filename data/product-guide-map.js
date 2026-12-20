// Khối "Hướng dẫn liên quan" trên /san-pham/[slug] (15/12/2026).
// Khóa = slug công khai của sản phẩm; giá trị = đường dẫn công khai của bài (1–3 bài, đúng như postPath trả về).
// Sản phẩm không có ở đây / danh sách rỗng → không render khối. Bài không tồn tại hoặc nháp → bỏ qua.
// Seed đã đối chiếu trên site 15/12/2026 (cả 3 bài trả 200).
const PRODUCT_GUIDE_MAP = {
  "dong-phuc-pilates-pl15": [
    "/bai-viet/ao-tap-pilates-cach-chon-form-vai-va-mau-phu-hop",
    "/bai-viet/dong-phuc-pilates-cach-chon-dung-cho-studio",
    "/cong-nghe-uni-dry",
  ],
  // Sản phẩm yoga (gồm dong-phuc-yoga-4013): để trống trong giai đoạn core update.
  // TODO(Trường): thêm bài hướng dẫn yoga sau khi hết core update khoảng 1 tuần.
};

module.exports = { PRODUCT_GUIDE_MAP };
