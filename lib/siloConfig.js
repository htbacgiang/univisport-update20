// Cấu trúc silo ảo (24/11/2026) — nguồn dữ liệu: silo-mapping.csv ở thư mục gốc.
// File CommonJS để dùng chung cho trang (SSR), API, dashboard và các script Node.
//
// Silo chỉ là phân loại: KHÔNG đổi URL bài viết. Mỗi silo trỏ về một trang trụ cột (pillar)
// dùng cho breadcrumb, khối "Bài cùng chủ đề" và bộ lọc /bai-viet?silo=<key>.

/** Thứ tự = thứ tự tab trên /bai-viet. */
const SILOS = [
  { key: "gym", label: "Gym & Fitness", pillarUrl: "/dong-phuc-gym", pillarName: "Đồng phục Gym" },
  { key: "yoga", label: "Yoga", pillarUrl: "/dong-phuc-yoga", pillarName: "Đồng phục Yoga" },
  { key: "pilates", label: "Pilates", pillarUrl: "/dong-phuc-pilates", pillarName: "Đồng phục Pilates" },
  { key: "pickleball", label: "Pickleball", pillarUrl: "/dong-phuc-pickleball", pillarName: "Đồng phục Pickleball" },
  // Jumping Trampoline (25/11/2026): dùng chung đồng phục với các môn khác (không có danh mục sản phẩm riêng);
  // pillar /dong-phuc-jumping-trampoline hiển thị mẫu áo dùng chung. sharesPillar: true = silo mượn URL pillar của silo khác,
  // getSiloForPillarUrl sẽ bỏ qua (hiện không silo nào dùng).
  { key: "jumping", label: "Jumping Trampoline", pillarUrl: "/dong-phuc-jumping-trampoline", pillarName: "Đồng phục Jumping Trampoline" },
  // Stephi (25/11/2026): giống Jumping — dùng chung đồng phục, pillar là trang nội dung /dong-phuc-stephi.
  // 04/12/2026: TẠM GỠ trang /dong-phuc-stephi (đang là nháp) → tắt silo để tab /bai-viet và dropdown dashboard
  // không trỏ vào URL 404. Bật lại: khôi phục pages/dong-phuc-stephi/index.js (git show 13be4ae) và bỏ comment dòng dưới.
  // { key: "stephi", label: "Stephi", pillarUrl: "/dong-phuc-stephi", pillarName: "Đồng phục Stephi" },
  // Không có pillar chung: mỗi bài dùng pillar theo parentUrl (xem OTHER_SPORT_PILLARS).
  { key: "the-thao-khac", label: "Môn thể thao khác", pillarUrl: null, pillarName: null },
  { key: "doanh-nghiep", label: "Doanh nghiệp", pillarUrl: "/dong-phuc-doanh-nghiep", pillarName: "Đồng phục doanh nghiệp" },
  { key: "chat-lieu", label: "Chất liệu & Công nghệ", pillarUrl: "/chat-lieu-vai", pillarName: "Chất liệu vải" },
  { key: "xuong-may", label: "Xưởng may & Báo giá", pillarUrl: "/xuong-may-dong-phuc-univi", pillarName: "Xưởng may đồng phục Univi" },
  // Hub cấp 1 — không có tab riêng trên /bai-viet (bài hub hiển thị trong "Tất cả").
  { key: "hub-the-thao", label: "Đồng phục thể thao", pillarUrl: "/dong-phuc-the-thao", pillarName: "Đồng phục thể thao", hiddenTab: true },
  // Ngoài silo (trang tin cậy, bài sáng lập…).
  { key: "none", label: "Khác", pillarUrl: null, pillarName: null, hiddenTab: true },
];

/** Pillar của silo the-thao-khac — bài trong silo này phải có parentUrl là một trong các URL dưới đây. */
const OTHER_SPORT_PILLARS = {
  "/dong-phuc-ao-gio": "Đồng phục Áo gió",
  "/dong-phuc-mma": "Đồng phục MMA",
  "/dong-phuc-golf-tennis": "Đồng phục Golf - Tennis",
  "/dong-phuc-chay-bo": "Đồng phục Chạy bộ",
};

