// Email cảnh báo đăng nhập gửi về ADMIN_EMAIL (17/12/2026).
//
// - Đăng nhập thành công (mật khẩu hoặc Google): gửi mỗi lần.
// - Đăng nhập thất bại (sai mật khẩu, email không tồn tại...): gửi ngay lần đầu, sau đó gộp theo IP + email
//   (tối đa 1 email / 15 phút cho mỗi cặp, kèm số lần thử) để kẻ dò mật khẩu không làm ngập hộp thư.
// - Trần toàn cục cho email thất bại (30 / giờ) để không cạn hạn mức gửi Gmail khi bị tấn công diện rộng.
// Không bao giờ gửi mật khẩu. Gửi chạy nền: lỗi gửi mail không ảnh hưởng việc đăng nhập.
// Bộ đếm nằm trong bộ nhớ tiến trình: khởi động lại server thì đếm lại từ đầu.


const FAIL_WINDOW_MS = 15 * 60 * 1000;
const FAIL_GLOBAL_LIMIT_PER_HOUR = 30;

const failMap = new Map(); // key ip|email → { count, windowStart, notifiedCount }
let globalWindowStart = Date.now();
let globalSent = 0;

const ROLE_LABELS = { admin: "Quản trị viên", editor: "Biên tập viên", user: "Người dùng" };

const escapeHtml = (v) =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

function adminRecipients() {
  return [process.env.ADMIN_EMAIL, process.env.ADMIN_EMAIL_2, process.env.ADMIN_EMAIL_3]
    .map((e) => (e || "").trim())
    .filter(Boolean);
}

/** Lấy IP + user agent từ req của NextAuth (authorize) hoặc NextApiRequest. */
export function getClientInfo(req) {
  const h = (req && req.headers) || {};
  const get = (name) => {
    const v = typeof h.get === "function" ? h.get(name) : h[name];
    return Array.isArray(v) ? v[0] : v || "";
  };
  const ip =
    get("cf-connecting-ip") ||
    String(get("x-forwarded-for")).split(",")[0].trim() ||
    get("x-real-ip") ||
    "không rõ";
  return { ip: String(ip).slice(0, 64), userAgent: String(get("user-agent")).slice(0, 300) || "không rõ" };
}

function nowVN() {
  return new Date().toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour12: false });
}

function template({ title, color, rows, note }) {
  const rowHtml = rows
    .map(
      ([k, v]) =>
        `<tr><td style="padding:8px 12px;color:#64748b;white-space:nowrap;vertical-align:top">${escapeHtml(k)}</td>` +
        `<td style="padding:8px 12px;color:#0f172a;word-break:break-all">${escapeHtml(v)}</td></tr>`
    )
    .join("");
  return `<!DOCTYPE html><html><head><meta charset="utf-8"></head>
<body style="margin:0;background:#f1f5f9;font-family:Arial,sans-serif">
  <div style="max-width:560px;margin:24px auto;background:#fff;border-radius:10px;overflow:hidden;border:1px solid #e2e8f0">
    <div style="background:${color};color:#fff;padding:16px 20px;font-size:17px;font-weight:bold">${escapeHtml(title)}</div>
    <table style="width:100%;border-collapse:collapse;font-size:14px">${rowHtml}</table>
    ${note ? `<p style="margin:0;padding:14px 20px;font-size:13px;color:#475569;background:#f8fafc">${escapeHtml(note)}</p>` : ""}
    <p style="margin:0;padding:12px 20px;font-size:12px;color:#94a3b8">Email tự động từ hệ thống Đồng Phục Univi.</p>
  </div>
</body></html>`;
}

function send(subject, html) {
  const to = adminRecipients();
  if (!to.length) return;
  // Chạy nền, không chờ: đăng nhập không phải đợi gửi mail.
  Promise.resolve()
    // Nạp module gửi mail khi cần (googleapis nặng; file NextAuth được nhiều API import qua lib/adminAuth).
    .then(() => import("../utils/sendEmails"))
    .then(({ sendEmailToMultiple }) => sendEmailToMultiple(to, subject, html))
    .catch((err) => console.error("[loginAlert] gửi email thất bại:", err?.message || err));
}

/** Đăng nhập thành công. user: { name, email, role }, method: "Mật khẩu" | "Google"... */
export function notifyLoginSuccess({ user, method, req }) {
  try {
    const { ip, userAgent } = req ? getClientInfo(req) : { ip: "không rõ", userAgent: "không rõ" };
    const role = ROLE_LABELS[user?.role] || user?.role || "Người dùng";
    const subject = `[Univi] Đăng nhập thành công: ${user?.email || "?"} (${role})`;
    send(
      subject,
      template({
        title: "Có người vừa đăng nhập",
        color: "#105d97",
        rows: [
          ["Thời gian", nowVN()],
          ["Tài khoản", `${user?.name || ""} <${user?.email || "?"}>`],
          ["Vai trò", role],
          ["Cách đăng nhập", method],
          ["IP", ip],
          ["Trình duyệt", userAgent],
        ],
        note: "Nếu đây không phải người quen, hãy đổi mật khẩu hoặc xoá/hạ quyền tài khoản này trong Dashboard → Người dùng.",
      })
    );
  } catch (err) {
    console.error("[loginAlert] lỗi:", err?.message || err);
  }
}

/** Đăng nhập thất bại. email: email đã nhập (có thể không tồn tại), reason: lý do. */
export function notifyLoginFailure({ email, reason, req }) {
  try {
    const { ip, userAgent } = getClientInfo(req);
    const cleanEmail = String(email || "").trim().toLowerCase().slice(0, 200) || "(trống)";
    const now = Date.now();

    // Dọn bản ghi cũ để Map không phình mãi.
    if (failMap.size > 5000) {
      failMap.forEach((v, k) => {
        if (now - v.windowStart > FAIL_WINDOW_MS) failMap.delete(k);
      });
    }

    const key = `${ip}|${cleanEmail}`;
    let rec = failMap.get(key);
    if (!rec || now - rec.windowStart > FAIL_WINDOW_MS) {
      rec = { count: 0, windowStart: now, notifiedCount: 0 };
      failMap.set(key, rec);
    }
    rec.count += 1;

    // Lần đầu trong cửa sổ → gửi ngay. Các lần sau → chỉ gửi lại khi cửa sổ mới bắt đầu (ở trên).
    const shouldSend = rec.notifiedCount === 0;
    if (!shouldSend) return;

    if (now - globalWindowStart > 60 * 60 * 1000) {
      globalWindowStart = now;
      globalSent = 0;
    }
    if (globalSent >= FAIL_GLOBAL_LIMIT_PER_HOUR) return;
    globalSent += 1;
    rec.notifiedCount = rec.count;

    send(
      `[Univi] Cảnh báo: đăng nhập thất bại (${cleanEmail})`,
      template({
        title: "Có người đăng nhập thất bại",
        color: "#dc2626",
        rows: [
          ["Thời gian", nowVN()],
          ["Email đã nhập", cleanEmail],
          ["Lý do", reason],
          ["IP", ip],
          ["Trình duyệt", userAgent],
        ],
        note:
          "Các lần thử sai tiếp theo từ cùng IP và email trong 15 phút sẽ không gửi thêm email, để tránh làm ngập hộp thư. " +
          "Nếu thấy nhiều cảnh báo liên tục, có thể có người đang dò mật khẩu.",
      })
    );
  } catch (err) {
    console.error("[loginAlert] lỗi:", err?.message || err);
  }
}
