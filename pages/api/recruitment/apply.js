// Nộp hồ sơ ứng tuyển — API CÔNG KHAI (form /tuyen-dung).
// Bảo vệ (09/12/2026):
//  - Giới hạn theo IP (đếm trong MongoDB, theo IP đã băm): tối đa 3 hồ sơ / giờ, 10 hồ sơ / ngày; kiểm tra TRƯỚC khi nhận file.
//  - CV: chỉ PDF, DOC, DOCX (kiểm tra cả đuôi file và chữ ký đầu file), tối đa 5 MB, 1 file
//    (formidable v2: maxFileSize là tổng dung lượng mọi file trong request).
//  - Escape HTML mọi chữ người nộp nhập trước khi đưa vào email (email xác nhận gửi tới địa chỉ do người nộp tự điền).
//  - CV lưu vào bucket R2 RIÊNG, không công khai (lib/r2Private.ts). DB chỉ giữ key; admin xem qua link có chữ ký
//    hết hạn 10 phút (/api/recruitment/applications/cv-link). Chưa cấu hình bucket riêng thì KHÔNG lưu CV lên R2,
//    chỉ đính kèm trong email gửi công ty.
import { createMailTransport, mailFrom, mailFromAddress } from '../../../utils/sendEmails';
import formidable from 'formidable';
import { createHash, randomBytes } from 'crypto';
import { open, unlink } from 'fs/promises';
import { isPrivateR2Configured, putPrivateObject } from '../../../lib/r2Private';
import db from '../../../utils/db';
import { Application } from '../../../models/Application';
import { newApplicationNotificationTemplate, applicationReceivedTemplate } from '../../../emails/recruitmentEmailTemplates';

export const config = {
  api: {
    bodyParser: false,
  },
};

const MAX_CV_BYTES = 5 * 1024 * 1024;
const LIMITS = [
  { windowMs: 60 * 60 * 1000, max: 3, label: '1 giờ' },
  { windowMs: 24 * 60 * 60 * 1000, max: 10, label: '24 giờ' },
];

// Đuôi file → loại MIME lưu kèm + chữ ký đầu file hợp lệ.
const CV_TYPES = {
  '.pdf': { mime: 'application/pdf', magic: [[0x25, 0x50, 0x44, 0x46]] }, // %PDF
  '.doc': { mime: 'application/msword', magic: [[0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]] }, // OLE2
  '.docx': {
    mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    magic: [[0x50, 0x4b, 0x03, 0x04]], // ZIP
  },
};

function getClientIp(req) {
  // Sau Cloudflare: cf-connecting-ip là IP thật, client không giả mạo được (giống products/[slug]/reviews.js).
  const cf = req.headers['cf-connecting-ip'];
  if (cf) return String(cf).trim();
  const real = req.headers['x-real-ip'];
  if (real) return String(real).trim();
  return req.socket?.remoteAddress || 'unknown';
}

const hashIp = (ip) =>
  createHash('sha256')
    .update(`${process.env.NEXTAUTH_SECRET || process.env.JWT_SECRET || 'univi'}:${ip}`)
    .digest('hex');

async function readHead(filePath, n = 8) {
  const fh = await open(filePath, 'r');
  try {
    const buf = Buffer.alloc(n);
    const { bytesRead } = await fh.read(buf, 0, n, 0);
    return buf.subarray(0, bytesRead);
  } finally {
    await fh.close();
  }
}

