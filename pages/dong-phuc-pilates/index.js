import CategoryPageTemplate from '../../components/univisport/CategoryPageTemplate';
import PilatesUniviPage, {
  pilatesFaqs,
  PilatesHero,
  PILATES_H1,
  PILATES_PRODUCTS_ANCHOR,
  PILATES_FEATURED_URLS,
  PILATES_DATE_MODIFIED,
} from '../../components/univisport/bai-viet/PilatesUniviPage';
import { getProductsByCategory, getSidebarNavCounts } from '../../lib/getProductsByCategory';
import { getCategoryArticleSetting } from '../../lib/categoryArticleSettings';
import { setPublicCacheHeaders } from "../../lib/cacheControl";
import { getPillarSiloPosts } from '../../lib/siloPosts';
import { PRODUCT_SLUG_FIXES, publicSlug } from '../../lib/slugFixes';
import { COMPANY_INFO } from '../../lib/companyInfo';

const SLUG = 'dong-phuc-pilates';
// Phase 2B (06/12/2026, D1): tập trung "đồng phục Pilates"; "áo tập Pilates" nhường cho bài sub-pillar áo tập.
// Metadata cũ (để đối chiếu GSC sau deploy):
//   title: "Đồng Phục Pilates & Áo Tập Pilates Cho Studio"
//   description: "Đồng phục Pilates, áo tập Pilates cho studio và HLV: mẫu áo, chất liệu, form cho Mat và Reformer, thiết kế và sản xuất theo nhận diện thương hiệu tại Univi."
// 07/12/2026: đổi sang khung modifier (theo yêu cầu, in logo, xưởng Hà Nội). Bản 06/12 để đối chiếu GSC:
//   title: "Đồng Phục Pilates Cho Studio – May Theo Yêu Cầu | Univi"
//   description: "Univi thiết kế và may đồng phục Pilates theo yêu cầu cho studio, chuỗi phòng tập và HLV: may mẫu mặc thử, in thêu logo theo nhận diện. Nhận tư vấn, báo giá."
const META_TITLE = 'Đồng Phục Pilates Theo Yêu Cầu, In Logo Cho Studio | Univi';
const META_DESCRIPTION =
  'Xưởng may đồng phục Pilates tại Hà Nội: set áo tập, polo lễ tân, đồ HLV cho lớp Mat và Reformer, in thêu logo theo nhận diện studio. Nhận mẫu thử, báo giá.';
const META_KEYWORDS =
  'đồng phục Pilates, đồng phục Pilates theo yêu cầu, đồng phục Pilates in logo, set đồng phục Pilates, xưởng may đồng phục Pilates Hà Nội, đồng phục lễ tân studio Pilates, đồng phục HLV Pilates, đồng phục Pilates Reformer, may đồng phục Pilates, vải Super Cool, công nghệ UNI DRY, giải pháp 2S Uniform';
// Article.headline = H1 hiển thị (PilatesHero).
const PAGE_HEADING = PILATES_H1;
const OG_IMAGE = 'https://dongphucunivi.com/thumbnail/dong-phuc-pilates.png';
const OG_IMAGE_ALT = 'Đồng phục Pilates theo yêu cầu, in logo cho studio và HLV - Đồng Phục Univi';

// Dự phòng khi không lấy được sản phẩm từ DB: đúng 8 mẫu đang hiển thị trên trang.
const FALLBACK_PRODUCTS = [
  { slug: 'dong-phuc-pilates-apl29', name: 'Đồng Phục Pilates AG29' },
  { slug: 'dong-phuc-pilates-plt03', name: 'Đồng phục Pilates PLT03' },
  { slug: 'dong-phuc-pilates-plt02', name: 'Đồng phục Pilates PLT02' },
  { slug: 'dong-phuc-pilates-pl15', name: 'Đồng Phục Pilates PL15' },
  { slug: 'dong-phuc-pilates-act1', name: 'Set đồng phục Pilates ACT1' },
  { slug: 'dong-phuc-pilates-act7', name: 'Đồng phục Pilates ACT7' },
  { slug: 'dong-phuc-pilates-apl1', name: 'Đồng Phục Pilates APL1' },
  { slug: 'dong-phuc-pilates-bdcv', name: 'Set đồng phục Pilates BDCV' },
];

function buildFaqSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': `https://dongphucunivi.com/${SLUG}#faq`,
    'mainEntity': pilatesFaqs.map(([question, answer]) => ({
      '@type': 'Question',
      'name': question,
      'acceptedAnswer': {
        '@type': 'Answer',
        'text': answer,
      },
    })),
  };
}

function buildArticleSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    '@id': `https://dongphucunivi.com/${SLUG}#article`,
    'headline': PAGE_HEADING,
    'image': OG_IMAGE,
    'about': [
      { '@type': 'Thing', 'name': 'Đồng phục Pilates' },
      { '@type': 'Thing', 'name': 'Áo tập Pilates' },
    ],
    'description': META_DESCRIPTION,
    // Trỏ vào node CollectionPage (#webpage) trong buildMeta(): cùng @id để không sinh thêm một node WebPage thứ hai.
    'mainEntityOfPage': { '@id': `https://dongphucunivi.com/${SLUG}#webpage` },
    // Chỉ tham chiếu @id: node Person đầy đủ nằm ở trang tác giả, Organization ở _app.js.
    // Khớp dòng "Tác giả: Trần Hiền" dưới H1.
    'author': { '@id': COMPANY_INFO.founder.id, 'name': COMPANY_INFO.founder.name },
    'dateModified': PILATES_DATE_MODIFIED,
    'publisher': { '@id': 'https://dongphucunivi.com/#organization' },
    'inLanguage': 'vi-VN',
  };
}

