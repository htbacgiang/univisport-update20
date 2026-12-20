// Ngày hiển thị thống nhất toàn site: dd/mm/yyyy theo giờ Việt Nam (UTC+7), không phụ thuộc múi giờ server.
const FORMATTER = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

/** "08/12/2026" hoặc "" nếu ngày không hợp lệ. */
function formatDateVN(value) {
  if (!value) return "";
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? "" : FORMATTER.format(d);
}

module.exports = { formatDateVN };
