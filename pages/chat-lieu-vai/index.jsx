import React from 'react';
import DefaultLayout2 from '../../components/layout/DefaultLayout2';
import FabricCatalogView from '../../components/univisport/chat-lieu-vai/FabricCatalogView';
import { FABRIC_MATERIALS, FABRIC_FAQS } from '../../data/fabricMaterials';
import { setPublicCacheHeaders } from "../../lib/cacheControl";
import SiloRelatedPosts from "../../components/univisport/SiloRelatedPosts";
// Cấu trúc blog 15/12/2026: trang có sẵn là hub "Chất liệu vải" của Cẩm nang (lib/hubs.js). KHÔNG đổi URL/title/meta/H1.
import { getHub, liveHubTrail } from "../../lib/hubs";
import { getHubPillarPosts, getPostsByPaths } from "../../lib/hubPosts";
import { HubBreadcrumb, HubIntro, HubLongContent, HubFaq, HubFeatured, breadcrumbJsonLd } from "../../components/hub/HubBlocks";

const CANONICAL_URL = "https://dongphucunivi.com/chat-lieu-vai";
const META_TITLE = "Chất Liệu Vải May Đồng Phục Thể Thao Cao Cấp";
const META_DESCRIPTION =
  "Tổng hợp các dòng chất liệu vải thể thao cao cấp Univi: Uni Air, Uni Supercool, Uni Cool Piqué, Uni Elite, Uni Quickdry. Định lượng chuẩn 150-180 GSM, co giãn 4 chiều, nhanh khô, kiểm định chất lượng.";

const HUB = getHub("chat-lieu-vai");

export default function ChatLieuVaiPage({ meta, siloPosts = null, featured = [] }) {
  // Breadcrumb hiển thị Trang chủ › Cẩm nang › Chất liệu vải chỉ khi /cam-nang đã introReady.
  const trail = liveHubTrail(HUB);
  // Nội dung tùy chọn (lib/hubs.js, mục chat-lieu-vai): rỗng → không render gì.
  const guideAbove = HUB.guidePosition === "above";
  const longContent = <HubLongContent guide={HUB.guide} table={HUB.comparisonTable} />;
  return (
    <DefaultLayout2>
      {/* 
          Trang Chất Liệu Vải — Giao diện chuẩn 100% brochure catalog theo thiết kế mẫu.
          Gọn gàng, tỉ lệ chuẩn, hiển thị trọn vẹn trên màn hình.
      */}
      <div className={`bg-white min-h-[calc(100vh-140px)] pt-16 sm:pt-20 pb-6 sm:pb-10 px-2 sm:px-4 flex ${trail ? "flex-col " : ""}items-center justify-center`}>
        {trail && (
          <div className="container mx-auto px-2 sm:px-4">
            <HubBreadcrumb trail={trail} />
          </div>
        )}
        <h1 className="sr-only">
          Chất Liệu Vải May Đồng Phục Thể Thao Cao Cấp Univi
        </h1>
        <FabricCatalogView syncHash={true} />
      </div>
      {/* Silo (24/11/2026): bài viết liên quan tự động theo silo Chất liệu & Công nghệ */}
      <div className="container mx-auto px-4 pb-8">
        <HubIntro paragraphs={HUB.intro} />
        {guideAbove && longContent}
        <HubFeatured posts={featured} />
        {/* Danh sách bài: các bài có hub "chat-lieu-vai" (suy từ silo chat-lieu, ngoại lệ trong data/post-hub-map.js) */}
        <SiloRelatedPosts data={siloPosts} />
        {!guideAbove && longContent}
        {/* FAQ hiển thị — cùng dữ liệu FABRIC_FAQS với FAQPage JSON-LD bên dưới (trước 15/12/2026 chỉ có trong schema) */}
        <HubFaq faq={FABRIC_FAQS} title="Câu hỏi thường gặp về chất liệu vải" id="cau-hoi-chat-lieu-vai" />
      </div>
    </DefaultLayout2>
  );
}

