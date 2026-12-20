# 22-quy-tac-seo.md

> Quy tắc on-page. Thay thế 16-seo-rules.md.

## 1. Thông số on-page

| Hạng mục | Quy tắc |
|---|---|
| SEO Title | 50–60 ký tự, có chủ đề chính, ưu tiên CTR, không nhồi từ khóa |
| Meta description | 140–160 ký tự (16-seo-rules cũ ghi 160–250 – quá dài, Google cắt khoảng 155–160 ký tự) |
| H1 | Duy nhất 1 thẻ; phản ánh đúng nội dung; tránh trùng nguyên văn SEO Title |
| Đoạn văn | Tối đa khoảng 150 chữ |
| Mật độ từ khóa | Không đặt chỉ tiêu %; dùng tự nhiên theo ngữ cảnh (bỏ quy tắc 0,8–1,2% cũ) |
| Hình ảnh | Khoảng 1 ảnh / 300–400 chữ, chỉ khi ảnh thêm giá trị |
| Link ngoài | Tối đa 1, trỏ tới nguồn uy tín (cơ quan nhà nước, tiêu chuẩn) |
| Internal link | [CẦN XÁC MINH] 3–6 link (internal-links.md) hay theo độ dài bài (AGENTS.md) |
| Slug | Không dấu, chữ thường, gạch nối, ngắn gọn, bỏ từ thừa |

## 2. Cách đếm chữ

Tiếng Việt đếm theo số tiếng (âm tiết) cách nhau bằng khoảng trắng. Mọi mốc độ dài (SHORT/MEDIUM/LONG/PILLAR) hiểu theo cách đếm này.

## 3. Schema

- Article/BlogPosting cho bài viết, có author trỏ /tac-gia/tran-hien khi bài do chị Hiền đứng tên.
- Organization: tên Đồng Phục Univi, pháp nhân Unicore Holdings, logo, hotline, sameAs (Facebook, YouTube, LinkedIn, TikTok).
- BreadcrumbList.
- FAQPage: có thể dùng để máy hiểu nội dung, nhưng không kỳ vọng hiển thị rich result (Google giới hạn cho trang chính phủ, y tế từ 2023).
- Không dùng aggregateRating/Review từ số sao trong DB cho tới khi xác nhận là đánh giá thật.

## 4. Chống cannibalization

- "đồng phục gym" → chỉ đẩy /dong-phuc-gym.
- "đồng phục fitness center" → /dong-phuc-fitness-center.
- "đồng phục PT" → /dong-phuc-pt.
- "đồng phục pickleball" → /dong-phuc-pickleball.
- "đồng phục yoga", "áo tập yoga", "đồ tập yoga", "quần áo tập yoga", "áo bra/croptop/legging yoga" → /dong-phuc-yoga (URL cũ /dong-phuc-yoga-pilates đã 301, 07/11/2026).
- "đồng phục pilates", "áo tập pilates" → /dong-phuc-pilates.
- "vải super cool là gì" → /bai-viet/vai-super-cool-la-gi.
- "chất liệu vải đồng phục thể thao" → /chat-lieu-vai.
- "bảng màu vải đồng phục" → /bang-mau.
- "đồng phục thể thao" (chung) → /dong-phuc-the-thao.
- "đồng phục doanh nghiệp", "đồng phục polo", "đồng phục sơ mi" → trang tương ứng trên .com. [CẦN XÁC MINH] vai trò dongphucunivi.vn.
- Bài blog chỉ hỗ trợ và phải link ngược về pillar.

## 5. Slug sản phẩm (/san-pham/…)

Quy ước từ 04/12/2026, áp dụng cho sản phẩm MỚI:

| Quy tắc | Ví dụ đúng | Ví dụ sai |
|---|---|---|
| Dạng `{từ-khóa-chính}-{mã-sp}` | `dong-phuc-pilates-apl30`, `ao-polo-pickleball-univi-apl17` | `ao-dong-phuc-moi-2026` (không có mã) |
| Mã trong slug trùng **Mã sản phẩm** | Mã APL29 → `…-apl29` | Mã APL29 → `…-ag29` |
| Từ khóa trong slug khớp **danh mục** | SP Pilates → `dong-phuc-pilates-…` | SP Pilates → `dong-phuc-yoga-…` |
| Không lặp mã | `…-apl01` | `…-aplapl01` |

- KHÔNG đổi slug của sản phẩm đã index chỉ để "đẹp" (vd. 14 SP `ao-polo-pickleball-univi-*` giữ nguyên vì slug đã chứa từ khóa). Chỉ đổi khi slug SAI (sai mã, sai danh mục, gõ nhầm).
- Khi đổi: (1) thêm `slug-cũ: slug-mới` vào `PRODUCT_SLUG_FIXES` trong `lib/slugFixes.js` (tự tạo 301 + sitemap + alias), (2) deploy, (3) đổi slug trong Dashboard → Sản phẩm, (4) sửa link cứng trong code/tài liệu, (5) GSC → Kiểm tra URL → Yêu cầu lập chỉ mục. Giữ redirect vĩnh viễn.
- Đã đổi: `dong-phuc-yoga-act1` → `dong-phuc-pilates-act1`, `dong-phuc-yoga-bdcv` → `dong-phuc-pilates-bdcv`, `ao-dong-phuc-pilates-ag29` → `dong-phuc-pilates-apl29` (04/12/2026).


---

## Tư liệu gốc: SEO rules cũ

> Nguồn: `16-seo-rules.md`. Phần tổng hợp phía trên file có hiệu lực cao hơn. Dòng gắn [CẦN XÁC MINH] không được dùng trong bài khi chưa xác nhận.
>
> Meta 160–250 ký tự và mật độ 0,8–1,2% đã được thay trong phần tổng hợp phía trên.

### SEO RULES

Title:
50-60 ký tự

Meta:
160-250 ký tự

Keyword Density:
0.8-1.2%

Paragraph:
Tối đa 150 chữ

Image:
1 ảnh / 300-400 chữ

Internal Links:
3-6 links

External Links:
Tối đa 1

H1:
1 thẻ duy nhất
