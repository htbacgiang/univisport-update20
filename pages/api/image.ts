import type { NextApiHandler } from "next";
import { IncomingForm } from "formidable";
import { uploadToR2 } from "../../lib/r2-upload";
import { isR2Configured } from "../../lib/r2";
import db from "../../utils/db";
import Image from "../../models/Image";
import { requireStaff } from "../../lib/adminAuth";

// Tắt bodyParser để formidable xử lý request
export const config = {
  api: { bodyParser: false },
};

// Hàm tiện ích để parse form multipart/form-data, hỗ trợ multiples
const parseForm = (req: any): Promise<{ files: any; fields: any }> => {
  return new Promise((resolve, reject) => {
    const form = new IncomingForm({ 
      multiples: true,
      keepExtensions: true,
      maxFileSize: 10 * 1024 * 1024, // 10MB
    });
    
    form.parse(req, (err, fields, files) => {
      if (err) {
        return reject(err);
      }
      resolve({ files, fields });
    });
  });
};

const handler: NextApiHandler = async (req, res) => {
  if (!(await requireStaff(req, res))) return; // admin + biên tập viên

  const { method } = req;
  switch (method) {
    case "POST": {
      const { multiple } = req.query;
      if (multiple === "true") {
        return uploadMultipleImages(req, res);
      }
      return uploadNewImage(req, res);
    }
    case "GET":
      return readAllImages(req, res);
    default:
      return res.status(404).send("Not found!");
  }
};

const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif", "image/svg+xml"];
// Thư mục R2 cho ảnh tải lên từ nút upload trong editor
const EDITOR_UPLOAD_FOLDER = "uploads";

const saveToR2 = async (file: any, altText = "") => {
  const originalName = file.originalFilename || file.newFilename || "image.jpg";
  const { url, key } = await uploadToR2(file.filepath, EDITOR_UPLOAD_FOLDER, originalName);
  let image = await Image.findOne({ publicId: key });
  if (image) {
    image.src = url;
    if (altText.trim()) image.altText = altText.trim();
  } else {
    image = new Image({ src: url, altText: altText.trim(), publicId: key });
  }
  await image.save();
  return { src: url, id: image._id, altText: image.altText };
};

// Upload một ảnh lên Cloudflare R2
const uploadNewImage: NextApiHandler = async (req, res) => {
  try {
    if (!isR2Configured()) {
      return res.status(500).json({ error: "Cấu hình Cloudflare R2 chưa đầy đủ trong .env" });
    }

    const { files, fields } = await parseForm(req);
    const imageFile = files?.image && (Array.isArray(files.image) ? files.image[0] : files.image);
    if (!imageFile || !imageFile.filepath) {
      return res.status(400).json({ error: "Không tìm thấy file ảnh" });
    }
    if (!ALLOWED_TYPES.includes(imageFile.mimetype)) {
      return res.status(400).json({ error: "Chỉ hỗ trợ file JPG, PNG, WEBP, GIF, SVG" });
    }

    const altText = fields.altText ? (Array.isArray(fields.altText) ? fields.altText[0] : fields.altText) : "";

    await db.connectDb();
    res.json(await saveToR2(imageFile, altText || ""));
  } catch (error: any) {
    console.error("Error uploading image to R2:", error?.message || error);
    res.status(500).json({ error: error?.message || "Lỗi khi upload ảnh lên R2" });
  }
};

// Upload nhiều ảnh lên Cloudflare R2 cùng lúc
const uploadMultipleImages: NextApiHandler = async (req, res) => {
  try {
    if (!isR2Configured()) {
      return res.status(500).json({ error: "Cấu hình Cloudflare R2 chưa đầy đủ trong .env" });
    }

    const { files } = await parseForm(req);
    if (!files?.image) {
      return res.status(400).json({ error: "Không tìm thấy file ảnh" });
    }

    const imageFiles = Array.isArray(files.image) ? files.image : [files.image];
    const uploadedImages: any[] = [];
    await db.connectDb();

    for (const file of imageFiles) {
      if (!file?.filepath || !ALLOWED_TYPES.includes(file.mimetype)) continue;
      try {
        uploadedImages.push(await saveToR2(file));
      } catch (fileError: any) {
        console.error("Upload 1 ảnh lỗi:", fileError?.message || fileError);
      }
    }

    if (uploadedImages.length === 0) {
      return res.status(400).json({ error: "Không có file nào được upload thành công" });
    }
    res.json({ src: uploadedImages });
  } catch (error: any) {
    console.error("Error uploading multiple images to R2:", error?.message || error);
    res.status(500).json({ error: error?.message || "Lỗi khi upload ảnh lên R2" });
  }
};

// Danh sách ảnh đã upload (lấy từ DB). Bỏ ảnh Cloudinary vì tài khoản đã ngừng dùng.
const readAllImages: NextApiHandler = async (req, res) => {
  try {
    await db.connectDb();
    const dbImages = await Image.find({ src: { $not: /res\.cloudinary\.com/ } })
      .sort({ createdAt: -1 })
      .limit(1000)
      .lean();
    res.json({
      images: dbImages.map((img: any) => ({ id: img._id, src: img.src, altText: img.altText || "" })),
    });
  } catch (error: any) {
    console.error("Error fetching images:", error?.message || error);
    res.status(200).json({ images: [], warning: error?.message });
  }
};

export default handler;
