// Redirect theo cấu trúc silo (24/11/2026) — nguồn: cột redirect_to / redirect_status của silo-mapping.csv.
// File CommonJS: dùng chung cho next.config.js, trang SSR và script.
//
//  - enabled: true  → next.config.js tạo 301 (bỏ qua nếu source đã khai báo ở chỗ khác trong next.config).
//  - enabled: false → CHỈ khai báo, chưa redirect (wait_for_content_merge). Bật lại bằng tay sau khi gộp nội dung.
//
// Mọi bài là `source` (kể cả đang tắt) bị loại khỏi khối "Bài cùng chủ đề" / "Bài viết liên quan"
// để không đẩy thêm link nội bộ vào URL sắp gộp.
//
// Quy tắc: 1 hop, không loop, không redirect vì slug "gần giống" — chỉ khi đích đã xác minh.

const SILO_REDIRECTS = [
  // ── enable_now (CSV) ──
  {
    source: "/dong-phuc-pt",
    destination: "/bai-viet/dong-phuc-pt-chuyen-nghiep-giai-phap-xay-dung-hinh-anh-huan-luyen-vien-hien-dai",
    enabled: true,
    reason: "CSV enable_now: link nội bộ hỏng (404) trên trang Gym/Doanh nghiệp/Polo",
  },
  {
    source: "/dong-phuc-yoga-pilates",
    destination: "/dong-phuc-yoga",
    enabled: true,
    reason: "CSV enable_now: bản sao danh mục Yoga (đã có từ 07/11/2026)",
  },
  {
    source: "/vai-super-cool-la-gi",
    destination: "/bai-viet/vai-super-cool-la-gi",
    enabled: true,
    reason: "CSV enable_now: bài ở URL gốc (đã có từ 09/11/2026 qua POSTS_MOVED_TO_BLOG)",
  },

  // ── Đã duyệt 24/11/2026: URL cũ 404, đích cùng bài (xác minh trong reports/silo-structure) ──
  {
    source: "/bai-viet/dong-phuc-phong-tap-theo-yeu-cau",
    destination: "/bai-viet/dong-phuc-phong-tap-theo-yeu-cau-7-buoc-trien-khai-dung",
    enabled: true,
    reason: "URL cũ 404; đích trả 200, cùng chủ đề (đặt may đồng phục phòng tập theo yêu cầu)",
  },

  // ── Gộp 08/12/2026: 3 URL "Kiểm GSC" trùng hub (silo-mapping.csv) → pillar. Nội dung mới đã chép sang đích
  //    (reports/silo-merge/2026-12-08-gop-hub-the-thao-xuong-may.md). Bài cũ giữ trong DB. ──
  {
    source: "/dong-phuc-the-thao-chuyen-dung-univi",
    destination: "/dong-phuc-the-thao",
    enabled: true,
    reason: "Trùng hub Thể thao (bài cấp gốc)",
  },
  {
    source: "/bai-viet/dong-phuc-the-thao-chuyen-dung-hieu-suat-cao-tu-univi",
    destination: "/dong-phuc-the-thao",
    enabled: true,
    reason: "Trùng hub Thể thao",
  },
  {
    source: "/bai-viet/xuong-may-dong-phuc-the-thao-univi-2000m2-tai-ha-noi",
    destination: "/xuong-may-dong-phuc-univi",
    enabled: true,
    reason: "Trùng pillar Xưởng may",
  },

  // ── Bước 7 – Đợt 1 (08/12/2026): gộp bài trùng Gym, PT, Pickleball (16 bài). Nội dung mới đã chép sang đích:
  //    bài giữ qua scripts/merge-dot1-2026-12-08.cjs, trang danh mục trong GymUniviPage / PickleballUniviPage.
  //    Lý do từng cặp: reports/silo-merge/2026-12-08-dot1-gym-pt-pickleball.md. Bài bỏ giữ trong DB (nháp sau deploy). ──
  {
    source: "/bai-viet/3-mau-ao-gym-duoc-ua-chuong-tai-univi",
    destination: "/bai-viet/20-mau-ao-gym-dep-cho-phong-tap-and-pt-studio-2026",
    enabled: true,
    reason: "Trùng: mẫu áo Gym",
  },
  {
    source: "/bai-viet/quan-ao-tap-gym-chuyen-dung-7-tieu-chi-chon-dung-or-univi",
    destination: "/bai-viet/ao-gym-cach-chon-ao-tap-phu-hop-cho-hlv-va-phong-gym",
    enabled: true,
    reason: "Trùng: chọn áo Gym cho phòng tập",
  },
  {
    source: "/bai-viet/ao-gym-chuyen-dung-cho-phong-tap-pt-and-fitness",
    destination: "/bai-viet/ao-gym-cach-chon-ao-tap-phu-hop-cho-hlv-va-phong-gym",
    enabled: true,
    reason: "Trùng: chọn áo Gym cho phòng tập",
  },
  {
    source: "/bai-viet/ao-gym-hlv-ha-noi-vi-sao-80-phong-tap-chon-univi",
    destination: "/bai-viet/ao-gym-cach-chon-ao-tap-phu-hop-cho-hlv-va-phong-gym",
    enabled: true,
    reason: "Trùng: chọn áo Gym cho HLV (bỏ claim 80% chưa xác minh)",
  },
  {
    source: "/bai-viet/ao-gym-nam-chuyen-dung",
    destination: "/bai-viet/ao-tap-gym-cho-nam-chon-kieu-form-va-chat-lieu-phu-hop",
    enabled: true,
    reason: "Trùng: áo Gym nam",
  },
  {
    source: "/bai-viet/ao-polo-the-thao-cho-hlv-phong-tap-vi-sao-khac-polo-truyen-thong",
    destination: "/bai-viet/polo-hay-ao-thun-the-thao-phong-tap-univi",
    enabled: true,
    reason: "Trùng: polo cho phòng tập",
  },
  {
    source: "/bai-viet/may-dong-phuc-phong-tap-gym-chuyen-nghiep-univi",
    destination: "/dong-phuc-gym",
    enabled: true,
    reason: "Ý định mua hàng → danh mục Gym",
  },
  {
    source: "/bai-viet/dong-phuc-phong-tap-chuyen-nghiep-cho-gym-fitness",
    destination: "/dong-phuc-gym",
    enabled: true,
    reason: "Ý định mua hàng → danh mục Gym",
  },
  {
    source: "/bai-viet/dong-phuc-phong-tap-the-duc-univi",
    destination: "/dong-phuc-gym",
    enabled: true,
    reason: "Ý định mua hàng → danh mục Gym",
  },
  {
    source: "/bai-viet/dat-may-dong-phuc-gym-so-luong-lon",
    destination: "/bai-viet/dong-phuc-chuoi-phong-tap",
    enabled: true,
    reason: "Trùng: đặt may số lượng lớn / chuỗi phòng tập",
  },
  {
    source: "/bai-viet/dong-phuc-personal-trainer-chon-ao-phu-hop-cho-pt",
    destination: "/bai-viet/dong-phuc-pt-chuyen-nghiep-giai-phap-xay-dung-hinh-anh-huan-luyen-vien-hien-dai",
    enabled: true,
    reason: "Trùng: đồng phục PT (bài chính = đích của /dong-phuc-pt)",
  },
  {
    source: "/bai-viet/may-dong-phuc-pickleball-cho-clb-theo-yeu-cau-or-univi",
    destination: "/dong-phuc-pickleball",
    enabled: true,
    reason: "Ý định mua hàng → danh mục Pickleball",
  },
  {
    source: "/bai-viet/dong-phuc-pickleball-cho-cau-lac-bo",
    destination: "/dong-phuc-pickleball",
    enabled: true,
    reason: "Ý định mua hàng → danh mục Pickleball",
  },
  {
    source: "/bai-viet/dong-phuc-pickleball-nhom-univi",
    destination: "/dong-phuc-pickleball",
    enabled: true,
    reason: "Ý định mua hàng → danh mục Pickleball",
  },
  {
    source: "/bai-viet/dong-phuc-pickleball-univi-kho-thoang-3s-thiet-ke-doc-ban-tu-10-ao",
    destination: "/dong-phuc-pickleball",
    enabled: true,
    reason: "Ý định mua hàng → danh mục Pickleball",
  },
  {
    source: "/bai-viet/ao-pickleball-8-tieu-chi-lua-chon-cho-nguoi-choi-2026",
    destination: "/bai-viet/quan-ao-pickleball-2026-chon-sao-cho-dung-khi-ra-san",
    enabled: true,
    reason: "Trùng: chọn quần áo Pickleball",
  },
  // URL cấp gốc cũ /dong-phuc-phong-tap-chuyen-nghiep-cho-gym-fitness (POSTS_MOVED_TO_BLOG) tự đi thẳng về
  // /dong-phuc-gym nhờ bước nối chuỗi redirect trong next.config.js.

  // ── Đợt 2 — BẬT 11/12/2026 sau khi gộp nội dung (scripts/merge-dot2-2026-12-11.cjs). Chỉ deploy SAU khi đã
  //    chạy script đó với --apply, nếu không nội dung riêng của 2 bài nguồn chưa sang bài đích. ──
  {
    source: "/bai-viet/dong-phuc-yoga-mua-he",
    destination: "/bai-viet/dong-phuc-yoga-mua-he-6-tieu-chi-cho-studio-nam-2026",
    enabled: true,
    reason: "Đợt 2 — đã gộp (scripts/merge-dot2-2026-12-11.cjs)",
  },
  {
    source: "/bai-viet/vai-super-cool-la-gi-cach-chon-cho-dong-phuc",
    destination: "/bai-viet/vai-super-cool-la-gi",
    enabled: true,
    reason: "Đợt 2 — đã gộp (scripts/merge-dot2-2026-12-11.cjs)",
  },
];

/** Redirect đang bật, định dạng next.config.js. */
const enabledSiloRedirects = () =>
  SILO_REDIRECTS.filter((r) => r.enabled).map(({ source, destination }) => ({ source, destination, statusCode: 301 }));

/** Slug /bai-viet/<slug> của mọi URL nguồn (kể cả đang tắt) — loại khỏi khối liên kết tự động. */
const REDIRECT_SOURCE_POST_SLUGS = SILO_REDIRECTS.map((r) => /^\/bai-viet\/([^/]+)$/.exec(r.source))
  .filter(Boolean)
  .map((m) => m[1]);

/** URL nguồn (kể cả đang tắt) — dùng để không tạo link nội bộ tới URL sắp gộp. */
const REDIRECT_SOURCES = SILO_REDIRECTS.map((r) => r.source);

module.exports = { SILO_REDIRECTS, enabledSiloRedirects, REDIRECT_SOURCE_POST_SLUGS, REDIRECT_SOURCES };
