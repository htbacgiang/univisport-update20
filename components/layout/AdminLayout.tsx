import { FC, ReactNode, useState, useEffect } from "react";
import AppHead from "../common/AppHead";
import Slidebar from '../backend/Slidebar';
import { useSession } from "next-auth/react";
import { useRouter } from "next/router";
import { useAdminTheme } from "./useAdminTheme";
import { canAccessDashboard, canAccessDashboardPath, EDITOR_HOME } from "../../lib/dashboardAccess";

interface Props {
  children: ReactNode;
  title?: string;
}

const AdminLayout: FC<Props> = ({ title, children }): JSX.Element | null => {
  const [showSidebar, setShowSidebar] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const { theme, toggleTheme } = useAdminTheme();
  const { data: session, status } = useSession();
  const router = useRouter();

  const role = (session?.user as { role?: string })?.role;
  const allowed = status === "authenticated" && canAccessDashboard(role);
  const pathAllowed = allowed && canAccessDashboardPath(role, router.pathname);

  useEffect(() => {
    if (status === "loading") return;
    if (!allowed) {
      router.replace("/");
    } else if (!pathAllowed) {
      router.replace(EDITOR_HOME);
    }
  }, [status, allowed, pathAllowed, router]);

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-[#105d97] border-t-transparent rounded-full animate-spin" />
          <span className="text-sm text-slate-500 dark:text-slate-400 font-medium">Đang kiểm tra quyền truy cập...</span>
        </div>
      </div>
    );
  }

  if (!allowed || !pathAllowed) {
    return null;
  }

  return (
    <>
      <AppHead title={title} />
      <div className="flex">
        <Slidebar
          showSidebar={showSidebar}
          setShowSidebar={setShowSidebar}
          collapsed={collapsed}
          setCollapsed={setCollapsed}
          theme={theme}
          toggleTheme={toggleTheme}
        />
        <div
          className={`
            ml-0 flex-grow bg-slate-100 dark:bg-slate-950 min-h-screen
            transition-all duration-300
            ${collapsed ? 'lg:ml-16' : 'lg:ml-60'}
          `}
        >
          <main className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100 min-h-screen">
            {children}
          </main>
        </div>
      </div>
    </>
  );
};

export default AdminLayout;