function buildMeta(products = []) {
  const canonical = `https://dongphucunivi.com/${SLUG}`;
  const listProducts = products.length > 0 ? products : FALLBACK_PRODUCTS;
  return {
    title: META_TITLE,
    description: META_DESCRIPTION,
    keywords: META_KEYWORDS,
    author: COMPANY_INFO.founder.name,
    robots: 'index, follow',
    canonical,
    og: {
      title: META_TITLE,
      description: META_DESCRIPTION,
      type: 'website',
      image: OG_IMAGE,
      imageWidth: '1672',
      imageHeight: '941',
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
        '@type': 'CollectionPage',
        '@id': `${canonical}#webpage`,
        'url': canonical,
        'name': META_TITLE,
        'description': META_DESCRIPTION,
        'isPartOf': { '@id': 'https://dongphucunivi.com/#website' },
        'about': { '@id': 'https://dongphucunivi.com/#organization' },
        'inLanguage': 'vi-VN',
      },
      {
        '@context': 'https://schema.org',
        '@type': 'Service',
        '@id': `${canonical}#service`,
        'name': 'May đồng phục Pilates theo yêu cầu, in thêu logo cho studio và chuỗi phòng tập',
        'description': META_DESCRIPTION,
        'provider': { '@id': 'https://dongphucunivi.com/#organization' },
        'serviceType': 'May đồng phục thể thao theo yêu cầu',
        'category': 'Đồng phục Pilates',
        'areaServed': { '@type': 'Country', 'name': 'Việt Nam' },
        'url': canonical,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        '@id': `${canonical}#breadcrumb`,
        'itemListElement': [
          { '@type': 'ListItem', 'position': 1, 'name': 'Trang chủ', 'item': 'https://dongphucunivi.com/' },
          { '@type': 'ListItem', 'position': 2, 'name': 'Đồng Phục Thể Thao', 'item': 'https://dongphucunivi.com/dong-phuc-the-thao' },
          { '@type': 'ListItem', 'position': 3, 'name': 'Đồng Phục Pilates', 'item': canonical },
        ],
      },
      {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        '@id': `${canonical}#itemlist`,
        'name': 'Mẫu đồng phục Pilates của Univi',
        'url': canonical,
        'numberOfItems': Math.min(listProducts.length, 20),
        'itemListElement': listProducts.slice(0, 20).map((p, i) => ({
          '@type': 'ListItem',
          'position': i + 1,
          'url': `https://dongphucunivi.com/san-pham/${publicSlug(PRODUCT_SLUG_FIXES, p.slug)}`,
          'name': p.name,
        })),
      },
      buildArticleSchema(),
      buildFaqSchema(),
    ],
  };
}

export default function DongPhucPilates({ initialProducts, categoryCounts, gymCounts, enterpriseCounts, categoryArticle, siloPosts = null }) {
  return (
    <CategoryPageTemplate
      categorySlug={SLUG}
      initialProducts={initialProducts}
      categoryCounts={categoryCounts}
      gymCounts={gymCounts}
      enterpriseCounts={enterpriseCounts}
      ArticleComponent={PilatesUniviPage}
      HeroComponent={PilatesHero}
      productsAnchorId={PILATES_PRODUCTS_ANCHOR}
      categoryArticle={categoryArticle}
      siloPosts={siloPosts}
    />
  );
}

export async function getServerSideProps({ res } = {}) {
  setPublicCacheHeaders(res);
  try {
    const [initialProducts, sidebarCounts, categoryArticle] = await Promise.all([
      getProductsByCategory(SLUG),
      getSidebarNavCounts(),
      getCategoryArticleSetting(SLUG),
    ]);

    // Silo (24/11/2026): "Bài viết liên quan" tự động theo silo — lỗi truy vấn không làm hỏng trang.
    // Hai case study đã có ở mục "Dự án" nên được loại khỏi khối này (như Gym).
    const siloPosts = await getPillarSiloPosts(`/${SLUG}`, { excludeUrls: PILATES_FEATURED_URLS }).catch(() => null);

    return {
      props: {
        initialProducts,
        categoryCounts: sidebarCounts.categoryCounts,
        gymCounts: sidebarCounts.gymCounts,
        enterpriseCounts: sidebarCounts.enterpriseCounts,
        categoryArticle,
        siloPosts,
        meta: buildMeta(initialProducts),
      },
    };
  } catch (error) {
    console.error('Error fetching products for dong-phuc-pilates:', error.message);
    return {
      props: {
        initialProducts: [],
        categoryCounts: {},
        gymCounts: { total: 0, lines: [] },
        enterpriseCounts: { total: 0, lines: [] },
        categoryArticle: null,
        siloPosts: null,
        meta: buildMeta(),
      },
    };
  }
}
