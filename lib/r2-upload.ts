import { PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { readFileSync } from "fs";
import * as path from "path";
import r2Client, { R2_BUCKET_NAME, R2_PUBLIC_URL, R2_MEDIA_PUBLIC_URL, getPublicUrl, getUniqueR2Key } from "./r2";

const MIME_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".avif": "image/avif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".pdf": "application/pdf",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

export const guessContentType = (filename: string): string =>
  MIME_BY_EXT[path.extname(filename || "").toLowerCase()] || "application/octet-stream";

/**
 * Upload 1 file trên đĩa lên R2. Tên file được chuẩn hóa SEO (không dấu, gạch ngang)
 * và tự thêm -1, -2 nếu trùng.
 */
export const uploadToR2 = async (
  filePath: string,
  folder = "uploads",
  originalName?: string,
  contentType?: string
) => {
  const fileBuffer = readFileSync(filePath);
  const filename = originalName || path.basename(filePath);
  const cleanFolder = folder.trim().replace(/^\/+|\/+$/g, "");
  const key = await getUniqueR2Key(filename, cleanFolder);

  await r2Client.send(
    new PutObjectCommand({
      Bucket: R2_BUCKET_NAME,
      Key: key,
      Body: fileBuffer,
      ContentType: contentType || guessContentType(filename),
    })
  );

  return {
    url: getPublicUrl(key),
    key,
  };
};

/** Lấy key R2 từ public URL. Trả null nếu URL không thuộc R2 của mình. */
export const getR2KeyFromUrl = (url?: string | null): string | null => {
  if (!url) return null;
  const base = [R2_PUBLIC_URL, R2_MEDIA_PUBLIC_URL].find((b) => b && url.startsWith(`${b}/`));
  if (!base) return null;
  const key = decodeURIComponent(url.slice(base.length + 1).split(/[?#]/)[0]);
  return key || null;
};

/** Xoá 1 object trên R2 (bỏ qua lỗi để không chặn luồng chính). */
export const deleteFromR2 = async (key: string): Promise<boolean> => {
  try {
    await r2Client.send(new DeleteObjectCommand({ Bucket: R2_BUCKET_NAME, Key: key }));
    return true;
  } catch (err: any) {
    console.warn("Không xoá được file R2:", key, err?.message);
    return false;
  }
};

export default uploadToR2;

// ── Ảnh đại diện bài viết ──────────────────────────────────────────────
export const POST_THUMBNAIL_FOLDER = "bai-viet/thumbnail";

/**
 * Upload ảnh đại diện bài viết lên R2, tên file theo slug bài (chuẩn SEO).
 * Trả về cùng dạng { secure_url, public_id } như hàm Cloudinary cũ để lưu vào post.thumbnail.
 */
export const uploadPostThumbnail = async (filePath: string, nameHint: string, originalName?: string | null) => {
  const ext = path.extname(originalName || filePath || "").toLowerCase() || ".jpg";
  const { url, key } = await uploadToR2(filePath, POST_THUMBNAIL_FOLDER, `${nameHint || "thumbnail"}${ext}`);
  return { secure_url: url, public_id: key };
};

/**
 * Xoá ảnh đại diện cũ. Chỉ xoá file nằm trong thư mục thumbnail của R2 —
 * bỏ qua public_id Cloudinary cũ và ảnh chọn từ thư viện (public_id rỗng).
 */
export const destroyPostThumbnail = async (publicId?: string | null) => {
  if (!publicId || !publicId.startsWith(`${POST_THUMBNAIL_FOLDER}/`)) return false;
  return deleteFromR2(publicId);
};
