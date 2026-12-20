// Truy vấn bài viết theo silo (SSR) — cấu trúc silo ảo 24/11/2026.
// Chỉ dùng trường silo/cluster/isCaseStudy/parentUrl/siloRole đã lưu; KHÔNG suy đoán khi bài chưa phân loại.
// Logic xếp hạng/nhóm nằm ở lib/siloPostsCore.js (thuần, dùng chung với scripts/silo-preview.cjs).
import Post from "../models/Post";
import { getSiloForPillarUrl, getPillarName, getPillarForPost } from "./siloConfig";
import { postPath } from "./slugFixes";
import { REDIRECT_SOURCE_POST_SLUGS } from "./siloRedirects";
import { rankSameSilo, groupPillarPosts } from "./siloPostsCore";
import { impressionsOf } from "../data/gscImpressions";
import Feedback from "../models/Feedback";
import { getShowcaseSlugs } from "./projectShowcase";
import { getServiceHubLink } from "./hubs";

const FIELDS = "slug title thumbnail isDirectPost isDraft silo cluster isCaseStudy parentUrl siloRole createdAt";

const siloFilter = (silo) => ({
  silo,
  isDraft: { $ne: true },
  slug: { $nin: REDIRECT_SOURCE_POST_SLUGS },
});

/**
 * "Bài cùng chủ đề" cho trang bài viết: tối đa `limit` bài cùng silo
 * (cùng cluster → sub-pillar của silo → còn lại; the-thao-khac chỉ cùng pillar).
 * null nếu bài chưa có silo / silo "none" (trang dùng "Bài viết gần đây"); [] nếu đã phân loại nhưng chưa có bài cùng chủ đề.
 */
export async function getSameSiloPosts(post, limit = 4) {
  if (!post?.silo || post.silo === "none") return null;
  const candidates = await Post.find({ ...siloFilter(post.silo), _id: { $ne: post._id } })
    .sort({ createdAt: -1 })
    .select(FIELDS)
    .lean();
  return rankSameSilo(post, candidates, limit);
}

/**
 * Dòng "Thuộc chủ đề" + pillar cho breadcrumb.
 * - topic: trang cha trực tiếp (parentUrl): pillar (tên từ config) hoặc bài (tiêu đề bài, chỉ khi URL khớp).
 * - pillar: trang trụ cột của silo.
 * Bài chưa phân loại → { topic: null, pillar: null }.
 */
export async function getPostSiloContext(post) {
  const pillar = getPillarForPost(post);
  if (!pillar || !post.parentUrl) return { topic: null, pillar };
  const knownName = getPillarName(post.parentUrl);
  if (knownName) return { topic: { url: post.parentUrl, name: knownName }, pillar };

  const m = /^\/bai-viet\/([^/]+)$/.exec(post.parentUrl) || /^\/([^/]+)$/.exec(post.parentUrl);
  if (!m) return { topic: null, pillar };
  const parent = await Post.findOne({ slug: m[1], isDraft: { $ne: true } }).select("slug title isDirectPost").lean();
  const topic = parent && postPath(parent) === post.parentUrl ? { url: post.parentUrl, name: parent.title } : null;
  return { topic, pillar };
}

/**
 * Khối "Bài viết liên quan" cho trang pillar (tối đa `limit` bài). null nếu không phải pillar / không có bài.
 */
export async function getPillarSiloPosts(pillarUrl, { limit = 12, excludeUrls = [] } = {}) {
  const target = getSiloForPillarUrl(pillarUrl);
  if (!target) return null;
  const projects = await getShowcaseProjects(pillarUrl);
  const filter = siloFilter(target.silo);
  if (target.parentUrl) filter.parentUrl = target.parentUrl;
  // Xếp theo lượt hiển thị Search Console (data/gscImpressions.js), bằng nhau thì bài mới trước (sort ổn định).
  const docs = (await Post.find(filter).sort({ createdAt: -1 }).select(FIELDS).lean())
    .sort((a, b) => impressionsOf(postPath(b)) - impressionsOf(postPath(a)));
  const grouped = groupPillarPosts(pillarUrl, docs, { limit, excludeUrls });
  // Cấu trúc blog 15/12/2026: 1 link "Cẩm nang đồng phục …" khi hub bật linkFromService và đã introReady.
  // Chỉ thêm khóa khi có link (trang khác giữ nguyên dữ liệu).
  const hubLink = getServiceHubLink(pillarUrl);
  if (grouped) return { ...grouped, projects, ...(hubLink ? { hubLink } : {}) };
  // Trang chưa có bài cùng silo nhưng có dự án (vd /dong-phuc-jumping-trampoline) → vẫn hiện khối dự án.
  return projects.length
    ? { silo: target.silo, viewAllHref: null, total: 0, subPillars: [], clusters: [], caseStudies: [], projects }
    : null;
}

/** Khối "Dự án thực tế": các trang /feedback/ cùng nhóm (lib/projectShowcase.js), theo thứ tự lượt hiển thị. */
async function getShowcaseProjects(pillarUrl) {
  const slugs = getShowcaseSlugs(pillarUrl);
  if (!slugs.length) return [];
  const docs = await Feedback.find({ slug: { $in: slugs } }).select("slug title customer").lean();
  const bySlug = new Map(docs.map((d) => [d.slug, d]));
  return slugs
    .filter((s) => bySlug.has(s))
    .map((s) => ({ id: `feedback-${s}`, url: `/feedback/${s}`, title: bySlug.get(s).title || bySlug.get(s).customer || s }));
}
