// Khối "Bài viết liên quan" tự động theo silo cho trang trụ cột (pillar).
// Dữ liệu: lib/siloPosts.js#getPillarSiloPosts (SSR) — link <a href> thật, crawl được.
import Link from 'next/link';

const PostLink = ({ post }) => (
  <li>
    <Link
      href={post.url}
      className="block h-full rounded-lg border border-gray-100 p-3 text-sm font-medium text-gray-900 transition hover:border-[#105d97] hover:text-[#105d97]"
    >
      {post.title}
    </Link>
  </li>
);

const Group = ({ title, posts }) =>
  posts.length ? (
    <div className="mt-5">
      <h3 className="mb-2 text-base font-semibold text-gray-900">{title}</h3>
      <ul className="grid gap-2 md:grid-cols-2">
        {posts.map((p) => (
          <PostLink key={p.id} post={p} />
        ))}
      </ul>
    </div>
  ) : null;

/**
 * @param data   kết quả getPillarSiloPosts (null → không render)
 * @param title  tiêu đề khối (H2)
 * @param id     id neo (mục lục)
 * @param bare   true → không bọc <section>/H2 (khi trang tự render tiêu đề mục)
 */
export default function SiloRelatedPosts({ data, title = 'Bài viết liên quan', id = 'bai-viet-cung-chu-de', bare = false }) {
  if (!data) return null;
  const { subPillars, clusters, caseStudies, viewAllHref, total, projects = [], hubLink = null } = data;
  const shown = subPillars.length + clusters.reduce((n, g) => n + g.posts.length, 0) + caseStudies.length;
  if (!shown && !projects.length) return null;

  const body = (
    <>
      <Group title="Bài viết trọng tâm" posts={subPillars} />
      {clusters.map((g) => (
        <Group key={g.name} title={g.name} posts={g.posts} />
      ))}
      <Group title="Khách hàng thực tế" posts={caseStudies} />
      {/* Dự án thực tế: trang /feedback/ cùng nhóm (lib/projectShowcase.js) */}
      <Group title="Dự án thực tế" posts={projects} />
      <p className="mt-5 flex flex-wrap gap-x-6 gap-y-2">
        {shown > 0 && viewAllHref && (
          <Link href={viewAllHref} className="text-sm font-semibold text-[#105d97] hover:underline">
            {total > shown ? `Xem tất cả ${total} bài viết →` : 'Xem tất cả bài viết chủ đề này →'}
          </Link>
        )}
        {projects.length > 0 && (
          <Link href="/feedback" className="text-sm font-semibold text-[#105d97] hover:underline">
            Xem tất cả dự án →
          </Link>
        )}
        {/* Cấu trúc blog 15/12/2026: link tới hub cẩm nang (lib/hubs.js#getServiceHubLink) */}
        {hubLink && (
          <Link href={hubLink.url} className="text-sm font-semibold text-[#105d97] hover:underline">
            {hubLink.label} →
          </Link>
        )}
      </p>
    </>
  );

  if (bare) return <div id={id}>{body}</div>;

  return (
    <section id={id} aria-labelledby={`${id}-title`} className="mt-8 rounded-xl border border-gray-100 bg-white p-4 md:p-6">
      <h2 id={`${id}-title`} className="text-xl font-semibold tracking-tight text-gray-900 md:text-2xl">
        {title}
      </h2>
      {body}
    </section>
  );
}
