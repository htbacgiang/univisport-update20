// getServerSideProps dùng chung cho /cam-nang, /cam-nang/[hub], /tin-tuc (cấu trúc blog 15/12/2026).
// Phân trang giống /bai-viet: 12 bài/trang, ?page=N chỉ nhận số nguyên dương chuẩn; rác hoặc vượt số trang → 404.
// Khác /bai-viet: ?page=1 KHÔNG redirect (không thêm 301 mới) — render bình thường, canonical về URL sạch.
import { setPublicCacheHeaders } from "./cacheControl";
import { getHubListing, getTopicRows } from "./hubPosts";
import { HUBS } from "./hubs";

export const HUB_POSTS_PER_PAGE = 12;

export async function getHubPageProps(hub, { query, res }) {
  const rawPage = Array.isArray(query.page) ? query.page[0] : query.page;
  let page = 1;
  if (rawPage !== undefined) {
    if (!/^[1-9]\d{0,3}$/.test(rawPage)) return { notFound: true };
    page = Number(rawPage);
  }

  setPublicCacheHeaders(res);
  const { posts, projects, featured } = await getHubListing(hub);
  const totalPages = Math.max(1, Math.ceil(posts.length / HUB_POSTS_PER_PAGE));
  if (page > totalPages) return { notFound: true };

  // /cam-nang (trang 1): mỗi hub con một hàng 4 bài mới nhất. Link "Xem tất cả" tới hub con chỉ khi hub đó đã live
  // (quyết định ở HubPage qua isHubLive); link thẳng tới bài luôn được phép.
  const topicRows =
    hub.key === "cam-nang" && page === 1
      ? await getTopicRows(HUBS.filter((h) => h.parent === "cam-nang" && h.enabled), 4)
      : [];

  return {
    props: {
      hubKey: hub.key,
      page,
      totalPages,
      totalPosts: posts.length,
      posts: posts.slice((page - 1) * HUB_POSTS_PER_PAGE, page * HUB_POSTS_PER_PAGE),
      // Khối phụ chỉ ở trang 1 (tránh lặp nội dung giữa các trang phân trang).
      projects: page === 1 ? projects : [],
      featured: page === 1 ? featured : [],
      topicRows,
    },
  };
}
