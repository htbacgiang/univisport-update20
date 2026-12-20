import axios from "axios";
import { toSeoFileSlug, splitFileName } from "./seoFileName";

/** Thư mục video trên R2 — phục vụ công khai qua https://media.dongphucunivi.com/video/... */
export const R2_VIDEO_FOLDER = "video";

export const VIDEO_ACCEPT = "video/mp4,video/webm,video/quicktime,video/x-m4v,.mp4,.webm,.mov,.m4v";

/** Tên file video gợi ý theo chuẩn SEO (không dấu, gạch ngang), giữ đuôi gốc. */
export const suggestVideoFileName = (file: File, nameHint?: string) => {
  const { base, ext } = splitFileName(file.name);
  const slug = toSeoFileSlug(nameHint || base) || toSeoFileSlug(base) || "video";
  return `${slug}${ext || ".mp4"}`;
};

/**
 * Upload 1 video từ trình duyệt thẳng lên R2 (presigned PUT), không đi qua server
 * nên không bị giới hạn dung lượng body của Next.js. Trả về URL media.dongphucunivi.com.
 */
export const uploadVideoToR2 = async (
  file: File,
  filename: string,
  onProgress?: (percent: number) => void
): Promise<{ url: string; key: string }> => {
  if (!file.type.startsWith("video/")) {
    throw new Error("File không phải video (chỉ nhận MP4, WebM, MOV, M4V).");
  }
  const { data } = await axios.post("/api/r2/upload", {
    filename,
    contentType: file.type,
    folder: R2_VIDEO_FOLDER,
  });
  await axios.put(data.uploadUrl, file, {
    headers: { "Content-Type": file.type },
    onUploadProgress: (e) => {
      if (e.total && onProgress) onProgress(Math.round((e.loaded * 100) / e.total));
    },
  });
  return { url: data.publicUrl, key: data.key };
};

export const uploadErrorMessage = (err: any): string =>
  err?.response?.data?.error ||
  err?.message ||
  "Upload video thất bại. Kiểm tra CORS của bucket R2 (Dashboard → R2 → Setup CORS).";
