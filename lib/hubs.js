// Cấu trúc blog 3 nhóm (duyệt 15/12/2026): Cẩm nang /cam-nang, Giải pháp theo bộ môn /cam-nang/<môn>, Tin tức /tin-tuc.
// File CommonJS (giống lib/siloConfig.js) để dùng chung cho trang SSR, sitemap và script Node.
//
// KHÔNG đổi URL bài: bài vẫn ở /bai-viet/<slug> (hoặc URL gốc). Hub của bài được SUY từ silo / isCaseStudy
// (chọn trong dashboard, xem deriveHubEntry); data/post-hub-map.js chỉ ghi đè ngoại lệ (file tĩnh, không ghi DB).
//
// Các cờ của mỗi hub:
//  - enabled: false     → route trả 404, không vào sitemap, không có link ở bất kỳ đâu.
//  - introReady: false  → trang vẫn 200 nhưng "noindex, follow", KHÔNG vào sitemap, và KHÔNG được link từ bài,
//                         trang dịch vụ hay thẻ trên /cam-nang (tránh Google index trang mỏng).
//                         Đặt true sau khi đã điền `intro` thật → "index, follow" + vào sitemap-pages + bật link.
//  - linkFromPosts      → bài thuộc hub có breadcrumb trỏ hub + dòng "Thuộc cẩm nang" (chỉ khi hub đã introReady;
//                         hub có cha /cam-nang thì /cam-nang cũng phải introReady).
//  - linkFromService    → trang dịch vụ (servicePath) có 1 link `serviceLinkLabel` (chỉ khi hub đã introReady).
//  - group: "cam-nang" | "bo-mon" | "linh-vuc" (doanh nghiệp) | "tin-tuc".
//  - serviceAction: "contact-form" → nút CTA (servicePath/serviceLabel) mở popup ContactForm thay vì chuyển trang.
//  - existingPage: true → trang đã có từ trước (/chat-lieu-vai): luôn index như cũ, route riêng, intro tùy chọn.
//
// Nội dung (intro, guide, comparisonTable, faq, featuredPosts) do anh Trường viết. Khối rỗng không render.
// Không bịa số liệu. Chữ giữ chỗ chỉ nằm trong comment TODO(Trường), không hiện ra trang.
//
// Định dạng nội dung:
//  - intro: string[] (mỗi phần tử là 1 đoạn văn, chữ thuần).
//  - guide: { heading: string, paragraphs: string[] }[]; guidePosition: "above" | "below" (so với danh sách bài).
//  - comparisonTable: { caption: string, columns: string[], rows: string[][] } | null.
//  - faq: { question: string, answer: string }[] (hiển thị trên trang, khớp từng chữ với FAQPage JSON-LD).
//  - featuredPosts: string[] — đường dẫn công khai của bài (vd "/bai-viet/<slug>" hoặc "/cong-nghe-uni-dry"), tối đa 5.

const { POST_HUB_MAP } = require("../data/post-hub-map");

const SITE_URL = "https://dongphucunivi.com";
const BRAND = "Đồng Phục Univi";

const blank = () => ({
  // TODO(Trường): viết đoạn giới thiệu 150–300 từ riêng cho hub này, rồi đặt introReady: true.
  intro: [],
  introReady: false,
  guide: [],
  guidePosition: "below",
  comparisonTable: null,
  faq: [],
  featuredPosts: [],
});

