import nodemailer from "nodemailer";
import { activateEmailTemplate } from "../emails/activateEmailTemplate";

// Gửi email qua SMTP (Brevo) — 17/12/2026, giống btacademy1.
// Gmail OAuth2 thỉnh thoảng bị Google cắt gửi, nên ưu tiên Brevo:
//   SMTP_HOST=smtp-relay.brevo.com  SMTP_PORT=587  SMTP_USER=<login SMTP Brevo>  SMTP_PASS=<SMTP key Brevo>
//   EMAIL_FROM=<địa chỉ người gửi đã xác thực trên Brevo>
// Chưa cấu hình SMTP_USER + SMTP_PASS → dùng lại Gmail OAuth2 cũ (MAILING_SERVICE_*) để không mất email trong lúc chuyển.
// Mọi nơi gửi mail trong dự án dùng createMailTransport() / mailFrom() ở đây.

const DEFAULT_SENDER_NAME = "Đồng Phục Univi";

export const isSmtpConfigured = () => Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);

/** Địa chỉ gửi đi: EMAIL_FROM (Brevo) → SMTP_USER → SENDER_EMAIL_ADDRESS (Gmail cũ). */
export function mailFromAddress() {
  if (isSmtpConfigured()) return process.env.EMAIL_FROM || process.env.SMTP_USER;
  return process.env.SENDER_EMAIL_ADDRESS || process.env.EMAIL_FROM || "";
}

/** Trường "from" có tên hiển thị, vd: "Tuyển Dụng Univi" <no-reply@...>. */
export function mailFrom(name = DEFAULT_SENDER_NAME) {
  return `"${name}" <${mailFromAddress()}>`;
}

let cachedTransport = null;
let cachedMode = "";

/** Transport dùng chung (tái sử dụng kết nối). */
export async function createMailTransport() {
  const mode = isSmtpConfigured() ? "smtp" : "gmail-oauth";
  if (cachedTransport && cachedMode === mode) return cachedTransport;

  if (mode === "smtp") {
    const port = Number(process.env.SMTP_PORT) || 587;
    cachedTransport = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp-relay.brevo.com",
      port,
      secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  } else {
    const { MAILING_SERVICE_CLIENT_ID, MAILING_SERVICE_CLIENT_SECRET, MAILING_SERVICE_REFRESH_TOKEN, SENDER_EMAIL_ADDRESS } =
      process.env;
    if (!MAILING_SERVICE_CLIENT_ID || !MAILING_SERVICE_REFRESH_TOKEN || !SENDER_EMAIL_ADDRESS) {
      throw new Error("Chưa cấu hình email: điền SMTP_USER, SMTP_PASS, EMAIL_FROM (Brevo) trong .env.");
    }
    // Nạp googleapis chỉ khi còn dùng Gmail OAuth2 (thư viện nặng).
    const { google } = await import("googleapis");
    const oauth2Client = new google.auth.OAuth2(
      MAILING_SERVICE_CLIENT_ID,
      MAILING_SERVICE_CLIENT_SECRET,
      "https://developers.google.com/oauthplayground"
    );
    oauth2Client.setCredentials({ refresh_token: MAILING_SERVICE_REFRESH_TOKEN });
    const { token } = await oauth2Client.getAccessToken();
    // Access token Gmail hết hạn sau ~1 giờ → không giữ transport này.
    return nodemailer.createTransport({
      service: "gmail",
      auth: {
        type: "OAuth2",
        user: SENDER_EMAIL_ADDRESS,
        clientId: MAILING_SERVICE_CLIENT_ID,
        clientSecret: MAILING_SERVICE_CLIENT_SECRET,
        refreshToken: MAILING_SERVICE_REFRESH_TOKEN,
        accessToken: token,
      },
    });
  }
  cachedMode = mode;
  return cachedTransport;
}

/** Gửi 1 email HTML. options: { from?, attachments?, replyTo? } */
export async function sendMail({ to, subject, html, from, attachments, replyTo }) {
  const transport = await createMailTransport();
  return transport.sendMail({
    from: from || mailFrom(),
    to: Array.isArray(to) ? to.join(", ") : to,
    subject,
    html,
    ...(attachments ? { attachments } : {}),
    ...(replyTo ? { replyTo } : {}),
  });
}

/**
 * Email có link (kích hoạt / đặt lại mật khẩu). template: hàm (to, url) => html, hoặc chuỗi html.
 * Mặc định là mẫu kích hoạt tài khoản.
 */
export const sendEmail = async (to, url, txt, subject, template) => {
  const html =
    typeof template === "function" ? template(to, url) : typeof template === "string" ? template : activateEmailTemplate(to, url);
  try {
    return await sendMail({ to, subject, html });
  } catch (err) {
    console.error("Error sending email:", err?.message || err);
    throw err;
  }
};

// Hàm gửi email cho nhiều người nhận
export const sendEmailToMultiple = async (recipients, subject, htmlContent) => {
  try {
    return await sendMail({ to: recipients, subject, html: htmlContent });
  } catch (err) {
    console.error("Error sending email:", err?.message || err);
    throw err;
  }
};
