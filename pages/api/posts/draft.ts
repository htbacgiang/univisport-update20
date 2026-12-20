import { NextApiHandler, NextApiRequest, NextApiResponse } from "next";
import { requireStaff, canManagePost } from "../../../lib/adminAuth";
import db from "../../../utils/db";
import Post from "../../../models/Post";
import formidable from "formidable";
import { uploadPostThumbnail, destroyPostThumbnail } from "../../../lib/r2-upload";
import { IncomingPost } from "../../../utils/types";
import { parseSiloFields } from "../../../lib/siloFields";
import { isPlaceholderMeta } from "../../../lib/validator";

export const config = {
  api: { 
    bodyParser: false,
  },
};

const handler: NextApiHandler = async (req, res) => {
  // Chỉ admin: khách tự đăng ký tài khoản được, trước 09/12/2026 họ tạo được bài nháp rồi tự xuất bản.
  // Admin hoặc biên tập viên (16/12/2026); biên tập viên chỉ thao tác trên bài của mình.
  const staff = await requireStaff(req, res);
  if (!staff) return;
  const { method } = req;
  switch (method) {
    case "POST":
      return saveDraft(req, res, staff);
    case "PUT":
      return updateDraftStatus(req, res, staff);
    case "GET":
      return getDrafts(req, res, staff);
    default:
      return res.status(405).json({ error: "Method not allowed" });
  }
};

const saveDraft = async (req: NextApiRequest, res: NextApiResponse, session: any) => {

  if (!session || !session.user) {
    return res.status(401).json({ error: "Bạn cần đăng nhập để lưu nháp!" });
  }

  try {
    // Xử lý FormData (cho việc upload file)
    const { files, fields } = await readFile<IncomingPost>(req);
    let tags: string[] = [];
    
    try {
      if (fields.tags && typeof fields.tags === 'string') {
        tags = JSON.parse(fields.tags);
      }
    } catch (parseError) {
      console.error("Lỗi parse tags:", parseError);
      tags = [];
    }

    const { title, seoTitle, content, slug, meta, category, focusKeyword, keywords, thumbnailUrl, isDirectPost, faqs: faqsRaw, postAuthorId } = fields as any;
    const isDirectPostBool = isDirectPost === "true";
    let faqs = [];
    try {
      if (faqsRaw) faqs = JSON.parse(faqsRaw as string);
    } catch (e) {
      console.error("Lỗi parse faqs:", e);
    }
    const postId = (fields as any).postId;
    // Nháp được phép chưa có silo; silo bắt buộc khi xuất bản (updateDraftStatus).
    const silo = parseSiloFields(fields as any);
    if (silo.error) return res.status(400).json({ error: silo.error });

      await db.connectDb();

      // Xử lý FormData logic...
      // Nếu có postId, cập nhật bài viết hiện có
      if (postId) {
        const existingPost = await Post.findById(postId);
        if (!existingPost) {
          return res.status(404).json({ error: "Không tìm thấy bài viết!" });
        }

        // Kiểm tra quyền sở hữu - Admin sửa mọi bài, biên tập viên chỉ bài của mình
        if (!canManagePost(session, existingPost)) {
          return res.status(403).json({ error: "Bạn không có quyền chỉnh sửa bài viết này!" });
        }

        // Cập nhật bài viết
        existingPost.title = title || existingPost.title || "Nháp bài viết";
        if (seoTitle !== undefined) existingPost.seoTitle = String(seoTitle).trim();
        existingPost.content = content || existingPost.content || "Nội dung nháp";
        existingPost.meta = meta || existingPost.meta || existingPost.title || "Bản nháp bài viết";
        existingPost.tags = tags;
        if (category !== undefined) existingPost.category = category;
        // Chỉ ghi trường được gửi lên (cho phép xoá trắng). Trước 17/12/2026 "keywords" không được lưu khi lưu nháp.
        if (focusKeyword !== undefined) existingPost.focusKeyword = String(focusKeyword).trim();
        if (keywords !== undefined) existingPost.keywords = String(keywords).trim();
        existingPost.isDraft = true;
        if (isDirectPost !== undefined) existingPost.isDirectPost = isDirectPostBool;
        existingPost.faqs = faqs;
        existingPost.postAuthor = postAuthorId || null;
        Object.assign(existingPost, silo.update);

        // Xử lý thumbnail - có thể là file upload hoặc URL từ thư viện
        if (files.thumbnail) {
          const thumbnail = files.thumbnail as formidable.File;
          const oldPublicId = existingPost.thumbnail?.public_id;
          const { secure_url: url, public_id } = await uploadPostThumbnail(
            thumbnail.filepath,
            existingPost.slug || existingPost._id.toString(),
            thumbnail.originalFilename
          );

          if (oldPublicId && oldPublicId !== public_id) {
            await destroyPostThumbnail(oldPublicId);
          }

          existingPost.thumbnail = { url, public_id };
        } else if (thumbnailUrl) {
          // Sử dụng URL từ thư viện ảnh R2
          existingPost.thumbnail = { url: thumbnailUrl, public_id: "" };
        }

        await existingPost.save();
        return res.json({ post: existingPost, message: "Đã lưu nháp thành công!" });
      }

      // Tạo bài viết nháp mới
      const newDraft = new Post({
        title: title || "Nháp bài viết",
        seoTitle: typeof seoTitle === "string" ? seoTitle.trim() : "",
        content: content || "Nội dung nháp",
        slug: slug || `draft-${Date.now()}`,
        meta: meta || title || "Bản nháp bài viết",
        tags,
        category: category || "",
        focusKeyword: typeof focusKeyword === "string" ? focusKeyword.trim() : "",
        keywords: typeof keywords === "string" ? keywords.trim() : "",
        author: session.user.id,
        isDraft: true,
        isDirectPost: isDirectPostBool,
        faqs,
        postAuthor: postAuthorId || null,
        ...silo.update,
      });

      // Xử lý thumbnail - có thể là file upload hoặc URL từ thư viện
      if (files.thumbnail) {
        const thumbnail = files.thumbnail as formidable.File;
        const { secure_url: url, public_id } = await uploadPostThumbnail(
          thumbnail.filepath,
          newDraft.slug || newDraft._id.toString(),
          thumbnail.originalFilename
        );
        newDraft.thumbnail = { url, public_id };
      } else if (thumbnailUrl) {
        // Sử dụng URL từ thư viện ảnh R2
        newDraft.thumbnail = { url: thumbnailUrl, public_id: "" };
      }

      await newDraft.save();
      res.json({ post: newDraft, message: "Đã tạo nháp mới!" });
  } catch (error: any) {
    console.error("Lỗi lưu nháp:", error);
    res.status(500).json({ error: "Lỗi máy chủ!" });
  }
};