const HUBS = [
  {
    key: "cam-nang",
    path: "/cam-nang",
    group: "cam-nang",
    parent: null,
    // 16/12/2026: bỏ chữ "Thể Thao" (cẩm nang có cả nhánh Doanh nghiệp).
    h1: "Cẩm Nang Đồng Phục",
    title: `Cẩm Nang Đồng Phục | ${BRAND}`,
    metaDescription:
      "Kiến thức chọn chất liệu, mẫu áo và cách đặt may đồng phục cho phòng tập, studio, đội nhóm và doanh nghiệp, từ Đồng Phục Univi.",
    breadcrumbLabel: "Cẩm nang",
    // 16/12/2026: CTA chung (cẩm nang gồm cả thể thao và doanh nghiệp) — bấm mở popup ContactForm,
    // href /lien-he giữ làm link dự phòng (không JS) và cho crawler.
    servicePath: "/lien-he",
    serviceLabel: "Nhận tư vấn và báo giá đồng phục",
    serviceAction: "contact-form",
    serviceLinkLabel: null,
    linkFromPosts: true,
    linkFromService: false,
    enabled: true,
    ...blank(),
  },
  {
    key: "chat-lieu-vai",
    path: "/chat-lieu-vai",
    group: "cam-nang",
    parent: "cam-nang",
    // Trang có sẵn: KHÔNG đổi title/meta/H1 (giữ trong pages/chat-lieu-vai/index.jsx). Các trường dưới chỉ để tham chiếu.
    h1: "Chất Liệu Vải May Đồng Phục Thể Thao Cao Cấp Univi",
    title: "Chất Liệu Vải May Đồng Phục Thể Thao Cao Cấp",
    metaDescription: null,
    breadcrumbLabel: "Chất liệu vải",
    servicePath: null,
    serviceLabel: null,
    serviceLinkLabel: null,
    linkFromPosts: true,
    linkFromService: false,
    enabled: true,
    existingPage: true,
    ...blank(),
    // TODO(Trường): đoạn giới thiệu dài hơn cho /chat-lieu-vai (hiện ở trên danh sách bài khi có nội dung).
    // FAQ của trang này nằm ở data/fabricMaterials.ts (FABRIC_FAQS) — trường `faq` dưới đây không dùng cho /chat-lieu-vai.
  },
  {
    key: "dat-may-bao-gia",
    path: "/cam-nang/dat-may-bao-gia",
    group: "cam-nang",
    parent: "cam-nang",
    h1: "Cẩm Nang Đặt May & Báo Giá Đồng Phục",
    title: `Đặt May & Báo Giá Đồng Phục Thể Thao | ${BRAND}`,
    metaDescription:
      "Quy trình đặt may, cách đọc báo giá và chọn xưởng may đồng phục thể thao, từ Đồng Phục Univi.",
    breadcrumbLabel: "Đặt may & báo giá",
    servicePath: "/lien-he",
    serviceLabel: "Gửi yêu cầu báo giá đồng phục",
    serviceLinkLabel: null,
    linkFromPosts: true,
    linkFromService: false,
    enabled: true,
    ...blank(),
  },
  {
    key: "gym",
    path: "/cam-nang/gym",
    group: "bo-mon",
    parent: "cam-nang",
    h1: "Cẩm Nang Đồng Phục Gym & Fitness",
    title: `Cẩm Nang Đồng Phục Gym & Fitness | ${BRAND}`,
    metaDescription:
      "Hướng dẫn chọn áo, quần, chất vải và đặt may đồng phục cho phòng gym, PT và HLV, kèm các dự án thực tế của Đồng Phục Univi.",
    breadcrumbLabel: "Gym",
    servicePath: "/dong-phuc-gym",
    serviceLabel: "Xem đồng phục Gym theo yêu cầu",
    serviceLinkLabel: "Cẩm nang đồng phục Gym",
    linkFromPosts: true,
    linkFromService: true,
    enabled: true,
    ...blank(),
  },
  {
    key: "yoga",
    path: "/cam-nang/yoga",
    group: "bo-mon",
    parent: "cam-nang",
    h1: "Cẩm Nang Đồng Phục Yoga",
    title: `Cẩm Nang Đồng Phục Yoga | ${BRAND}`,
    metaDescription:
      "Cách chọn quần áo tập yoga, chất vải co giãn và đồng phục cho studio yoga, từ Đồng Phục Univi.",
    breadcrumbLabel: "Yoga",
    servicePath: "/dong-phuc-yoga",
    serviceLabel: "Xem đồng phục Yoga theo yêu cầu",
    serviceLinkLabel: "Cẩm nang đồng phục Yoga",
    // Core update 12/2026: KHÔNG link từ bài yoga và /dong-phuc-yoga. TODO(Trường): bật lại sau khi update xong ~1 tuần.
    linkFromPosts: false,
    linkFromService: false,
    enabled: true,
    ...blank(),
    // Không thêm guide/featuredPosts cho yoga lúc này.
  },
  {
    key: "pilates",
    path: "/cam-nang/pilates",
    group: "bo-mon",
    parent: "cam-nang",
    h1: "Cẩm Nang Đồng Phục Pilates",
    title: `Cẩm Nang Đồng Phục Pilates | ${BRAND}`,
    metaDescription:
      "Kinh nghiệm chọn đồng phục Pilates cho studio và huấn luyện viên: kiểu dáng, chất vải, đặt may, từ Đồng Phục Univi.",
    breadcrumbLabel: "Pilates",
    servicePath: "/dong-phuc-pilates",
    serviceLabel: "Xem đồng phục Pilates theo yêu cầu",
    serviceLinkLabel: "Cẩm nang đồng phục Pilates",
    linkFromPosts: true,
    linkFromService: true,
    enabled: true,
    ...blank(),
  },
  {
    key: "pickleball",
    path: "/cam-nang/pickleball",
    group: "bo-mon",
    parent: "cam-nang",
    h1: "Cẩm Nang Đồng Phục Pickleball",
    title: `Cẩm Nang Đồng Phục Pickleball | ${BRAND}`,
    metaDescription:
      "Chọn quần áo pickleball cho CLB và giải đấu: form, chất vải thoáng mát và đặt may đồng phục, từ Đồng Phục Univi.",
    breadcrumbLabel: "Pickleball",
    servicePath: "/dong-phuc-pickleball",
    serviceLabel: "Xem đồng phục Pickleball theo yêu cầu",
    serviceLinkLabel: "Cẩm nang đồng phục Pickleball",
    linkFromPosts: true,
    linkFromService: true,
    enabled: true,
    ...blank(),
  },
  // Mở 16/12/2026 theo yêu cầu anh Trường (hiện 1 bài + 3 dự án). Silo "doanh-nghiep" tự vào hub này;
  // bài dự án silo doanh-nghiep vẫn ở /tin-tuc và hiện trong "Dự án thực tế" của hub.
  {
    key: "doanh-nghiep",
    path: "/cam-nang/doanh-nghiep",
    group: "linh-vuc",
    parent: "cam-nang",
    h1: "Cẩm Nang Đồng Phục Doanh Nghiệp",
    title: `Cẩm Nang Đồng Phục Doanh Nghiệp | ${BRAND}`,
    metaDescription:
      "Kinh nghiệm chọn áo polo, sơ mi, vest và đặt may đồng phục công ty theo nhận diện thương hiệu, từ Đồng Phục Univi.",
    breadcrumbLabel: "Doanh nghiệp",
    servicePath: "/dong-phuc-doanh-nghiep",
    serviceLabel: "Xem đồng phục doanh nghiệp theo yêu cầu",
    serviceLinkLabel: "Cẩm nang đồng phục doanh nghiệp",
    linkFromPosts: true,
    linkFromService: true,
    enabled: true,
    ...blank(),
  },
  // Hub tương lai: chỉ mở khi có khoảng 5 bài thật mỗi môn (quy tắc nội bộ). Bật = enabled: true + điền nội dung.
  // TODO(Trường): điền h1/title/metaDescription khi mở.
  {
    key: "chay-bo",
    path: "/cam-nang/chay-bo",
    group: "bo-mon",
    parent: "cam-nang",
    h1: "Cẩm Nang Đồng Phục Chạy Bộ",
    title: `Cẩm Nang Đồng Phục Chạy Bộ | ${BRAND}`,
    metaDescription: null,
    breadcrumbLabel: "Chạy bộ",
    servicePath: "/dong-phuc-chay-bo",
    serviceLabel: "Xem đồng phục Chạy bộ theo yêu cầu",
    serviceLinkLabel: "Cẩm nang đồng phục Chạy bộ",
    linkFromPosts: true,
    linkFromService: true,
    enabled: false,
    ...blank(),
  },
  {
    key: "golf-tennis",
    path: "/cam-nang/golf-tennis",
    group: "bo-mon",
    parent: "cam-nang",
    h1: "Cẩm Nang Đồng Phục Golf & Tennis",
    title: `Cẩm Nang Đồng Phục Golf & Tennis | ${BRAND}`,
    metaDescription: null,
    breadcrumbLabel: "Golf & Tennis",
    servicePath: "/dong-phuc-golf-tennis",
    serviceLabel: "Xem đồng phục Golf - Tennis theo yêu cầu",
    serviceLinkLabel: "Cẩm nang đồng phục Golf & Tennis",
    linkFromPosts: true,
    linkFromService: true,
    enabled: false,
    ...blank(),
  },
  {
    key: "mma",
    path: "/cam-nang/mma",
    group: "bo-mon",
    parent: "cam-nang",
    h1: "Cẩm Nang Đồng Phục MMA",
    title: `Cẩm Nang Đồng Phục MMA | ${BRAND}`,
    metaDescription: null,
    breadcrumbLabel: "MMA",
    servicePath: "/dong-phuc-mma",
    serviceLabel: "Xem đồng phục MMA theo yêu cầu",
    serviceLinkLabel: "Cẩm nang đồng phục MMA",
    linkFromPosts: true,
    linkFromService: true,
    enabled: false,
    ...blank(),
  },
  {
    key: "tin-tuc",
    path: "/tin-tuc",
    group: "tin-tuc",
    parent: null,
    h1: "Tin Tức & Hoạt Động Đồng Phục Univi",
    title: `Tin Tức & Hoạt Động | ${BRAND}`,
    metaDescription:
      "Xu hướng ngành, dự án khách hàng, hoạt động xưởng và sự kiện của Đồng Phục Univi.",
    breadcrumbLabel: "Tin tức",
    servicePath: null,
    serviceLabel: null,
    serviceLinkLabel: null,
    linkFromPosts: true,
    linkFromService: false,
    enabled: true,
    ...blank(),
  },
];

