import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { canAccessDashboard, canAccessDashboardPath, EDITOR_HOME } from "./lib/dashboardAccess";

/**
 * Vai trò mới nhất từ DB, qua /api/auth/session (session callback đọc User từ DB và NextAuth cấp lại cookie
 * JWT đã cập nhật role). Dùng khi role trong token cho thấy không có quyền: role trong JWT có thể đã cũ
 * (vd. admin vừa cấp quyền Biên tập viên khi người đó đang đăng nhập). 17/12/2026.
 */
async function fetchFreshSession(req: NextRequest): Promise<{ role?: string; setCookies: string[] }> {
  try {
    const res = await fetch(new URL("/api/auth/session", req.nextUrl.origin), {
      headers: { cookie: req.headers.get("cookie") || "" },
      cache: "no-store",
    });
    const data = res.ok ? await res.json().catch(() => null) : null;
    const setCookies =
      typeof (res.headers as any).getSetCookie === "function" ? (res.headers as any).getSetCookie() : [];
    return { role: data?.user?.role, setCookies };
  } catch {
    return { role: undefined, setCookies: [] };
  }
}

function withCookies(response: NextResponse, setCookies: string[]) {
  for (const c of setCookies) response.headers.append("set-cookie", c);
  return response;
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // 0. Chuẩn hoá dấu "/" cuối bằng 1 redirect 301 (next.config.js: skipTrailingSlashRedirect).
  if (pathname.length > 1 && pathname.endsWith("/")) {
    // Dùng URL chuẩn (không dùng NextURL.clone(): nó giữ lại dấu "/" cuối khi format → vòng lặp).
    const target = new URL((pathname.replace(/\/+$/, "") || "/") + req.nextUrl.search, req.nextUrl.origin);
    return NextResponse.redirect(target.toString(), 301);
  }

  // 1. Dashboard protection
  if (pathname.startsWith("/dashboard")) {
    const secret = process.env.NEXTAUTH_SECRET || process.env.JWT_SECRET;

    let token = await getToken({ req, secret });

    // Fallback check cho secureCookie nếu môi trường dev/prod có sự khác biệt
    if (!token) {
      token = await getToken({ req, secret, secureCookie: false });
    }
    if (!token) {
      token = await getToken({ req, secret, secureCookie: true });
    }

    let role = (token as { role?: string } | null)?.role;
    let setCookies: string[] = [];

    // Token nói không có quyền → kiểm tra lại vai trò mới nhất trong DB trước khi chặn.
    if (token && !canAccessDashboardPath(role, pathname)) {
      const fresh = await fetchFreshSession(req);
      if (fresh.role) role = fresh.role;
      setCookies = fresh.setCookies;
    }

    // Nếu chưa đăng nhập hoặc không phải admin/biên tập viên thì điều hướng về trang chủ "/"
    if (!token || !canAccessDashboard(role)) {
      const url = req.nextUrl.clone();
      url.pathname = "/";
      url.search = "";
      return withCookies(NextResponse.redirect(url), setCookies);
    }

    // Biên tập viên chỉ vào được trang viết bài / bài của mình.
    if (!canAccessDashboardPath(role, pathname)) {
      const url = req.nextUrl.clone();
      url.pathname = EDITOR_HOME;
      url.search = "";
      return withCookies(NextResponse.redirect(url), setCookies);
    }

    return withCookies(NextResponse.next(), setCookies);
  }

  const response = NextResponse.next();

  // 2. Set Cache-Control header on public HTML pages so Cloudflare caches HTML
  if (
    req.method === "GET" &&
    !pathname.startsWith("/api") &&
    !pathname.startsWith("/dashboard") &&
    !pathname.startsWith("/_next") &&
    !pathname.includes(".") &&
    // ?preview (xem nháp của admin) không bao giờ được cache công khai — lib/draftPreview.ts
    !req.nextUrl.searchParams.has("preview")
  ) {
    response.headers.set(
      "Cache-Control",
      "public, s-maxage=300, stale-while-revalidate=600"
    );
  }

  return response;
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.).*)",
  ],
};
