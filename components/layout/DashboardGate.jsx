import { useEffect } from "react";
import { useRouter } from "next/router";
import { useSession } from "next-auth/react";
import { canAccessDashboard, canAccessDashboardPath, EDITOR_HOME } from "../../lib/dashboardAccess";

/**
 * Chặn trang /dashboard theo vai trò ngay ở _app (16/12/2026).
 *
 * Middleware chỉ chạy khi tải trang thật (hoặc trang có getServerSideProps). Khi chuyển trang phía client
 * sang trang không có getServerSideProps (vd. /dashboard/nguoi-dung), trang vẫn được mount và gọi API admin
 * trước khi AdminLayout kịp điều hướng → 403. Gate này không mount trang khi vai trò không được phép.
 */
export default function DashboardGate({ children }) {
  const router = useRouter();
  const { data: session, status } = useSession();
  const role = session?.user?.role;
  const allowed = status === "authenticated" && canAccessDashboardPath(role, router.pathname);

  useEffect(() => {
    if (status === "loading" || allowed) return;
    router.replace(status === "authenticated" && canAccessDashboard(role) ? EDITOR_HOME : "/");
  }, [status, allowed, role, router]);

  if (!allowed) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-[#105d97] border-t-transparent rounded-full animate-spin" />
          <span className="text-sm text-slate-500 dark:text-slate-400 font-medium">Đang kiểm tra quyền truy cập...</span>
        </div>
      </div>
    );
  }

  return children;
}