/** Nhãn loại bài trên /tin-tuc (`kind`: mặc định "du-an"; ngoại lệ ghi trong data/post-hub-map.js). */
const NEWS_KINDS = {
  "du-an": "Dự án khách hàng",
  "su-kien": "Sự kiện & cộng đồng",
};

/** Dòng tác giả ở đầu bài: tắt cho cụm yoga trong giai đoạn core update. TODO(Trường): bật sau ~1 tuần. */
const BYLINE_ON_YOGA = false;

const HUB_BY_KEY = Object.fromEntries(HUBS.map((h) => [h.key, h]));
/**
 * @param {string} key
 * @returns {any} cấu hình hub (các trường tùy chọn như serviceAction, existingPage chỉ có ở vài hub) hoặc null
 */
const getHub = (key) => HUB_BY_KEY[key] || null;

/** Hub đang có thể index và được link tới. */
const isHubLive = (hub) => Boolean(hub && hub.enabled && (hub.existingPage || hub.introReady));

/** Hub phục vụ bởi pages/cam-nang/[hub].tsx (slug sau /cam-nang/). */
const getHubBySubSlug = (slug) => {
  const hub = HUBS.find((h) => h.path === `/cam-nang/${slug}`);
  return hub && hub.enabled ? hub : null;
};

