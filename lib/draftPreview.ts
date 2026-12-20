import type { IncomingMessage, ServerResponse } from "http";
import { getToken } from "next-auth/jwt";

/**
 * Bài nháp (isDraft) KHÔNG công khai: trả 404 cho mọi người.
 * Ngoại lệ duy nhất: admin đã đăng nhập mở URL kèm ?preview=1 (link "Xem bài viết" trong dashboard).
 * Trang preview gửi Cache-Control private, no-store (Cloudflare không lưu) và robots noindex, nofollow.
 * middleware.ts cũng bỏ header cache công khai khi có ?preview.
 */
export const PREVIEW_PARAM = "preview";

export async function isAdminPreview(req: IncomingMessage, query: Record<string, unknown> | undefined): Promise<boolean> {
  if (!query || query[PREVIEW_PARAM] !== "1") return false;
  const secret = process.env.NEXTAUTH_SECRET || process.env.JWT_SECRET;
  const r = req as any;
  const token =
    (await getToken({ req: r, secret })) ||
    (await getToken({ req: r, secret, secureCookie: false })) ||
    (await getToken({ req: r, secret, secureCookie: true }));
  return (token as { role?: string } | null)?.role === "admin";
}

/** Request có ?preview (dù hợp lệ hay không) → không bao giờ cache công khai. */
export function hasPreviewParam(query: Record<string, unknown> | undefined): boolean {
  return !!query && query[PREVIEW_PARAM] !== undefined;
}

export function setNoStoreHeaders(res: ServerResponse | undefined) {
  if (res && typeof res.setHeader === "function") {
    res.setHeader("Cache-Control", "private, no-store, max-age=0");
  }
}
