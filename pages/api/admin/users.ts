import { NextApiRequest, NextApiResponse } from "next";
import { getVerifiedAdmin } from "../../../lib/adminAuth";
import db from "../../../utils/db";
import User from "../../../models/User";
import Cart from "../../../models/Cart";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

/** Vai trò admin gán được cho người dùng (16/12/2026). editor = biên tập viên: chỉ viết bài, sửa/xoá bài của mình. */
const ASSIGNABLE_ROLES = ["user", "editor", "admin"];

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!["GET", "POST", "PATCH", "DELETE"].includes(req.method || "")) {
    res.setHeader("Allow", ["GET", "POST", "PATCH", "DELETE"]);
    return res.status(405).json({ message: "Method not allowed" });
  }

  // Quyền admin đọc lại từ DB (không tin role trong JWT).
  const admin = await getVerifiedAdmin(req, res);
  if (!admin) {
    return res.status(403).json({ message: "Forbidden" });
  }

  await db.connectDb();

  // Admin tạo tài khoản mới (mặc định Biên tập viên) — 16/12/2026.
  // Không gửi email kích hoạt: tài khoản do admin tạo được coi là đã xác thực, đăng nhập được ngay.
  if (req.method === "POST") {
    const body = (req.body || {}) as { name?: string; email?: string; password?: string; phone?: string; role?: string };
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const phone = String(body.phone || "").trim();
    const role = body.role || "editor";

    if (!name) return res.status(400).json({ message: "Vui lòng nhập họ tên." });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return res.status(400).json({ message: "Địa chỉ email không hợp lệ." });
    if (password.length < 8) return res.status(400).json({ message: "Mật khẩu phải có ít nhất 8 ký tự." });
    if (phone && !/^[0-9]{10,11}$/.test(phone)) {
      return res.status(400).json({ message: "Số điện thoại không hợp lệ (10-11 chữ số)." });
    }
    if (!ASSIGNABLE_ROLES.includes(role)) return res.status(400).json({ message: "Vai trò không hợp lệ" });

    if (await User.exists({ email })) return res.status(400).json({ message: "Địa chỉ email đã tồn tại." });
    if (phone && (await User.exists({ phone }))) {
      return res.status(400).json({ message: "Số điện thoại đã được đăng ký." });
    }

    const created: any = await User.create({
      name,
      email,
      ...(phone ? { phone } : {}),
      password: await bcrypt.hash(password, 12),
      role,
      emailVerified: true,
      agree: true,
    });
    return res.status(201).json({
      user: {
        id: String(created._id),
        name: created.name,
        email: created.email,
        phone: created.phone || "",
        role: created.role,
        image: created.image,
        emailVerified: created.emailVerified,
        createdAt: created.createdAt instanceof Date ? created.createdAt.toISOString() : created.createdAt,
      },
    });
  }

  if (req.method === "PATCH") {
    const { userId, role } = (req.body || {}) as { userId?: string; role?: string };
    if (!userId || !/^[0-9a-f]{24}$/i.test(userId)) {
      return res.status(400).json({ message: "userId không hợp lệ" });
    }
    if (!role || !ASSIGNABLE_ROLES.includes(role)) {
      return res.status(400).json({ message: "Vai trò không hợp lệ" });
    }
    if (userId === String(admin.user.id) && role !== "admin") {
      return res.status(400).json({ message: "Không thể tự hạ quyền của chính mình." });
    }
    const user = await User.findByIdAndUpdate(userId, { role }, { new: true }).select("_id role");
    if (!user) return res.status(404).json({ message: "Không tìm thấy người dùng" });
    return res.status(200).json({ id: String(user._id), role: user.role });
  }

  // Xoá người dùng (16/12/2026). Bài viết họ đã tạo được giữ nguyên (chỉ admin sửa được nữa);
  // đơn hàng / liên hệ không gắn với tài khoản nên không bị ảnh hưởng.
  if (req.method === "DELETE") {
    const userId = String(req.query.userId || (req.body && req.body.userId) || "");
    if (!/^[0-9a-f]{24}$/i.test(userId)) {
      return res.status(400).json({ message: "userId không hợp lệ" });
    }
    if (userId === String(admin.user.id)) {
      return res.status(400).json({ message: "Không thể tự xoá tài khoản của chính mình." });
    }
    const target: any = await User.findById(userId).select("_id role").lean();
    if (!target) return res.status(404).json({ message: "Không tìm thấy người dùng" });
    if (target.role === "admin" && (await User.countDocuments({ role: "admin" })) <= 1) {
      return res.status(400).json({ message: "Không thể xoá quản trị viên cuối cùng." });
    }

    const oid = new mongoose.Types.ObjectId(userId);
    await User.deleteOne({ _id: oid });
    // Dọn dữ liệu đăng nhập của NextAuth (đăng nhập Google) và giỏ hàng, để email đó đăng ký lại được bình thường.
    const conn = mongoose.connection.db;
    await Promise.all([
      conn ? conn.collection("accounts").deleteMany({ userId: oid }) : null,
      conn ? conn.collection("sessions").deleteMany({ userId: oid }) : null,
      Cart.deleteMany({ user: oid }),
    ]);
    return res.status(200).json({ removed: true, id: userId });
  }

  const { page = "1", limit = "10", search = "" } = req.query as {
    page: string;
    limit: string;
    search: string;
  };

  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const skip = (pageNum - 1) * limitNum;

  const query = search
    ? {
        $or: [
          { name: { $regex: search, $options: "i" } },
          { email: { $regex: search, $options: "i" } },
        ],
      }
    : {};

  const [users, total] = await Promise.all([
    User.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .select("name email phone role image emailVerified createdAt"),
    User.countDocuments(query),
  ]);

  const cleaned = users.map((u) => ({
    id: u._id.toString(),
    name: u.name,
    email: u.email,
    phone: u.phone || "",
    role: u.role,
    image: u.image,
    emailVerified: u.emailVerified,
    createdAt: u.createdAt instanceof Date ? u.createdAt.toISOString() : u.createdAt,
  }));

  return res.status(200).json({ users: cleaned, total, page: pageNum, limit: limitNum });
}
