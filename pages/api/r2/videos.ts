import type { NextApiHandler } from "next";
import { ListObjectsV2Command } from "@aws-sdk/client-s3";
import r2Client, { R2_BUCKET_NAME, R2_VIDEO_FOLDER, getPublicUrl, isR2Configured } from "../../../lib/r2";
import { requireStaff } from "../../../lib/adminAuth";

// Video nằm ở thư mục `video/` của bucket R2, phục vụ qua https://media.dongphucunivi.com
const VIDEO_RE = /\.(mp4|webm|mov|m4v)$/i;

const handler: NextApiHandler = async (req, res) => {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }
  if (!(await requireStaff(req, res))) return; // admin + biên tập viên
  if (!isR2Configured()) {
    return res.status(500).json({ error: "Cấu hình Cloudflare R2 chưa đầy đủ trong .env", videos: [] });
  }

  try {
    const { Contents = [] } = await r2Client.send(
      new ListObjectsV2Command({ Bucket: R2_BUCKET_NAME, Prefix: `${R2_VIDEO_FOLDER}/`, MaxKeys: 1000 })
    );

    const videos = Contents.filter((o) => o.Key && VIDEO_RE.test(o.Key))
      .sort((a, b) => (b.LastModified?.getTime() || 0) - (a.LastModified?.getTime() || 0))
      .map((o) => {
        const key = o.Key!;
        return {
          id: key,
          publicId: key,
          name: key.split("/").pop() || key,
          src: getPublicUrl(key),
          format: key.split(".").pop()?.toLowerCase(),
          bytes: o.Size || 0,
          // Thumbnail/tỷ lệ do trình duyệt tự đọc từ video (R2 không tự sinh poster)
          thumbnail: "",
          createdAt: o.LastModified?.toISOString() || null,
        };
      });

    return res.status(200).json({ videos });
  } catch (error: any) {
    console.error("Lỗi lấy danh sách video R2:", error?.message);
    return res.status(500).json({ error: error?.message || "Không thể tải danh sách video.", videos: [] });
  }
};

export default handler;
