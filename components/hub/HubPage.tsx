// Template trang hub (cấu trúc blog 15/12/2026): /cam-nang, /cam-nang/<hub>, /tin-tuc.
// Head (title, robots, canonical, prev/next, JSON-LD) render ngay tại trang như /bai-viet, vì _app.js cắt query khỏi
// canonical (trang ?page=N phải tự canonical).
import Head from "next/head";
import Link from "next/link";
import DefaultLayout2 from "../layout/DefaultLayout2";
import LinkPagination from "../common/LinkPagination";
import {
  HubBreadcrumb,
  HubCard,
  HubFeatured,
  HubIntro,
  HubLongContent,
  HubPostCards,
  HubSection,
  ServiceCta,
  breadcrumbJsonLd,
  faqJsonLd,
} from "./HubBlocks";
import { getHub, hubTrail, isHubLive, SITE_URL } from "../../lib/hubs";

export type HubPageProps = {
  hubKey: string;
  page: number;
  totalPages: number;
  totalPosts: number;
  posts: HubCard[];
  projects: HubCard[];
  featured: HubCard[];
  topicRows?: { key: string; total: number; posts: HubCard[] }[];
};

const OG_IMAGE = "https://dongphucunivi.com/images/banner-1.webp";

export default function HubPage({ hubKey, page, totalPages, totalPosts, posts, projects, featured, topicRows = [] }: HubPageProps) {
  const hub = getHub(hubKey);
  const pageHref = (n: number) => (n <= 1 ? hub.path : `${hub.path}?page=${n}`);
  const isFirst = page === 1;
  const suffix = isFirst ? "" : ` - trang ${page}`;
  const canonical = `${SITE_URL}${pageHref(page)}`;
  const title = `${hub.title}${suffix}`;
  const description = `${hub.metaDescription || ""}${suffix}`;
  // introReady: false → noindex, follow (mọi trang phân trang cùng một chính sách robots).
  const robots = hub.introReady ? "index, follow" : "noindex, follow";
  const trail = hubTrail(hub);
  const showFaq = isFirst && hub.faq && hub.faq.length > 0;
  const guideAbove = hub.guidePosition === "above";
  const offset = (page - 1) * 12;

  const schema = [
    breadcrumbJsonLd(trail, `${SITE_URL}${hub.path}#breadcrumb`),
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "@id": `${canonical}#webpage`,
      url: canonical,
      name: title,
      description,
      inLanguage: "vi-VN",
      isPartOf: { "@id": `${SITE_URL}/#website` },
      publisher: { "@id": `${SITE_URL}/#organization` },
      breadcrumb: { "@id": `${SITE_URL}${hub.path}#breadcrumb` },
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: posts.length,
        itemListElement: posts.map((p, i) => ({
          "@type": "ListItem",
          position: offset + i + 1,
          url: `${SITE_URL}${p.url}`,
          name: p.title,
        })),
      },
    },
    ...(showFaq ? [faqJsonLd(hub.faq, `${canonical}#faq`)] : []),
  ];

  const longContent = isFirst ? <HubLongContent guide={hub.guide} table={hub.comparisonTable} faq={hub.faq} /> : null;

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <meta name="robots" content={robots} key="robots" />
        <link rel="canonical" href={canonical} />
        {page > 1 && <link rel="prev" href={`${SITE_URL}${pageHref(page - 1)}`} />}
        {page < totalPages && <link rel="next" href={`${SITE_URL}${pageHref(page + 1)}`} />}
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:type" content="website" />
        <meta property="og:image" content={OG_IMAGE} />
        <meta property="og:image:alt" content={hub.h1} />
        <meta property="og:url" content={canonical} />
        <meta property="og:site_name" content="Đồng Phục Univi" />
        <meta property="og:locale" content="vi_VN" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
        <meta name="twitter:image" content={OG_IMAGE} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      </Head>
      <DefaultLayout2>
        <div className="h-[80px] bg-white"></div>
        <div className="container mx-auto mt-4 px-4 pb-12 md:mt-6">
          <header>
            <HubBreadcrumb trail={trail} />
            <h1 className="text-xl font-bold leading-tight text-[#0B1E48] sm:text-2xl md:text-3xl">
              {hub.h1}
              {suffix}
            </h1>
            {isFirst &&
              (hub.intro && hub.intro.length ? (
                <HubIntro paragraphs={hub.intro} />
              ) : (
                <p className="mt-3 max-w-3xl text-[15px] leading-7 text-gray-700">
                  Các bài viết thuộc chuyên mục {hub.breadcrumbLabel} của Đồng Phục Univi.
                </p>
              ))}
            <ServiceCta href={hub.servicePath} label={hub.serviceLabel} action={hub.serviceAction} source={`Hub ${hub.path} - CTA đầu trang`} />
          </header>

          {/* /cam-nang: mỗi chủ đề một hàng 4 bài mới nhất */}
          {topicRows.map((row, i) => {
            const h = getHub(row.key);
            const live = isHubLive(h);
            return (
              <section key={row.key} aria-labelledby={`chu-de-${row.key}`} className="mt-10">
                <div className="mb-4 flex items-end justify-between gap-4">
                  <h2 id={`chu-de-${row.key}`} className="text-lg font-bold leading-tight text-[#0B1E48] md:text-xl">
                    {live ? (
                      <Link href={h.path} className="hover:text-[#105d97]">{h.breadcrumbLabel}</Link>
                    ) : (
                      h.breadcrumbLabel
                    )}
                  </h2>
                  {live ? (
                    <Link href={h.path} className="shrink-0 text-xs font-semibold text-[#105d97] hover:text-[#0B1E48] sm:text-sm">
                      Xem tất cả {row.total} bài →
                    </Link>
                  ) : (
                    <span className="shrink-0 text-xs text-gray-500 sm:text-sm">{row.total} bài</span>
                  )}
                </div>
                <HubPostCards posts={row.posts} priorityFirst={i === 0 && featured.length === 0} gridClassName="lg:grid-cols-4" />
              </section>
            );
          })}

          {guideAbove && longContent}

          <HubFeatured posts={featured} />

          <HubSection
            id="danh-sach-bai-viet"
            title={`${topicRows.length ? "Kiến thức chung" : "Bài viết"}${isFirst ? "" : ` - trang ${page}`}`}
          >
            {posts.length > 0 ? (
              <>
                <p className="-mt-2 mb-4 text-xs text-gray-500 sm:text-sm">
                  {totalPosts} bài · Trang {page}/{totalPages}
                </p>
                <HubPostCards posts={posts} priorityFirst={isFirst && featured.length === 0 && topicRows.length === 0} />
              </>
            ) : (
              <p className="text-gray-500">Chưa có bài viết nào trong mục này.</p>
            )}
            <LinkPagination currentPage={page} totalPages={totalPages} buildHref={pageHref} ariaLabel="Phân trang bài viết" />
          </HubSection>

          {projects.length > 0 && (
            <HubSection id="du-an-thuc-te" title="Dự án thực tế">
              <HubPostCards posts={projects} />
            </HubSection>
          )}

          {!guideAbove && longContent}

          <ServiceCta href={hub.servicePath} label={hub.serviceLabel} action={hub.serviceAction} source={`Hub ${hub.path} - CTA cuối trang`} variant="box" />
        </div>
      </DefaultLayout2>
    </>
  );
}
