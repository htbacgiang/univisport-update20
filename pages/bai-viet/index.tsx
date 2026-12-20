import { useMemo } from "react";
import type { NextPage, GetServerSideProps } from "next";
import Head from "next/head";
import Link from "next/link";
import { postPath } from "../../lib/slugFixes";
import Image from "next/image";
import { FaArrowRight, FaCalendarAlt, FaRegCalendarAlt, FaRegComments, FaStar } from "react-icons/fa";
import DefaultLayout2 from "../../components/layout/DefaultLayout2";
import LinkPagination from "../../components/common/LinkPagination";
import { readAllPostsFromDb, formatPosts } from "../../lib/utils";
import { setPublicCacheHeaders } from "../../lib/cacheControl";
import { PostDetail } from "../../utils/types";
import { BLOG_FILTER_SILOS, SILO_BY_KEY } from "../../lib/siloConfig";

type MetaData = {
  title: string;
  description: string;
  keywords: string;
  author: string;
  robots: string;
  canonical: string;
  og: {
    title: string;
    description: string;
    type: string;
    image: string;
    imageWidth: string;
    imageHeight: string;
    url: string;
    site_name: string;
  };
  twitter: {
    card: string;
    title: string;
    description: string;
    image: string;
  };
};

interface Props {
  initialPosts: PostDetail[];
  /** Trang hiện tại (?page=N) — của danh sách "Tất cả bài viết" hoặc danh sách đang lọc. */
  currentPage: number;
  /** Bộ lọc silo (?silo=<key>) — null khi không lọc. */
  silo: string | null;
  /** Bộ lọc phụ Case study (?case=1). */
  caseOnly: boolean;
}

// Số bài mỗi trang của danh sách "Tất cả bài viết" (?page=N, SSR + <a href>).
const POSTS_PER_PAGE = 12;
const BLOG_PATH = "/bai-viet";
const blogPageHref = (page: number) => (page <= 1 ? BLOG_PATH : `${BLOG_PATH}?page=${page}`);

// Silo (24/11/2026): lọc bằng tham số URL (?silo=gym, ?case=1). Trang có tham số lọc: noindex, follow
// + canonical về /bai-viet. KHÔNG có trang danh mục blog riêng có thể index.
const BLOG_SILO_KEYS: string[] = BLOG_FILTER_SILOS.map((s: any) => s.key);
const filterHref = (silo: string | null, caseOnly: boolean, page = 1) => {
  const params = new URLSearchParams();
  if (silo) params.set("silo", silo);
  if (caseOnly) params.set("case", "1");
  if (page > 1) params.set("page", String(page));
  const q = params.toString();
  return q ? `${BLOG_PATH}?${q}` : BLOG_PATH;
};
const matchesFilter = (p: PostDetail, silo: string | null, caseOnly: boolean) =>
  (!silo || p.silo === silo) && (!caseOnly || p.isCaseStudy === true);

const meta: MetaData = {
  title: "Bài viết - Đồng Phục Univi",
  description:
    "Cập nhật các bài viết mới nhất về đồng phục thể thao, đồng phục doanh nghiệp, xu hướng thiết kế và kinh nghiệm chọn đồng phục chất lượng từ Đồng phục Univi",
  keywords:
    "đồng phục thể thao, đồng phục doanh nghiệp, kiến thức chất liệu, công nghệ in thêu, thiết kế đồng phục, bài viết univi",
  author: "Đồng phục Univi",
  robots: "index, follow",
  canonical: "https://dongphucunivi.com/bai-viet",
  og: {
    title: "Bài viết - Đồng Phục Univi",
    description:
      "Cập nhật các bài viết mới nhất về đồng phục thể thao, đồng phục doanh nghiệp, xu hướng thiết kế và kinh nghiệm chọn đồng phục chất lượng từ Đồng Phục Univi",
    type: "website",
    image: "https://dongphucunivi.com/images/banner-1.webp",
    imageWidth: "1200",
    imageHeight: "630",
    url: "https://dongphucunivi.com/bai-viet",
    site_name: "Đồng Phục Univi",
  },
  twitter: {
    card: "summary_large_image",
    title: "Bài viết - Đồng Phục Univi",
    description:
      "Cập nhật các bài viết mới nhất về đồng phục thể thao, đồng phục doanh nghiệp, xu hướng thiết kế và kinh nghiệm chọn đồng phục chất lượng từ Đồng Phục Univi",
    image: "https://dongphucunivi.com/images/banner-1.webp",
  },
};

