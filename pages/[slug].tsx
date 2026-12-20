import { GetServerSideProps, NextPage } from "next";
import DefaultLayout from "../components/layout/DefaultLayout";
import db from "../utils/db";
import Post from "../models/Post";
import { POSTS_MOVED_TO_BLOG, POST_SLUG_FIXES, dbSlugCandidates, postPath } from "../lib/slugFixes";
import Author from "../models/Author";
import Feedback from "../models/Feedback";
import DirectPostView from "../components/layout/DirectPostView";
import { setPublicCacheHeaders } from "../lib/cacheControl";
import { isAdminPreview, hasPreviewParam, setNoStoreHeaders } from "../lib/draftPreview";
import { COMPANY_INFO, founderAuthorExtras } from "../lib/companyInfo";
import { getPostSiloContext, getPillarSiloPosts } from "../lib/siloPosts";
import { resolvePostRedirect } from "../lib/slugRedirects";
import { getPostHubContext, BYLINE_ON_YOGA } from "../lib/hubs";
import { formatDateVN } from "../lib/formatDateVN";

// ─── TYPES ──────────────────────────────────────────────────────────────────
type MetaData = {
  title: string;
  description: string;
  author: string;
  canonical: string;
  keywords?: string;
  robots?: string;
  og: {
    title: string;
    description: string;
    type: string;
    image: string;
    imageWidth: string;
    imageHeight: string;
    imageAlt: string;
    url: string;
    site_name: string;
  };
  twitter: {
    card: string;
    title: string;
    description: string;
    image: string;
  };
  schema: object[];
};

type Props = {
  data: any;
  relatedData?: any;
  topic?: { url: string; name: string } | null;
  siloPosts?: any;
  breadcrumbParent?: { url: string; name: string } | null;
  // Cấu trúc blog 15/12/2026 (lib/hubs.js) — chỉ có khi áp dụng.
  hub?: any;
  byline?: any;
  topicLabel?: string;
};

const UnifiedSlugPage: NextPage<Props> = ({ data, relatedData, topic = null, siloPosts = null, breadcrumbParent = null, hub = null, byline = null, topicLabel }) => {
  return (
    <DefaultLayout>
      <DirectPostView post={data} randomFeedbacks={relatedData} topic={topic} siloPosts={siloPosts} breadcrumbParent={breadcrumbParent} hub={hub} byline={byline} topicLabel={topicLabel} />
    </DefaultLayout>
  );
};

export default UnifiedSlugPage;

