import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";
import { MongoDBAdapter } from "@next-auth/mongodb-adapter";
import bcrypt from "bcryptjs";
import User from "../../../models/User";
import clientPromise from "./lib/mongodb";
import db from "../../../utils/db";
import { notifyLoginSuccess, notifyLoginFailure } from "../../../lib/loginAlert";

export const authOptions = {
  adapter: MongoDBAdapter(clientPromise),
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email", placeholder: "jsmith@example.com" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, req) {
        try {
          await db.connectDb();
          if (!credentials.email || !credentials.password) {
            throw new Error("Email and password are required.");
          }
          const user = await User.findOne({ email: credentials.email });
          if (!user) {
            notifyLoginFailure({ email: credentials.email, reason: "Email không tồn tại", req });
            throw new Error("This email does not exist.");
          }
          if (!user.password) {
            notifyLoginFailure({ email: credentials.email, reason: "Tài khoản không có mật khẩu (đăng ký bằng Google)", req });
            throw new Error("Please enter your password");
          }
          const isMatch = await bcrypt.compare(credentials.password, user.password);
          if (!isMatch) {
            notifyLoginFailure({ email: credentials.email, reason: "Sai mật khẩu", req });
            throw new Error("Email hoặc mật khẩu không đúng");
          }
          // Cảnh báo đăng nhập về ADMIN_EMAIL (17/12/2026).
          notifyLoginSuccess({ user, method: "Email + mật khẩu", req });
          return user;
        } catch (error) {
          console.error("Authorization error:", error);
          throw new Error(error.message || "Internal server error.");
        }
      },
    }),
    GoogleProvider({
      clientId: process.env.GOOGLE_ID,
      clientSecret: process.env.GOOGLE_SECRET,
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.id = user._id?.toString() || user.id;
      } else if (token?.sub) {
        // Đồng bộ vai trò từ DB (16/12/2026): admin đổi quyền (vd. cấp "editor") thì middleware
        // thấy ngay ở lần làm mới phiên kế tiếp, không cần đăng xuất/đăng nhập lại.
        try {
          await db.connectDb();
          const fresh = await User.findById(token.sub).select("role").lean();
          if (fresh) token.role = fresh.role || "user";
        } catch (error) {
          console.error("JWT role refresh error:", error);
        }
      }
      return token;
    },
    async session({ session, token }) {
      try {
        // Chỉ tìm user nếu có token và token.sub hợp lệ (user đã đăng nhập)
        if (!token || !token.sub) {
          return session;
        }
        await db.connectDb();
        const user = await User.findById(token.sub);
        if (!user) {
          return session;
        }
        session.user.id = token.sub || user._id.toString();
        session.user.name = user.name;
        session.user.role = user.role || "user";
        session.user.emailVerified = user.emailVerified || false;
        session.user.image = user.image;
        session.user.gender = user.gender;
        session.user.dateOfBirth = user.dateOfBirth;
        session.user.phone = user.phone;
        session.user.defaultShippingAddress = user.defaultShippingAddress;
        return session;
      } catch (error) {
        console.error("Session callback error:", error);
        return session;
      }
    },
  },
  events: {
    // Đăng nhập qua Google (đăng nhập mật khẩu đã báo trong authorize, kèm IP).
    async signIn({ user, account }) {
      if (!account || account.provider === "credentials") return;
      try {
        await db.connectDb();
        const dbUser = user?.email ? await User.findOne({ email: user.email }).select("name email role").lean() : null;
        notifyLoginSuccess({
          user: { name: dbUser?.name || user?.name, email: user?.email, role: dbUser?.role || "user" },
          method: account.provider === "google" ? "Google" : account.provider,
        });
      } catch (error) {
        console.error("Login alert error:", error);
      }
    },
  },
  pages: {
    signIn: "/dang-nhap",
    error: "/loi-dang-nhap",
  },
  session: {
    strategy: "jwt",
  },
  secret: process.env.NEXTAUTH_SECRET || process.env.JWT_SECRET,
};

export default NextAuth(authOptions);
