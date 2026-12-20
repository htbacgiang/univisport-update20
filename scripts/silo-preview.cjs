#!/usr/bin/env node
// Xem trước khối liên kết silo NHƯ THỂ đã chạy migration — CHỈ ĐỌC DB, ghép giá trị CSV trong bộ nhớ.
//   node scripts/silo-preview.cjs                 # tóm tắt tất cả pillar + 1 bài mẫu mỗi silo
//   node scripts/silo-preview.cjs --post=<slug>   # chi tiết "Bài cùng chủ đề" của 1 bài
const { connect, disconnect } = require("./lib/db.cjs");
const { readSiloCsv } = require("./lib/siloCsv.cjs");
const { postPath } = require("../lib/slugFixes.js");
const { SILOS, OTHER_SPORT_PILLARS, getPillarForPost, getPillarName } = require("../lib/siloConfig.js");
const { rankSameSilo, groupPillarPosts } = require("../lib/siloPostsCore.js");

const postArg = (process.argv.find((a) => a.startsWith("--post=")) || "").slice(7);

(async () => {
  const { rows } = readSiloCsv();
  const byUrl = new Map(rows.filter((r) => r.redirect_status !== "enable_now").map((r) => [r.url, r]));
  const db = await connect();
  const raw = await db.collection("posts").find({}).sort({ createdAt: -1 })
    .project({ slug: 1, title: 1, isDirectPost: 1, isDraft: 1, createdAt: 1, silo: 1, cluster: 1, isCaseStudy: 1, parentUrl: 1, siloRole: 1 })
    .toArray();
  await disconnect();

  // Ghép CSV (trường đang trống mới lấy từ CSV — giống quy tắc migration)
  const posts = raw.map((p) => {
    const r = byUrl.get(postPath(p));
    if (!r) return p;
    const pick = (cur, v) => (cur === undefined || cur === null || cur === "" ? v : cur);
    return {
      ...p,
      silo: pick(p.silo, r.silo_key),
      cluster: pick(p.cluster, r.cluster),
      isCaseStudy: pick(p.isCaseStudy, r.is_case_study === "yes"),
      parentUrl: pick(p.parentUrl, r.parent_url),
      siloRole: pick(p.siloRole, r.role),
    };
  });

  const titleOf = (url) => getPillarName(url) || (posts.find((p) => postPath(p) === url) || {}).title || "(?)";

  const showSameSilo = (post) => {
    const pillar = getPillarForPost(post);
    console.log(`\n▶ ${postPath(post)}  [silo=${post.silo || "—"}, cluster=${post.cluster || "—"}]`);
    console.log(`  Breadcrumb: Trang chủ › ${pillar ? pillar.name : "Bài viết"} › ${post.title}`);
    console.log(`  Thuộc chủ đề: ${post.parentUrl && pillar ? `${titleOf(post.parentUrl)} (${post.parentUrl})` : "(không hiển thị)"}`);
    const related = post.silo && post.silo !== "none" ? rankSameSilo(post, posts, 4) : null;
    const label = related === null ? "Bài viết gần đây (fallback — chưa phân loại)" : related.length ? "Bài cùng chủ đề" : `Bài cùng chủ đề: (chưa có bài cùng pillar → chỉ link về ${pillar ? pillar.url : "—"})`;
    console.log(`  ${label}:`);
    (related || []).forEach((c) => console.log(`    - ${c.url}${c.cluster === post.cluster ? "  (cùng cluster)" : c.isSubPillar ? "  (sub-pillar)" : ""}`));
  };

  if (postArg) {
    const post = posts.find((p) => p.slug === postArg);
    if (!post) { console.log("Không thấy bài", postArg); return; }
    showSameSilo(post);
    return;
  }

  console.log("═══ KHỐI BÀI VIẾT LIÊN QUAN TRÊN PILLAR ═══");
  const pillarUrls = [
    ...SILOS.filter((s) => s.pillarUrl && !s.sharesPillar).map((s) => s.pillarUrl),
    ...Object.keys(OTHER_SPORT_PILLARS),
  ];
  for (const url of pillarUrls) {
    const excludeUrls = [];
    const g = groupPillarPosts(url, posts, { limit: 12, excludeUrls });
    if (!g) { console.log(`\n■ ${url}: (không có bài)`); continue; }
    const n = g.subPillars.length + g.clusters.reduce((a, c) => a + c.posts.length, 0) + g.caseStudies.length;
    console.log(`\n■ ${url}  — hiển thị ${n}/${g.total} bài, Xem tất cả → ${g.viewAllHref}`);
    if (g.subPillars.length) console.log(`  [Bài viết trọng tâm] ${g.subPillars.map((c) => c.url.replace("/bai-viet/", "")).join(" | ")}`);
    g.clusters.forEach((c) => console.log(`  [${c.name}] ${c.posts.map((x) => x.url.replace("/bai-viet/", "")).join(" | ")}`));
    if (g.caseStudies.length) console.log(`  [Khách hàng thực tế] ${g.caseStudies.map((c) => c.url.replace("/bai-viet/", "")).join(" | ")}`);
  }

  console.log("\n═══ 1 BÀI MẪU MỖI SILO ═══");
  for (const s of SILOS) {
    const sample = posts.find((p) => p.silo === s.key && !p.isDraft && !p.isDirectPost);
    if (sample) showSameSilo(sample);
    else console.log(`\n▶ silo ${s.key}: không có bài /bai-viet`);
  }
})().catch((e) => { console.error(e); process.exit(1); });