const escapeHtml = (s) =>
  String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const field = (fields, key, max) => {
  const v = Array.isArray(fields[key]) ? fields[key][0] : fields[key];
  return typeof v === 'string' ? v.trim().slice(0, max) : '';
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  await db.connectDb();

  // Giới hạn theo IP, trước khi nhận file.
  const ipHash = hashIp(getClientIp(req));
  for (const { windowMs, max, label } of LIMITS) {
    const count = await Application.countDocuments({ ipHash, createdAt: { $gte: new Date(Date.now() - windowMs) } });
    if (count >= max) {
      return res.status(429).json({
        success: false,
        message: `Bạn đã gửi ${count} hồ sơ trong ${label}. Vui lòng thử lại sau hoặc liên hệ trực tiếp qua email.`,
      });
    }
  }

  let uploaded = [];
  try {
    const form = formidable({
      maxFileSize: MAX_CV_BYTES,
      maxFields: 20,
      maxFieldsSize: 64 * 1024,
      keepExtensions: true,
      allowEmptyFiles: false,
    });

    let fields, files;
    try {
      [fields, files] = await new Promise((resolve, reject) => {
        form.parse(req, (err, f, fl) => (err ? reject(err) : resolve([f, fl])));
      });
    } catch (parseError) {
      const tooBig = parseError?.code === 1009 || /maxFileSize/i.test(String(parseError?.message));
      return res.status(tooBig ? 413 : 400).json({
        success: false,
        message: tooBig ? 'CV tối đa 5 MB.' : 'Dữ liệu gửi lên không hợp lệ (chỉ gửi kèm 1 file CV).',
      });
    }

    const name = field(fields, 'name', 120);
    const email = field(fields, 'email', 160);
    const phone = field(fields, 'phone', 30);
    const position = field(fields, 'position', 160);
    const jobId = field(fields, 'jobId', 24);
    const message = field(fields, 'message', 3000);

    if (!name || !email || !phone || !position) {
      return res.status(400).json({ success: false, message: 'Vui lòng điền đầy đủ thông tin bắt buộc' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ success: false, message: 'Email không hợp lệ' });
    }

    let cvKey = '';
    let cvFileName = '';
    const attachments = [];

    uploaded = Object.values(files || {}).flat();
    if (uploaded.length > 1) {
      return res.status(400).json({ success: false, message: 'Chỉ gửi kèm 1 file CV.' });
    }
    const cvFile = files.cv ? (Array.isArray(files.cv) ? files.cv[0] : files.cv) : null;
    if (cvFile) {
      const original = String(cvFile.originalFilename || 'cv');
      const ext = (original.match(/\.[a-z0-9]+$/i)?.[0] || '').toLowerCase();
      const type = CV_TYPES[ext];
      const head = type ? await readHead(cvFile.filepath) : null;
      const magicOk = type && type.magic.some((sig) => sig.every((b, i) => head[i] === b));
      if (!type || !magicOk) {
        return res.status(400).json({ success: false, message: 'CV chỉ nhận file PDF, DOC hoặc DOCX.' });
      }

      cvFileName = original.replace(/[^\p{L}\p{N}._ -]+/gu, '_').slice(0, 120);
      if (isPrivateR2Configured()) {
        try {
          // Key không chứa tên ứng viên.
          const month = new Date().toISOString().slice(0, 7);
          cvKey = await putPrivateObject(
            cvFile.filepath,
            `tuyen-dung/cv/${month}/${randomBytes(16).toString('hex')}${ext}`,
            type.mime
          );
        } catch (uploadError) {
          console.error('R2 (bucket riêng) upload CV lỗi:', uploadError?.message || uploadError);
          // Vẫn tiếp tục: CV đã được đính kèm trong email.
        }
      }

      attachments.push({ filename: cvFileName, path: cvFile.filepath, contentType: type.mime });
    }

    const newApplication = new Application({
      name,
      email,
      phone,
      position,
      message,
      cvKey,
      cvFileName,
      ipHash,
      jobId: /^[0-9a-f]{24}$/i.test(jobId) ? jobId : null,
    });
    await newApplication.save();

    // Gửi mail qua SMTP dùng chung (Brevo) — utils/sendEmails.js (17/12/2026).
    const transporter = await createMailTransport();

    // Email gửi công ty: CV đính kèm; link dẫn vào dashboard (cần đăng nhập admin), không phải link file.
    const site = (process.env.NEXT_PUBLIC_BASE_URL || process.env.BASE_URL || 'https://dongphucunivi.com').replace(/\/+$/, '');
    const cvUrl = cvKey ? `${site}/dashboard/ung-vien` : '';
    const safe = { name: escapeHtml(name), email: escapeHtml(email), phone: escapeHtml(phone), position: escapeHtml(position) };
    const htmlContent = newApplicationNotificationTemplate({ ...safe, cvUrl, message: escapeHtml(message) });

    await transporter.sendMail({
      from: mailFrom('Tuyển Dụng Univi'),
      to: process.env.RECRUITMENT_EMAIL || process.env.ADMIN_EMAIL || mailFromAddress(),
      subject: `🎯 Ứng viên mới: ${position} - ${name}`,
      html: htmlContent,
      attachments,
    });

    const candidateHtml = applicationReceivedTemplate(safe);
    await transporter.sendMail({
      from: mailFrom('Đồng Phục Univi'),
      to: email,
      subject: `Xác nhận nhận hồ sơ ứng tuyển - ${position}`,
      html: candidateHtml,
    });

    return res.status(200).json({
      success: true,
      message: 'Gửi hồ sơ ứng tuyển thành công! Chúng tôi sẽ liên hệ với bạn sớm.',
    });
  } catch (error) {
    console.error('Error processing application:', error);
    return res.status(500).json({
      success: false,
      message: 'Có lỗi xảy ra. Vui lòng thử lại sau hoặc liên hệ trực tiếp qua email.',
    });
  } finally {
    for (const f of uploaded) if (f?.filepath) await unlink(f.filepath).catch(() => {});
  }
}
