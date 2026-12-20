// Redirect tự động khi đổi slug bài viết (08/12/2026) — xem models/SlugRedirect.ts.
import Post from "../models/Post";
import SlugRedirect from "../models/SlugRedirect";
import { postPath } from "./slugFixes";

/**
 * Gọi sau khi lưu bài với slug mới.
 *  - Ghi slug cũ → bài (bỏ qua bài nháp: URL cũ chưa từng công khai).
 *  - Xoá bản ghi có from = slug mới (bài lấy lại slug cũ → không tự redirect về chính nó).
 */
export async function recordPostSlugChange(
  post: { _id: any; isDraft?: boolean },
  oldSlug: string | undefined,
  newSlug: string
): Promise<void> {
  if (!oldSlug || oldSlug === newSlug) return;
  await SlugRedirect.deleteOne({ from: newSlug });
  if (post.isDraft) return;
  await SlugRedirect.updateOne(
    { from: oldSlug },
    { $set: { to: newSlug, type: "post", post: post._id } },
    { upsert: true }
  );
}

/** Đường dẫn công khai hiện tại cho một slug cũ, hoặc null nếu không có redirect / bài đã xoá / là nháp. */
export async function resolvePostRedirect(slugs: string[]): Promise<string | null> {
  const from = slugs.filter(Boolean);
  if (!from.length) return null;
  const entry = await SlugRedirect.findOne({ from: { $in: from } }).lean();
  if (!entry) return null;
  const post = await Post.findOne({ _id: entry.post, isDraft: { $ne: true } })
    .select("slug isDirectPost")
    .lean();
  if (!post || from.includes((post as any).slug)) return null;
  return postPath(post as any);
}
