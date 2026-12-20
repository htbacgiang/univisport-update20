import DefaultLayout2 from '../../components/layout/DefaultLayout2';
import CategoryBreadcrumb from '../../components/univisport/CategoryBreadcrumb';
import JumpingUniviPage, {
  jumpingFaqs,
  JumpingHero,
  JUMPING_CURATED_ARTICLE_URLS,
  JUMPING_DATE_PUBLISHED,
  JUMPING_DATE_MODIFIED,
} from '../../components/univisport/bai-viet/JumpingUniviPage';
import { setPublicCacheHeaders } from '../../lib/cacheControl';
import { getPillarSiloPosts } from '../../lib/siloPosts';

/*
 * Pillar /dong-phuc-jumping-trampoline (25/11/2026) — trang nội dung thường (khung trang Gym),
 * nội dung từ dong-phuc-jumping-trampoline-v3.md (01/12/2026) (xem ghi chú đối chiếu trong JumpingUniviPage.jsx).
 * KHÔNG có lưới sản phẩm và sidebar lọc (Jumping dùng chung đồng phục với các môn khác).
 *
 * JUMPING_PAGE_DRAFT = false (xuất bản 02/12/2026): index, follow; đã có trong pages/sitemap-categories.xml.ts.
 *   Đặt lại true nếu cần ẩn trang khỏi Google (nhớ bỏ khỏi sitemap).
 */
const JUMPING_PAGE_DRAFT = false;

const SLUG = 'dong-phuc-jumping-trampoline';
const SITE = 'https://dongphucunivi.com';
const CATEGORY_NAME = 'Đồng phục Jumping Trampoline';

const META_TITLE = 'Đồng phục Jumping Trampoline cho studio, CLB, HLV và lớp tập nhóm';
const META_DESCRIPTION =
  'Đồng phục Jumping Trampoline cho studio, CLB, HLV và lớp nhóm: chọn mẫu, chất liệu, in logo, gom size và đặt may. Univi tư vấn thiết kế miễn phí.';
const PAGE_NAME = 'Đồng phục Jumping Trampoline cho studio, CLB, HLV và lớp tập nhóm';
const META_KEYWORDS =
  'đồng phục Jumping Trampoline, đồng phục Jumping, áo Jumping Trampoline, áo tập Jumping, quần áo Jumping, đồng phục studio Jumping, đồng phục phòng tập Jumping, đồng phục HLV Jumping, áo Instructor Jumping, đồng phục lớp Jumping, áo nhóm Jumping, may đồng phục Jumping, đặt may áo Jumping, đồng phục Jumping Dance, áo Jump Dance, áo đồng diễn Jumping';
const OG_IMAGE = `${SITE}/khach-hang/jumpfestiva/he-thong-phong-tap-instructor-jumping-fitness.webp`;
const OG_IMAGE_ALT = 'HLV và học viên Instructor Jumping Fitness mặc đồng phục Univi đồng bộ';
const AUTHOR_ID = `${SITE}/tac-gia/tran-hien#person`;

function buildMeta() {
  const canonical = `${SITE}/${SLUG}`;
  return {
    title: META_TITLE,
    description: META_DESCRIPTION,
    keywords: META_KEYWORDS,
    author: 'Trần Hiền',
    robots: JUMPING_PAGE_DRAFT ? 'noindex, follow' : 'index, follow',
    canonical,
    og: {
      title: META_TITLE,
      description: META_DESCRIPTION,
      type: 'website',
      image: OG_IMAGE,
      imageWidth: '2925',
      imageHeight: '1950',
      imageAlt: OG_IMAGE_ALT,
      url: canonical,
      site_name: 'Đồng Phục Univi',
      locale: 'vi_VN',
    },
    twitter: {
      card: 'summary_large_image',
      title: META_TITLE,
      description: META_DESCRIPTION,
      image: OG_IMAGE,
    },
    schema: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        '@id': `${canonical}#webpage`,
        'url': canonical,
        'name': PAGE_NAME,
        'description': META_DESCRIPTION,
        'isPartOf': { '@id': `${SITE}/#website` },
        'about': { '@id': `${SITE}/#organization` },
        'author': { '@id': AUTHOR_ID },
        'breadcrumb': { '@id': `${canonical}#breadcrumb` },
        'datePublished': JUMPING_DATE_PUBLISHED,
        'dateModified': JUMPING_DATE_MODIFIED,
        'primaryImageOfPage': { '@type': 'ImageObject', 'url': OG_IMAGE, 'width': 2925, 'height': 1950 },
        'video': { '@id': `${canonical}#video` },
        'inLanguage': 'vi-VN',
      },
      {
        '@context': 'https://schema.org',
        '@type': 'VideoObject',
        '@id': `${canonical}#video`,
        'name': 'Xưởng may đồng phục Univi – công suất 100.000 áo/tháng',
        'description': 'Video giới thiệu xưởng may đồng phục thể thao Univi: các khâu mẫu, in ép, may, hoàn thiện và kiểm tra chất lượng.',
        'thumbnailUrl': 'https://i.ytimg.com/vi/ljbyhOmCJJY/hqdefault.jpg',
        'uploadDate': '2026-05-07T21:07:54-07:00',
        'duration': 'PT1M19S',
        'embedUrl': 'https://www.youtube.com/embed/ljbyhOmCJJY',
        'contentUrl': 'https://www.youtube.com/watch?v=ljbyhOmCJJY',
        'publisher': { '@id': `${SITE}/#organization` },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'Service',
        '@id': `${canonical}#service`,
        'name': 'Thiết kế và may đồng phục Jumping Trampoline theo yêu cầu',
        'description': META_DESCRIPTION,
        'provider': { '@id': `${SITE}/#organization` },
        'serviceType': 'May đồng phục thể thao theo yêu cầu',
        'category': 'Đồng phục Jumping',
        'areaServed': { '@type': 'Country', 'name': 'Việt Nam' },
        'url': canonical,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        '@id': `${canonical}#breadcrumb`,
        'itemListElement': [
          { '@type': 'ListItem', 'position': 1, 'name': 'Trang chủ', 'item': `${SITE}/` },
          { '@type': 'ListItem', 'position': 2, 'name': 'Đồng Phục Thể Thao', 'item': `${SITE}/dong-phuc-the-thao` },
          { '@type': 'ListItem', 'position': 3, 'name': CATEGORY_NAME, 'item': canonical },
        ],
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        '@id': `${canonical}#faq`,
        'mainEntity': jumpingFaqs.map(([question, answer]) => ({
          '@type': 'Question',
          'name': question,
          'acceptedAnswer': { '@type': 'Answer', 'text': answer },
        })),
      },
    ],
  };
}

export default function DongPhucJumping({ siloPosts = null }) {
  return (
    <DefaultLayout2>
      <div className="h-[70px]" />
      <div className="container mx-auto p-4 md:p-6">
        <div className="mx-auto container">
          <CategoryBreadcrumb items={[{ name: 'Đồng Phục Thể Thao', href: '/dong-phuc-the-thao' }, { name: CATEGORY_NAME }]} />
          <JumpingHero />
          <JumpingUniviPage siloPosts={siloPosts} />
        </div>
      </div>
    </DefaultLayout2>
  );
}

export async function getServerSideProps({ res } = {}) {
  setPublicCacheHeaders(res);
  // Lỗi truy vấn bài viết không làm hỏng trang.
  const siloPosts = await getPillarSiloPosts(`/${SLUG}`, { excludeUrls: JUMPING_CURATED_ARTICLE_URLS }).catch(() => null);
  return { props: { siloPosts, meta: buildMeta() } };
}
