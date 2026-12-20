import type { NextApiRequest, NextApiResponse } from "next";
import { getToken } from "next-auth/jwt";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../pages/api/auth/[...nextauth]";
import db from "../utils/db";
import User from "../models/User";

/**
 * Xác định admin cho API (09/12/2026).
 *
 * JWT chỉ dùng để biết người gọi là ai (token.sub / token.id). Quyền admin LUÔN đọc lại từ DB ở mỗi request:
 * trước đây quyền lấy từ token.role, nên tài khoản đã xoá hoặc đã hạ quyền vẫn là admin cho tới khi JWT hết hạn
 * (mà JWT tự gia hạn khi còn hoạt động).
 */
export async function getVerifiedAdmin(req: NextApiRequest, res?: NextApiResponse): Promise<any | null> {
  const session = await getVerifiedStaff(req, res);
  return session && session.user.role === "admin" ? session : null;
}

/** Vai trò được vào dashboard. "editor" (biên tập viên, 16/12/2026) chỉ được viết bài và sửa/xoá bài của chính mình. */
export const STAFF_ROLES = ["admin", "editor"] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];

function denyLog(reason: string) {
  if (process.env.NODE_ENV !== "production") console.warn(`[adminAuth] từ chối: ${reason}`);
}

/** Admin hoặc biên tập viên (quyền đọc từ DB). Trả { user } với user.role là "admin" | "editor". */
export async function getVerifiedStaff(req: NextApiRequest, res?: NextApiResponse): Promise<any | null> {
  try {
    const secret = process.env.NEXTAUTH_SECRET || process.env.JWT_SECRET;

    // Trình duyệt có thể giữ 2 cookie phiên: "__Secure-next-auth.session-token" (NextAuth dùng khi NEXTAUTH_URL là https)
    // và "next-auth.session-token" cũ còn sót (vd. của tài khoản đã xoá). Đọc theo đúng thứ tự NextAuth dùng
    // (getToken không truyền secureCookie = theo NEXTAUTH_URL), rồi mới thử cookie còn lại.
    const ids: string[] = [];
    const addId = (t: any) => {
      const id = (typeof t?.sub === "string" && t.sub) || (typeof t?.id === "string" && t.id);
      if (id && /^[0-9a-f]{24}$/i.test(id) && !ids.includes(id)) ids.push(id);
    };
    addId(await getToken({ req, secret }));
    addId(await getToken({ req, secret, secureCookie: true }));
    addId(await getToken({ req, secret, secureCookie: false }));

    await db.connectDb();
    const findUser = async () => {
      for (const id of ids) {
        const u: any = await User.findById(id).select("_id name email role").lean();
        if (u) return u;
      }
      return null;
    };
    let user: any = await findUser();

    // Dự phòng: đọc phiên giống hệt NextAuth (cần res) khi cookie không cho ra tài khoản nào.
    if (!user && res) {
      const session: any = await getServerSession(req, res, authOptions as any);
      addId({ sub: session?.user?.id ? String(session.user.id) : undefined });
      user = await findUser();
    }
    if (!ids.length) {
      denyLog("không đọc được phiên đăng nhập (cookie)");
      return null;
    }
    if (!user || !STAFF_ROLES.includes(user.role)) {
      denyLog(user ? `vai trò "${user.role}" không có quyền` : "không tìm thấy người dùng của phiên");
      return null;
    }

    const id = String(user._id);
    return { user: { id, sub: id, name: user.name, email: user.email, role: user.role } };
  } catch (error: any) {
    denyLog(`lỗi khi kiểm tra quyền: ${error?.message || error}`);
    return null;
  }
}

/**
 * Chặn request không phải admin: trả 403 và null. Là admin thì trả { user } (giống session).
 */
export async function requireAdmin(req: NextApiRequest, res: NextApiResponse): Promise<any | null> {
  const session = await getVerifiedAdmin(req, res);
  if (session) return session;
  res.status(403).json({ error: "Forbidden: Bạn không có quyền thực hiện thao tác này." });
  return null;
}

/** Chặn request không phải admin/biên tập viên: trả 403 và null. */
export async function requireStaff(req: NextApiRequest, res: NextApiResponse): Promise<any | null> {
  const session = await getVerifiedStaff(req, res);
  if (session) return session;
  res.status(403).json({ error: "Forbidden: Bạn không có quyền thực hiện thao tác này." });
  return null;
}

/** Admin sửa/xoá mọi bài; biên tập viên chỉ bài do chính mình tạo (Post.author). */
export function canManagePost(session: any, post: { author?: any } | null | undefined): boolean {
  if (!session?.user || !post) return false;
  if (session.user.role === "admin") return true;
  return session.user.role === "editor" && Boolean(post.author) && String(post.author) === String(session.user.id);
}

/**
 * Thư mục R2 biên tập viên không được thấy/ghi (CV ứng viên cũ nằm ở tuyen-dung/).
 * Trả true nếu key/thư mục nằm trong vùng bị ẩn.
 */
export function isR2PathHiddenFromEditor(path: string): boolean {
  const p = String(path || "").replace(/^\/+/, "").toLowerCase();
  return p === "tuyen-dung" || p.startsWith("tuyen-dung/");
}

export default requireAdmin;
