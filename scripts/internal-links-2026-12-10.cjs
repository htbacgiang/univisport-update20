#!/usr/bin/env node
// Bước 10 (10/12/2026) — liên kết nội bộ.
//
//   node scripts/internal-links-2026-12-10.cjs              # xem trước (mặc định, = --dry-run): in báo cáo, không ghi
//   node scripts/internal-links-2026-12-10.cjs --apply      # chỉ phần 1: sao lưu rồi thay href
//
// Phần 1 (sửa khi --apply): quét posts.content + posts.faqs[].answer, products.content + products.faqs[].answer,
//   feedbacks.overview, categoryarticles.content. Chỉ thay GIÁ TRỊ href khi biết đích chính xác:
//   - redirect : URL đi qua redirect thật (next.config.js gồm lib/siloRedirects.js + POSTS_MOVED_TO_BLOG,
//                collection `redirects` của slug bài đổi tên, dấu / cuối) → đích cuối cùng.
//   - relative : href tương đối thiếu "/" đầu (vd "cong-nghe-uni-dry"), hoặc slug bị biến thành tên miền
//                ("https://cong-nghe-uni-dry/") → "/cong-nghe-uni-dry" nếu URL đó tồn tại.
//   - host     : http:// hoặc www.dongphucunivi.com → https://dongphucunivi.com (giữ nguyên đường dẫn).
//   - google   : link bọc https://www.google.com/url?q=<URL nội bộ> → URL nội bộ.
//   Khi --apply, đích phải trả HTTP 200 trên dongphucunivi.com (không theo redirect), nếu không thì chỉ báo cáo.
//   Không sửa: 404, bài nháp, URL không xác định → báo cáo để quyết tay.
// Phần 2–4: CHỈ BÁO CÁO (bài thiếu link về trang danh mục, trang ít link trỏ tới, khối bài liên quan).
//
// An toàn: tự kiểm tra nội dung mới = nội dung cũ khi bỏ giá trị mọi href; sao lưu nội dung cũ vào
// backups/internal-links-2026-12-10/ trước khi ghi; chỉ ghi khi bản ghi còn y như lúc đọc.

const fs = require("fs");
const path = require("path");
const https = require("https");
const { connect, disconnect, timestamp } = require("./lib/db.cjs");
const { loadContext, parseHref, unwrapGoogle, resolvePath } = require("./lib/linkResolver.cjs");
const { postPath } = require("../lib/slugFixes.js");
const { SILOS, getPillarForPost } = require("../lib/siloConfig.js");
const { REDIRECT_SOURCE_POST_SLUGS } = require("../lib/siloRedirects.js");
const { rankSameSilo, groupPillarPosts } = require("../lib/siloPostsCore.js");
const { impressionsOf } = require("../data/gscImpressions.js");
const { getShowcaseSlugs } = require("../lib/projectShowcase.js");

const APPLY = process.argv.includes("--apply");
const ROOT = path.join(__dirname, "..");
const SITE = "https://dongphucunivi.com";
const REPORT_DIR = path.join(ROOT, "reports", "internal-links", "2026-12-10");

// Trang doanh nghiệp: bài silo doanh-nghiep link về trang nào trong nhóm này cũng tính là "về danh mục".
const ENTERPRISE_PAGES = [
  "/dong-phuc-doanh-nghiep", "/dong-phuc-polo", "/dong-phuc-so-mi", "/dong-phuc-vest-cong-so",
  "/dong-phuc-teambuilding", "/bao-ho-lao-dong", "/phu-kien-qua-tang-doanh-nghiep", "/dong-phuc-ao-thun-doanh-nghiep",
];
// Trang danh mục (để báo cáo phần 3, 4).
const CATEGORY_PAGES = [
  "/dong-phuc-the-thao", "/dong-phuc-gym", "/dong-phuc-yoga", "/dong-phuc-pilates", "/dong-phuc-pickleball",
  "/dong-phuc-jumping-trampoline", "/dong-phuc-chay-bo", "/dong-phuc-mma", "/dong-phuc-golf-tennis", "/dong-phuc-ao-gio",
  ...ENTERPRISE_PAGES, "/chat-lieu-vai", "/xuong-may-dong-phuc-univi",
];

