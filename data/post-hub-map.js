// Ngoại lệ gán bài → hub (cấu trúc blog 15/12/2026, xem lib/hubs.js).
//
// Mặc định hub được SUY từ trường silo / isCaseStudy của bài (chọn trong dashboard), xem deriveHubEntry():
//   isCaseStudy → "tin-tuc" (hub phụ = silo nếu là gym/yoga/pilates/pickleball/doanh-nghiep, nhãn "Dự án khách hàng");
//   silo chat-lieu → "chat-lieu-vai", xuong-may → "dat-may-bao-gia", hub-the-thao → "cam-nang",
//   gym/yoga/pilates/pickleball/doanh-nghiep → hub cùng tên; silo khác (the-thao-khac, jumping, none) → không hub.
// File này CHỈ ghi đè các bài cần khác mặc định. Một mục ở đây thay TOÀN BỘ kết quả suy ra cho bài đó.
//
// Khóa = đường dẫn công khai của bài (đúng như lib/slugFixes.js#postPath; đổi slug trong dashboard thì sửa khóa).
//  - hub: hub chính, hoặc null = không gán hub.
//  - secondaryHub: hub phụ (bài dự án → mục "Dự án thực tế" của hub bộ môn). Không ghi = không có.
//  - kind: nhãn trên /tin-tuc ("du-an" mặc định, "su-kien"), xem NEWS_KINDS trong lib/hubs.js.
// Đối chiếu 15/12/2026: kết quả gán 71 bài giống hệt danh sách đã duyệt.

const POST_HUB_MAP = {
  // silo gym nhưng không đưa vào "Dự án thực tế" của hub Gym
  "/bai-viet/feedback-the-one-kickfit-ao-gym-pt-thoang-nhe-univi": { hub: "tin-tuc", kind: "du-an" },
  // silo hub-the-thao (tổng hợp nhiều chuỗi phòng tập) → hub phụ Gym
  "/bai-viet/diem-danh-cac-chuoi-phong-tap-team-doi-nhom-da-lua-chon-dong-phuc-the-thao-univi": { hub: "tin-tuc", secondaryHub: "gym", kind: "du-an" },
  // sự kiện, không phải dự án
  "/bai-viet/univi-dong-hanh-cung-kickfit-sports-tai-lion-championship": { hub: "tin-tuc", kind: "su-kien" },
};

module.exports = { POST_HUB_MAP };
