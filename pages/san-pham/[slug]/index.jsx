import { useRouter } from "next/router";
import DefaultLayout from "../../../components/layout/DefaultLayout";
import db from "../../../utils/db";
import Product from "../../../models/Product";
import ProductDetailView from "../../../components/univisport/ProductDetailView";
import { getProductLineLabel } from "../../../lib/productTaxonomy";
import { ENTERPRISE_FLAT_SLUGS } from "../../../lib/enterpriseFlatSlugs";
import { getCategoryPath, getCategoryDisplayName } from "../../../lib/siteCategories";
import ProductDetailSkeleton from "../../../components/ui/product-detail-skeleton";
import { setPublicCacheHeaders } from "../../../lib/cacheControl";
import { PRODUCT_SLUG_FIXES, dbSlugCandidates, publicSlug } from "../../../lib/slugFixes";
import { isProductIndexable, truncateMetaDescription } from "../../../lib/productContent";
import { buildProductSchema } from "../../../lib/productSchema";
import { getProductHub } from "../../../lib/siloConfig";
import { PRODUCT_GUIDE_MAP } from "../../../data/product-guide-map";
import { getPostsByPaths } from "../../../lib/hubPosts";

// ─── CATEGORY NAMES MAP ──────────────────────────────────────────────────────
const CATEGORY_NAMES = {
  'dong-phuc-gym': 'Đồng Phục Gym',
  'dong-phuc-yoga': 'Đồng Phục Yoga',
  'dong-phuc-pilates': 'Đồng Phục Pilates',
  'dong-phuc-pickleball': 'Đồng Phục Pickleball',
  'dong-phuc-ao-gio': 'Đồng Phục Áo Gió',
  'dong-phuc-ao-polo': 'Đồng Phục Áo Polo',
  'dong-phuc-ao-thun': 'Đồng Phục Áo Thun',
  'dong-phuc-golf-tennis': 'Đồng Phục Golf - Tennis',
  'dong-phuc-chay-bo': 'Đồng Phục Chạy Bộ',
  'dong-phuc-mma': 'Đồng Phục MMA',
  'dong-phuc-doanh-nghiep': 'Đồng Phục Doanh Nghiệp',
};

const ENTERPRISE_CATEGORY_SLUG = 'dong-phuc-doanh-nghiep';

const ProductDetailPage = ({ product, relatedProducts, meta, relatedGuides = [] }) => {
  const router = useRouter();

  if (router.isFallback || !product) {
    return (
      <DefaultLayout meta={meta}>
        <div className="container mx-auto px-4 py-8 md:py-12">
          <ProductDetailSkeleton />
        </div>
      </DefaultLayout>
    );
  }

  return (
    <DefaultLayout meta={meta}>
      <ProductDetailView product={product} relatedProducts={relatedProducts} relatedGuides={relatedGuides} />
    </DefaultLayout>
  );
};

export default ProductDetailPage;

