// Truy vấn bài cho trang hub / khối liên kết (cấu trúc blog 15/12/2026). Hub của bài: lib/hubs.js#resolveHubEntry
// (suy từ silo/isCaseStudy, ngoại lệ trong data/post-hub-map.js). SSR, chỉ đọc DB.
import db from "../utils/db";
import Post from "../models/Post";
import { postPath } from "./slugFixes";
import { REDIRECT_SOURCE_POST_SLUGS } from "./siloRedirects";
import { groupPillarPosts } from "./siloPostsCore";
import { impressionsOf } from "../data/gscImpressions";
import { NEWS_KINDS, isYogaClusterPath, resolveHubEntry } from "./hubs";
import { formatDateVN } from "./formatDateVN";
import { getSiloForPillarUrl } from "./siloConfig";

const FIELDS = "slug title meta thumbnail isDirectPost isDraft silo cluster isCaseStudy parentUrl siloRole createdAt";

/** Mọi bài công khai (không nháp, không phải URL đã 301), mới nhất trước, kèm đường dẫn công khai. */
async function loadPublicPosts() {
  await db.connectDb();
  const docs = await Post.find({ isDraft: { $ne: true }, slug: { $nin: REDIRECT_SOURCE_POST_SLUGS } })
    .sort({ createdAt: -1 })
    .select(FIELDS)
    .lean();
  return docs.map((d) => {
    const path = postPath(d);
    return { doc: d, path, entry: resolveHubEntry(path, d) };
  });
}

const toCard = ({ doc, path, entry }) => {
  return {
    url: path,
    title: doc.title,
    description: doc.meta || "",
    thumbnail: (doc.thumbnail && doc.thumbnail.url) || null,
    published: formatDateVN(doc.createdAt),
    publishedISO: doc.createdAt ? new Date(doc.createdAt).toISOString() : "",
    ...(entry && entry.hub === "tin-tuc" ? { kindLabel: NEWS_KINDS[entry.kind] || NEWS_KINDS["du-an"] } : {}),
  };
};

/** Giữ thứ tự của `paths`; bỏ qua bài không tồn tại / nháp. `excludeYoga` bỏ bài cụm yoga. */
function pickByPaths(all, paths, { excludeYoga = false } = {}) {
  const byPath = new Map(all.map((p) => [p.path, p]));
  return (paths || [])
    .filter((p) => byPath.has(p) && !(excludeYoga && isYogaClusterPath(p, byPath.get(p).doc)))
    .map((p) => toCard(byPath.get(p)));
}

/**
 * Dữ liệu danh sách của một hub: bài hub chính (mới nhất trước), bài "Dự án thực tế" (hub phụ), bài nổi bật.
 */
export async function getHubListing(hub) {
  const all = await loadPublicPosts();
  return {
    posts: all.filter((p) => p.entry?.hub === hub.key).map(toCard),
    projects: all.filter((p) => p.entry?.secondaryHub === hub.key).map(toCard),
    featured: pickByPaths(all, (hub.featuredPosts || []).slice(0, 5), { excludeYoga: hub.key !== "yoga" }),
  };
}

/**
 * /cam-nang: mỗi hub con một hàng `perRow` bài mới nhất (không nhân đôi toàn bộ danh sách của hub con).
 * @param hubs hub con (theo thứ tự hiển thị) — mỗi phần tử { key }
 * @returns {{ key: string, total: number, posts: object[] }[]} chỉ các hub con có ít nhất 1 bài
 */
export async function getTopicRows(hubs, perRow = 4) {
  if (!hubs.length) return [];
  const all = await loadPublicPosts();
  return hubs
    .map((h) => {
      const own = all.filter((p) => p.entry?.hub === h.key);
      return { key: h.key, total: own.length, posts: own.slice(0, perRow).map(toCard) };
    })
    .filter((r) => r.total > 0);
}

/** Bài theo danh sách đường dẫn (khối "Hướng dẫn liên quan" trang sản phẩm). Không dùng bài cụm yoga. */
export async function getPostsByPaths(paths) {
  if (!paths || !paths.length) return [];
  const all = await loadPublicPosts();
  return pickByPaths(all, paths, { excludeYoga: true });
}

/**
 * Khối "Bài viết liên quan" của trang có sẵn là hub (vd. /chat-lieu-vai): danh sách bài lấy từ map
 * (thay cho trường silo trong DB), cách nhóm/xếp giữ như lib/siloPosts.js#getPillarSiloPosts.
 */
export async function getHubPillarPosts(pillarUrl, hubKey) {
  const all = await loadPublicPosts();
  const docs = all
    .filter((p) => p.entry?.hub === hubKey)
    .sort((a, b) => impressionsOf(b.path) - impressionsOf(a.path))
    .map(({ doc }) => doc);
  // groupPillarPosts lọc theo silo của pillar: thành viên đã do map quyết định nên gán silo của pillar.
  const target = getSiloForPillarUrl(pillarUrl);
  if (!target) return null;
  const grouped = groupPillarPosts(pillarUrl, docs.map((d) => ({ ...d, silo: target.silo })), { limit: 12 });
  return grouped ? { ...grouped, projects: [] } : null;
}
