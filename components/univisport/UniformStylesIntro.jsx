// Đoạn giới thiệu dưới H1 của 3 trang mẫu áo gym (/mau-ao-gym-co-polo, /mau-ao-gym-co-co-khoa,
// /mau-ao-gym-co-tron-khong-khoa), đặt trước lưới sản phẩm.
const UniformStylesIntro = ({ paragraphs }) => (
  <div className="container mx-auto mb-8 sm:mb-10 space-y-3 text-sm sm:text-base text-slate-700 leading-relaxed">
    {paragraphs.map((p, i) => (
      <p key={i}>{p}</p>
    ))}
  </div>
);

export default UniformStylesIntro;