/** Các mục breadcrumb (không gồm Trang chủ) từ hub gốc tới hub — dùng cho trang hub (luôn hiện). */
const hubTrail = (hub) => {
  const chain = [];
  let cur = hub;
  while (cur) {
    chain.unshift(cur);
    cur = cur.parent ? getHub(cur.parent) : null;
  }
  return chain.map((h) => ({ name: h.breadcrumbLabel, url: h.path }));
};

/** Như hubTrail nhưng null nếu có hub nào trong chuỗi chưa live (không link tới trang noindex). */
const liveHubTrail = (hub) => {
  let cur = hub;
  while (cur) {
    if (!isHubLive(cur)) return null;
    cur = cur.parent ? getHub(cur.parent) : null;
  }
  return hubTrail(hub);
};

/** silo (DB) → hub chính. Silo không có ở đây (the-thao-khac, jumping, none…) → không hub. */
const SILO_TO_HUB = {
  "chat-lieu": "chat-lieu-vai",
  "xuong-may": "dat-may-bao-gia",
  "hub-the-thao": "cam-nang",
  gym: "gym",
  yoga: "yoga",
  pilates: "pilates",
  pickleball: "pickleball",
  "doanh-nghiep": "doanh-nghiep",
};
/** Silo của bài dự án (case study) → hub phụ: bài hiện thêm trong mục "Dự án thực tế" của hub đó. */
const SECONDARY_HUBS = ["gym", "yoga", "pilates", "pickleball", "doanh-nghiep"];

