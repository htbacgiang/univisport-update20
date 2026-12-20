import type { NextApiRequest, NextApiResponse } from "next";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "crypto";
import r2Client, { R2_BUCKET_NAME, getPublicUrl, isR2Configured, getUniqueR2Key, isVideoKey } from "../../../lib/r2";
import { requireStaff, isR2PathHiddenFromEditor } from "../../../lib/adminAuth";

// Thư mục video/ được phục vụ qua media.dongphucunivi.com: chỉ nhận file video.
const VIDEO_TYPES = new Set(["video/mp4", "video/webm", "video/quicktime", "video/x-m4v"]);
const VIDEO_EXT_RE = /\.(mp4|webm|mov|m4v)$/i;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).json({ error: `Method ${req.method} not allowed` });
  }

  const staff = await requireStaff(req, res); // admin + biên tập viên
  if (!staff) return;

  if (!isR2Configured()) {
    return res.status(500).json({
      error: "Cấu hình Cloudflare R2 chưa đầy đủ. Vui lòng kiểm tra các biến môi trường R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME.",
    });
  }

  try {
    const { filename, contentType, folder } = req.body || {};

    if (!filename || typeof filename !== "string") {
      return res.status(400).json({ error: "Thiếu tên file (filename) hoặc không hợp lệ" });
    }

    const cleanFolder = (folder && typeof folder === "string" ? folder : "")
      .trim()
      .replace(/^\/+|\/+$/g, "");

    if (staff.user.role !== "admin" && isR2PathHiddenFromEditor(cleanFolder)) {
      return res.status(403).json({ error: "Bạn không có quyền tải file vào thư mục này." });
    }

    const key = await getUniqueR2Key(filename, cleanFolder);

    const safeContentType = contentType && typeof contentType === "string" ? contentType : "application/octet-stream";

    if (isVideoKey(`${cleanFolder}/`) && (!VIDEO_TYPES.has(safeContentType) || !VIDEO_EXT_RE.test(filename))) {
      return res.status(400).json({ error: "Thư mục video chỉ nhận file video MP4, WebM, MOV hoặc M4V." });
    }

    const command = new PutObjectCommand({
      Bucket: R2_BUCKET_NAME,
      Key: key,
      ContentType: safeContentType,
    });

    const uploadUrl = await getSignedUrl(r2Client, command, { expiresIn: 3600 });
    const publicUrl = getPublicUrl(key);

    return res.status(200).json({
      uploadUrl,
      publicUrl,
      key,
    });
  } catch (error: any) {
    console.error("Lỗi tạo presigned URL upload R2:", error);
    return res.status(500).json({
      error: error?.message || "Lỗi máy chủ khi tạo presigned URL",
    });
  }
}