// ─────────────────────────────────────────────────────────────
// SERVER SIDE PROPS - TOÀN BỘ THẺ META SEO & SCHEMA.ORG JSON-LD
// ─────────────────────────────────────────────────────────────
export async function getServerSideProps({ res } = {}) {
  setPublicCacheHeaders(res);
  const meta = {
    title: META_TITLE,
    description: META_DESCRIPTION,
    keywords:
      "chất liệu vải univi, chất liệu vải thể thao, vải may đồng phục gym, vải uniair, vải supercool, vải cool pique, vải uni elite, vải quickdry, vải polyamide thể thao, vải polyester elastane, xưởng may đồng phục thể thao",
    author: "Đồng Phục Univi",
    robots: "index, follow",
    canonical: CANONICAL_URL,
    og: {
      title: META_TITLE,
      description: META_DESCRIPTION,
      type: "website",
      url: CANONICAL_URL,
      site_name: "Đồng Phục Univi",
      locale: "vi_VN",
      image: "https://dongphucunivi.com/images/chat-lieu-vai.webp",
      imageWidth: "1200",
      imageHeight: "630",
      imageAlt: "Bảng các dòng chất liệu vải may đồng phục thể thao cao cấp Univi",
    },
    twitter: {
      card: "summary_large_image",
      title: META_TITLE,
      description: META_DESCRIPTION,
      image: "https://dongphucunivi.com/images/chat-lieu-vai.webp",
    },
    schema: [
      // 1. BreadcrumbList Schema — 3 cấp (Trang chủ › Cẩm nang › Chất liệu vải) khi /cam-nang đã introReady,
      //    khớp breadcrumb hiển thị; ngược lại giữ 2 cấp như trước.
      liveHubTrail(HUB) ? breadcrumbJsonLd(liveHubTrail(HUB), `${CANONICAL_URL}#breadcrumb`) : {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "@id": `${CANONICAL_URL}#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Trang chủ",
            item: "https://dongphucunivi.com/",
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Chất liệu vải",
            item: CANONICAL_URL,
          },
        ],
      },
      // 2. CollectionPage / WebPage Schema
      {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "@id": `${CANONICAL_URL}#webpage`,
        url: CANONICAL_URL,
        name: META_TITLE,
        description: META_DESCRIPTION,
        inLanguage: "vi-VN",
        isPartOf: { "@id": "https://dongphucunivi.com/#website" },
        about: { "@id": "https://dongphucunivi.com/#organization" },
      },
      // 3. ItemList Schema (Danh mục 5 dòng vải)
      {
        "@context": "https://schema.org",
        "@type": "ItemList",
        "@id": `${CANONICAL_URL}#fabric-list`,
        name: "5 Dòng Chất Liệu Vải Thể Thao Cao Cấp Univi",
        description: "Danh sách các dòng chất liệu vải thể thao may đồng phục chuyên dụng",
        numberOfItems: FABRIC_MATERIALS.length,
        itemListElement: FABRIC_MATERIALS.map((fabric, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: `Chất liệu vải ${fabric.name}`,
          description: `${fabric.badge} - ${fabric.compositionText} - ${fabric.weight}`,
          url: `${CANONICAL_URL}#${fabric.id}`,
        })),
      },
      // 4. (Sprint 0.5.1A) Đã gỡ Product + AggregateOffer 120.000–350.000đ: giá không hiển thị trên
      //    trang và chưa được xác nhận. Chỉ thêm lại khi trang công khai giá thật.
      // 5. FAQPage Schema
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "@id": `${CANONICAL_URL}#faq`,
        mainEntity: FABRIC_FAQS.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer,
          },
        })),
      },
    ],
  };

  const siloPosts = await getHubPillarPosts("/chat-lieu-vai", "chat-lieu-vai").catch(() => null);
  const featured = HUB.featuredPosts.length ? await getPostsByPaths(HUB.featuredPosts).catch(() => []) : [];
  return {
    props: {
      meta,
      siloPosts,
      ...(featured.length ? { featured } : {}),
    },
  };
}
