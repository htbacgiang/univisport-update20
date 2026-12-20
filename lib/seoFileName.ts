import slugify from "slugify";

/** Chuẩn hóa tên file theo chuẩn SEO: không dấu, chữ thường, nối bằng gạch ngang. */
export const toSeoFileSlug = (raw: string): string =>
  slugify(
    (raw || "").replace(/đ/g, "d").replace(/Đ/g, "D").replace(/[_.\s]+/g, " "),
    { lower: true, locale: "vi", strict: true, trim: true }
  )
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

/** Tách tên file thành phần tên và đuôi (đuôi viết thường, gồm dấu chấm). */
export const splitFileName = (name: string): { base: string; ext: string } => {
  const m = name.match(/^(.*?)(\.[^./\\]+)?$/);
  return { base: m?.[1] || name, ext: (m?.[2] || "").toLowerCase() };
};