const updateDraftStatus = async (req: NextApiRequest, res: NextApiResponse, session: any) => {

  if (!session || !session.user) {
    return res.status(401).json({ error: "Bạn cần đăng nhập!" });
  }

  try {
    const body = await parseJsonBody(req);
    const { postId, isDraft } = body;
    // Silo có thể gửi kèm khi xuất bản (chưa kịp tự lưu nháp).
    const silo = parseSiloFields(body);
    if (silo.error) return res.status(400).json({ error: silo.error });

    await db.connectDb();

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ error: "Không tìm thấy bài viết!" });
    }

    // Kiểm tra quyền sở hữu - Admin sửa mọi bài, biên tập viên chỉ bài của mình
    if (!canManagePost(session, post)) {
      return res.status(403).json({ error: "Bạn không có quyền chỉnh sửa bài viết này!" });
    }

    Object.assign(post, silo.update);
    // Bài mới bắt buộc có silo trước khi công khai.
    if (isDraft === false && !post.silo) {
      return res.status(400).json({ error: "Vui lòng chọn Chủ đề (silo) trước khi công khai bài viết." });
    }
    // Meta description bắt buộc khi công khai (Bước 9.5): bản nháp lưu meta giữ chỗ (tiêu đề) nếu để trống.
    if (isDraft === false && isPlaceholderMeta(post.meta, post.title)) {
      return res.status(400).json({ error: "Vui lòng nhập Meta description (120–160 ký tự) trước khi công khai bài viết." });
    }

    post.isDraft = isDraft;
    await post.save();

    res.json({ post, message: isDraft ? "Đã chuyển về nháp!" : "Đã xuất bản!" });
  } catch (error: any) {
    console.error("Lỗi cập nhật trạng thái:", error);
    res.status(500).json({ error: "Lỗi máy chủ!" });
  }
};



const getDrafts = async (req: NextApiRequest, res: NextApiResponse, session: any) => {

  if (!session || !session.user) {
    return res.status(401).json({ error: "Bạn cần đăng nhập!" });
  }

  try {
    await db.connectDb();

    const drafts = await Post.find({ 
      author: session.user.id, 
      isDraft: true 
    }).sort({ updatedAt: -1 });

    res.json({ drafts });
  } catch (error: any) {
    console.error("Lỗi lấy danh sách nháp:", error);
    res.status(500).json({ error: "Lỗi máy chủ!" });
  }
};

// Helper function để đọc file từ formidable
const readFile = async <T>(req: any): Promise<{ fields: T; files: any }> => {
  return new Promise((resolve, reject) => {
    const form = formidable();
    form.parse(req, (err, fields, files) => {
      if (err) reject(err);
      resolve({ fields: fields as T, files });
    });
  });
};

// Helper function để parse JSON body
const parseJsonBody = async (req: any): Promise<any> => {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk: any) => {
      data += chunk;
    });
    req.on('end', () => {
      try {
        const parsed = JSON.parse(data);
        resolve(parsed);
      } catch (error) {
        reject(error);
      }
    });
  });
};

export default handler;