const PostCard = ({ post, formatDate }: { post: PostDetail; formatDate: (d: string) => string }) => (
  <article className="group h-full bg-white rounded-xl overflow-hidden border border-gray-100 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 flex flex-col">
    <Link href={postPath(post)} className="relative block aspect-video overflow-hidden bg-slate-100" tabIndex={-1} aria-hidden="true">
      {post.thumbnail ? (
        <Image
          src={post.thumbnail}
          alt={post.title}
          fill
          sizes="(max-width: 640px) 75vw, (max-width: 1024px) 50vw, 25vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="w-full h-full bg-gradient-to-br from-blue-100 to-sky-100 flex items-center justify-center">
          <span className="text-[#105d97] text-3xl">📄</span>
        </div>
      )}
    </Link>
    <div className="flex flex-1 flex-col p-3.5 sm:p-4">
      <h3 className="text-sm sm:text-[15px] font-semibold text-gray-900 leading-snug group-hover:text-[#105d97] transition-colors line-clamp-2">
        <Link href={postPath(post)}>{post.title}</Link>
      </h3>
      <div className="mt-auto pt-3 flex items-center gap-1.5 text-xs text-gray-400">
        <FaCalendarAlt className="text-[10px]" />
        <span>{formatDate(post.createdAt)}</span>
      </div>
    </div>
  </article>
);

/** Hàng thẻ bài: cuộn ngang trên mobile (đỡ dài trang), lưới 2–4 cột từ tablet. */
const PostRow = ({ items, formatDate }: { items: PostDetail[]; formatDate: (d: string) => string }) => (
  <div className="-mx-4 px-4 flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2 scrollbar-none sm:mx-0 sm:px-0 sm:pb-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-5 sm:overflow-visible">
    {items.map((post) => (
      <div key={post.id} className="snap-start shrink-0 w-[72%] sm:w-auto">
        <PostCard post={post} formatDate={formatDate} />
      </div>
    ))}
  </div>
);

const SectionHeader = ({ id, title, count, href }: { id: string; title: string; count?: number; href: string }) => (
  <div className="flex items-end justify-between gap-4 mb-4">
    <h2 id={id} className="text-lg md:text-xl font-bold text-[#0B1E48] leading-tight">
      {title}
      {typeof count === "number" && <span className="ml-2 align-middle text-xs font-medium text-gray-400">{count} bài</span>}
    </h2>
    <Link
      href={href}
      className="shrink-0 inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#105d97] hover:text-[#0B1E48] transition-colors"
    >
      Xem tất cả <FaArrowRight className="text-[10px]" />
    </Link>
  </div>
);