// ─── SERVER SIDE PROPS ───────────────────────────────────────────────────────
export const getServerSideProps: GetServerSideProps<Props, { slug: string }> = async ({ params, res, req, query }) => {
  // ?preview → không cache công khai (xem lib/draftPreview.ts)
  if (hasPreviewParam(query)) setNoStoreHeaders(res);
  else if (res) setPublicCacheHeaders(res);
  const slug = params?.slug as string;
  if (!slug) return { notFound: true };

  try {
    await db.connectDb();

    // Only handle DirectPost here. 
    // Categories like 'dong-phuc-gym' are handled by their own folders (pages/dong-phuc-gym/index.js).
    // Products are handled by pages/san-pham/[slug]/index.jsx.
    
    // 4 bài blog đã chuyển về /bai-viet/ (lib/slugFixes.js) — next.config.js đã 301, đây là lớp dự phòng.
    if (POSTS_MOVED_TO_BLOG.includes(slug)) {
      return { redirect: { destination: `/bai-viet/${slug}`, statusCode: 301 } };
    }

    const _author = Author; // Register model
    const postDoc = await Post.findOne({ slug, isDirectPost: true }).populate("postAuthor").lean();
    // Bài nháp: 404 công khai; chỉ admin xem được qua ?preview=1 (không cache, noindex).
    const isPreview = !!postDoc?.isDraft && (await isAdminPreview(req, query));
    if (postDoc?.isDraft && !isPreview) return { notFound: true };
    if (postDoc) {
      const post = JSON.parse(JSON.stringify(postDoc));
      
      // Fetch random feedbacks for sidebar
      let randomFeedbacks: any[] = [];
      try {
        const feedbacksRaw = await Feedback.aggregate([
          { $sample: { size: 3 } },
          { $project: { _id: 1, title: 1, slug: 1, image: 1, customer: 1, category: 1 } }
        ]);
        randomFeedbacks = feedbacksRaw.map((fb: any) => ({
          id: fb._id.toString(),
          title: fb.title || "",
          slug: fb.slug || "",
          image: fb.image || "",
          customer: fb.customer || "",
          category: fb.category || ""
        }));
      } catch (fbError) {
        console.error("Error fetching random feedbacks:", fbError);
      }

      const canonicalUrl = `https://dongphucunivi.com/${slug}`;

      // Silo (24/11/2026): chỉ áp dụng khi bài đã phân loại; chưa phân loại → giữ breadcrumb 2 cấp cũ.
      const { topic, pillar } = await getPostSiloContext(post);
      // Trang này là pillar của một silo (vd. /xuong-may-dong-phuc-univi) → khối bài liên quan theo silo.
      const siloPosts = await getPillarSiloPosts(`/${slug}`);
      // Breadcrumb 3 cấp chỉ khi bài đã phân loại và pillar không phải chính trang này.
      const breadcrumbParent = pillar && pillar.url !== `/${slug}` ? { url: pillar.url, name: pillar.name } : null;
      // Cấu trúc blog 15/12/2026: bài thuộc hub đã live → breadcrumb Trang chủ › Cẩm nang › Hub › Bài.
      const hubCtx = getPostHubContext(`/${slug}`, post);
      const breadcrumbTrail = hubCtx.crumbs || (breadcrumbParent ? [breadcrumbParent] : []);
      const hubProp = hubCtx.hub && hubCtx.crumbs
        ? {
            crumbs: hubCtx.crumbs,
            link: {
              url: hubCtx.hub.path,
              name: hubCtx.hub.breadcrumbLabel,
              prefix: hubCtx.hub.group === "tin-tuc" ? "Thuộc chuyên mục" : "Thuộc cẩm nang",
            },
            ...(hubCtx.hub.servicePath && hubCtx.hub.serviceLabel && topic?.url !== hubCtx.hub.servicePath
              ? { serviceCta: { url: hubCtx.hub.servicePath, label: hubCtx.hub.serviceLabel, ...(hubCtx.hub.serviceAction ? { action: hubCtx.hub.serviceAction } : {}) } }
              : {}),
          }
        : null;
      const postAuthor = post.postAuthor || { name: "Trần Hiền" };
      const thumbnailUrl = post.thumbnail?.url || "https://dongphucunivi.com/images/banner-home-1.jpg";

      // Ngày đăng/cập nhật thật từ DB. Thiếu Article schema khiến Google tự đoán ngày
      // từ nội dung (vd. "năm 2016" trong bài sáng lập → hiển thị 15/05/2016).
      const publishedISO = post.createdAt ? new Date(post.createdAt).toISOString() : undefined;
      const modifiedISO =
        post.updatedAt && publishedISO && new Date(post.updatedAt) > new Date(post.createdAt)
          ? new Date(post.updatedAt).toISOString()
          : publishedISO;
      const isFounderAuthor = !post.postAuthor || post.postAuthor.slug === COMPANY_INFO.founder.slug;
      const authorSchema = isFounderAuthor
        ? {
            "@type": "Person", "@id": COMPANY_INFO.founder.id, "name": COMPANY_INFO.founder.name, "url": COMPANY_INFO.founder.url,
            ...(!hubCtx.yogaFrozen || BYLINE_ON_YOGA ? founderAuthorExtras() : {}),
          }
        : {
            "@type": "Person",
            "name": postAuthor.name,
            ...(postAuthor.slug ? {
              "@id": `https://dongphucunivi.com/tac-gia/${postAuthor.slug}#person`,
              "url": `https://dongphucunivi.com/tac-gia/${postAuthor.slug}`,
            } : {}),
          };

      // Title SEO (thẻ <title>, og, twitter) có thể khác H1; trống → dùng title (16/12/2026).
      const seoTitle = post.seoTitle?.trim() || post.title;
      const meta: MetaData = {
        title: seoTitle,
        description: post.meta,
        author: postAuthor.name,
        canonical: canonicalUrl,
        keywords: post.tags?.join(", "),
        ...(isPreview && { robots: "noindex, nofollow" }),
        og: {
          title: seoTitle,
          description: post.meta,
          type: "article",
          image: thumbnailUrl,
          imageWidth: "1200",
          imageHeight: "630",
          imageAlt: post.title,
          url: canonicalUrl,
          site_name: "Đồng Phục Univi",
        },
        twitter: {
          card: "summary_large_image",
          title: seoTitle,
          description: post.meta,
          image: thumbnailUrl,
        },
        schema: [
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": "Trang chủ", "item": "https://dongphucunivi.com" },
              ...breadcrumbTrail.map((c, i) => ({ "@type": "ListItem", "position": i + 2, "name": c.name, "item": `https://dongphucunivi.com${c.url}` })),
              { "@type": "ListItem", "position": breadcrumbTrail.length + 2, "name": post.title, "item": canonicalUrl },
            ],
          },
          {
            "@context": "https://schema.org",
            "@type": "Article",
            "@id": `${canonicalUrl}#article`,
            "headline": post.title,
            ...(post.meta && { "description": post.meta }),
            "image": thumbnailUrl,
            ...(publishedISO && { "datePublished": publishedISO, "dateModified": modifiedISO }),
            "url": canonicalUrl,
            "mainEntityOfPage": { "@type": "WebPage", "@id": canonicalUrl },
            "isPartOf": { "@id": "https://dongphucunivi.com/#website" },
            "publisher": { "@id": "https://dongphucunivi.com/#organization" },
            "author": authorSchema,
            // Bài sáng lập là trang viết VỀ founder → about trỏ tới Person canonical
            ...(slug === "dong-sang-lap-univi-sport-tran-hien" && {
              "about": { "@id": COMPANY_INFO.founder.id },
            }),
          },
        ],
      };

      // Dòng tác giả: cùng tác giả với Article JSON-LD (mặc định Trần Hiền), ngày = createdAt.
      const authorForByline = isFounderAuthor
        ? { name: COMPANY_INFO.founder.name, slug: COMPANY_INFO.founder.slug }
        : { name: postAuthor.name, slug: postAuthor.slug || "" };
      const byline = !hubCtx.yogaFrozen || BYLINE_ON_YOGA
        ? { ...authorForByline, published: formatDateVN(post.createdAt), publishedISO: publishedISO || "" }
        : null;

      return {
        props: {
          data: post, meta, relatedData: randomFeedbacks, topic, siloPosts, breadcrumbParent,
          ...(hubProp ? { hub: hubProp } : {}),
          ...(byline ? { byline, topicLabel: "Chủ đề:" } : {}),
        },
      };
    }

    // URL không chuẩn (24/11/2026): bài blog (/bai-viet/<slug>) bị truy cập ở cấp gốc → 301 về URL canonical.
    // Slug không tồn tại → 404 thật.
    const blogPost = await Post.findOne({
      slug: { $in: dbSlugCandidates(POST_SLUG_FIXES, slug) },
      isDirectPost: { $ne: true },
      isDraft: { $ne: true },
    }).select("slug isDirectPost").lean();
    if (blogPost) {
      return { redirect: { destination: postPath(blogPost as any), statusCode: 301 } };
    }

    // 08/12/2026: slug cũ (bài cấp gốc hoặc blog) đã đổi trong dashboard → 301 về URL hiện tại.
    const renamed = await resolvePostRedirect([slug]);
    if (renamed) return { redirect: { destination: renamed, statusCode: 301 } };

    return { notFound: true };
  } catch (error) {
    console.error("Error in DirectPost getServerSideProps:", error);
    return { notFound: true };
  }
};
