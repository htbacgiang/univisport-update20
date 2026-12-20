// Đọc + kiểm tra 4 trường silo gửi lên từ form dashboard (FormData → chuỗi).
// Dùng chung cho /api/posts (tạo), /api/posts/[postId] (sửa), /api/posts/draft (nháp/xuất bản).
const { isSiloKey, OTHER_SPORT_PILLARS } = require("./siloConfig");

const str = (v) => (typeof v === "string" ? v.trim() : v === undefined || v === null ? undefined : String(v).trim());

/**
 * @param body  object từ formidable/JSON
 * @param opts.requireSilo  true khi tạo/xuất bản bài mới
 * @returns {{ error: string, update: Record<string, any> }}
 *   update chỉ chứa các trường được gửi lên (trường không gửi → không đụng tới).
 */
function parseSiloFields(body, { requireSilo = false } = {}) {
  const update = {};
  const silo = str(body.silo);
  const cluster = str(body.cluster);
  const parentUrl = str(body.parentUrl);
  const isCaseStudyRaw = body.isCaseStudy;

  if (silo) {
    if (!isSiloKey(silo)) return { error: `Chủ đề (silo) không hợp lệ: ${silo}`, update: {} };
    update.silo = silo;
  } else if (requireSilo) {
    return { error: "Vui lòng chọn Chủ đề (silo) cho bài viết.", update: {} };
  }

  if (cluster !== undefined) update.cluster = cluster;

  const siloRole = str(body.siloRole);
  if (siloRole !== undefined) update.siloRole = siloRole;

  if (parentUrl !== undefined) {
    if (parentUrl && !/^\/[^\s?#]*$/.test(parentUrl)) {
      return { error: "Trang cha (parentUrl) phải là đường dẫn nội bộ bắt đầu bằng /, không có ?, #.", update: {} };
    }
    update.parentUrl = parentUrl;
  }

  if (isCaseStudyRaw !== undefined) {
    update.isCaseStudy = isCaseStudyRaw === true || isCaseStudyRaw === "true";
  }

  if (update.silo === "the-thao-khac") {
    const p = update.parentUrl;
    if (!p || !OTHER_SPORT_PILLARS[p]) {
      return {
        error: `Silo "Môn thể thao khác" cần Trang cha là một trong: ${Object.keys(OTHER_SPORT_PILLARS).join(", ")}`,
        update: {},
      };
    }
  }

  return { error: "", update };
}

module.exports = { parseSiloFields };