const Blogs: NextPage<Props> = ({ initialPosts = [], currentPage = 1, silo = null, caseOnly = false }) => {
  const posts = initialPosts;
  const featuredPostsCount = 5;
  const isFiltered = Boolean(silo) || caseOnly;

  // Danh sách hiện tại: tất cả bài (không lọc) hoặc bài khớp bộ lọc — đã sort createdAt desc ở DB.
  const listPosts = useMemo(
    () => (isFiltered ? posts.filter((p) => matchesFilter(p, silo, caseOnly)) : posts),
    [posts, isFiltered, silo, caseOnly]
  );
  const totalPages = Math.max(1, Math.ceil(listPosts.length / POSTS_PER_PAGE));
  const pagePosts = listPosts.slice((currentPage - 1) * POSTS_PER_PAGE, currentPage * POSTS_PER_PAGE);
  const isFirstPage = currentPage === 1;
  const pageSuffix = isFirstPage ? "" : ` - trang ${currentPage}`;
  const filterLabel = [silo ? SILO_BY_KEY[silo]?.label : "", caseOnly ? "Case study" : ""].filter(Boolean).join(" · ");
  const pageUrl = `https://dongphucunivi.com${isFiltered ? filterHref(silo, caseOnly, currentPage) : blogPageHref(currentPage)}`;
  // Trang lọc: canonical về /bai-viet. Trang ?page=N không lọc: tự canonical (giữ như trước).
  const canonicalUrl = isFiltered ? meta.canonical : pageUrl;
  const robots = isFiltered ? "noindex, follow" : meta.robots;
  const pageTitle = `${meta.title}${filterLabel ? ` – ${filterLabel}` : ""}${pageSuffix}`;

  const formatDate = (date: string): string => {
    if (!date) return "";
    const d = new Date(date);
    if (isNaN(d.getTime())) return date;
    return d.toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const featuredPosts = useMemo(() => {
    const featured = posts.filter((p) => p.isFeatured === true);
    return featured
      .sort((a, b) => {
        if (a.featuredOrder !== undefined && b.featuredOrder !== undefined) {
          return a.featuredOrder - b.featuredOrder;
        }
        if (a.featuredOrder !== undefined) return -1;
        if (b.featuredOrder !== undefined) return 1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      })
      .slice(0, featuredPostsCount);
  }, [posts]);

  // Trang "Tất cả" (trang 1): mỗi silo tối đa 4 bài mới nhất + nhóm Khách hàng thực tế.
  // Không lặp bài: bỏ bài đã có ở khối nổi bật hoặc ở nhóm phía trên.
  const { siloSections, caseStudyPosts } = useMemo(() => {
    const used = new Set(featuredPosts.map((p) => p.id));
    const take = (list: PostDetail[]) => {
      const picked = list.filter((p) => !used.has(p.id)).slice(0, 4);
      picked.forEach((p) => used.add(p.id));
      return picked;
    };
    const sections = BLOG_FILTER_SILOS.map((s: any) => {
      const all = posts.filter((p) => p.silo === s.key);
      return { key: s.key as string, label: s.label as string, total: all.length, posts: take(all) };
    }).filter((g) => g.posts.length > 0);
    const cases = take(posts.filter((p) => p.isCaseStudy === true));
    return { siloSections: sections, caseStudyPosts: cases };
  }, [posts, featuredPosts]);
  const caseStudyTotal = useMemo(() => posts.filter((p) => p.isCaseStudy === true).length, [posts]);

  const blogSchema = useMemo(() => [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Trang chủ", "item": "https://dongphucunivi.com" },
        { "@type": "ListItem", "position": 2, "name": "Bài viết", "item": "https://dongphucunivi.com/bai-viet" },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "Blog",
      "@id": "https://dongphucunivi.com/bai-viet#blog",
      name: "Bài viết - Đồng Phục Univi",
      description: meta.description,
      url: meta.canonical,
      inLanguage: "vi-VN",
      isPartOf: { "@id": "https://dongphucunivi.com/#website" },
      publisher: { "@id": "https://dongphucunivi.com/#organization" },
      blogPost: pagePosts.map((p, index) => ({
        "@type": "BlogPosting",
        headline: p.title,
        url: `https://dongphucunivi.com${postPath(p)}`,
        datePublished: p.createdAt,
        image: p.thumbnail ? [p.thumbnail] : undefined,
        position: (currentPage - 1) * POSTS_PER_PAGE + index + 1,
      })),
    },
  ], [pagePosts, currentPage]);

  return (
    <>
      <Head>
        <title>{pageTitle}</title>
        <meta name="description" content={isFirstPage && !isFiltered ? meta.description : `${meta.description}${filterLabel ? ` – ${filterLabel}` : ""}${pageSuffix}`} />
        <meta name="keywords" content={meta.keywords} />
        <meta name="author" content={meta.author} />
        <meta name="robots" content={robots} key="robots" />
        {/* ?page=N không lọc: tự canonical (Google không gộp ?page=N về trang 1).
            Có ?silo / ?case: noindex, follow + canonical về /bai-viet (không tạo trang danh mục blog index được). */}
        <link rel="canonical" href={canonicalUrl} />
        {!isFiltered && currentPage > 1 && <link rel="prev" href={`https://dongphucunivi.com${blogPageHref(currentPage - 1)}`} />}
        {!isFiltered && currentPage < totalPages && <link rel="next" href={`https://dongphucunivi.com${blogPageHref(currentPage + 1)}`} />}
        <meta charSet="UTF-8" />
        <meta property="og:title" content={pageTitle} />
        <meta property="og:description" content={meta.og.description} />
        <meta property="og:type" content={meta.og.type} />
        <meta property="og:image" content={meta.og.image} />
        <meta property="og:image:width" content={meta.og.imageWidth} />
        <meta property="og:image:height" content={meta.og.imageHeight} />
        <meta property="og:url" content={canonicalUrl} />
        <meta property="og:site_name" content={meta.og.site_name} />
        <meta property="og:locale" content="vi_VN" />
        <meta property="og:image:alt" content="Đồng Phục Univi" />
        <meta name="twitter:card" content={meta.twitter.card} />
        <meta name="twitter:title" content={meta.twitter.title} />
        <meta name="twitter:description" content={meta.twitter.description} />
        <meta name="twitter:image" content={meta.twitter.image} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(blogSchema) }}
        />
      </Head>
      <DefaultLayout2>
        <div className="h-[80px] bg-white"></div>
        <div className="pb-12 mt-4 md:mt-6 container mx-auto px-4">
          {/* Đầu trang: breadcrumb + H1 (luôn hiển thị) + mô tả ngắn */}
          <header className="mb-4 md:mb-5">
            <nav aria-label="Breadcrumb" className="mb-2">
              <ol className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-gray-500">
                <li>
                  <Link href="/" className="hover:text-[#105d97] transition-colors">
                    Trang chủ
                  </Link>
                </li>
                <li aria-hidden="true" className="text-gray-400">›</li>
                {isFiltered || !isFirstPage ? (
                  <li>
                    <Link href={BLOG_PATH} className="hover:text-[#105d97] transition-colors">
                      Bài viết
                    </Link>
                  </li>
                ) : (
                  <li className="text-gray-700 font-medium" aria-current="page">
                    Bài viết
                  </li>
                )}
              </ol>
            </nav>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0B1E48] leading-tight">
              {isFiltered ? `Bài viết: ${filterLabel}` : "Bài viết & Chia sẻ về Đồng phục"}
              {pageSuffix}
            </h1>
          </header>

          {/* Bộ lọc theo silo — link thật (?silo=…, ?case=1); trang lọc noindex, follow + canonical /bai-viet.
              Silo chưa có bài (vd. Jumping mới tạo) thì ẩn tab, trừ khi đang mở đúng silo đó. */}
          <nav aria-label="Lọc bài viết theo chủ đề" className="mb-6 border-b border-gray-100">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-3 scrollbar-none md:flex-wrap md:overflow-visible">
              {[{ key: null as string | null, label: "Tất cả" }, ...BLOG_FILTER_SILOS.filter((s: any) => s.key === silo || posts.some((p) => p.silo === s.key)).map((s: any) => ({ key: s.key as string | null, label: s.label as string }))].map((tab) => {
                const active = (silo || null) === tab.key;
                return (
                  <Link
                    key={tab.key || "all"}
                    href={filterHref(tab.key, caseOnly)}
                    aria-current={active ? "page" : undefined}
                    className={`px-3 py-1.5 rounded-full text-xs sm:text-[13px] font-semibold whitespace-nowrap transition-colors ${active
                      ? "bg-[#0B1E48] text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                      }`}
                  >
                    {tab.label}
                  </Link>
                );
              })}
              <span className="mx-1 h-5 w-px shrink-0 bg-gray-200" aria-hidden="true" />
              {/* Bộ lọc phụ: Case study (thay cho danh mục "Phản hồi khách hàng" cũ) */}
              <Link
                href={filterHref(silo, !caseOnly)}
                aria-pressed={caseOnly}
                className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs sm:text-[13px] font-semibold whitespace-nowrap transition-colors ${caseOnly
                  ? "border-[#105d97] bg-[#105d97] text-white"
                  : "border-gray-300 text-gray-700 hover:border-[#105d97] hover:text-[#105d97]"
                  }`}
              >
                <span aria-hidden="true">{caseOnly ? "✓" : "+"}</span> Khách hàng thực tế
              </Link>
            </div>
          </nav>

          {isFirstPage && featuredPosts.length > 0 && !isFiltered && (
            <div className="mb-10 md:mb-12 grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-5">
              {/* Ảnh thumbnail đã có chữ in sẵn → tiêu đề đặt DƯỚI ảnh, không đè lên ảnh */}
              {featuredPosts[0] && (
                <Link
                  href={postPath(featuredPosts[0])}
                  className="group flex flex-col rounded-2xl overflow-hidden bg-white border border-gray-100 shadow-sm hover:shadow-lg transition-shadow duration-300"
                >
                  <div className="relative aspect-video lg:aspect-auto lg:flex-1 lg:min-h-[300px] overflow-hidden bg-slate-100">
                    <Image
                      src={featuredPosts[0].thumbnail || "/images/banner-1.webp"}
                      alt={featuredPosts[0].title}
                      fill
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      priority
                    />
                  </div>
                  <div className="p-4 md:p-5">
                    <span className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#105d97]">Nổi bật</span>
                    <h3 className="text-base sm:text-lg md:text-xl font-bold text-[#0B1E48] leading-snug group-hover:text-[#105d97] transition-colors line-clamp-2">
                      {featuredPosts[0].title}
                    </h3>
                    <div className="mt-2 flex items-center gap-1.5 text-xs text-gray-400">
                      <FaRegCalendarAlt />
                      <span>{formatDate(featuredPosts[0].createdAt)}</span>
                    </div>
                  </div>
                </Link>
              )}
              <div className="grid grid-cols-2 gap-3 md:gap-4">
                {featuredPosts.slice(1, 5).map((post, idx) => (
                  <Link
                    key={post.id || idx}
                    href={postPath(post)}
                    className="group flex flex-col rounded-xl overflow-hidden bg-white border border-gray-100 shadow-sm hover:shadow-md transition-shadow duration-300"
                  >
                    <div className="relative aspect-video overflow-hidden bg-slate-100">
                      <Image
                        src={post.thumbnail || "/images/banner-1.webp"}
                        alt={post.title}
                        fill
                        className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        sizes="(max-width: 1024px) 50vw, 25vw"
                      />
                    </div>
                    <div className="flex flex-1 flex-col p-2.5 sm:p-3">
                      <h3 className="text-xs sm:text-sm font-semibold text-gray-900 leading-snug group-hover:text-[#105d97] transition-colors line-clamp-2">
                        {post.title}
                      </h3>
                      <div className="mt-auto pt-1.5 hidden sm:flex items-center gap-1 text-[11px] text-gray-400">
                        <FaRegCalendarAlt />
                        <span>{formatDate(post.createdAt)}</span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {!isFiltered && isFirstPage ? (
            <>
              {/* Mỗi chủ đề một hàng 4 bài (không lặp bài nổi bật / nhóm trên) */}
              <div className="space-y-10 md:space-y-12">
                {siloSections.map((g) => (
                  <section key={g.key} aria-labelledby={`silo-${g.key}`}>
                    <SectionHeader id={`silo-${g.key}`} title={g.label} count={g.total} href={filterHref(g.key, false)} />
                    <PostRow items={g.posts} formatDate={formatDate} />
                  </section>
                ))}
                {caseStudyPosts.length > 0 && (
                  <section aria-labelledby="silo-case-study">
                    <SectionHeader id="silo-case-study" title="Khách hàng thực tế" count={caseStudyTotal} href={filterHref(null, true)} />
                    <PostRow items={caseStudyPosts} formatDate={formatDate} />
                  </section>
                )}
              </div>

              {/* Trang 1 của danh sách đầy đủ: 12 bài mới nhất + phân trang SSR (<a href>) → ?page=2…N.
                  Trang 1…N cùng nhau có link tới MỌI bài (kể cả silo ẩn hub-the-thao / none). */}
              <section aria-labelledby="all-posts-heading" className="mt-12 pt-10 border-t border-gray-100">
                <div className="flex items-baseline justify-between gap-4 mb-4">
                  <h2 id="all-posts-heading" className="text-lg md:text-xl font-bold text-[#0B1E48] leading-tight">
                    Bài viết mới nhất
                  </h2>
                  <p className="shrink-0 text-xs sm:text-sm text-gray-500">
                    {listPosts.length} bài · Trang 1/{totalPages}
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
                  {pagePosts.map((post) => (
                    <PostCard key={post.id} post={post} formatDate={formatDate} />
                  ))}
                </div>
                <LinkPagination
                  currentPage={1}
                  totalPages={totalPages}
                  buildHref={blogPageHref}
                  ariaLabel="Phân trang bài viết"
                />
              </section>
            </>
          ) : (
            /* Trang ?page=N hoặc đang lọc: danh sách + phân trang SSR */
            <section aria-labelledby="all-posts-heading">
              <div className="flex items-baseline justify-between gap-4 mb-4">
                <h2 id="all-posts-heading" className="text-lg md:text-xl font-bold text-[#0B1E48]">
                  {filterLabel || "Tất cả bài viết"}
                </h2>
                <p className="shrink-0 text-xs sm:text-sm text-gray-500">
                  {listPosts.length} bài · Trang {currentPage}/{totalPages}
                </p>
              </div>
              {pagePosts.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
                  {pagePosts.map((post) => (
                    <PostCard key={post.id} post={post} formatDate={formatDate} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 px-4 bg-slate-50 rounded-2xl">
                  <p className="text-gray-500">Chưa có bài viết nào{isFiltered ? " trong mục này" : ""}.</p>
                </div>
              )}
              <LinkPagination
                currentPage={currentPage}
                totalPages={totalPages}
                buildHref={(pg: number) => (isFiltered ? filterHref(silo, caseOnly, pg) : blogPageHref(pg))}
                ariaLabel="Phân trang bài viết"
              />
            </section>
          )}

          <div className="mt-12 bg-gradient-to-r from-[#031B4E] via-[#0B346A] to-[#105D97] rounded-2xl p-6 md:p-8 shadow-xl text-white flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center shrink-0">
                <FaRegComments className="text-2xl text-blue-200" />
              </div>
              <div>
                <h3 className="text-lg md:text-xl font-bold mb-1">
                  Chưa biết chọn loại đồng phục phù hợp?
                </h3>
                <p className="text-sm text-blue-100/90 leading-relaxed">
                  Đội ngũ chuyên gia của Univi sẵn sàng tư vấn miễn phí và đưa ra giải pháp tối ưu cho bạn.
                </p>
              </div>
            </div>
            <Link
              href="/lien-he"
              className="shrink-0 px-6 py-3.5 bg-white text-[#0B1E48] hover:bg-blue-50 font-bold text-sm rounded-xl shadow-md transition-all flex items-center gap-2 group"
            >
              <span>Nhận tư vấn miễn phí</span>
              <FaArrowRight className="text-xs group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>
      </DefaultLayout2>
    </>
  );
};

export const getServerSideProps: GetServerSideProps<Props> = async ({ res, query }) => {
  // ?page=N: chỉ chấp nhận số nguyên dương dạng chuẩn. ?page=1 → 301 về URL không có page (tránh trùng lặp);
  // giá trị rác (?page=abc, ?page=02, ?page=0) hoặc vượt số trang → 404.
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const rawPage = first(query.page);
  const rawSilo = first(query.silo);
  const rawCase = first(query.case);

  // ?silo phải là 1 tab hợp lệ; ?case chỉ nhận "1". Giá trị khác → 404 (không tạo biến thể URL rác).
  if (rawSilo !== undefined && !BLOG_SILO_KEYS.includes(rawSilo)) return { notFound: true };
  if (rawCase !== undefined && rawCase !== "1") return { notFound: true };
  const silo = rawSilo || null;
  const caseOnly = rawCase === "1";

  let currentPage = 1;
  if (rawPage !== undefined) {
    if (!/^[1-9]\d{0,3}$/.test(rawPage)) return { notFound: true };
    currentPage = Number(rawPage);
    if (currentPage === 1) {
      return { redirect: { destination: filterHref(silo, caseOnly), statusCode: 301 /* 25/11/2026: 301 thay 308 */ } };
    }
  }

  setPublicCacheHeaders(res);
  try {
    const raw = await readAllPostsFromDb(false, true);
    const posts = formatPosts(raw) || [];
    const listLength = silo || caseOnly ? posts.filter((p) => matchesFilter(p, silo, caseOnly)).length : posts.length;
    const totalPages = Math.max(1, Math.ceil(listLength / POSTS_PER_PAGE));
    if (currentPage > totalPages) return { notFound: true };
    return {
      props: {
        initialPosts: posts,
        currentPage,
        silo,
        caseOnly,
      },
    };
  } catch (error) {
    console.error("Error fetching posts in getServerSideProps:", error);
    return {
      props: {
        initialPosts: [],
        currentPage: 1,
        silo,
        caseOnly,
      },
    };
  }
};

export default Blogs;
