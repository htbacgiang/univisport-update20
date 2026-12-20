const { PRODUCT_SLUG_FIXES, POST_SLUG_FIXES, POSTS_MOVED_TO_BLOG } = require("./lib/slugFixes");
const { enabledSiloRedirects } = require("./lib/siloRedirects");

// 08/12/2026 (gộp bài Bước 7): đích của một redirect có thể là nguồn của redirect khác (vd. URL cấp gốc →
// /bai-viet/slug → trang danh mục). Nối thẳng về đích cuối để mọi redirect chỉ 1 hop; vòng lặp → dừng build.
function collapseRedirectChains(redirects) {
  const next = new Map();
  for (const r of redirects) if (!next.has(r.source)) next.set(r.source, r.destination);
  return redirects.map((r) => {
    let dest = r.destination;
    const seen = new Set([r.source]);
    while (next.has(dest)) {
      if (seen.has(dest)) throw new Error(`Vòng lặp redirect: ${[...seen, dest].join(" → ")}`);
      seen.add(dest);
      dest = next.get(dest);
    }
    return dest === r.destination ? r : { ...r, destination: dest };
  });
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  // Ẩn header X-Powered-By: Next.js
  poweredByHeader: false,

  // 25/11/2026: tắt redirect 308 tự động của Next cho dấu "/" cuối — middleware.ts tự chuẩn hoá bằng 301
  // thẳng tới URL canonical (kể cả URL cũ có redirect: /dong-phuc-pt/ → 1 hop 301, không còn 308 → 301).
  skipTrailingSlashRedirect: true,

  async redirects() {
    const baseRedirects = [
      {
        source: "/bo-su-tam",
        destination: "/bo-suu-tap",
        statusCode: 301, // 25/11/2026: thống nhất 301 (trước đây permanent → 308)
      },
      // SEO migration 07/11/2026: pillar Yoga chuyển sang URL mới (301, không chain).
      {
        source: "/dong-phuc-yoga-pilates",
        destination: "/dong-phuc-yoga",
        statusCode: 301,
      },
      {
        source: "/dong-phuc-yoga-pilates/:path*",
        destination: "/dong-phuc-yoga/:path*",
        statusCode: 301,
      },
      // Sprint 0.4.3 (08/11/2026): 301 cho URL cũ đã 404 (audit R1–R6), 1 hop, không về trang chủ.
      // R1–R5: slug blog bị đổi ngày 06/11 không kèm redirect.
      {
        source: "/bai-viet/welly-fitness-chon-univi-dong-phuc-5-sao",
        destination: "/bai-viet/welly-fitness-chon-univi-dong-phuc-5-sao-chuan-cong-nghe",
        statusCode: 301,
      },
      {
        source: "/bai-viet/dong-phuc-hlv-goldmark-fitness",
        destination: "/bai-viet/dong-phuc-hlv-goldmark-fitness-chuan-form-and-chuyen-nghiep-trong-van-hanh",
        statusCode: 301,
      },
      // R3, R4: slug tạo từ tiêu đề của bài đích TRÙNG với source. Nếu bài đích bị lưu lại
      // khi lỗi SeoForm (tự đổi slug) chưa được vá, slug sẽ thành source và redirect này chặn bài.
      {
        source: "/bai-viet/feedback-dong-phuc-one-coach-fitness-bac-ninh",
        destination: "/bai-viet/feedback-dong-phuc-one-coach-fitness-bac-ninh-or-univi",
        statusCode: 301,
      },
      {
        source: "/bai-viet/ao-gym-dai-tay-8-mau-and-cach-chon-cho-phong-tap",
        destination: "/bai-viet/ao-gym-dai-tay-8-mau-and-cach-chon-cho-phong-tap-or-univi",
        statusCode: 301,
      },
      {
        source: "/bai-viet/20-mau-ao-gym-dep-cho-phong-tap-2026",
        destination: "/bai-viet/20-mau-ao-gym-dep-cho-phong-tap-and-pt-studio-2026",
        statusCode: 301,
      },
      // R6: URL cũ từng nằm trong sitemap đến 07/11.
      {
        source: "/polo-doanh-nghiep",
        destination: "/dong-phuc-polo",
        statusCode: 301,
      },
      // 04/12/2026: trang trùng 100% với /bao-ho-lao-dong (đã canonical về đó) → gộp bằng 301, xóa route cũ.
      {
        source: "/dong-phuc-bao-ho-lao-dong",
        destination: "/bao-ho-lao-dong",
        statusCode: 301,
      },
      // 04/12/2026: xóa danh mục rỗng /dong-phuc-ao-thun (0 sản phẩm, noindex) → nhóm áo thun doanh nghiệp/sự kiện.
      {
        source: "/dong-phuc-ao-thun",
        destination: "/dong-phuc-teambuilding",
        statusCode: 301,
      },
      // Sprint 0.4.4 (08/11/2026): 5 bài bị lỗi SeoForm tự đổi slug khi lưu; giữ slug mới (= slug tạo từ tiêu đề).
      {
        source: "/bai-viet/vai-pique-the-thao-univi",
        destination: "/bai-viet/vai-pique-the-thao-uni-cool-pique-mem-mat-co-gian",
        statusCode: 301,
      },
      {
        source: "/bai-viet/ao-polo-the-thao-cho-hlv-phong-tap",
        destination: "/bai-viet/polo-hay-ao-thun-the-thao-phong-tap-univi", // 08/12/2026: bài cũ đã gộp
        statusCode: 301,
      },
      {
        source: "/bai-viet/bao-gia-dong-phuc-the-thao-thang-102026-or-univi",
        destination: "/bai-viet/bao-gia-dong-phuc-the-thao-thang-102026",
        statusCode: 301,
      },
      {
        source: "/bai-viet/bao-gia-ao-pickleball-theo-so-luong-102026-or-univi",
        destination: "/bai-viet/bao-gia-ao-pickleball-theo-so-luong-102026",
        statusCode: 301,
      },
      {
        source: "/bai-viet/ao-choi-the-thao-khac-ao-bong-da-nhu-the-nao-or-univi",
        destination: "/bai-viet/ao-choi-the-thao-khac-ao-bong-da-nhu-the-nao",
        statusCode: 301,
      },
      // 08/12/2026: 404 trong GSC (univi-redirect-301-404.csv). Đã kiểm tra: URL cũ trả 404, đích trả 200.
      // Bỏ qua: /dong-phuc-pt (giữ đích silo), /bai-viet/cong-nghe-uni-dry + /bai-viet/dong-phuc-fitness-center
      // (đã 301 trong pages/bai-viet/[slug].tsx), /san-pham/[slug], /bai-viet/dsadsa, /cdn-cgi/…
      ...[
        // Có traffic / impressions
        ["/bai-viet/quan-ao-tap-yoga-nu-cao-cap", "/bai-viet/quan-ao-tap-yoga-nu-cao-cap-8-tieu-chi-chon-dung-2026"],
        ["/bai-viet/quan-ao-tap-yoga", "/bai-viet/quan-ao-tap-yoga-6-tieu-chi-lua-chon-nam-2026"],
        ["/bai-viet/fysyk-gym-mau-ao-gym-cho-doi-ngu-hlv", "/bai-viet/fysyk-gym-mau-ao-gym-cho-doi-ngu-hlv-or-dong-phuc-univi"],
        ["/bai-viet/may-dong-phuc-pickleball", "/dong-phuc-pickleball"], // 08/12/2026: bài đích cũ đã gộp vào danh mục
        ["/bai-viet/may-dong-phuc-yoga", "/bai-viet/may-dong-phuc-yoga-chuyen-dung-cho-studio-va-giao-vien"],
        ["/bai-viet/bao-gia-dong-phuc-the-thao-thang-10", "/bai-viet/bao-gia-dong-phuc-the-thao-thang-102026"],
        ["/bai-viet/dong-phuc-yoga-mua-he-cho-studio", "/bai-viet/dong-phuc-yoga-mua-he-6-tieu-chi-cho-studio-nam-2026"],
        ["/bai-viet/ao-bra-the-thao-tap-yoga", "/bai-viet/ao-bra-the-thao-tap-yoga-7-tieu-chi-chon-chuan-form"],
        ["/bai-viet/univi-x-home-pilates-giai-phap-dong-phuc-pilates-cao-cap", "/bai-viet/univi-x-home-pilates-giai-phap-dong-phuc-pilates-cao-cap-cho-studio-tai-ha-noi"],
        ["/bai-viet/dong-phuc-cuu-ho-sun-world-ha-long-or-univi", "/bai-viet/dong-phuc-cuu-ho-sun-world-ha-long"],
        ["/bai-viet/quan-ao-pickleball", "/bai-viet/quan-ao-pickleball-nu-mat-dep-but-pha-cung-univi"],
        ["/bai-viet/bao-gia-may-dong-phuc-phong-tap", "/bai-viet/bao-gia-may-dong-phuc-phong-tap-8-yeu-to-can-biet"],
        ["/bai-viet/dong-phuc-yoga-cao-cap-univi", "/bai-viet/dong-phuc-yoga-cao-cap-vai-super-cool-mem-min-or-univi"],
        ["/bai-viet/quan-ao-tap-gym-univi", "/bai-viet/ao-gym-cach-chon-ao-tap-phu-hop-cho-hlv-va-phong-gym"], // 08/12/2026: bài đích cũ đã gộp
        ["/san-pham/dong-phuc-yoga-act7", "/san-pham/dong-phuc-pilates-act7"],
        ["/bai-viet/dong-phuc-hlv-pilates-giai-phap-thiet-ke-rieng-cho-studio", "/bai-viet/dong-phuc-hlv-pilates-giai-phap-thiet-ke-rieng-and-chat-lieu-cao-cap-cho-studio"],
        // 0 impressions — dọn 404 cũ
        ["/bai-viet/may-dong-phuc-yoga-ha-noi", "/bai-viet/may-dong-phuc-yoga-ha-noi-5-tieu-chi-chon-xuong-phu-hop"],
        ["/bai-viet/dong-phuc-doanh-nghiep-psc-cars", "/bai-viet/dong-phuc-doanh-nghiep-psc-cars-giai-phap-dong-bo-cho-nhieu-vi-tri"],
        ["/bai-viet/bao-gia-dong-phuc-the-thao", "/bai-viet/bao-gia-dong-phuc-the-thao-thang-102026"],
        ["/bai-viet/20-mau-quan-ao-tap-yoga-cho-nu", "/bai-viet/20-mau-quan-ao-tap-yoga-dep-cho-nu"],
        ["/bai-viet/dong-phuc-chuoi-pilates", "/dong-phuc-pilates"],
        ["/dong-phuc-doanh-nghiep/cong-so", "/dong-phuc-doanh-nghiep"],
        ["/dong-phuc-team-building", "/dong-phuc-teambuilding"],
        ["/chat-lieu-the-thao-univi", "/chat-lieu-vai"],
        ["/bang-mau-chat-lieu", "/bang-mau"],
        ["/2s-uniform", "/giai-phap-2s"],
        ["/ho-so-nang-luc/feedback-dong-phuc-the-fit-space", "/feedback/feedback-dong-phuc-the-fit-space"],
        ["/ho-so-nang-luc/chuoi-phong-tap-welly-fitness", "/feedback/chuoi-phong-tap-welly-fitness"],
        ["/san-pham/dong-phuc-pilates-ag29", "/san-pham/dong-phuc-pilates-apl29"],
        ["/san-pham/dong-phuc-gym-ag22", "/san-pham/dong-phuc-gym-ag22-dai-tay"],
        ["/san-pham/dong-phuc-ao-gym-ag11", "/san-pham/dong-phuc-gym-ag11"],
        // URL danh mục cũ nằm dưới /san-pham/ → trang danh mục
        ["/san-pham/dong-phuc-pickleball", "/dong-phuc-pickleball"],
        ["/san-pham/dong-phuc-pickleball-4014", "/dong-phuc-pickleball"],
        ["/san-pham/dong-phuc-mma", "/dong-phuc-mma"],
        ["/san-pham/dong-phuc-ao-polo", "/dong-phuc-polo"],
        ["/san-pham/dong-phuc-gym", "/dong-phuc-gym"],
        ["/san-pham/dong-phuc-chay-bo", "/dong-phuc-chay-bo"],
        ["/san-pham/dong-phuc-team-building", "/dong-phuc-teambuilding"],
        ["/san-pham/dong-phuc-ao-gio", "/dong-phuc-ao-gio"],
      ].map(([source, destination]) => ({ source, destination, statusCode: 301 })),
      // 09/11/2026: sửa slug gõ nhầm (aplapl01, unvi) — nguồn dữ liệu: lib/slugFixes.js.
      ...Object.entries(PRODUCT_SLUG_FIXES).map(([wrong, right]) => ({
        source: `/san-pham/${wrong}`,
        destination: `/san-pham/${right}`,
        statusCode: 301,
      })),
      ...Object.entries(POST_SLUG_FIXES).map(([wrong, right]) => ({
        source: `/bai-viet/${wrong}`,
        destination: `/bai-viet/${right}`,
        statusCode: 301,
      })),
      // 09/11/2026: 4 bài blog đang ở cấp gốc → /bai-viet/ (trang thương hiệu cấp gốc giữ nguyên).
      ...POSTS_MOVED_TO_BLOG.map((slug) => ({
        source: `/${slug}`,
        destination: `/bai-viet/${slug}`,
        statusCode: 301,
      })),
      // 14/12/2026: 404 vẫn còn lượt hiển thị trên Google
      {
        source: "/bai-viet/bao-gia-ao-pickleball-theo-so-luong-thang-10",
        destination: "/bai-viet/bao-gia-ao-pickleball-theo-so-luong-102026",
        statusCode: 301,
      },
      {
        source: "/bai-viet/xuong-may-ao-polo-doanh-nghiep",
        destination: "/bai-viet/xuong-may-ao-polo-doanh-nghiep-nhan-bao-gia-tan-xuong",
        statusCode: 301,
      },
      {
        source: "/bai-viet/nguon-hang-dong-phuc-the-thao-si",
        destination: "/bai-viet/nguon-hang-dong-phuc-the-thao-si-7-tieu-chi-can-biet",
        statusCode: 301,
      },
      {
        source: "/bai-viet/dong-phuc-groupx",
        destination: "/bai-viet/dong-phuc-groupx-6-uu-tien-quan-trong-nhat-nam-2026",
        statusCode: 301,
      },
      {
        source: "/bai-viet/dong-phuc-pilates",
        destination: "/bai-viet/dong-phuc-pilates-cach-chon-dung-cho-studio",
        statusCode: 301,
      },
      {
        source: "/dong-phuc-univi/20-mau-quan-ao-tap-yoga-dep-cho-nu",
        destination: "/bai-viet/20-mau-quan-ao-tap-yoga-dep-cho-nu",
        statusCode: 301,
      },
      // Link sai trên trang đăng ký (301 dự phòng)
      {
        source: "/terms",
        destination: "/dieu-khoan-su-dung",
        statusCode: 301,
      },
      {
        source: "/privacy",
        destination: "/chinh-sach-bao-mat",
        statusCode: 301,
      },
    ];

    // Silo 24/11/2026 (lib/siloRedirects.js, nguồn silo-mapping.csv): chỉ thêm redirect đang bật và
    // chưa có source trùng ở trên (tránh khai báo hai lần). wait_for_content_merge → enabled: false.
    const declared = new Set(baseRedirects.map((r) => r.source));
    const siloRedirects = enabledSiloRedirects().filter((r) => !declared.has(r.source));
    return collapseRedirectChains([...baseRedirects, ...siloRedirects]);
  },

  async headers() {
    return [
      // ======================================================
      // 1. Security Headers áp dụng cho toàn bộ website
      // ======================================================
      {
        source: "/(.*)",
        headers: [
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains; preload",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value:
              "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
          },
          {
            key: "X-XSS-Protection",
            value: "0",
          },
        ],
      },

      // ======================================================
      // 1b. Cache-Control cho public HTML routes (Cloudflare Edge Cache 300s ISR)
      // ======================================================
      {
        source: "/((?!api|dashboard|_next).*)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, s-maxage=300, stale-while-revalidate=600",
          },
        ],
      },

      // ======================================================
      // 2. CORS cho API (giữ nguyên cấu hình của bạn)
      // ======================================================
      {
        source: "/api/:path*",
        headers: [
          { key: "Access-Control-Allow-Credentials", value: "true" },
          {
            key: "Access-Control-Allow-Origin",
            value: "https://dongphucunivi.com",
          },
          {
            key: "Access-Control-Allow-Methods",
            value: "GET,DELETE,PATCH,POST,PUT",
          },
          {
            key: "Access-Control-Allow-Headers",
            value:
              "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version",
          },
        ],
      },
    ];
  },

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "images.pexels.com",
      },
      {
        protocol: "https",
        hostname: "avatars.githubusercontent.com",
      },
      {
        protocol: "https",
        hostname: "live.staticflickr.com",
      },
      {
        protocol: "https",
        hostname: "dongphucunivi.com",
      },
      {
        protocol: "https",
        hostname: "img.dongphucunivi.com",
      },
      {
        protocol: "https",
        hostname: "**.dongphucunivi.com",
      },
      {
        protocol: "https",
        hostname: "example.com",
      },
      {
        protocol: "https",
        hostname: "scontent.fhan18-1.fna.fbcdn.net",
      },
      {
        protocol: "https",
        hostname: "**.r2.dev",
      },
      {
        protocol: "https",
        hostname: "**.r2.cloudflarestorage.com",
      },
    ],
  },
};

module.exports = nextConfig;