const HREF_RE = /href\s*=\s*(["'])(.*?)\1/gi;
const A_RE = /<a\b[^>]*?href\s*=\s*(["'])(.*?)\1[^>]*>([\s\S]*?)<\/a>/gi;
const stripHrefs = (html) => String(html || "").replace(HREF_RE, (m, q) => `href=${q}${q}`);
const textOf = (html) => String(html || "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
const csvEscape = (v) => {
  const s = v === undefined || v === null ? "" : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const writeCsv = (file, header, rows) =>
  fs.writeFileSync(file, "﻿" + [header, ...rows].map((r) => r.map(csvEscape).join(",")).join("\r\n") + "\r\n");

/** Bảng in ra console: mảng object → cột cố định, cắt chữ dài. */
function table(rows, cols, max = 60) {
  if (!rows.length) return console.log("  (không có)");
  const cut = (v) => { const s = String(v ?? ""); return s.length > max ? s.slice(0, max - 1) + "…" : s; };
  const w = cols.map((c) => Math.max(c.length, ...rows.map((r) => cut(r[c]).length)));
  const line = (vals) => "  " + vals.map((v, i) => v.padEnd(w[i])).join(" | ");
  console.log(line(cols));
  console.log("  " + w.map((n) => "-".repeat(n)).join("-|-"));
  for (const r of rows) console.log(line(cols.map((c) => cut(r[c]))));
}

/** Đi hết chuỗi redirect, kể cả redirect slug bài trong DB (collection `redirects`). */
function resolveFull(ctx, pathname) {
  let p = pathname;
  let hops = [];
  for (let i = 0; i < 6; i++) {
    const r = resolvePath(ctx, p);
    if (r.status === "redirect") { hops.push(r.note); p = r.to; continue; }
    const m = /^\/(?:bai-viet\/)?([^/]+)$/.exec(p);
    const dbTo = r.status === "not_found" && m ? ctx.dbRedirects.get(m[1]) : null;
    if (dbTo && dbTo !== p) { hops.push("redirect-db"); p = dbTo; continue; }
    return hops.length ? { status: r.status === "ok" ? "redirect" : r.status, to: p, note: hops.join("+") } : r;
  }
  return { status: "unknown", to: p, note: "chuỗi redirect quá dài" };
}

/** Phân loại một href. Trả { kind, status, path, newHref, note } ; null nếu không phải link nội bộ. */
function classify(ctx, href) {
  const raw = String(href || "").trim();
  let kind = "internal";
  let h = raw;
  const g = unwrapGoogle(h);
  if (g) { kind = "google"; h = g; }

  // "https://cong-nghe-uni-dry/": trình soạn thảo biến slug thành tên miền (host không có dấu chấm) → slug nội bộ.
  const bogus = /^https?:\/\/([a-z0-9][a-z0-9-]*)(\/[^?#]*)?([?#].*)?$/i.exec(h);
  if (bogus && bogus[1].toLowerCase() !== "localhost") {
    kind = "relative";
    h = "/" + bogus[1] + (bogus[2] && bogus[2] !== "/" ? bogus[2] : "") + (bogus[3] || "");
  }

  let parsed = parseHref(h);
  if (!parsed) {
    // Link tương đối thiếu "/" đầu: "abc", "./abc" — trình duyệt hiểu theo URL trang hiện tại → thường 404.
    if (/^(\.\/)?[a-z0-9][a-z0-9-]*(\/[a-z0-9-]+)*\/?([?#].*)?$/i.test(h) && !/^(https?|mailto|tel|javascript|data):/i.test(h)) {
      kind = "relative";
      parsed = parseHref("/" + h.replace(/^\.\//, ""));
    } else return null;
  }
  const { origin, pathname, suffix } = parsed;
  const hostFix = /^http:\/\//i.test(origin) || /\/\/www\./i.test(origin);
  const res = resolveFull(ctx, pathname);
  const finalPath = res.status === "redirect" ? res.to : pathname;
  const base = origin ? SITE : "";

  if (res.status === "ok" || res.status === "redirect") {
    const changed = kind !== "internal" || res.status === "redirect" || hostFix;
    if (!changed) return { kind, status: "ok", path: pathname };
    const status = res.status === "redirect" ? "redirect" : kind === "relative" ? "relative" : kind === "google" ? "google" : "host";
    return { kind, status, path: finalPath, newHref: `${base}${finalPath}${suffix}`, note: [res.note, hostFix && "host", kind !== "internal" && kind].filter(Boolean).join("+") };
  }
  return { kind, status: kind === "relative" ? "relative_not_found" : res.status, path: res.to || pathname, note: res.note || "" };
}

function headStatus(url) {
  return new Promise((resolve) => {
    const req = https.request(url, { method: "HEAD", timeout: 30000, headers: { "User-Agent": "univi-internal-links-check" } }, (res) => {
      res.resume();
      resolve(res.statusCode);
    });
    req.on("timeout", () => { req.destroy(); resolve(0); });
    req.on("error", () => resolve(0));
    req.end();
  });
}

/** Các trường HTML của một bản ghi: [{ key, get, set }]. */
function htmlFields(collection, doc) {
  const out = [];
  const main = { posts: "content", products: "content", categoryarticles: "content", feedbacks: "overview" }[collection];
  if (typeof doc[main] === "string") out.push({ key: main, html: doc[main] });
  if (Array.isArray(doc.faqs)) doc.faqs.forEach((f, i) => typeof f?.answer === "string" && out.push({ key: `faqs.${i}.answer`, html: f.answer }));
  return out;
}

function docUrl(collection, doc) {
  if (collection === "posts") return postPath(doc);
  if (collection === "products") return `/san-pham/${doc.slug}`;
  if (collection === "feedbacks") return `/feedback/${doc.slug}`;
  return `(bài danh mục) ${doc.category || doc.slug || doc._id}`;
}

(async () => {
  const db = await connect();
  const ctx = await loadContext(db);

  // Redirect slug bài trong DB: slug cũ → đường dẫn hiện tại của bài (nếu bài còn và đã đăng).
  ctx.dbRedirects = new Map();
  const postsById = new Map((await db.collection("posts").find({}, { projection: { slug: 1, isDirectPost: 1, isDraft: 1 } }).toArray()).map((p) => [String(p._id), p]));
  for (const r of await db.collection("redirects").find({}).toArray()) {
    const p = postsById.get(String(r.post));
    if (p && !p.isDraft && p.slug !== r.from) ctx.dbRedirects.set(r.from, postPath(p));
  }

  const proj = { slug: 1, title: 1, name: 1, content: 1, overview: 1, faqs: 1, isDraft: 1, isDirectPost: 1, silo: 1, cluster: 1, parentUrl: 1, siloRole: 1, isCaseStudy: 1, allowIndex: 1, category: 1, productLine: 1, createdAt: 1, thumbnail: 1 };
  const sources = {
    posts: await db.collection("posts").find({}, { projection: proj }).toArray(),
    products: await db.collection("products").find({}, { projection: proj }).toArray(),
    feedbacks: await db.collection("feedbacks").find({}, { projection: proj }).toArray(),
    categoryarticles: await db.collection("categoryarticles").find({}, { projection: proj }).toArray(),
  };

  // Bài nháp, hoặc URL bài đã có redirect 301 (bài đã gộp, kể cả bài cấp gốc) → không còn là trang đang sống.
  const isGone = (p) => p.isDraft || REDIRECT_SOURCE_POST_SLUGS.includes(p.slug) || ctx.exact.has(postPath(p).toLowerCase());

  // ── Phần 1 + thu thập link cho phần 2, 3 ──────────────────────────────────────
  const findings = [];
  const plan = []; // { collection, doc, updates: {key: newHtml}, changes: [...] }
  const inbound = new Map(); // path → Set(source url)
  const outLinks = new Map(); // "collection:_id" → [{ path, anchor }]

  for (const [collection, docs] of Object.entries(sources)) {
    for (const doc of docs) {
      const isLiveSource = !(collection === "posts" && isGone(doc));
      const src = docUrl(collection, doc);
      const links = [];
      const updates = {};
      const changes = [];
      for (const { key, html } of htmlFields(collection, doc)) {
        // Anchor text cho báo cáo
        const anchors = new Map();
        for (const m of html.matchAll(A_RE)) if (!anchors.has(m[2])) anchors.set(m[2], textOf(m[3]));
        let changed = false;
        const next = html.replace(HREF_RE, (whole, q, href) => {
          const c = classify(ctx, href);
          if (!c) return whole;
          links.push({ path: c.path, anchor: anchors.get(href) || "" });
          if (c.status === "ok") return whole;
          const row = { collection, source: src, isDraft: !!doc.isDraft, field: key, status: c.status, href, newHref: c.newHref || "", anchor: anchors.get(href) || "", note: c.note };
          findings.push(row);
          if (c.newHref && c.newHref !== href) { changed = true; changes.push(row); return `href=${q}${c.newHref}${q}`; }
          return whole;
        });
        if (changed) {
          if (stripHrefs(next) !== stripHrefs(html)) throw new Error(`[${src}] structure_ok sai ở ${key} — dừng`);
          updates[key] = next;
        }
      }
      if (Object.keys(updates).length) plan.push({ collection, doc, updates, changes });
      outLinks.set(`${collection}:${doc._id}`, links);
      if (isLiveSource) {
        for (const l of links) {
          if (l.path === src) continue;
          if (!inbound.has(l.path)) inbound.set(l.path, new Set());
          inbound.get(l.path).add(src);
        }
      }
    }
  }

  fs.mkdirSync(REPORT_DIR, { recursive: true });
  writeCsv(path.join(REPORT_DIR, "1-link-can-sua.csv"), ["collection", "trang_nguon", "nhap", "truong", "trang_thai", "href_cu", "href_moi", "anchor", "ghi_chu"],
    findings.map((f) => [f.collection, f.source, f.isDraft ? "nháp" : "", f.field, f.status, f.href, f.newHref, f.anchor, f.note]));

  console.log("\n══ PHẦN 1 — LINK CẦN SỬA ══");
  const byStatus = {};
  for (const f of findings) byStatus[f.status] = (byStatus[f.status] || 0) + 1;
  table(Object.entries(byStatus).map(([status, n]) => ({ "trạng thái": status, "số link": n, "tự sửa": ["redirect", "relative", "host", "google"].includes(status) ? "có" : "không — báo cáo" })), ["trạng thái", "số link", "tự sửa"]);
  console.log("\nLink sẽ được sửa (gộp theo href):");
  const fixGroups = new Map();
  for (const f of findings.filter((x) => x.newHref)) {
    const k = `${f.href}→${f.newHref}`;
    if (!fixGroups.has(k)) fixGroups.set(k, { "href cũ": f.href.replace(SITE, ""), "href mới": f.newHref.replace(SITE, ""), "loại": f.status, "số trang": new Set() });
    fixGroups.get(k)["số trang"].add(f.source);
  }
  table([...fixGroups.values()].map((g) => ({ ...g, "số trang": g["số trang"].size })).sort((a, b) => b["số trang"] - a["số trang"]), ["href cũ", "href mới", "loại", "số trang"], 70);
  console.log("\nLink KHÔNG tự sửa (404 / nháp / không xác định) — quyết tay:");
  table(findings.filter((x) => !x.newHref).map((f) => ({ "trang nguồn": f.source + (f.isDraft ? " (nháp)" : ""), "trạng thái": f.status, href: f.href.replace(SITE, ""), anchor: f.anchor })), ["trang nguồn", "trạng thái", "href", "anchor"], 55);

  // ── Phần 2 — bài thiếu link về trang danh mục của nhóm ─────────────────────────
  const livePosts = sources.posts.filter((p) => !isGone(p));
  const missing = [];
  const unclassified = [];
  for (const p of livePosts) {
    const pillar = getPillarForPost(p);
    if (!pillar) { unclassified.push({ "bài": postPath(p), silo: p.silo || "(chưa có)" }); continue; }
    const targets = p.silo === "doanh-nghiep" ? ENTERPRISE_PAGES : [pillar.url];
    const links = outLinks.get(`posts:${p._id}`) || [];
    const hit = links.find((l) => targets.includes(l.path));
    if (!hit && postPath(p) !== pillar.url) missing.push({ "bài": postPath(p), silo: p.silo, "trang danh mục": p.silo === "doanh-nghiep" ? "/dong-phuc-vest-cong-so | /dong-phuc-polo | …" : pillar.url, "anchor gợi ý": pillar.name.toLowerCase(), title: p.title });
  }
  writeCsv(path.join(REPORT_DIR, "2-bai-thieu-link-danh-muc.csv"), ["bai", "silo", "trang_danh_muc", "anchor_goi_y", "tieu_de"], missing.map((m) => [m["bài"], m.silo, m["trang danh mục"], m["anchor gợi ý"], m.title]));
  console.log(`\n══ PHẦN 2 — BÀI CHƯA CÓ LINK VỀ TRANG DANH MỤC (${missing.length}/${livePosts.length} bài đang đăng) ══`);
  const bySilo = {};
  for (const m of missing) bySilo[m.silo] = (bySilo[m.silo] || 0) + 1;
  table(Object.entries(bySilo).map(([silo, n]) => ({ silo, "số bài thiếu": n, "tổng bài silo": livePosts.filter((p) => p.silo === silo).length })), ["silo", "số bài thiếu", "tổng bài silo"]);
  table(missing, ["bài", "trang danh mục", "anchor gợi ý"], 75);
  console.log(`\nBài chưa phân loại silo / silo "none" (không xác định được trang danh mục): ${unclassified.length}`);
  table(unclassified, ["bài", "silo"], 80);

  // ── Phần 3 — số link nội bộ trỏ tới từng trang (chỉ link trong nội dung DB) ───────
  const pages = [
    ...livePosts.map((p) => ({ url: postPath(p), loai: p.isCaseStudy || p.siloRole === "Case study" ? "case study" : "bài viết" })),
    ...sources.products.filter((p) => p.allowIndex === true).map((p) => ({ url: `/san-pham/${p.slug}`, loai: `sản phẩm (${p.category})` })),
    ...sources.feedbacks.map((f) => ({ url: `/feedback/${f.slug}`, loai: "feedback" })),
    ...CATEGORY_PAGES.map((u) => ({ url: u, loai: "danh mục" })),
  ];
  // Link từ khối tự động (cùng logic trang đang chạy, lib/siloPostsCore.js):
  //  - "Bài cùng chủ đề" (4 bài) trên mỗi trang /bai-viet/[slug];
  //  - khối "Bài viết liên quan" (tối đa 12) trên trang pillar có getPillarSiloPosts;
  //  - khối "dự án liên quan" (3 feedback cùng danh mục) trên trang /feedback/[slug].
  const auto = new Map();
  const addAuto = (to, from) => { if (to === from) return; if (!auto.has(to)) auto.set(to, new Set()); auto.get(to).add(from); };
  const byNewest = [...livePosts].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  for (const p of livePosts) {
    if (!postPath(p).startsWith("/bai-viet/") || !p.silo || p.silo === "none") continue;
    for (const c of rankSameSilo(p, byNewest.filter((x) => x.silo === p.silo), 4)) addAuto(c.url, postPath(p));
  }
  // Khối "Dự án thực tế" (lib/projectShowcase.js) trên trang danh mục có khối bài liên quan.
  for (const url of CATEGORY_PAGES) for (const s of getShowcaseSlugs(url)) addAuto(`/feedback/${s}`, url);
  for (const s of getShowcaseSlugs("/dong-phuc-doanh-nghiep")) for (const u of ENTERPRISE_PAGES) addAuto(`/feedback/${s}`, u);

  // Link viết cứng trong code trang công khai (components/, pages/, lib/; bỏ api, dashboard, backend, editor).
  const CODE_LINK_RE = /(["'`])((?:https?:\/\/(?:www\.)?dongphucunivi\.com)?\/(?:bai-viet\/|feedback\/|san-pham\/|dong-phuc|[a-z0-9-]+)[^"'`\s{}$]*)\1/g;
  const SKIP_CODE = /[\\/](api|dashboard|backend|admin|editor)[\\/]/;
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    if (SKIP_CODE.test(full + path.sep)) return [];
    return e.isDirectory() ? walk(full) : /\.(jsx?|tsx?)$/.test(e.name) ? [full] : [];
  });
  for (const file of ["components", "pages", "lib"].flatMap((d) => walk(path.join(ROOT, d)))) {
    const src = fs.readFileSync(file, "utf8");
    for (const m of src.matchAll(CODE_LINK_RE)) {
      const parsed = parseHref(m[2]);
      if (!parsed) continue;
      const r = resolveFull(ctx, parsed.pathname);
      addAuto(r.status === "redirect" ? r.to : parsed.pathname, `code:${path.relative(ROOT, file)}`);
    }
  }

  // Trang /feedback/[slug]: 3 feedback cùng category theo thứ tự lưu (Feedback.find(...).limit(3), không sort).
  for (const f of sources.feedbacks) {
    sources.feedbacks.filter((x) => String(x._id) !== String(f._id) && x.category === f.category).slice(0, 3)
      .forEach((x) => addAuto(`/feedback/${x.slug}`, `/feedback/${f.slug}`));
  }
  const pillarPagesWithBlock = new Set();
  for (const url of CATEGORY_PAGES) {
    const dir = path.join(ROOT, "pages", url.slice(1));
    const file = ["index.js", "index.jsx", "index.tsx"].map((f) => path.join(dir, f)).find((f) => fs.existsSync(f));
    if (file && /getPillarSiloPosts/.test(fs.readFileSync(file, "utf8"))) pillarPagesWithBlock.add(url);
  }
  for (const url of pillarPagesWithBlock) {
    const byImpressions = [...byNewest].sort((a, b) => impressionsOf(postPath(b)) - impressionsOf(postPath(a)));
    const g = groupPillarPosts(url, byImpressions, { limit: 12 });
    if (!g) continue;
    for (const c of [...g.subPillars, ...g.clusters.flatMap((x) => x.posts), ...g.caseStudies]) addAuto(c.url, url);
  }

  const counts = pages.map((pg) => {
    const n = inbound.get(pg.url)?.size || 0;
    const a = auto.get(pg.url)?.size || 0;
    return { ...pg, n, a, total: new Set([...(inbound.get(pg.url) || []), ...(auto.get(pg.url) || [])]).size };
  });
  writeCsv(path.join(REPORT_DIR, "3-so-link-tro-toi.csv"), ["url", "loai", "link_trong_noi_dung", "link_tu_khoi_tu_dong", "tong_trang_link_toi"], counts.sort((a, b) => a.total - b.total || a.n - b.n).map((c) => [c.url, c.loai, c.n, c.a, c.total]));
  const weak = counts.filter((c) => c.total <= 1);
  console.log(`\n══ PHẦN 3 — TRANG CÓ 0–1 TRANG LINK TRỎ TỚI (${weak.length}/${counts.length} trang) ══`);
  console.log("  Đếm: link trong nội dung DB + link viết cứng trong code + khối tự động ('Bài cùng chủ đề', 'Bài viết liên quan',");
  console.log("  'Dự án thực tế' trên trang danh mục, 'dự án liên quan' trên feedback). Mỗi file code tính là 1 trang nguồn.");
  console.log("  Chưa tính: lưới sản phẩm trên trang danh mục, danh sách /feedback, /bai-viet — bước 11 (Screaming Frog) đo đủ.");
  console.log(`  Chỉ trong nội dung: ${counts.filter((c) => c.n <= 1).length}/${counts.length} trang có 0–1 link.`);
  const byType = {};
  for (const c of weak) byType[c.loai] = (byType[c.loai] || 0) + 1;
  table(Object.entries(byType).map(([loai, n]) => ({ "loại": loai, "số trang 0–1 link": n, "tổng": counts.filter((c) => c.loai === loai).length })), ["loại", "số trang 0–1 link", "tổng"]);
  table(weak.filter((c) => !c.loai.startsWith("sản phẩm")).map((c) => ({ url: c.url, "loại": c.loai, "nội dung": c.n, "khối tự động": c.a })), ["url", "loại", "nội dung", "khối tự động"], 85);
  console.log(`  + ${weak.filter((c) => c.loai.startsWith("sản phẩm")).length} sản phẩm đang index có 0–1 link từ nội dung (xem 3-so-link-tro-toi.csv).`);

  // ── Phần 4 — khối "Bài viết liên quan" trên trang danh mục ──────────────────────
  console.log("\n══ PHẦN 4 — KHỐI BÀI VIẾT LIÊN QUAN TRÊN TRANG DANH MỤC ══");
  const rows4 = [];
  for (const url of CATEGORY_PAGES) {
    const dir = path.join(ROOT, "pages", url.slice(1));
    const file = ["index.js", "index.jsx", "index.tsx"].map((f) => path.join(dir, f)).find((f) => fs.existsSync(f));
    let src = file ? fs.readFileSync(file, "utf8") : "";
    if (/createEnterpriseFlatGetServerSideProps/.test(src)) src += fs.readFileSync(path.join(ROOT, "lib", "enterpriseFlatPageProps.js"), "utf8");
    const silo = SILOS.find((s) => s.pillarUrl === url);
    const pool = silo ? livePosts.filter((p) => p.silo === silo.key).length
      : ENTERPRISE_PAGES.includes(url) ? livePosts.filter((p) => p.silo === "doanh-nghiep").length
      : livePosts.filter((p) => p.silo === "the-thao-khac" && p.parentUrl === url).length;
    // Trang không có file riêng = bài cấp gốc, phục vụ bởi pages/[slug].tsx (có getPillarSiloPosts).
    const rootPost = !file && livePosts.some((p) => postPath(p) === url);
    if (rootPost) src = fs.readFileSync(path.join(ROOT, "pages", "[slug].tsx"), "utf8");
    rows4.push({ "trang": url, "có khối": /getPillarSiloPosts|SiloRelatedPosts/.test(src) ? (rootPost ? "có (bài cấp gốc)" : "có") : file ? "CHƯA" : "(không có trang)", "bài cùng nhóm": pool });
  }
  table(rows4, ["trang", "có khối", "bài cùng nhóm"]);

  console.log(`\nBáo cáo CSV: ${path.relative(ROOT, REPORT_DIR)}/`);

  // ── Ghi (chỉ phần 1) ──────────────────────────────────────────────────────────
  if (!APPLY) {
    console.log(`\nXem trước: ${plan.length} bản ghi, ${plan.reduce((n, p) => n + p.changes.length, 0)} link sẽ được sửa. Thêm --apply để ghi.`);
    return disconnect();
  }

  // Đích phải trả 200 trên site thật.
  const targets = [...new Set(plan.flatMap((p) => p.changes.map((c) => c.newHref.startsWith("http") ? c.newHref : SITE + c.newHref).map((u) => u.split("#")[0])))];
  const live = new Map();
  for (const u of targets) live.set(u, await headStatus(u));
  const bad = [...live].filter(([, s]) => s !== 200);
  if (bad.length) {
    console.log("\nĐích KHÔNG trả 200 — bỏ qua các link này:");
    bad.forEach(([u, s]) => console.log(`  ${s || "lỗi"}  ${u}`));
  }
  const okHref = (h) => live.get((h.startsWith("http") ? h : SITE + h).split("#")[0]) === 200;

  const dir = path.join(ROOT, "backups", "internal-links-2026-12-10");
  fs.mkdirSync(dir, { recursive: true });
  const backup = path.join(dir, `before-${timestamp()}.json`);
  fs.writeFileSync(backup, JSON.stringify(plan.map(({ collection, doc, updates }) => ({ collection, _id: doc._id, fields: Object.fromEntries(Object.keys(updates).map((k) => [k, k.startsWith("faqs.") ? doc.faqs[+k.split(".")[1]].answer : doc[k]])) })), null, 1));
  console.log(`Sao lưu: ${path.relative(ROOT, backup)}`);

  let written = 0, linksFixed = 0;
  for (const { collection, doc, changes } of plan) {
    // Áp lại chỉ những thay đổi có đích 200.
    const keep = new Set(changes.filter((c) => okHref(c.newHref)).map((c) => `${c.field}|${c.href}`));
    if (!keep.size) continue;
    const $set = {};
    const filter = { _id: doc._id };
    for (const { key, html } of htmlFields(collection, doc)) {
      let n = 0;
      const next = html.replace(HREF_RE, (whole, q, href) => {
        if (!keep.has(`${key}|${href}`)) return whole;
        const c = classify(ctx, href);
        if (!c?.newHref) return whole;
        n++;
        return `href=${q}${c.newHref}${q}`;
      });
      if (!n) continue;
      if (stripHrefs(next) !== stripHrefs(html)) throw new Error(`[${docUrl(collection, doc)}] structure_ok sai — dừng`);
      $set[key] = next;
      filter[key] = html; // chỉ ghi nếu chưa bị sửa từ lúc đọc
      linksFixed += n;
    }
    if (!Object.keys($set).length) continue;
    $set.updatedAt = new Date();
    const res = await db.collection(collection).updateOne(filter, { $set });
    if (res.modifiedCount !== 1) throw new Error(`${docUrl(collection, doc)} vừa bị sửa ở nơi khác — dừng. Chạy lại.`);
    written++;
  }
  console.log(`\nĐã ghi ${written} bản ghi, sửa ${linksFixed} link.`);
  await disconnect();
})().catch(async (e) => {
  console.error("Lỗi:", e.message);
  await disconnect().catch(() => {});
  process.exit(1);
});
