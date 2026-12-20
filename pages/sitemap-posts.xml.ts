import { GetServerSideProps } from "next";
import db from "../utils/db";
import Post from "../models/Post";
import { SITE_URL, pickLastmod, urlEntry, urlset } from "../lib/sitemap";
import { postPath } from "../lib/slugFixes";
import { enabledSiloRedirects } from "../lib/siloRedirects";

// URL đã 301 sang bài khác (gộp bài theo silo, lib/siloRedirects.js) — không khai báo trong sitemap.
// Chỉ redirect đang bật; bài chờ gộp (enabled: false) vẫn còn 200 nên vẫn giữ trong sitemap.
const redirectedPaths = new Set(enabledSiloRedirects().map((r) => r.source));
// Slug đã có route hardcode (khai báo trong sitemap-pages) — bỏ bài DB cùng URL để không trùng.
const hardcodedPaths = new Set([
  "/dong-sang-lap-univi-sport-tran-hien",
  "/dong-phuc-fitness-center",
  "/xuong-may-dong-phuc-univi",
]);

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  try {
    await db.connectDb();

    // Bài viết 3 cấp: /bai-viet/[slug]
    const posts = await Post.find({
      isDraft: { $ne: true },
      isDirectPost: { $ne: true },
    })
      .select("slug isDirectPost updatedAt createdAt")
      .lean();

    // Bài viết 2 cấp (landing page): /[slug]
    const directPosts = await Post.find({
      isDraft: { $ne: true },
      isDirectPost: true,
    })
      .select("slug isDirectPost updatedAt createdAt")
      .lean();

    // postPath(): /bai-viet/[slug] (kể cả bài đã chuyển khỏi cấp gốc, slug đã sửa lỗi gõ) hoặc /[slug]
    const entries = [...(posts as any[]), ...(directPosts as any[])]
      .filter((p) => p.slug && !redirectedPaths.has(postPath(p)) && !hardcodedPaths.has(postPath(p)))
      .map((p) => urlEntry(`${SITE_URL}${postPath(p)}`, pickLastmod(p.updatedAt, p.createdAt)));

    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.setHeader(
      "Cache-Control",
      "public, s-maxage=3600, stale-while-revalidate=1800"
    );
    res.end(urlset(entries));
  } catch (error) {
    console.error("❌ Error generating sitemap-posts.xml:", error);
    res.statusCode = 500;
    res.end("Error generating sitemap");
  }

  return { props: {} };
};

export default function SitemapPosts() {
  return null;
}