export async function getServerSideProps({ params, res } = {}) {
  setPublicCacheHeaders(res);
  const slug = params?.slug;
  if (!slug) return { notFound: true };

  try {
    await db.connectDb();
    // Slug đã sửa lỗi gõ (lib/slugFixes.js) vẫn mở được khi DB còn lưu slug cũ.
    const candidates = dbSlugCandidates(PRODUCT_SLUG_FIXES, slug);
    const productDoc =
      (await Product.findOne({ slug: candidates[0] }).lean()) ||
      (candidates[1] ? await Product.findOne({ slug: candidates[1] }).lean() : null);
    if (!productDoc) return { notFound: true };
    const dbSlug = productDoc.slug;

    const product = JSON.parse(JSON.stringify(productDoc));

    // Fetch related products (lấy ngẫu nhiên sản phẩm trong danh mục / productLine)
    const relatedFilter = {
      category: product.category,
      slug: { $ne: dbSlug },
      visibleOnArticle: { $ne: false },
    };
    if (product.productLine) {
      relatedFilter.productLine = product.productLine;
    }

    let relatedProductsDocs = [];
    try {
      relatedProductsDocs = await Product.aggregate([
        { $match: relatedFilter },
        { $sample: { size: 8 } },
      ]);

      if ((!relatedProductsDocs || relatedProductsDocs.length === 0) && product.productLine) {
        relatedProductsDocs = await Product.aggregate([
          { $match: { category: product.category, slug: { $ne: dbSlug }, visibleOnArticle: { $ne: false } } },
          { $sample: { size: 8 } },
        ]);
      }
    } catch (_) {
      relatedProductsDocs = await Product.find(relatedFilter)
        .sort({ displayOrder: 1, createdAt: -1 })
        .limit(8)
        .lean();
    }

    const relatedProducts = relatedProductsDocs.map((p) => ({
      id: p._id.toString(),
      name: p.name,
      price: p.price,
      maxPrice: p.originalPrice || p.price,
      discount: p.originalPrice ? Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100) : 0,
      image: p.colors?.[0]?.image || p.image || '',
      slug: publicSlug(PRODUCT_SLUG_FIXES, p.slug || ''),
    }));

    const categoryNameVN = getCategoryDisplayName(product.category, product.categoryNameVN) || CATEGORY_NAMES[product.category] || 'Đồng Phục';
    const canonicalUrl = `https://dongphucunivi.com/san-pham/${slug}`;

    // Đồng phục Doanh nghiệp có thêm 1 tầng category con (productLine) giữa category
    // và sản phẩm — chỉ áp dụng riêng cho category này, không ảnh hưởng breadcrumb
    // của Gym hay các category khác (vẫn giữ nguyên 2 tầng như hiện tại).
    const isEnterpriseProduct = product.category === ENTERPRISE_CATEGORY_SLUG && product.productLine;
    const enterpriseLineLabel = isEnterpriseProduct
      ? getProductLineLabel(ENTERPRISE_CATEGORY_SLUG, product.productLine)
      : '';

    const displayCategorySlug = isEnterpriseProduct
      ? (ENTERPRISE_FLAT_SLUGS[product.productLine] || `${product.category}/${product.productLine}`)
      : getCategoryPath(product.category);

    const displayCategoryName = isEnterpriseProduct && enterpriseLineLabel
      ? enterpriseLineLabel
      : categoryNameVN;

    // Silo (24/11/2026): Trang chủ › Hub (Đồng phục thể thao / doanh nghiệp) › Danh mục › Sản phẩm.
    // Không thuộc hub (hoặc danh mục chính là hub) → giữ 3 cấp như cũ.
    const productHub = getProductHub(product.category, Boolean(isEnterpriseProduct));
    const breadcrumbListItems = [
      { name: 'Trang chủ', item: 'https://dongphucunivi.com/' },
      ...(productHub ? [{ name: productHub.name, item: `https://dongphucunivi.com${productHub.url}` }] : []),
      { name: displayCategoryName, item: `https://dongphucunivi.com/${displayCategorySlug}` },
      { name: product.name, item: canonicalUrl },
    ].map((entry, i) => ({ '@type': 'ListItem', 'position': i + 1, ...entry }));
    const normalizeImgUrl = (url) => {
      if (!url || typeof url !== 'string') return '';
      const trimmed = url.trim();
      if (!trimmed) return '';
      if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
      return `https://dongphucunivi.com${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
    };

    const rawCandidateImages = [
      product.image,
      ...(Array.isArray(product.colors) ? product.colors.map((c) => c?.image) : []),
      ...(Array.isArray(product.gallery) ? product.gallery.map((g) => g?.src) : []),
    ];

    const cleanProductImages = Array.from(
      new Set(
        rawCandidateImages
          .map(normalizeImgUrl)
          .filter(Boolean)
      )
    );

    const finalImages = cleanProductImages.length > 0
      ? cleanProductImages
      : ['https://dongphucunivi.com/images/banner-1.webp'];

    const productImage = finalImages[0];
    const validFaqs = Array.isArray(product.faqs)
      ? product.faqs
        .map((faq) => ({
          question: faq.question?.trim() || '',
          answer: faq.answer?.trim() || '',
        }))
        .filter((faq) => faq.question && faq.answer)
      : [];
    product.faqs = validFaqs;

    // Sprint 0.5.1A: KHÔNG xuất aggregateRating/review vào Schema (xem SPRINT-0.5 C1).
    // Chỉ truyền xuống client các review ĐÃ DUYỆT, với các trường cần hiển thị,
    // để review chưa duyệt không lộ ra trong __NEXT_DATA__.
    const approvedReviews = (Array.isArray(product.reviews) ? product.reviews : [])
      .filter((r) => r && r.approved === true)
      .map((r) => ({ name: r.name, rating: r.rating, comment: r.comment || '', createdAt: r.createdAt || null }));
    const approvedReviewCount = approvedReviews.length;
    product.reviews = approvedReviews;
    product.reviewCount = approvedReviewCount;
    product.rating = approvedReviewCount > 0
      ? Math.round((approvedReviews.reduce((s, r) => s + (Number(r.rating) || 0), 0) / approvedReviewCount) * 10) / 10
      : 0;

    // Chỉ cho phép Google index khi đồng thời allowIndex === true và nội dung >= 250 chữ.
    // Ngược lại đặt noindex (vẫn follow) và bị loại khỏi sitemap-products. Xem lib/productContent.js.
    const isIndexable = isProductIndexable(product);
    // Ưu tiên trường metaDescription (SEO) nếu có; trống thì lấy description (ô Mô tả *).
    // Cắt ≤155 ký tự theo ranh giới câu/từ, không thêm "…".
    const metaDescription = truncateMetaDescription(
      (product.metaDescription || "").trim() ||
        product.description ||
        `Đồng phục ${categoryNameVN} từ Univi.`
    );

    const meta = {
      title: `${product.name} - Đồng Phục Univi`,
      description: metaDescription,
      author: 'Đồng Phục Univi',
      canonical: canonicalUrl,
      robots: isIndexable ? 'index, follow' : 'noindex, follow',
      keywords: `${product.name},đồng phục Univi, ${categoryNameVN}`,
      og: {
        title: `${product.name} — Đồng Phục Univi`,
        description: metaDescription,
        type: 'product',
        image: productImage,
        imageWidth: '1200',
        imageHeight: '630',
        imageAlt: product.name,
        url: canonicalUrl,
        site_name: 'Đồng Phục Univi',
      },
      twitter: {
        card: 'summary_large_image',
        title: `${product.name} — Đồng Phục Univi`,
        description: metaDescription,
        image: productImage,
      },
      schema: [
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          '@id': `${canonicalUrl}#breadcrumb`,
          'itemListElement': breadcrumbListItems,
        },
        // Product hoặc ProductGroup (khi có từ 2 màu thật) — xem lib/productSchema.js
        buildProductSchema({ product, url: canonicalUrl, images: finalImages, normalizeImg: normalizeImgUrl }),
        ...(validFaqs.length > 0 ? [{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          'mainEntity': validFaqs.map((faq) => ({
            '@type': 'Question',
            'name': faq.question,
            'acceptedAnswer': {
              '@type': 'Answer',
              'text': faq.answer,
            },
          })),
        }] : []),
      ],
    };

    // Khối "Hướng dẫn liên quan" (data/product-guide-map.js, 15/12/2026): bài không tồn tại / nháp → bỏ qua.
    // Chỉ thêm prop khi có bài (trang sản phẩm khác giữ nguyên dữ liệu). Không ảnh hưởng title/meta/schema.
    const guidePaths = PRODUCT_GUIDE_MAP[publicSlug(PRODUCT_SLUG_FIXES, dbSlug)] || [];
    const relatedGuides = guidePaths.length
      ? (await getPostsByPaths(guidePaths).catch(() => [])).slice(0, 3).map(({ url, title }) => ({ url, title }))
      : [];

    return { props: { product, meta, relatedProducts, ...(relatedGuides.length ? { relatedGuides } : {}) } };
  } catch (error) {
    console.error("Error in ProductDetailPage:", error);
    return { notFound: true };
  }
}
