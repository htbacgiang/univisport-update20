import { useCallback, useEffect, useState } from "react";

export type AdminTheme = "light" | "dark";

// Khoá localStorage — script chống nháy trong pages/_document.js đọc cùng khoá này.
export const ADMIN_THEME_KEY = "univi-admin-theme";

function readStoredTheme(): AdminTheme {
  if (typeof window === "undefined") return "light";
  try {
    return window.localStorage.getItem(ADMIN_THEME_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

/**
 * Chế độ sáng/tối cho khu vực /dashboard.
 * Gắn class "dark" lên <html> khi AdminLayout mount (để modal/portal/toast cũng đổi màu)
 * và gỡ ra khi rời dashboard, nên site public không bao giờ bị ảnh hưởng.
 */
export function useAdminTheme() {
  // null cho tới khi mount: server và lần render đầu ở client khớp nhau (không lệch hydration).
  const [theme, setTheme] = useState<AdminTheme | null>(null);

  useEffect(() => {
    setTheme(readStoredTheme());
  }, []);

  useEffect(() => {
    if (theme === null) return; // class đã được script trong _document gắn sẵn, giữ nguyên
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
  }, [theme]);

  // Rời dashboard (unmount) → luôn gỡ class dark.
  useEffect(() => () => document.documentElement.classList.remove("dark"), []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: AdminTheme = (prev ?? readStoredTheme()) === "dark" ? "light" : "dark";
      try {
        window.localStorage.setItem(ADMIN_THEME_KEY, next);
      } catch {
        /* localStorage bị chặn — vẫn đổi theme trong phiên hiện tại */
      }
      return next;
    });
  }, []);

  return { theme: theme ?? "light", toggleTheme };
}
