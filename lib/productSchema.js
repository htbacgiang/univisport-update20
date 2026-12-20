// JSON-LD Product / ProductGroup cho trang /san-pham/[slug].
//
// - Màu giả "Màu 1", "Màu 2"... (CMS để trống tên) bị loại khỏi schema.
// - Tiền tố "Màu " trong tên màu bị bỏ ("Màu đen" → "Đen") để không ra "… - Màu Màu đen".
// - Một màu có thể có nhiều ảnh (nhiều phần tử colors cùng tên): mỗi màu chỉ tính một lần,
//   so khớp theo toSkuToken (bỏ dấu, không phân biệt hoa thường).
// - Từ 2 màu thật trở lên → ProductGroup + hasVariant (hasVariant chỉ hợp lệ trên ProductGroup).
//   Danh sách color và hasVariant sinh từ cùng một mảng nên luôn khớp nhau.
// - 0 hoặc 1 màu thật → Product đơn giản, không variant.
// - offers chỉ xuất khi sản phẩm có giá > 0 (trang cũng chỉ hiện giá trong trường hợp đó).
// - Không xuất aggregateRating/review (Sprint 0.5.1A).

import { toSkuToken } from "./productContent";

const SITE = "https://dongphucunivi.com";
const ORG_REF = { "@id": `${SITE}/#organization` };
const PLACEHOLDER_COLOR = /^màu\s*\d+$/i;

function cleanColorName(raw) {
  const name = String(raw || "").trim().replace(/\s+/g, " ");
  if (!name || PLACEHOLDER_COLOR.test(name)) return "";
  const stripped = name.replace(/^màu\s+/i, "");
  return stripped.charAt(0).toUpperCase() + stripped.slice(1);
}

/** Màu thật, mỗi màu một lần, giữ ảnh của lần xuất hiện đầu tiên. */
export function getRealColors(colors) {
  const seen = new Set();
  const out = [];
  for (const c of Array.isArray(colors) ? colors : []) {
    const name = cleanColorName(c?.name);
    const key = toSkuToken(name);
    if (!name || !key || seen.has(key)) continue;
    seen.add(key);
    out.push({ name, token: key, image: c?.image || "" });
  }
  return out;
}

/**
 * @param {object} args
 * @param {object} args.product      document sản phẩm (đã lean + JSON hoá)
 * @param {string} args.url          canonical URL của trang
 * @param {string[]} args.images     ảnh tuyệt đối, ảnh đầu là ảnh chính
 * @param {(u: string) => string} args.normalizeImg  chuyển ảnh tương đối thành URL tuyệt đối
 */
export function buildProductSchema({ product, url, images, normalizeImg = (u) => u }) {
  const sku = product.maSanPham || `SP${product._id}`; // maSanPham đã là ASCII (validate trong model)
  const sizes = Array.isArray(product.sizes)
    ? product.sizes.map((s) => (typeof s === "string" ? s.trim() : "")).filter(Boolean)
    : [];
  const material = typeof product.material === "string" ? product.material.trim() : "";

  const price = typeof product.price === "number" ? product.price : parseFloat(product.price);
  const hasPrice = Number.isFinite(price) && price > 0;
  const originalPrice =
    typeof product.originalPrice === "number" ? product.originalPrice : parseFloat(product.originalPrice);
  const offer = (withHighPrice) =>
    hasPrice
      ? {
          offers: {
            "@type": "Offer",
            url,
            priceCurrency: "VND",
            price,
            ...(withHighPrice && Number.isFinite(originalPrice) && originalPrice > price
              ? { highPrice: originalPrice }
              : {}),
            availability: "https://schema.org/InStock",
            priceValidUntil: `${new Date().getFullYear()}-12-31`,
            seller: ORG_REF,
          },
        }
      : {};

  const colors = getRealColors(product.colors);
  const shared = {
    "@context": "https://schema.org",
    "@id": `${url}#product`,
    name: product.name,
    url,
    image: images,
    ...(product.description ? { description: product.description } : {}),
    brand: { "@type": "Brand", name: "Đồng Phục Univi" },
    manufacturer: ORG_REF,
    ...(material ? { material } : {}),
    ...(sizes.length > 0 ? { size: sizes } : {}),
  };

  if (colors.length < 2) {
    return {
      ...shared,
      "@type": "Product",
      sku,
      ...(colors.length === 1 ? { color: colors[0].name } : {}),
      ...offer(true),
    };
  }

  return {
    ...shared,
    "@type": "ProductGroup",
    productGroupID: sku,
    variesBy: "https://schema.org/color",
    color: colors.map((c) => c.name),
    hasVariant: colors.map((c, i) => ({
      "@type": "Product",
      "@id": `${url}#variant-${i + 1}`,
      name: `${product.name} - Màu ${c.name}`,
      sku: `${sku}-${c.token}`,
      inProductGroupWithID: sku,
      image: normalizeImg(c.image) || images[0],
      color: c.name,
      ...(material ? { material } : {}),
      ...(sizes.length > 0 ? { size: sizes } : {}),
      ...offer(false),
    })),
  };
}