/**
 * Hub suy từ dữ liệu bài: bài case study → /tin-tuc (hub phụ = silo bộ môn); còn lại theo SILO_TO_HUB.
 * @param {{ silo?: string, isCaseStudy?: boolean } | null | undefined} post
 * @returns {{ hub: string, secondaryHub?: string, kind?: string } | null}
 */
const deriveHubEntry = (post) => {
  if (!post) return null;
  if (post.isCaseStudy) {
    return { hub: "tin-tuc", ...(SECONDARY_HUBS.includes(post.silo) ? { secondaryHub: post.silo } : {}), kind: "du-an" };
  }
  const hub = post.silo && SILO_TO_HUB[post.silo];
  return hub ? { hub } : null;
};

/**
 * Gán hub của một bài: ngoại lệ trong data/post-hub-map.js (theo đường dẫn công khai) nếu có, không thì suy từ silo.
 * @returns {{ hub: string|null, secondaryHub?: string, kind?: string } | null}
 */
const resolveHubEntry = (path, post) => {
  const entry = Object.prototype.hasOwnProperty.call(POST_HUB_MAP, path) ? POST_HUB_MAP[path] : deriveHubEntry(post);
  return entry && entry.hub ? entry : null;
};

/** Bài thuộc cụm yoga (hub chính hoặc hub phụ là yoga): không đổi gì trên template trong giai đoạn core update. */
const isYogaClusterPath = (path, post) => {
  const e = resolveHubEntry(path, post);
  return Boolean(e && (e.hub === "yoga" || e.secondaryHub === "yoga"));
};

/**
 * Ngữ cảnh hub của một bài (đường dẫn công khai + dữ liệu bài có silo/isCaseStudy).
 * @returns {{ yogaFrozen: boolean, hub: any, crumbs: {name: string, url: string}[]|null }}
 *   hub/crumbs = null khi bài không có hub, thuộc cụm yoga, hub tắt linkFromPosts hoặc chưa live.
 */
const getPostHubContext = (path, post) => {
  const yogaFrozen = isYogaClusterPath(path, post);
  const entry = resolveHubEntry(path, post);
  const hub = entry ? getHub(entry.hub) : null;
  if (!hub || yogaFrozen || !hub.linkFromPosts) return { yogaFrozen, hub: null, crumbs: null };
  const crumbs = liveHubTrail(hub);
  return crumbs ? { yogaFrozen, hub, crumbs } : { yogaFrozen, hub: null, crumbs: null };
};

/** Link "Cẩm nang đồng phục …" cho trang dịch vụ (null nếu không có hub bật linkFromService và đã live). */
const getServiceHubLink = (servicePath) => {
  const hub = HUBS.find((h) => h.servicePath === servicePath && h.serviceLinkLabel);
  if (!hub || !hub.linkFromService || !hub.serviceLinkLabel || !liveHubTrail(hub)) return null;
  return { url: hub.path, label: hub.serviceLinkLabel };
};

/** URL hub đưa vào sitemap-pages (bỏ trang có sẵn đã khai báo riêng như /chat-lieu-vai). */
const sitemapHubPaths = () => HUBS.filter((h) => !h.existingPage && isHubLive(h)).map((h) => h.path);


module.exports = {
  SITE_URL,
  BRAND,
  HUBS,
  NEWS_KINDS,
  BYLINE_ON_YOGA,
  getHub,
  isHubLive,
  getHubBySubSlug,
  hubTrail,
  liveHubTrail,
  SILO_TO_HUB,
  deriveHubEntry,
  resolveHubEntry,
  isYogaClusterPath,
  getPostHubContext,
  getServiceHubLink,
  sitemapHubPaths,
};