/** Hub cấp trên của từng silo (breadcrumb sản phẩm: Trang chủ › Hub › Danh mục › Sản phẩm). */
const HUBS = {
  sport: { url: "/dong-phuc-the-thao", name: "Đồng phục thể thao" },
  enterprise: { url: "/dong-phuc-doanh-nghiep", name: "Đồng phục doanh nghiệp" },
};

const SILO_KEYS = SILOS.map((s) => s.key);
const SILO_BY_KEY = Object.fromEntries(SILOS.map((s) => [s.key, s]));

/** Tab lọc trên /bai-viet (không gồm hub-the-thao, none). */
const BLOG_FILTER_SILOS = SILOS.filter((s) => !s.hiddenTab);

const isSiloKey = (key) => typeof key === "string" && SILO_KEYS.includes(key);

/** Giá trị cột role (CSV) / trường siloRole (DB) của bài sub-pillar. */
const ROLE_SUB_PILLAR = "Sub-pillar";

/** Các role dùng cho bài viết trong CSV — gợi ý ở form dashboard. */
const POST_ROLES = ["Sub-pillar", "Bài hỗ trợ", "Case study", "Case tổng hợp", "Trùng hub"];

/**
 * Trang trụ cột của một bài theo silo.
 * Trả về { url, name } hoặc null khi bài chưa phân loại / silo "none" / the-thao-khac thiếu parentUrl hợp lệ.
 * KHÔNG suy đoán: chỉ dùng silo + parentUrl đã lưu.
 */
const getPillarForPost = (post) => {
  if (!post || !isSiloKey(post.silo) || post.silo === "none") return null;
  if (post.silo === "the-thao-khac") {
    const url = post.parentUrl;
    return url && OTHER_SPORT_PILLARS[url] ? { url, name: OTHER_SPORT_PILLARS[url] } : null;
  }
  const silo = SILO_BY_KEY[post.silo];
  return silo.pillarUrl ? { url: silo.pillarUrl, name: silo.pillarName } : null;
};

/** Pillar URL → silo key (để trang danh mục biết lấy bài silo nào). */
const getSiloForPillarUrl = (url) => {
  if (OTHER_SPORT_PILLARS[url]) return { silo: "the-thao-khac", parentUrl: url };
  const silo = SILOS.find((s) => s.pillarUrl === url && !s.sharesPillar);
  return silo ? { silo: silo.key, parentUrl: null } : null;
};

/** Tên hiển thị của một URL pillar đã biết (null nếu không phải pillar). */
const getPillarName = (url) => {
  if (OTHER_SPORT_PILLARS[url]) return OTHER_SPORT_PILLARS[url];
  const silo = SILOS.find((s) => s.pillarUrl === url && !s.sharesPillar);
  if (silo) return silo.pillarName;
  const hub = Object.values(HUBS).find((h) => h.url === url);
  return hub ? hub.name : null;
};

/**
 * Hub cấp trên cho breadcrumb sản phẩm: Trang chủ › Hub › Danh mục › Sản phẩm.
 * @param categorySlug  product.category (khóa DB)
 * @param hasEnterpriseLine  sản phẩm doanh nghiệp có productLine (danh mục con)
 * @returns {{url,name}|null} null khi danh mục chính là hub (tránh lặp) hoặc không thuộc hub nào.
 */
const getProductHub = (categorySlug, hasEnterpriseLine = false) => {
  const url = `/${categorySlug}`;
  if (url === HUBS.enterprise.url) return hasEnterpriseLine ? HUBS.enterprise : null;
  const sportPillars = [
    ...SILOS.filter((s) => ["gym", "yoga", "pilates", "pickleball"].includes(s.key)).map((s) => s.pillarUrl),
    ...Object.keys(OTHER_SPORT_PILLARS),
  ];
  return sportPillars.includes(url) ? HUBS.sport : null;
};

module.exports = {
  getProductHub,
  SILOS,
  SILO_KEYS,
  SILO_BY_KEY,
  BLOG_FILTER_SILOS,
  OTHER_SPORT_PILLARS,
  HUBS,
  ROLE_SUB_PILLAR,
  POST_ROLES,
  isSiloKey,
  getPillarForPost,
  getSiloForPillarUrl,
  getPillarName,
};
