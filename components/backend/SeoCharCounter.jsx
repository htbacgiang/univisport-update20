// Bộ đếm ký tự cạnh ô meta description / title trong dashboard (Bước 9.5, 09/12/2026).
// Meta: cảnh báo khi dưới 120 hoặc trên 160 ký tự. Title: cảnh báo khi trên 60 ký tự.
// suffix: phần trang tự nối vào title khi hiển thị (vd " – Feedback Đồng phục Univi"), được tính vào độ dài.

export const META_MIN = 120;
export const META_MAX = 160;
export const TITLE_MAX = 60;

export const charCount = (s) => [...String(s || "").trim()].length;

export function seoLengthWarning(kind, value, suffix = "") {
  const text = String(value || "").trim();
  if (!text) return kind === "meta" ? "Chưa có meta description." : "";
  const n = charCount(text + suffix);
  if (kind === "meta") {
    if (n < META_MIN) return `Meta ngắn hơn ${META_MIN} ký tự.`;
    if (n > META_MAX) return `Meta dài hơn ${META_MAX} ký tự, Google sẽ cắt bớt.`;
    return "";
  }
  return n > TITLE_MAX ? `Title dài hơn ${TITLE_MAX} ký tự, Google có thể cắt bớt.` : "";
}

export default function SeoCharCounter({ kind, value, suffix = "", className = "" }) {
  const text = String(value || "").trim();
  const n = text ? charCount(text + suffix) : 0;
  const warning = seoLengthWarning(kind, value, suffix);
  const range = kind === "meta" ? `${META_MIN}–${META_MAX}` : `tối đa ${TITLE_MAX}`;
  return (
    <div className={`mt-1 flex flex-wrap items-center justify-between gap-x-3 text-xs ${className}`}>
      <span className={warning ? "font-medium text-orange-600" : "text-gray-500"}>{warning || "Độ dài ổn."}</span>
      <span className={warning ? "font-semibold text-orange-600" : "font-medium text-green-600"}>
        {n} ký tự ({range}){suffix && text ? " · đã tính hậu tố tự thêm" : ""}
      </span>
    </div>
  );
}
