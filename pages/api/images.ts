import type { NextApiHandler } from "next";
import { IncomingForm } from "formidable";
import { ListObjectsV2Command } from "@aws-sdk/client-s3";
import r2Client, { R2_BUCKET_NAME, getPublicUrl, isR2Configured } from "../../lib/r2";
import { uploadToR2 } from "../../lib/r2-upload";
import { requireAdmin } from "../../lib/adminAuth";

// Thư mục R2 dùng cho API này (trước đây là thư mục "univisport" trên Cloudinary)
const FOLDER = "uploads";
const IMAGE_RE = /\.(jpe?g|png|webp|gif|svg|avif)$/i;

const parseForm = (req: any): Promise<{ files: any }> =>
  new Promise((resolve, reject) => {
    const form = new IncomingForm({ multiples: true, keepExtensions: true });
    form.parse(req, (err, _fields, files) => {
      if (err) return reject(err);
      resolve({ files });
    });
  });

const getImages: NextApiHandler = async (_req, res) => {
  try {
    const { Contents = [] } = await r2Client.send(
      new ListObjectsV2Command({ Bucket: R2_BUCKET_NAME, Prefix: `${FOLDER}/`, MaxKeys: 1000 })
    );
    const images = Contents.filter((o) => o.Key && IMAGE_RE.test(o.Key))
      .sort((a, b) => (b.LastModified?.getTime() || 0) - (a.LastModified?.getTime() || 0))
      .map((o) => ({ src: getPublicUrl(o.Key!), secure_url: getPublicUrl(o.Key!), public_id: o.Key }));
    res.json({ images });
  } catch (error: any) {
    console.error("Lỗi lấy ảnh R2:", error?.message);
    res.status(200).json({ images: [], warning: error?.message });
  }
};

const uploadNewImage: NextApiHandler = async (req, res) => {
  try {
    const { files } = await parseForm(req);
    const imageFiles = Array.isArray(files.image) ? files.image : [files.image];
    const uploadedUrls: string[] = [];
    for (const f of imageFiles) {
      if (!f?.filepath) continue;
      const { url } = await uploadToR2(f.filepath, FOLDER, f.originalFilename || undefined, f.mimetype || undefined);
      uploadedUrls.push(url);
    }
    res.json({ src: uploadedUrls });
  } catch (error: any) {
    console.error("Lỗi upload ảnh R2:", error?.message);
    res.status(500).json({ error: error?.message || "Upload thất bại" });
  }
};

const handler: NextApiHandler = async (req, res) => {
  if (!(await requireAdmin(req, res))) return;
  if (!isR2Configured()) return res.status(500).json({ error: "Cấu hình Cloudflare R2 chưa đầy đủ trong .env" });
  if (req.method === "GET") return getImages(req, res);
  if (req.method === "POST") return uploadNewImage(req, res);
  res.status(405).json({ error: "Method not allowed" });
};

export const config = {
  api: { bodyParser: false },
};

export default handler;
