// Logic thuần (không truy vấn DB) cho khối liên kết theo silo — dùng chung cho lib/siloPosts.js (SSR)
// và scripts/silo-preview.cjs (xem trước kết quả trước khi chạy migration).
const { ROLE_SUB_PILLAR, SILO_BY_KEY, getSiloForPillarUrl } = require("./siloConfig");
const { postPath } = require("./slugFixes");
const { REDIRECT_SOURCE_POST_SLUGS } = require("./siloRedirects");

const toCard = (p) => ({
  id: String(p._id),
  title: p.title,
  url: postPath(p),
  thumbnail: (p.thumbnail && p.thumbnail.url) || null,
  cluster: p.cluster || "",
  isCaseStudy: Boolean(p.isCaseStudy),
  isSubPillar: p.siloRole === ROLE_SUB_PILLAR,
});

/** Bài đủ điều kiện xuất hiện trong khối liên kết của silo (đã công khai, không phải URL chờ gộp). */
const isLinkable = (p, silo) =>
  p.silo === silo && !p.isDraft && !REDIRECT_SOURCE_POST_SLUGS.includes(p.slug);

/**
 * Xếp hạng "Bài cùng chủ đề": cùng cluster → sub-pillar → còn lại (cùng pillar).
 * the-thao-khac gồm nhiều pillar (áo gió, MMA, golf–tennis, chạy bộ): CHỈ lấy bài cùng pillar (cùng parentUrl);
 * không đủ thì hiển thị ít hơn — không mượn bài pillar khác cho đủ số (quyết định 25/11/2026).
 * `candidates` đã sắp mới nhất trước.
 */
function rankSameSilo(post, candidates, limit = 4) {
  const samePillar = (p) => post.silo !== "the-thao-khac" || (!!post.parentUrl && p.parentUrl === post.parentUrl);
  const rank = (p) => {
    if (post.cluster && p.cluster === post.cluster) return 0;
    if (p.siloRole === ROLE_SUB_PILLAR) return 1;
    return 2;
  };
  return candidates
    .filter((p) => String(p._id) !== String(post._id) && isLinkable(p, post.silo) && samePillar(p))
    .map((p, i) => ({ p, r: rank(p), i }))
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .slice(0, limit)
    .map(({ p }) => toCard(p));
}

/**
 * Nhóm bài cho trang pillar. `docs` đã lọc theo silo (+ parentUrl nếu the-thao-khac), mới nhất trước.
 * Sub-pillar → bài hỗ trợ theo cluster (luân phiên để cluster nào cũng có mặt) → case study (tối đa 4 chỗ giữ trước).
 */
function groupPillarPosts(pillarUrl, docs, { limit = 12, excludeUrls = [] } = {}) {
  const target = getSiloForPillarUrl(pillarUrl);
  if (!target) return null;
  const exclude = new Set([pillarUrl, ...excludeUrls]);
  const cards = docs
    .filter((p) => isLinkable(p, target.silo) && (!target.parentUrl || p.parentUrl === target.parentUrl))
    .map(toCard)
    .filter((c) => !exclude.has(c.url));
  if (!cards.length) return null;

  const subPillars = cards.filter((c) => c.isSubPillar && !c.isCaseStudy);
  const caseStudies = cards.filter((c) => c.isCaseStudy);
  const support = cards.filter((c) => !c.isSubPillar && !c.isCaseStudy);

  const pickedSub = subPillars.slice(0, limit);
  const caseQuota = Math.min(caseStudies.length, 4, Math.max(0, limit - pickedSub.length));
  const supportQuota = Math.max(0, limit - pickedSub.length - caseQuota);

  const byCluster = new Map();
  support.forEach((c) => {
    const key = c.cluster || "Khác";
    if (!byCluster.has(key)) byCluster.set(key, []);
    byCluster.get(key).push(c);
  });
  const queues = [...byCluster.values()].map((list) => [...list]);
  const pickedSupport = [];
  while (pickedSupport.length < supportQuota && queues.some((q) => q.length)) {
    for (const q of queues) {
      if (q.length && pickedSupport.length < supportQuota) pickedSupport.push(q.shift());
    }
  }
  const clusters = [...byCluster.keys()]
    .map((name) => ({ name, posts: pickedSupport.filter((c) => (c.cluster || "Khác") === name) }))
    .filter((g) => g.posts.length);

  const left = limit - pickedSub.length - pickedSupport.length;
  const pickedCases = caseStudies.slice(0, Math.max(caseQuota, Math.min(caseStudies.length, left)));

  return {
    silo: target.silo,
    // Silo không có tab lọc (hub-the-thao, none) → /bai-viet?silo=… không có tab tương ứng
    // và vốn noindex/canonical về /bai-viet, nên trỏ thẳng /bai-viet.
    viewAllHref: SILO_BY_KEY[target.silo]?.hiddenTab ? "/bai-viet" : `/bai-viet?silo=${target.silo}`,
    total: cards.length,
    subPillars: pickedSub,
    clusters,
    caseStudies: pickedCases,
  };
}

module.exports = { toCard, isLinkable, rankSameSilo, groupPillarPosts };
