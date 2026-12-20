// Link xem CV có chữ ký, hết hạn sau 10 phút — chỉ admin. CV nằm trong bucket R2 riêng (lib/r2Private.ts).
import db from '../../../../utils/db';
import { Application } from '../../../../models/Application';
import { requireAdmin } from '../../../../lib/adminAuth';
import { getPrivateDownloadUrl, isPrivateR2Configured } from '../../../../lib/r2Private';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).json({ success: false, message: 'Method not allowed' });
  }
  if (!(await requireAdmin(req, res))) return;

  const id = String(req.query.id || '');
  if (!/^[0-9a-f]{24}$/i.test(id)) return res.status(400).json({ success: false, message: 'ID không hợp lệ' });

  await db.connectDb();
  const app = await Application.findById(id).select('cvKey cvFileName cvUrl').lean();
  if (!app) return res.status(404).json({ success: false, message: 'Không tìm thấy hồ sơ' });

  res.setHeader('Cache-Control', 'private, no-store');
  if (app.cvKey) {
    if (!isPrivateR2Configured()) {
      return res.status(500).json({ success: false, message: 'Chưa cấu hình R2_PRIVATE_BUCKET_NAME' });
    }
    const url = await getPrivateDownloadUrl(app.cvKey, app.cvFileName, 600);
    return res.status(200).json({ success: true, url, expiresIn: 600 });
  }
  // Hồ sơ cũ còn link công khai (nếu có).
  if (app.cvUrl) return res.status(200).json({ success: true, url: app.cvUrl, legacy: true });
  return res.status(404).json({ success: false, message: 'Hồ sơ không có CV' });
}
