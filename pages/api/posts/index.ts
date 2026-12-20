import { NextApiHandler } from "next";
import { getVerifiedStaff } from "../../../lib/adminAuth";
import db from "../../../utils/db";
import { getToken } from "next-auth/jwt"; // Lấy token từ NextAuth.js
import { postValidationSchema, validateSchema } from "../../../lib/validator";
import { formatPosts, readFile, readPostsFromDb, countPostsFromDb, countPostsStatsFromDb } from "../../../lib/utils";
import Post from "../../../models/Post";
import formidable from "formidable";
import { uploadPostThumbnail } from "../../../lib/r2-upload";
import { IncomingPost } from "../../../utils/types";
import { parseSiloFields } from "../../../lib/siloFields";

export const config = {
  api: { bodyParser: false },
};

const handler: NextApiHandler = async (req, res) => {
  const { method } = req;
  switch (method) {
    case "GET":
      return readPosts(req, res);
    case "POST":
      return createNewPost(req, res);
    default:
      return res.status(405).json({ error: "Method not allowed" });
  }
};

const createNewPost: NextApiHandler = async (req, res) => {
  const session = await getVerifiedStaff(req); // admin hoặc biên tập viên, quyền đọc từ DB

  if (!session || !session.user) {
    return res.status(403).json({ error: "Bạn không có quyền đăng bài viết!" });
  }
  const isAdmin = session.user.role === "admin";

  try {
    const { files, body } = await readFile<IncomingPost>(req);
    let tags = body.tags ? JSON.parse(body.tags as string) : [];

    // Kiểm tra dữ liệu đầu vào
    const error = validateSchema(postValidationSchema, { ...body, tags });
    if (error) return res.status(400).json({ error });

    // Bài mới bắt buộc chọn silo (cấu trúc silo 24/11/2026).
    const silo = parseSiloFields(body, { requireSilo: true });
    if (silo.error) return res.status(400).json({ error: silo.error });

    const { title, seoTitle, content, slug, meta, category, thumbnailUrl, isFeatured: isFeaturedRaw, isDirectPost: isDirectPostRaw, faqs: faqsRaw, postAuthorId, keywords, focusKeyword } = body;
    // Bài nổi bật (trang chủ / blog) do admin quản lý.
    const isFeatured = isAdmin && isFeaturedRaw === "true";
    const isDirectPost = isDirectPostRaw === "true";
    let faqs = [];
    try {
      if (faqsRaw) faqs = JSON.parse(faqsRaw as string);
    } catch (e) {
      console.error("Lỗi parse faqs:", e);
    }

    await db.connectDb();

    const alreadyExists = await Post.findOne({ slug });
    if (alreadyExists) {
      return res.status(400).json({ error: "Slug phải là duy nhất!" });
    }

    if (isFeatured) {
      const featuredCount = await Post.countDocuments({ isFeatured: true });
      if (featuredCount >= 4) {
        return res.status(400).json({ error: "Chỉ được tối đa 4 bài viết nổi bật. Vui lòng bỏ chọn nổi bật cho bài khác trước!" });
      }
    }

    // Tạo bài viết mới
    const newPost = new Post({
      title,
      seoTitle: typeof seoTitle === "string" ? seoTitle.trim() : "",
      content,
      slug,
      meta,
      category: category || "",
      tags,
      isFeatured: isFeatured || false,
      isDirectPost: isDirectPost || false,
      faqs,
      postAuthor: (postAuthorId && postAuthorId !== "undefined" && postAuthorId !== "null" && postAuthorId !== "") ? postAuthorId : null,
      keywords: keywords || "",
      focusKeyword: typeof focusKeyword === "string" ? focusKeyword.trim() : "",
      // Người tạo: biên tập viên chỉ được sửa/xoá bài có author là chính mình.
      author: session.user.id,
      ...silo.update,
    });

    // Xử lý thumbnail - có thể là file upload hoặc URL từ thư viện
    if (files.thumbnail) {
      const thumbnail = files.thumbnail as formidable.File;
      const { secure_url: url, public_id } = await uploadPostThumbnail(
        thumbnail.filepath,
        newPost.slug || newPost._id.toString(),
        thumbnail.originalFilename
      );
      newPost.thumbnail = { url, public_id };
    } else if (thumbnailUrl) {
      // Sử dụng URL từ thư viện ảnh R2
      newPost.thumbnail = { url: thumbnailUrl, public_id: "" };
    }

    await newPost.save();
    
    res.json({ post: newPost });
  } catch (error: any) {
    console.error("Lỗi tạo bài viết:", error);
    res.status(500).json({ error: "Lỗi máy chủ!" });
  }
};

const readPosts: NextApiHandler = async (req, res) => {
  try {
    const { limit, pageNo, skip, includeDrafts, search, timeframe, month, year, category } = req.query as {
      limit: string;
      pageNo: string;
      skip: string;
      includeDrafts?: string;
      search?: string;
      timeframe?: string;
      month?: string;
      year?: string;
      category?: string;
    };
    
    // Mặc định không hiển thị nháp, chỉ admin mới có thể xem nháp khi có tham số includeDrafts=true
    const secureCookie = process.env.NODE_ENV === "production" && 
      !req.headers.host?.includes("localhost") && 
      !req.headers.host?.includes("127.0.0.1");
    const token = await getToken({
      req,
      secret: process.env.NEXTAUTH_SECRET || process.env.JWT_SECRET,
      secureCookie,
    });
    const staff = token ? await getVerifiedStaff(req) : null; // quyền đọc từ DB
    const isAdmin = staff?.user.role === "admin";
    // Biên tập viên xem được nháp + bài 2 cấp, nhưng chỉ bài do mình tạo.
    const editorId = staff?.user.role === "editor" && includeDrafts === "true" ? String(staff.user.id) : undefined;
    const isStaffView = isAdmin || Boolean(editorId);
    const shouldIncludeDrafts = includeDrafts === 'true' && isStaffView;
    
    const parsedLimit = parseInt(limit) || 12;
    const parsedPageNo = parseInt(pageNo) || 0;
    const parsedSkip = skip !== undefined ? parseInt(skip) : undefined;

    const posts = await readPostsFromDb(
      parsedLimit,
      parsedPageNo,
      parsedSkip,
      shouldIncludeDrafts,
      isStaffView, // Nếu là admin/biên tập viên thì hiện cả bài viết 2 cấp
      search,
      timeframe,
      month,
      year,
      category,
      editorId
    );

    const totalPosts = await countPostsFromDb(
      shouldIncludeDrafts,
      isStaffView,
      search,
      timeframe,
      month,
      year,
      category,
      editorId
    );

    const totalPages = Math.ceil(totalPosts / parsedLimit);

    // Lấy thông tin thống kê bài viết theo bộ lọc
    let stats = { total: totalPosts, published: totalPosts, drafts: 0 };
    if (isStaffView) {
      stats = await countPostsStatsFromDb(
        true, // includeDirectPosts cho admin/biên tập viên
        search,
        timeframe,
        month,
        year,
        editorId
      );
    }

    res.json({
      posts: formatPosts(posts),
      totalPosts,
      totalPages,
      stats,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export default handler;
