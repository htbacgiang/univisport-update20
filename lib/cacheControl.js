// 11/12/2026 (crawl bước 11): server gốc ~1,2s, lần đầu sau khi nghỉ tới ~5s. Giữ 300s "tươi" (sửa trong dashboard
// vẫn lên sau ~5 phút) nhưng cho Cloudflare trả bản cũ tới 1 ngày trong lúc lấy bản mới ở nền, và khi server gốc lỗi,
// để khách và Googlebot không phải chờ server gốc.
export const PUBLIC_CACHE_CONTROL =
  "public, s-maxage=300, stale-while-revalidate=86400, stale-if-error=86400";

/**
 * Set Cache-Control header on public SSR responses so that Cloudflare Edge
 * and reverse proxies cache the HTML for 300 seconds (ISR behavior) and serve
 * stale content for up to 1 day during background revalidation or origin errors.
 *
 * @param {import('http').ServerResponse | { setHeader: Function } | undefined} res
 */
export function setPublicCacheHeaders(res) {
  if (res && typeof res.setHeader === "function") {
    res.setHeader("Cache-Control", PUBLIC_CACHE_CONTROL);
  }
}

