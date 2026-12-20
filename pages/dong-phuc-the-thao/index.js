import DefaultLayout2 from '../../components/layout/DefaultLayout2';
import TheThaoPillarPage, { theThaoFaqs } from '../../components/univisport/bai-viet/TheThaoPillarPage';
import { setPublicCacheHeaders } from "../../lib/cacheControl";
import { getPillarSiloPosts } from "../../lib/siloPosts";
import SiloRelatedPosts from "../../components/univisport/SiloRelatedPosts";

const SLUG = 'dong-phuc-the-thao';
const META_TITLE = 'May Đồng Phục Thể Thao Theo Bộ Môn | Đồng Phục Univi';
const META_DESCRIPTION =
  'May đồng phục thể thao cho Gym, Yoga, Pickleball, chạy bộ, Golf, MMA và đội nhóm. Chọn vải, form theo bộ môn, thiết kế theo logo, màu thương hiệu.';
const META_KEYWORDS =
  'đồng phục thể thao chuyên dụng, đồng phục thể thao, may đồng phục thể thao, đồng phục phòng tập, đồng phục Gym, đồng phục Fitness, đồng phục Yoga Pilates, đồng phục Pickleball, đồng phục chạy bộ, đồng phục MMA, đồng phục đội nhóm, đồng phục HLV PT, áo polo thể thao, chất liệu đồng phục thể thao';
const OG_IMAGE = 'https://dongphucunivi.com/images/dong-phuc-the-thao.jpg';
const OG_IMAGE_ALT = 'Đồng phục thể thao chuyên dụng theo từng bộ môn Univi';

function buildMeta() {
  const canonical = `https://dongphucunivi.com/${SLUG}`;
  return {
    title: META_TITLE,
    description: META_DESCRIPTION,
    keywords: META_KEYWORDS,
    author: 'Đồng Phục Univi',
    robots: 'index, follow',
    canonical,
    og: {
      title: META_TITLE,
      description: META_DESCRIPTION,
      type: 'website',
      image: OG_IMAGE,
      imageWidth: '1200',
      imageHeight: '630',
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
        'name': META_TITLE,
        'description': META_DESCRIPTION,
        'isPartOf': { '@id': 'https://dongphucunivi.com/#website' },
        'about': { '@id': 'https://dongphucunivi.com/#organization' },
        'inLanguage': 'vi-VN',
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        '@id': `${canonical}#breadcrumb`,
        'itemListElement': [
          { '@type': 'ListItem', 'position': 1, 'name': 'Trang chủ', 'item': 'https://dongphucunivi.com/' },
          { '@type': 'ListItem', 'position': 2, 'name': 'Đồng Phục Thể Thao', 'item': canonical },
        ],
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        '@id': `${canonical}#faq`,
        'mainEntity': theThaoFaqs.map(([question, answer]) => ({
          '@type': 'Question',
          'name': question,
          'acceptedAnswer': { '@type': 'Answer', 'text': answer },
        })),
      },
    ],
  };
}

export default function DongPhucTheThaoPage({ siloPosts = null }) {
  return (
    <DefaultLayout2>
      <div className="h-[70px]" />
      <div className="container mx-auto px-4 pt-4">
      </div>
      <TheThaoPillarPage />
      {/* Silo (24/11/2026): bài viết liên quan tự động theo silo */}
      <div className="container mx-auto px-4 pb-8">
        <SiloRelatedPosts data={siloPosts} />
      </div>
    </DefaultLayout2>
  );
}

export async function getServerSideProps({ res } = {}) {
  setPublicCacheHeaders(res);
  const siloPosts = await getPillarSiloPosts("/dong-phuc-the-thao").catch(() => null);
  return {
    props: {
      meta: buildMeta(),
      siloPosts,
    },
  };
}
