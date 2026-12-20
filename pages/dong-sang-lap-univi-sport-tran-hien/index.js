import DefaultLayout2 from '../../components/layout/DefaultLayout2';
import CategoryBreadcrumb from '../../components/univisport/CategoryBreadcrumb';
import TranHienFounderPage, {
  founderFaqs,
  FounderHero,
  FOUNDER_IMAGES,
  FOUNDER_VIDEO,
  FOUNDER_DATE_PUBLISHED,
  FOUNDER_DATE_MODIFIED,
} from '../../components/univisport/bai-viet/TranHienFounderPage';
import { setPublicCacheHeaders } from '../../lib/cacheControl';
import { COMPANY_INFO } from '../../lib/companyInfo';

/*
 * Trang founder /dong-sang-lap-univi-sport-tran-hien — hardcode (09/12/2026), khung trang Jumping.
 * Route tĩnh ưu tiên hơn pages/[slug].tsx → bài isDirectPost cùng slug trong DB không còn hiển thị.
 * Person canonical nằm ở /tac-gia/tran-hien (COMPANY_INFO.founder.id) → ở đây chỉ tham chiếu @id.
 */

const SLUG = 'dong-sang-lap-univi-sport-tran-hien';
const SITE = 'https://dongphucunivi.com';
const PAGE_NAME = 'Trần Hiền - Đồng sáng lập thương hiệu Univi Sport';

const META_TITLE = 'Trần Hiền - Đồng sáng lập Univi Sport | Câu chuyện founder';
const META_DESCRIPTION =
  'Gặp gỡ Trần Hiền, dược sĩ và đồng sáng lập Đồng Phục Univi: từ phòng bệnh viện đến xưởng may 2.000 m², đồng phục thể thao chuyên dụng cho các chuỗi phòng tập Việt Nam.';
const META_KEYWORDS = 'Trần Hiền, founder Univi, đồng sáng lập Univi Sport, Đồng Phục Univi, câu chuyện thương hiệu Univi';
const OG_IMAGE = FOUNDER_IMAGES.hero;
const FOUNDER_ID = COMPANY_INFO.founder.id;

function buildMeta() {
  const canonical = `${SITE}/${SLUG}`;
  return {
    title: META_TITLE,
    description: META_DESCRIPTION,
    keywords: META_KEYWORDS,
    author: 'Trần Hiền',
    robots: 'index, follow',
    canonical,
    og: {
      title: META_TITLE,
      description: META_DESCRIPTION,
      type: 'article',
      image: OG_IMAGE.src,
      imageWidth: String(OG_IMAGE.width),
      imageHeight: String(OG_IMAGE.height),
      imageAlt: OG_IMAGE.alt,
      url: canonical,
      site_name: 'Đồng Phục Univi',
      locale: 'vi_VN',
    },
    twitter: {
      card: 'summary_large_image',
      title: META_TITLE,
      description: META_DESCRIPTION,
      image: OG_IMAGE.src,
    },
    schema: [
      {
        '@context': 'https://schema.org',
        '@type': 'AboutPage',
        '@id': `${canonical}#webpage`,
        'url': canonical,
        'name': PAGE_NAME,
        'description': META_DESCRIPTION,
        'isPartOf': { '@id': `${SITE}/#website` },
        'about': { '@id': FOUNDER_ID },
        'mainEntity': { '@id': `${canonical}#article` },
        'breadcrumb': { '@id': `${canonical}#breadcrumb` },
        'primaryImageOfPage': { '@type': 'ImageObject', 'url': OG_IMAGE.src, 'width': OG_IMAGE.width, 'height': OG_IMAGE.height },
        'datePublished': FOUNDER_DATE_PUBLISHED,
        'dateModified': FOUNDER_DATE_MODIFIED,
        'inLanguage': 'vi-VN',
      },
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        '@id': `${canonical}#article`,
        'headline': PAGE_NAME,
        'description': META_DESCRIPTION,
        'image': Object.values(FOUNDER_IMAGES).map((img) => img.src),
        'video': { '@id': `${canonical}#video` },
        'datePublished': FOUNDER_DATE_PUBLISHED,
        'dateModified': FOUNDER_DATE_MODIFIED,
        'url': canonical,
        'mainEntityOfPage': { '@id': `${canonical}#webpage` },
        'author': { '@id': FOUNDER_ID },
        'about': [{ '@id': FOUNDER_ID }, { '@id': `${SITE}/#organization` }],
        'publisher': { '@id': `${SITE}/#organization` },
        'inLanguage': 'vi-VN',
      },
      {
        // Video dọc ở mục 4 "Tư duy dược sĩ khi chọn vải". Chưa có ảnh bìa riêng → dùng ảnh chân dung làm thumbnail.
        '@context': 'https://schema.org',
        '@type': 'VideoObject',
        '@id': `${canonical}#video`,
        'name': FOUNDER_VIDEO.title,
        'description': FOUNDER_VIDEO.description,
        'thumbnailUrl': [FOUNDER_IMAGES.portrait.src],
        'uploadDate': FOUNDER_VIDEO.uploadDate,
        'duration': FOUNDER_VIDEO.duration,
        'contentUrl': FOUNDER_VIDEO.src,
        'width': FOUNDER_VIDEO.width,
        'height': FOUNDER_VIDEO.height,
        'encodingFormat': 'video/mp4',
        'inLanguage': 'vi-VN',
        'isPartOf': { '@id': `${canonical}#webpage` },
        'about': { '@id': FOUNDER_ID },
        'publisher': { '@id': `${SITE}/#organization` },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        '@id': `${canonical}#breadcrumb`,
        'itemListElement': [
          { '@type': 'ListItem', 'position': 1, 'name': 'Trang chủ', 'item': `${SITE}/` },
          { '@type': 'ListItem', 'position': 2, 'name': 'Giới thiệu', 'item': `${SITE}/gioi-thieu` },
          { '@type': 'ListItem', 'position': 3, 'name': PAGE_NAME, 'item': canonical },
        ],
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        '@id': `${canonical}#faq`,
        'mainEntity': founderFaqs.map(([question, answer]) => ({
          '@type': 'Question',
          'name': question,
          'acceptedAnswer': { '@type': 'Answer', 'text': answer },
        })),
      },
    ],
  };
}

export default function DongSangLapTranHien() {
  return (
    <DefaultLayout2>
      <div className="h-[70px]" />
      <div className="container mx-auto p-4 md:p-6">
        <div className="mx-auto container">
          <CategoryBreadcrumb items={[{ name: 'Giới thiệu', href: '/gioi-thieu' }, { name: 'Trần Hiền - Đồng sáng lập' }]} />
          <FounderHero />
          <TranHienFounderPage />
        </div>
      </div>
    </DefaultLayout2>
  );
}

export async function getServerSideProps({ res } = {}) {
  setPublicCacheHeaders(res);
  return { props: { meta: buildMeta() } };
}
