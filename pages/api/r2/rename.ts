import type { NextApiRequest, NextApiResponse } from "next";
import { CopyObjectCommand, DeleteObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3";
import r2Client, { R2_BUCKET_NAME, isR2Configured, getPublicUrl, getUniqueR2Key } from "../../../lib/r2";
import { requireAdmin } from "../../../lib/adminAuth";
import { toSeoFileSlug, splitFileName } from "../../../lib/seoFileName";

/**
 * Đổi tên 1 ảnh trên R2 (giữ nguyên thư mục và đuôi file).
 * Body: { key: "gym/IMG_1234.jpg", newName: "anh-pt-gym" }
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).json({ error: `Method ${req.method} not allowed` });
  }

  if (!(await requireAdmin(req, res))) return;

  if (!isR2Configured()) {
    return res.status(500).json({ error: "Cấu hình Cloudflare R2 chưa đầy đủ." });
  }

  try {
    const { key, newName } = req.body || {};
    if (!key || typeof key !== "string") {
      return res.status(400).json({ error: "Thiếu key của ảnh cần đổi tên" });
    }
    if (!newName || typeof newName !== "string") {
      return res.status(400).json({ error: "Thiếu tên mới" });
    }

    const sourceKey = key.trim().replace(/^\/+/, "");
    const parts = sourceKey.split("/");
    const oldFile = parts.pop() || "";
    const folder = parts.join("/");
    const { ext } = splitFileName(oldFile);

    // Người dùng có thể gõ kèm đuôi ("anh-pt-gym.jpg") — bỏ đuôi trùng với file gốc
    const typed = splitFileName(newName.trim());
    const slug = toSeoFileSlug(typed.ext === ext ? typed.base : newName);
    if (!slug) {
      return res.status(400).json({ error: "Tên mới không hợp lệ" });
    }

    const wantedKey = folder ? `${folder}/${slug}${ext}` : `${slug}${ext}`;
    if (wantedKey === sourceKey) {
      return res.status(200).json({ message: "Tên không thay đổi", newKey: sourceKey, url: getPublicUrl(sourceKey) });
    }

    try {
      await r2Client.send(new HeadObjectCommand({ Bucket: R2_BUCKET_NAME, Key: sourceKey }));
    } catch (err: any) {
      if (err.name === "NotFound" || err.$metadata?.httpStatusCode === 404) {
        return res.status(404).json({ error: "Không tìm thấy ảnh trên R2" });
      }
      throw err;
    }

    // Tránh ghi đè ảnh khác trùng tên (tự thêm -1, -2…)
    const newKey = await getUniqueR2Key(`${slug}${ext}`, folder);

    await r2Client.send(
      new CopyObjectCommand({
        Bucket: R2_BUCKET_NAME,
        CopySource: `${R2_BUCKET_NAME}/${encodeURI(sourceKey)}`,
        Key: newKey,
      })
    );
    await r2Client.send(new DeleteObjectCommand({ Bucket: R2_BUCKET_NAME, Key: sourceKey }));

    return res.status(200).json({
      success: true,
      oldKey: sourceKey,
      newKey,
      url: getPublicUrl(newKey),
      message: `Đã đổi tên thành "${newKey.split("/").pop()}"`,
    });
  } catch (err: any) {
    console.error("Lỗi đổi tên ảnh R2:", err?.message || err);
    return res.status(500).json({ error: err?.message || "Không thể đổi tên ảnh" });
  }
}
