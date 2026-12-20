import formidable from "formidable";
import { NextApiHandler, NextApiRequest, NextApiResponse } from "next";
import { uploadPostThumbnail, destroyPostThumbnail } from "../../../lib/r2-upload";
import { readFile } from "../../../lib/utils";
import { isPlaceholderMeta, postValidationSchema, validateSchema } from "../../../lib/validator";
import Post from "../../../models/Post";
import { IncomingPost } from "../../../utils/types";
import { parseSiloFields } from "../../../lib/siloFields";
import { recordPostSlugChange } from "../../../lib/slugRedirects";

import db from "../../../utils/db";
import { requireStaff, canManagePost } from "../../../lib/adminAuth";

export const config = {
  api: { bodyParser: false },
};

const handler: NextApiHandler = async (req, res) => {
  const { method } = req;
  switch (method) {
    case "PATCH": {
      const session = await requireStaff(req, res);
      if (!session) return;
      return updatePost(req, res, session);
    }
    case "DELETE": {
      const session = await requireStaff(req, res);
      if (!session) return;
      return removePost(req, res, session);
    }
    default:
      return res.status(404).send("Not found!");
  }
};

const NOT_OWNER = "Bạn chỉ được sửa hoặc xoá bài viết do chính mình tạo.";

const removePost = async (req: NextApiRequest, res: NextApiResponse, session: any) => {
  try {
    await db.connectDb();
    // Lấy postId từ query (vd: /api/posts/1234567890)
    const postId = req.query.postId as string;
    if (!postId) {
      return res.status(400).json({ error: "Invalid post id" });
    }

    const existing = await Post.findById(postId).select("author").lean();
    if (!existing) return res.status(404).json({ error: "Post not found!" });
    if (!canManagePost(session, existing)) return res.status(403).json({ error: NOT_OWNER });

    const post = await Post.findByIdAndDelete(postId);
    if (!post) return res.status(404).json({ error: "Post not found!" });

    // Nếu bài viết có ảnh đại diện upload riêng trên R2 thì xoá theo
    await destroyPostThumbnail(post.thumbnail?.public_id);
    res.json({ removed: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

const updatePost = async (req: NextApiRequest, res: NextApiResponse, session: any) => {
  try {
    await db.connectDb();
    const postId = req.query.postId as string;
    if (!postId) {
      return res.status(400).json({ error: "Invalid post id" });
    }

    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ error: "Post not found!" });
    if (!canManagePost(session, post)) return res.status(403).json({ error: NOT_OWNER });
    const isAdmin = session.user.role === "admin";

    const { files, body } = await readFile<IncomingPost>(req);

    // Meta description bắt buộc (Bước 9.5). Không tự lấy đoạn mở đầu bài làm meta khi để trống.
    // Chỉ giữ meta đang lưu (Sprint 0.4.4: tránh mất meta khi form gửi lúc chưa nạp xong), trừ meta giữ chỗ của bản nháp.
    if (!body.meta || !String(body.meta).trim()) {
      const saved = String(post.meta || "").trim();
      if (!saved || isPlaceholderMeta(saved, post.title)) {
        return res.status(400).json({ error: "Vui lòng nhập Meta description (120–160 ký tự)." });
      }
      body.meta = saved;
    }

    if (!body.slug || !String(body.slug).trim()) {
      body.slug = post.slug;
    }

    const error = validateSchema(postValidationSchema, { ...body });
    if (error) {
      console.error("Lỗi validation updatePost:", error, "body:", body);
      return res.status(400).json({ error });
    }

    const {
      title,
      content,
      meta,
      slug,
      category,
      thumbnailUrl,
      isFeatured: isFeaturedRaw,
      isDirectPost: isDirectPostRaw,
      faqs: faqsRaw,
      postAuthorId,
      keywords,
      seoTitle,
      focusKeyword,
    } = body as any;

    // Silo: chỉ ghi trường được gửi lên. Bài chưa có silo vẫn sửa được (chờ migration),
    // nhưng không cho xoá silo đã có.
    const silo = parseSiloFields(body as any, { requireSilo: Boolean(post.silo) });
    if (silo.error) return res.status(400).json({ error: silo.error });

    // Bài nổi bật do admin quản lý: biên tập viên giữ nguyên trạng thái hiện có.
    const isFeatured = isAdmin
      ? isFeaturedRaw === "true" || isFeaturedRaw === true
      : Boolean(post.isFeatured);
    const isDirectPost = isDirectPostRaw === "true" || isDirectPostRaw === true;
    let faqs = [];
    try {
      if (faqsRaw) faqs = JSON.parse(faqsRaw as string);
    } catch (e) {
      console.error("Lỗi parse faqs:", e);
    }

    if (isFeatured && !post.isFeatured) {
      const featuredCount = await Post.countDocuments({ isFeatured: true });
      if (featuredCount >= 4) {
        return res.status(400).json({
          error: "Chỉ được tối đa 4 bài viết nổi bật. Vui lòng bỏ chọn nổi bật cho bài khác trước!",
        });
      }
    }

    post.title = title;
    if (seoTitle !== undefined) post.seoTitle = String(seoTitle).trim();
    post.content = content;
    post.meta = meta;
    const oldSlug = post.slug;
    post.slug = slug;
    if (category !== undefined) post.category = category;
    post.isFeatured = isFeatured;
    post.isDirectPost = isDirectPost;
    post.faqs = faqs;
    post.postAuthor =
      postAuthorId && postAuthorId !== "undefined" && postAuthorId !== "null" && postAuthorId !== ""
        ? postAuthorId
        : null;
    if (keywords !== undefined) post.keywords = keywords;
    // Trước 17/12/2026 trường này bị bỏ qua khi bấm Cập nhật.
    if (focusKeyword !== undefined) post.focusKeyword = String(focusKeyword).trim();
    Object.assign(post, silo.update);

    // Cập nhật tags nếu có
    if ((body as any).tags !== undefined) {
      try {
        const rawTags = (body as any).tags;
        post.tags = typeof rawTags === "string" ? JSON.parse(rawTags) : rawTags;
      } catch {
        const rawTags = (body as any).tags;
        post.tags = typeof rawTags === "string" ? rawTags.split(",").map((t: string) => t.trim()) : [];
      }
    }

    // Xử lý thumbnail - có thể là file upload hoặc URL từ thư viện R2
    const thumbnail = files.thumbnail as formidable.File;
    if (thumbnail) {
      const { secure_url: url, public_id } = await uploadPostThumbnail(
        thumbnail.filepath,
        post.slug || post._id.toString(),
        thumbnail.originalFilename
      );
      const oldPublicId = post.thumbnail?.public_id;
      if (oldPublicId && oldPublicId !== public_id) {
        await destroyPostThumbnail(oldPublicId);
      }
      post.thumbnail = { url, public_id };
    } else if (thumbnailUrl !== undefined) {
      if (thumbnailUrl && typeof thumbnailUrl === "string") {
        if (post.thumbnail?.url !== thumbnailUrl) {
          post.thumbnail = { url: thumbnailUrl, public_id: "" };
        }
      } else {
        post.thumbnail = undefined as any;
      }
    }

    await post.save();

    // 08/12/2026: đổi slug → ghi slug cũ vào collection redirects (301 tự động, xem lib/slugRedirects.ts).
    let warning: string | undefined;
    try {
      await recordPostSlugChange(post, oldSlug, post.slug);
    } catch (e: any) {
      console.error("Lỗi ghi redirect slug cũ:", e);
      warning = `Đã lưu bài nhưng chưa tạo được redirect từ /${oldSlug}: ${e.message}`;
    }
    res.json(warning ? { post, warning } : { post });
  } catch (error: any) {
    console.error("Lỗi khi updatePost:", error);
    res.status(500).json({ error: error.message });
  }
};

export default handler;
