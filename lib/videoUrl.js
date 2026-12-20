// Video của site nằm trên Cloudflare R2, phục vụ qua https://media.dongphucunivi.com/video/...
export const MEDIA_VIDEO_BASE = "https://media.dongphucunivi.com/video/";

// Link video cũ (cùng bucket, domain ảnh) → domain media. Link khác trả nguyên.
const LEGACY_VIDEO_BASE_RE = /^https?:\/\/img\.dongphucunivi\.com\/videos?\//i;

export function videoSrc(src) {
  if (typeof src !== "string") return src;
  const trimmed = src.trim();
  return trimmed.replace(LEGACY_VIDEO_BASE_RE, MEDIA_VIDEO_BASE);
}

// R2 không tự sinh ảnh poster từ khung hình như Cloudinary: luôn dùng ảnh tĩnh truyền vào.
export function videoPoster(_src, fallback) {
  return fallback;
}
