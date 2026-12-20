import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/router";

/**
 * Chặn rời trang khi editor còn thay đổi chưa lưu.
 * - Bấm link nội bộ (sidebar, breadcrumb...) hoặc nút Back: hiện hộp xác nhận của trang (pendingUrl khác null).
 * - Tải lại / đóng tab / link ra ngoài: trình duyệt hiện hộp xác nhận mặc định (không tuỳ biến được).
 * Điều hướng bằng code (router.push sau khi đăng bài) không bị chặn.
 */
export function useUnsavedChangesGuard(isDirty: () => boolean) {
  const router = useRouter();
  const [pendingUrl, setPendingUrl] = useState<string | null>(null);
  const bypassRef = useRef(false);
  const isDirtyRef = useRef(isDirty);
  isDirtyRef.current = isDirty;

  const shouldBlock = () => !bypassRef.current && isDirtyRef.current();

  // Tải lại, đóng tab, link ra domain khác.
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!shouldBlock()) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);

  // Link nội bộ: bắt ở capture phase trước khi next/link điều hướng.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const target = e.target as Element | null;
      const anchor = target?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      // Link nằm trong nội dung bài đang soạn: không phải điều hướng.
      if (anchor.closest('[contenteditable="true"], .ProseMirror')) return;
      if ((anchor.target && anchor.target !== "_self") || anchor.hasAttribute("download")) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return; // beforeunload lo
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      if (!shouldBlock()) return;
      e.preventDefault();
      e.stopPropagation();
      setPendingUrl(url.pathname + url.search + url.hash);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  // Nút Back/Forward của trình duyệt.
  useEffect(() => {
    let restoring = false;
    router.beforePopState(({ as }) => {
      if (restoring) {
        restoring = false;
        return false;
      }
      if (!shouldBlock()) return true;
      // URL đã đổi: đưa lại về trang editor rồi hỏi.
      restoring = true;
      window.history.go(1);
      setPendingUrl(as);
      return false;
    });
    return () => router.beforePopState(() => true);
  }, [router]);

  const cancel = useCallback(() => setPendingUrl(null), []);

  const leave = useCallback(
    (url?: string | null) => {
      const target = url ?? pendingUrl;
      bypassRef.current = true;
      setPendingUrl(null);
      if (target) router.push(target);
    },
    [pendingUrl, router]
  );

  return { pendingUrl, cancel, leave };
}
