// Tiện ích dùng chung cho trang sản phẩm. Dùng ở: pages/san-pham/[slug] (robots),
// pages/sitemap-products.xml.ts (loại URL noindex), pages/san-pham (hub),
// dashboard/them-san-pham và ProductDetailView (ẩn khối "Chi tiết sản phẩm").
// Sửa ở đây là đổi đồng loạt.

export const MIN_INDEXABLE_WORDS = 250;

/**
 * Đếm số chữ thuần trong nội dung HTML chi tiết sản phẩm.
 */
export function countProductContentWords(html) {
  if (!html || typeof html !== "string") return 0;
  const text = html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, " ")
    .trim();
  return text ? text.split(" ").filter(Boolean).length : 0;
}

/**
 * Sản phẩm có nội dung chi tiết thật hay không (dùng để hiển thị/ẩn khối Chi tiết sản phẩm).
 * HTML rỗng như "<p><br></p>" hoặc toàn &nbsp; được coi là KHÔNG có nội dung.
 */
export function hasProductDetailContent(html) {
  if (!html || typeof html !== "string") return false;
  if (/<(img|iframe|video|table)\b/i.test(html)) return true;
  return html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ").trim().length > 0;
}

// Nhóm sản phẩm phụ (Bảo hộ lao động, Phụ kiện & Quà tặng): không cần bài mô tả dài,
// chỉ cần bật công tắc allowIndex là được index. Gồm cả slug category cũ lẫn productLine
// trong nhóm Đồng phục Doanh nghiệp (xem lib/getProductsByCategory.js).
const WORD_EXEMPT_PRODUCT_LINES = ["bao-ho", "phu-kien"];
const WORD_EXEMPT_CATEGORIES = [
  "bao-ho-lao-dong",
  "bao-ho",
  "phu-kien-qua-tang-doanh-nghiep",
  "qua-tang-phu-kien-doanh-nghiep",
  "phu-kien",
];

/** Sản phẩm thuộc nhóm được miễn yêu cầu số chữ tối thiểu. */
export function isWordCountExempt(product) {
  if (!product) return false;
  return (
    WORD_EXEMPT_PRODUCT_LINES.includes(product.productLine) ||
    WORD_EXEMPT_CATEGORIES.includes(product.category)
  );
}

/** Số chữ tối thiểu để sản phẩm này được index (0 với nhóm được miễn). */
export function getMinIndexableWords(product) {
  return isWordCountExempt(product) ? 0 : MIN_INDEXABLE_WORDS;
}

/**
 * Điều kiện để trang sản phẩm được Google index và xuất hiện trong sitemap-products.xml:
 * `allowIndex === true` VÀ nội dung chi tiết từ 250 chữ trở lên
 * (nhóm Bảo hộ lao động, Phụ kiện & Quà tặng chỉ cần allowIndex).
 */
export function isProductIndexable(product) {
  if (!product || product.allowIndex !== true) return false;
  if (isWordCountExempt(product)) return true;
  return countProductContentWords(product.content) >= MIN_INDEXABLE_WORDS;
}

/** Cắt mô tả về tối đa `max` ký tự, ngắt ở ranh giới từ, thêm "…" khi bị cắt. */
export function truncateMetaDescription(text, max = 155) {
  const clean = String(text || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (clean.length <= max) return clean;

  const cut = clean.slice(0, max);
  // 1) Ưu tiên ranh giới câu (. ! ?) nếu câu giữ được ít nhất ~50% độ dài tối đa.
  let sentenceEnd = -1;
  const re = /[.!?](?=\s|$)/g;
  let m;
  while ((m = re.exec(cut)) !== null) sentenceEnd = m.index + 1;
  if (sentenceEnd >= max * 0.5) return cut.slice(0, sentenceEnd).trim();

  // 2) Không có câu phù hợp → cắt theo ranh giới từ, bỏ dấu câu treo ở cuối, không thêm "…".
  const nextIsBoundary = clean.length === max || /\s/.test(clean[max]);
  const lastSpace = cut.lastIndexOf(" ");
  const base = nextIsBoundary ? cut : lastSpace > 0 ? cut.slice(0, lastSpace) : cut;
  return base.replace(/[\s,;:–—(\-]+$/, "").trim();
}

/** Chuỗi ASCII an toàn cho SKU: bỏ dấu tiếng Việt, đ→d, IN HOA, nối bằng "-". */
export function toSkuToken(text) {
  return String(text || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toUpperCase();
}
