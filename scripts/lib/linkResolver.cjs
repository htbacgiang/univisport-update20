// Phân loại một link nội bộ: ok | redirect (đích chính xác) | not_found | unknown.
// Dựa trên: redirect thật trong next.config.js, bài/sản phẩm/tác giả/feedback trong DB, route tĩnh trong pages/.
// KHÔNG suy đoán theo slug gần giống — chỉ sửa khi biết đích chính xác.
const fs = require("fs");
const path = require("path");
const { postPath } = require("../../lib/slugFixes.js");

const ROOT = path.join(__dirname, "..", "..");
const SITE_HOSTS = ["dongphucunivi.com", "www.dongphucunivi.com"];

/** Route tĩnh từ thư mục pages/ (bỏ api, dashboard, route động). */
function staticRoutes() {
  const out = new Set(["/"]);
  const walk = (dir, prefix) => {
    for (const name of fs.readdirSync(dir)) {
      const full = path.join(dir, name);
      if (fs.statSync(full).isDirectory()) {
        if (["api", "dashboard"].includes(name) || name.startsWith("[") || name.startsWith("_")) continue;
        walk(full, `${prefix}/${name}`);
      } else if (/\.(jsx?|tsx?)$/.test(name) && !name.startsWith("_") && !name.startsWith("[")) {
        const base = name.replace(/\.(jsx?|tsx?)$/, "");
        out.add(base === "index" ? prefix || "/" : `${prefix}/${base}`);
      }
    }
  };
  walk(path.join(ROOT, "pages"), "");
  return out;
}

async function loadContext(db) {
  const nextConfig = require(path.join(ROOT, "next.config.js"));
  const redirects = await nextConfig.redirects();
  const exact = new Map();
  const prefix = [];
  for (const r of redirects) {
    if (r.source.endsWith("/:path*")) prefix.push([r.source.replace("/:path*", ""), r.destination.replace("/:path*", "")]);
    else exact.set(r.source.toLowerCase(), r.destination);
  }
  const posts = await db.collection("posts").find({}, { projection: { slug: 1, isDirectPost: 1, isDraft: 1, title: 1 } }).toArray();
  const publishedPostUrls = new Set(posts.filter((p) => !p.isDraft).map((p) => postPath(p)));
  const draftPostUrls = new Set(posts.filter((p) => p.isDraft).map((p) => postPath(p)));
  const productSlugs = new Set((await db.collection("products").find({}, { projection: { slug: 1 } }).toArray()).map((p) => p.slug));
  const authorSlugs = new Set((await db.collection("authors").find({}, { projection: { slug: 1 } }).toArray()).map((a) => a.slug));
  const feedbackSlugs = new Set((await db.collection("feedbacks").find({}, { projection: { slug: 1 } }).toArray()).map((f) => f.slug));
  return { exact, prefix, publishedPostUrls, draftPostUrls, productSlugs, authorSlugs, feedbackSlugs, statics: staticRoutes() };
}

/** Tách href thành { internal, origin, pathname, suffix } ; null nếu không phải link nội bộ. */
function parseHref(href) {
  if (typeof href !== "string") return null;
  const h = href.trim();
  if (!h || h.startsWith("#") || /^(mailto|tel|javascript|data):/i.test(h)) return null;
  let origin = "";
  let rest = h;
  const m = /^(https?:)?\/\/([^/?#]+)(.*)$/i.exec(h);
  if (m) {
    if (!SITE_HOSTS.includes(m[2].toLowerCase())) return null;
    origin = h.slice(0, h.length - m[3].length);
    rest = m[3] || "/";
  } else if (!h.startsWith("/")) {
    return null; // link tương đối kiểu "abc" — không xử lý
  }
  const idx = rest.search(/[?#]/);
  const pathname = idx === -1 ? rest : rest.slice(0, idx);
  const suffix = idx === -1 ? "" : rest.slice(idx);
  return { origin, pathname: pathname || "/", suffix };
}

/** Link Google bọc (https://www.google.com/url?q=<url nội bộ>) → URL nội bộ thật. */
function unwrapGoogle(href) {
  const m = /^https?:\/\/(www\.)?google\.[a-z.]+\/url\?(.*)$/i.exec(href || "");
  if (!m) return null;
  const params = new URLSearchParams(m[2].replace(/&amp;/g, "&"));
  const q = params.get("q") || params.get("url");
  return q && parseHref(q) ? q : null;
}

/**
 * @returns {{ status: "ok"|"redirect"|"not_found"|"draft"|"unknown", to?: string, note?: string }}
 * `to` (khi redirect) là pathname đích cuối cùng (đã đi hết chuỗi redirect).
 */
function resolvePath(ctx, pathname) {
  let p = pathname;
  const hops = [];
  // Dấu / cuối → Next 308 về bản không có /
  if (p.length > 1 && p.endsWith("/")) { p = p.replace(/\/+$/, ""); hops.push("trailing-slash"); }
  for (let i = 0; i < 5; i++) {
    const dest = ctx.exact.get(p.toLowerCase());
    if (dest) { p = dest; hops.push("redirect"); continue; }
    const pre = ctx.prefix.find(([src]) => p === src || p.startsWith(src + "/"));
    if (pre) { p = pre[1] + p.slice(pre[0].length); hops.push("redirect"); continue; }
    break;
  }
  const exists = existence(ctx, p);
  if (hops.length) {
    return exists === "ok" ? { status: "redirect", to: p, note: hops.join("+") } : { status: exists, to: p, note: `redirect tới URL ${exists}` };
  }
  return { status: exists };
}

function existence(ctx, p) {
  if (ctx.statics.has(p)) return "ok";
  try {
    const file = path.join(ROOT, "public", decodeURIComponent(p));
    if (p !== "/" && fs.existsSync(file) && fs.statSync(file).isFile()) return "ok";
  } catch (_) { /* tên file lạ → bỏ qua */ }
  if (ctx.publishedPostUrls.has(p)) return "ok";
  if (ctx.draftPostUrls.has(p)) return "draft";
  let m;
  if ((m = /^\/san-pham\/([^/]+)$/.exec(p))) return ctx.productSlugs.has(decodeURIComponent(m[1])) ? "ok" : "not_found";
  if ((m = /^\/tac-gia\/([^/]+)$/.exec(p))) return ctx.authorSlugs.has(m[1]) ? "ok" : "not_found";
  if ((m = /^\/feedback\/([^/]+)$/.exec(p))) return ctx.feedbackSlugs.has(m[1]) ? "ok" : "not_found";
  if (/^\/bai-viet\/[^/]+$/.test(p)) return "not_found";
  if (/^\/[^/]+$/.test(p)) return "not_found"; // /[slug] chỉ phục vụ bài cấp gốc
  if (/^\/(dong-phuc-gym|dong-phuc-doanh-nghiep)\//.test(p)) return "unknown"; // route động danh mục con
  if (/^\/(images|videos|fonts|_next|uploads)\//.test(p) || /\.[a-z0-9]{2,5}$/i.test(p)) return "unknown"; // file tĩnh
  return "unknown";
}

module.exports = { loadContext, parseHref, unwrapGoogle, resolvePath };
