import multiparty from "multiparty";
import { mongooseConnect } from "../../lib/mongoose";
import { uploadToR2, guessContentType } from "../../lib/r2-upload";
import { isR2Configured, R2_VIDEO_FOLDER } from "../../lib/r2";
import { getServerSession } from "next-auth/next";
import { getToken } from "next-auth/jwt";
import { authOptions } from "./auth/[...nextauth]";
import { getVerifiedAdmin } from "../../lib/adminAuth";

// API này mở cho mọi user đã đăng nhập (ví dụ ảnh đại diện), nên giới hạn thư mục được ghi
const ALLOWED_FOLDERS = new Set([
  "uploads",
  "trang-chu",
  "video-feedback",
  "banner",
  "faq",
  "logo-doi-tac",
  "avatar",
  "lookbook",
  "popup",
]);

// Loại file được nhận (theo đuôi). Content-Type do server tự đặt theo đuôi, KHÔNG lấy từ trình duyệt,
// để không ai upload được HTML/SVG/JS lên img.dongphucunivi.com.
const IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"]);
const VIDEO_EXTS = new Set([".mp4", ".webm", ".mov"]);
// SVG có thể chứa script: chỉ admin (logo đối tác), không cho tài khoản khách.
const ADMIN_ONLY_EXTS = new Set([".svg", ...VIDEO_EXTS]);
const USER_MAX_BYTES = 5 * 1024 * 1024; // tài khoản khách: ảnh đại diện
const extOf = (name = "") => (String(name).match(/\.[a-z0-9]+$/i)?.[0] || "").toLowerCase();

export default async function handle(req, res) {
  const session = await getServerSession(req, res, authOptions);
  const token = !session
    ? await getToken({ req, secret: process.env.NEXTAUTH_SECRET || process.env.JWT_SECRET })
    : null;

  if (!session && !token) {
    return res.status(401).json({ error: "Unauthorized: Vui lòng đăng nhập để tải ảnh" });
  }
  // Khách (đăng ký tự do) chỉ được upload ảnh đại diện; thư mục khác và video chỉ admin.
  const isAdmin = Boolean(await getVerifiedAdmin(req)); // quyền đọc từ DB, không tin token.role

  if (!isR2Configured()) {
    return res.status(500).json({ error: "Cấu hình Cloudflare R2 chưa đầy đủ trong .env" });
  }

  await mongooseConnect();

  const form = new multiparty.Form({
    maxFilesSize: isAdmin ? 15 * 1024 * 1024 : USER_MAX_BYTES,
  });

  try {
    const { fields, files } = await new Promise((resolve, reject) => {
      form.parse(req, (err, fields, files) => {
        if (err) reject(err);
        resolve({ fields, files });
      });
    });

    if (!files?.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    // Thư mục R2 (tùy chọn) — chỉ nhận thư mục trong danh sách, còn lại vào "uploads"
    const rawFolder = Array.isArray(fields?.folder) ? fields.folder[0] : fields?.folder;
    const folder = !isAdmin ? "avatar" : ALLOWED_FOLDERS.has(rawFolder) ? rawFolder : "uploads";

    if (!isAdmin && files.file.length > 1) {
      return res.status(400).json({ error: "Chỉ upload 1 ảnh" });
    }
    for (const file of files.file) {
      const ext = extOf(file.originalFilename);
      const ok = IMAGE_EXTS.has(ext) || (isAdmin && ADMIN_ONLY_EXTS.has(ext));
      if (!ok) {
        return res.status(400).json({
          error: isAdmin ? "Chỉ nhận ảnh (JPG, PNG, WEBP, GIF, AVIF, SVG) hoặc video (MP4, WEBM, MOV)" : "Chỉ nhận ảnh JPG, PNG, WEBP, GIF, AVIF",
        });
      }
    }

    // Upload tuần tự để getUniqueR2Key không cấp trùng tên khi upload nhiều file cùng lúc
    const links = [];
    for (const file of files.file) {
      // Video luôn vào thư mục video/ để được phục vụ qua media.dongphucunivi.com
      const isVideo = VIDEO_EXTS.has(extOf(file.originalFilename));
      const { url } = await uploadToR2(
        file.path,
        isVideo ? R2_VIDEO_FOLDER : folder,
        file.originalFilename || undefined,
        guessContentType(file.originalFilename || "")
      );
      links.push(url);
    }

    return res.json({ links });

  } catch (err) {
    console.error("Upload R2 lỗi:", err?.message || err);
    return res.status(500).json({ error: err?.message || "Upload thất bại" });
  }
}

export const config = {
  api: {
    bodyParser: false,
  },
};
