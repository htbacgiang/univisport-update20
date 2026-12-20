import { useRef, useState } from "react";
import { FiUploadCloud } from "react-icons/fi";
import toast from "react-hot-toast";
import {
  VIDEO_ACCEPT,
  suggestVideoFileName,
  uploadVideoToR2,
  uploadErrorMessage,
} from "../../lib/r2VideoUpload";
import { toSeoFileSlug, splitFileName } from "../../lib/seoFileName";

/**
 * Nút "Tải video lên" cho các form dashboard: chọn file → đặt tên SEO → upload R2
 * → gọi onUploaded(url) với URL dạng https://media.dongphucunivi.com/video/ten-video.mp4
 */
export default function VideoUploadButton({ onUploaded, nameHint = "", className = "", disabled = false }) {
  const inputRef = useRef(null);
  const [progress, setProgress] = useState(null);

  const handleFile = async (file) => {
    if (!file) return;
    const suggested = suggestVideoFileName(file, nameHint);
    const { base, ext } = splitFileName(suggested);
    const typed = window.prompt("Tên file video (chuẩn SEO, không dấu):", base);
    if (typed === null) return;
    const filename = `${toSeoFileSlug(typed) || base}${ext}`;

    setProgress(0);
    try {
      const { url, key } = await uploadVideoToR2(file, filename, setProgress);
      onUploaded?.(url);
      toast.success(`Đã tải video lên: ${key}`);
    } catch (err) {
      console.error("Upload video R2 lỗi:", err);
      toast.error(uploadErrorMessage(err));
    } finally {
      setProgress(null);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const busy = progress !== null;
  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={VIDEO_ACCEPT}
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={disabled || busy}
        className={
          className ||
          "inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-60"
        }
      >
        <FiUploadCloud className="h-4 w-4" />
        <span>{busy ? `Đang tải ${progress}%` : "Tải video lên"}</span>
      </button>
    </>
  );
}
