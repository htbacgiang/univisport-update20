// Quyền vào các trang /dashboard theo vai trò (16/12/2026).
// File này không import gì để dùng được cả trong middleware (edge) lẫn component.
//
// - admin: mọi trang.
// - editor (biên tập viên): chỉ viết bài mới, xem danh sách bài của mình, sửa bài của mình.
//   Quyền sửa/xoá bài nào được kiểm tra ở API (lib/adminAuth.ts → canManagePost) và getServerSideProps.

export const DASHBOARD_ROLES = ["admin", "editor"];

export const ROLE_LABELS: Record<string, string> = {
  admin: "Quản trị viên",
  editor: "Biên tập viên",
  user: "Người dùng",
};

/** Trang đầu tiên biên tập viên được đưa tới khi vào trang không được phép. */
export const EDITOR_HOME = "/dashboard/bai-viet";

export function canAccessDashboard(role?: string | null): boolean {
  return Boolean(role && DASHBOARD_ROLES.includes(role));
}

/** pathname: đường dẫn thực (vd. /dashboard/bai-viet/update/abc) hoặc route (vd. /dashboard/bai-viet/update/[slug]). */
export function canAccessDashboardPath(role: string | null | undefined, pathname: string): boolean {
  if (role === "admin") return true;
  if (role !== "editor") return false;
  const p = pathname.replace(/\/+$/, "");
  return (
    p === "/dashboard/them-bai-viet" ||
    p === "/dashboard/bai-viet" ||
    p.startsWith("/dashboard/bai-viet/update/")
  );
}
