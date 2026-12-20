// Khối "Dự án thực tế" trên trang danh mục (bước 10, 10/12/2026): link tới các trang /feedback/ cùng nhóm.
// CommonJS để dùng chung cho lib/siloPosts.js (SSR) và scripts/internal-links-2026-12-10.cjs (đếm link).
//
// Chọn feedback theo nhóm (đã đọc nội dung từng feedback), KHÔNG lặp feedback mà trang đó đã link sẵn trong code
// (GymUniviPage, JumpingUniviPage, PilatesUniviPage); ưu tiên phủ các trang /feedback/ chưa có link nào trỏ tới.
// Thứ tự hiển thị: lượt hiển thị Search Console (data/gscImpressions.js), tối đa 6.
const { impressionsOf } = require("../data/gscImpressions");

const PROJECT_SHOWCASE = {
  // Gym page đã link: goldmark, the-one-kickfit, ahagym, fitcaree, a100, one-coach, welly, mysterise.
  "/dong-phuc-gym": [
    "nex-fit-club", "feedback-dong-phuc-byfit", "chuoi-phong-tap-zenfit", "chuoi-phong-tap-new-body-fit",
    "feedback-funfit", "chuoi-phong-tap-gofit",
  ],
  // Hub: dự án tiêu biểu nhiều môn + các trang chưa có link (the-fit-space, fitclub).
  "/dong-phuc-the-thao": [
    "feedback-fitcaree", "feedback-dong-phuc-byfit", "laday-sfit-viet-nam", "feedback-dong-phuc-the-fit-space",
    "dong-phuc-the-thao-jump24-hud", "dong-phuc-fitclub-viet-nam",
  ],
  // Ladysfit (yoga, pilates), The Fit Space (gym, yoga, pilates), Home Pilates (yoga & pilates).
  "/dong-phuc-yoga": ["laday-sfit-viet-nam", "feedback-dong-phuc-the-fit-space", "feedback-dong-phuc-home-pilates"],
  "/dong-phuc-mma": ["feedback-dong-phuc-kickfit-sport", "feedback-the-one-kickfit"],
  // Jumping page đã link: instructor, nex-fit-club, funfit, new-body-fit, gofit, fitcaree, zenfit.
  "/dong-phuc-jumping-trampoline": ["dong-phuc-the-thao-jump24-hud"],
  // Dùng cho /dong-phuc-doanh-nghiep và 7 trang doanh nghiệp phẳng (cùng getPillarSiloPosts của pillar này).
  "/dong-phuc-doanh-nghiep": ["ght-group", "psc-cars", "sunword-ha-long", "sunword-sam-son"],
};

const SHOWCASE_LIMIT = 6;

/** Danh sách slug feedback cho một trang danh mục, đã xếp theo lượt hiển thị, tối đa 6. */
function getShowcaseSlugs(pillarUrl) {
  const list = PROJECT_SHOWCASE[pillarUrl] || [];
  return [...list]
    .sort((a, b) => impressionsOf(`/feedback/${b}`) - impressionsOf(`/feedback/${a}`))
    .slice(0, SHOWCASE_LIMIT);
}

module.exports = { PROJECT_SHOWCASE, SHOWCASE_LIMIT, getShowcaseSlugs };
