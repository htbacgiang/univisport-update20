// Trang trụ cột /dong-phuc-pilates (B2B commercial pillar) — Phase 2B, 06/12/2026.
// 07/12/2026: khung heading theo modifier (theo yêu cầu, in logo, lễ tân, Reformer/Mat, xưởng Hà Nội).
// Cấu trúc: Hero (H1) + Collection (H2 + 8 sản phẩm từ DB + bảng so sánh)
// được truyền vào CategoryPageTemplate qua HeroComponent / CollectionComponent (khuôn trang Gym, không sửa template).
// Không ghi MOQ, tiến độ (docs/knowledge/27-can-xac-minh.md mục 4–6). Địa chỉ chỉ ghi tới phường
// (Hà Đông, Chương Mỹ — lib/companyInfo.ts), không ghi số nhà.
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import ContactForm from '../../header/ContactForm';
import ProcessSteps from '../ProcessSteps';
import ProductGridSection from '../ProductGridSection';
import { COMPANY_INFO } from '../../../lib/companyInfo';

// H1 duy nhất của trang; pages/dong-phuc-pilates/index.js dùng lại làm Article.headline.
export const PILATES_H1 = 'Đồng phục Pilates theo yêu cầu, in logo cho studio và chuỗi phòng tập';
export const PILATES_PRODUCTS_ANCHOR = 'mau-dong-phuc-pilates';
// Ngày hiện ở dòng tác giả dưới H1 và Article.dateModified. Cập nhật mỗi khi sửa nội dung đáng kể.
export const PILATES_DATE_MODIFIED = '2026-12-07';
const formatViDate = (iso) => iso.split('-').reverse().join('/');

const CASE_STUDY_HOME_PILATES = '/bai-viet/univi-x-home-pilates-giai-phap-dong-phuc-pilates-cao-cap-cho-studio-tai-ha-noi';
const CASE_STUDY_H_PILATES = '/bai-viet/feedback-dong-phuc-cho-chuoi-hpilates';
// Sub-pillar áo tập: "áo tập Pilates" là từ khóa của bài này, trang danh mục chỉ dẫn link sang.
const AO_TAP_PILATES_URL = '/bai-viet/ao-tap-pilates-cach-chon-form-vai-va-mau-phu-hop';
const PL15_URL = '/san-pham/dong-phuc-pilates-pl15';

// Bài đã có ở mục "Dự án" — loại khỏi khối "Bài viết liên quan" để không lặp link (như Gym).
export const PILATES_FEATURED_URLS = [CASE_STUDY_HOME_PILATES, CASE_STUDY_H_PILATES];

// FAQ hiển thị = nguồn duy nhất cho FAQPage JSON-LD (pages/dong-phuc-pilates/index.js).
// Chỉ giữ các câu B2B đã có; câu về áo tập chuyển cho bài áo tập Pilates; câu polo/áo thun và Reformer
// chờ đáp án được xác nhận (27-can-xac-minh mục 18). 07/12/2026: thêm 3 câu in logo, lễ tân, xưởng Hà Nội.
export const pilatesFaqs = [
  [
    'Đồng phục, áo tập Pilates khác đồ tập Yoga thế nào?',
    'Hai loại có thể dùng chung một số kiểu, nhưng Pilates đòi hỏi HLV nhìn rõ trục vai, hông, cột sống và đầu gối, và người mặc còn phải tập trên máy. Vì vậy nên ưu tiên form ổn định, che phủ tốt và ít chi tiết gây vướng.'
  ],
  [
    'Chất liệu nào phù hợp đồng phục Pilates?',
    'Hãy tìm chất liệu mềm, mịn, co giãn và hồi form tốt. UNI SUPERCOOL (89% Polyamide – 11% Elastane, 180 GSM) kết hợp công nghệ UNI DRY là một lựa chọn bạn có thể trao đổi với Univi. Dù vậy, vẫn nên xem mẫu và mặc thử.'
  ],
  [
    'Studio Pilates nên may đồng phục cho những vị trí nào?',
    'Có thể bắt đầu với HLV. Khi muốn hình ảnh đồng bộ hơn, studio bổ sung lễ tân, quản lý, rồi đến học viên hoặc nhóm sự kiện theo mô hình Staff Uniform và Member Uniform.'
  ],
  [
    'Lễ tân studio Pilates nên mặc gì?',
    'Lễ tân và quản lý thường hợp với polo hơn đồ tập ôm sát: lịch sự khi đón khách nhưng vẫn cùng màu, cùng logo với đội HLV. Univi gợi ý mẫu polo PL15 (cổ bẻ, khóa kéo 1/4), may bằng vải UNI COOL PIQUÉ hoặc UNI ELITE.'
  ],
  [
    'Có thiết kế theo nhận diện studio không?',
    'Có. Univi tư vấn theo logo, màu chủ đạo, vị trí logo, form và vai trò người mặc. Mockup nên được duyệt cùng mẫu vải thật và mẫu mặc thử.'
  ],
  [
    'Univi có in logo lên đồng phục Pilates không?',
    'Có. Univi in và thêu logo tại xưởng. Kỹ thuật được chọn theo nền vải và logo: in PET hoặc decal ép nhiệt cho đồ tập mỏng, co giãn; thêu hợp hơn với polo và vải dày. Vị trí logo tránh những chỗ tì lên máy khi nằm, và được duyệt trên mockup cùng mẫu vải thật.'
  ],
  [
    'Có mặc thử, xem mẫu trước khi đặt không?',
    'Có. Quy trình có bước may mẫu và kiểm tra form, đường may, màu, logo trước khi sản xuất toàn bộ. HLV nên vận động thật khi thử, kể cả trên máy.'
  ],
  [
    'Xưởng ở Hà Nội có cho đến xem mẫu không?',
    `Có. Văn phòng Univi ở ${COMPANY_INFO.office.addressLocality} và xưởng ${COMPANY_INFO.factory.area} ở ${COMPANY_INFO.factory.addressLocality}, Hà Nội. Studio hẹn trước qua hotline ${COMPANY_INFO.hotlineFormatted} để đến xem mẫu áo, mẫu vải. Đơn hàng được giao toàn quốc.`
  ],
  [
    'Đặt thêm khi tuyển HLV mới có đúng màu, đúng form không?',
    'Univi lưu thông số rập, màu và logo để hỗ trợ đặt lại đồng bộ. Studio cũng nên tự giữ mẫu chuẩn, mã màu, file logo và bảng size để đối chiếu.'
  ],
  [
    'Số lượng tối thiểu là bao nhiêu?',
    'Tùy mẫu và dòng vải. Univi nhận đặt theo số lượng phù hợp với từng cấu hình; bạn liên hệ để được tư vấn con số cụ thể.'
  ],
];

// Mục lục neo (Hero). Chỉ gồm các mục luôn hiển thị.
const tocItems = [
  [PILATES_PRODUCTS_ANCHOR, 'Mẫu đồng phục'],
  ['dong-phuc-theo-vi-tri', 'Theo vị trí'],
  ['in-theu-logo', 'In, thêu logo'],
  ['reformer-va-mat', 'Reformer và Mat'],
  ['xuong-may-ha-noi', 'Xưởng tại Hà Nội'],
  ['du-an-pilates', 'Dự án'],
  ['bao-gia-va-so-luong', 'Báo giá'],
  ['cau-hoi-thuong-gap', 'Câu hỏi thường gặp'],
  ['nhan-tu-van', 'Nhận tư vấn'],
];

// Số liệu năng lực: lib/companyInfo.ts + docs/knowledge/03-nang-luc-san-xuat.md (mục [FACT]).
const proofItems = [
  [COMPANY_INFO.factory.area, 'xưởng sản xuất chính'],
  [COMPANY_INFO.factory.capacity, 'công suất sản xuất'],
  ['500+', 'doanh nghiệp, phòng tập, CLB đã phục vụ'],
  [`Từ ${COMPANY_INFO.foundingYear}`, 'thiết kế và may đồng phục'],
];

const caseStudies = [
  {
    id: 'home-pilates',
    name: 'Home Pilates',
    title: '5.1. Home Pilates: hệ đồng phục cho đội HLV tại Long Biên, Hà Nội',
    image: {
      src: 'https://live.staticflickr.com/65535/55226098559_a4cbcf0abd_b.jpg',
      alt: 'Hai HLV Home Pilates mặc áo đồng phục thân đen phối tay xám, logo studio ở ngực trái',
      width: 1024,
      height: 512,
      // Ảnh banner 2:1 có chữ FEEDBACK và logo sát hai mép: hiển thị đúng tỷ lệ gốc để không bị cắt (QA M3).
      aspectClass: 'aspect-[2/1]',
    },
    text: 'Studio Pilates tại Long Biên với đội ngũ HLV chủ yếu là nữ. Univi triển khai áo form raglan thân đen phối tay xám xanh, logo thêu ở ngực trái và chữ COACH in sau lưng để học viên nhận ra HLV cả khi nhìn từ phía sau. Hệ sản phẩm gồm áo raglan cổ tròn, áo polo cổ khóa ngắn, quần jogger và legging, cùng tông màu và vị trí logo.',
    caseHref: CASE_STUDY_HOME_PILATES,
    caseLabel: 'đồng phục cho Home Pilates',
    feedbackHref: '/feedback/feedback-dong-phuc-home-pilates',
    feedbackLabel: 'phản hồi của Home Pilates',
  },
  {
    id: 'h-pilates',
    name: "H'Pilates",
    title: "5.2. H'Pilates: một mẫu nền cho chuỗi studio nhiều cơ sở",
    image: {
      src: 'https://live.staticflickr.com/65535/55572425143_70fe367f29_b.jpg',
      alt: "Đội ngũ H'Pilates mặc đồng phục đen tập cùng bóng bên máy Reformer",
      width: 1024,
      height: 768,
      aspectClass: 'aspect-[16/9]',
    },
    text: "Chuỗi studio Pilates của H'Fitness, có cơ sở tại Hà Nội và TP.HCM. Univi dùng một mẫu nền với hai kiểu tay: cộc tay và dài tay, bản dài tay may riêng theo yêu cầu. Thân áo đen, logo hồng ở ngực trái, mặc cùng legging đen. Mẫu nền, kiểu tay, màu áo, màu và vị trí logo được lưu lại để cơ sở nào cũng đặt lại giống nhau.",
    caseHref: CASE_STUDY_H_PILATES,
    caseLabel: "đồng phục chuỗi H'Pilates",
    feedbackHref: '/feedback/h-pilates',
    feedbackLabel: "phản hồi của H'Pilates",
  },
];

const linkClass = 'font-semibold text-[#105d97] hover:underline';

function Section({ id, title, children, className = '' }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`scroll-mt-24 bg-white py-4 md:py-5 ${className}`}>
      <h2 id={`${id}-title`} className="text-xl md:text-2xl font-bold tracking-tight leading-tight text-gray-900 pb-3">
        {title}
      </h2>
      {children}
    </section>
  );
}

function InlineLink({ href, children }) {
  return (
    <Link href={href} className={linkClass}>
      {children}
    </Link>
  );
}

function TextCard({ title, children }) {
  return (
    <div className="border-l-4 border-[#105d97]/20 bg-gray-50/50 p-4 rounded-r-lg">
      <h3 className="mb-1.5 text-base font-semibold text-gray-900">{title}</h3>
      <div className="text-sm leading-6 text-gray-700 md:text-base">{children}</div>
    </div>
  );
}

function PrimaryButton({ onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-xl border border-[#105d97] bg-[#105d97] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0e4f82]"
    >
      {children}
    </button>
  );
}

function SimpleTable({ caption, headers, rows }) {
  return (
    <div className="overflow-x-auto border border-gray-200 rounded-lg shadow-sm">
      <table className="min-w-full divide-y divide-gray-200 text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-gray-50">
          <tr>
            {headers.map((header) => (
              <th key={header} scope="col" className="px-4 py-3 text-left font-semibold text-gray-900">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 bg-white">
          {rows.map((row) => (
            <tr key={row[0]}>
              {row.map((cell, index) =>
                index === 0 ? (
                  <th key={index} scope="row" className="px-4 py-3 text-left align-top font-semibold text-gray-900">
                    {cell}
                  </th>
                ) : (
                  <td key={index} className="px-4 py-3 align-top text-gray-700">
                    {cell}
                  </td>
                )
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ImageBlock({ src, alt, caption, portrait = false }) {
  const [imgSrc, setImgSrc] = useState(src);
  const [isPortrait, setIsPortrait] = useState(portrait);

  return (
    <figure
      className={`overflow-hidden rounded-xl transition-all duration-300 ${portrait || isPortrait ? 'max-w-md md:max-w-lg mx-auto w-full md:w-1/2' : 'w-full'
        }`}
    >
      <Image
        src={imgSrc}
        alt={alt}
        width={portrait || isPortrait ? 600 : 1200}
        height={portrait || isPortrait ? 900 : 675}
        className="h-auto w-full object-cover transition-all duration-300"
        sizes={portrait || isPortrait ? '(max-width: 768px) 100vw, 500px' : '(max-width: 1024px) 100vw, 900px'}
        onError={() => setImgSrc('/pilates/dong-phuc-pilates-08.jpg')}
        onLoad={(e) => {
          if (!portrait && e.currentTarget?.naturalHeight > e.currentTarget?.naturalWidth) {
            setIsPortrait(true);
          }
        }}
      />
      {caption && (
        <figcaption className="px-4 py-3 text-center text-base font-medium italic">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// HERO — HeroComponent của CategoryPageTemplate (render H1 duy nhất)
// ─────────────────────────────────────────────────────────────────────────────

export function PilatesHero() {
  const [open, setOpen] = useState(false);

  return (
    <section aria-labelledby="pilates-h1" className="mb-4 rounded-xl border border-gray-100 bg-white p-4 md:p-6">
      <h1 id="pilates-h1" className="text-2xl md:text-3xl font-semibold leading-tight tracking-tight text-gray-900">
        {PILATES_H1}
      </h1>
      <p className="mt-2 text-sm text-gray-600">
        Tác giả:{' '}
        <Link href={COMPANY_INFO.founder.url.replace(COMPANY_INFO.website, '')} rel="author" className="font-semibold text-[#105d97] hover:underline">
          {COMPANY_INFO.founder.name}
        </Link>
        <span aria-hidden="true"> · </span>
        Cập nhật ngày: <time dateTime={PILATES_DATE_MODIFIED}>{formatViDate(PILATES_DATE_MODIFIED)}</time>
      </p>
      <p className="mt-3 text-base leading-7 text-gray-700">
        Đồng phục Pilates là hệ thống trang phục được thiết kế cho HLV, lễ tân, quản lý và nhân sự của studio Pilates. Trang phục cần đảm bảo độ co giãn, khả năng giữ form, độ che phủ và sự ổn định khi thực hiện các động tác trên thảm Mat hoặc máy Reformer. Ngoài yêu cầu vận động, đồng phục còn thể hiện nhận diện thương hiệu và tính chuyên nghiệp của studio.
      </p>


      {/* autoCloseSeconds={0}: form do người dùng chủ động mở từ CTA, không tự đóng sau 20 giây (QA M1) */}
      <ContactForm
        source="Đồng phục Pilates - Hero - Nhận tư vấn"
        isModal
        isOpen={open}
        onClose={() => setOpen(false)}
        autoCloseSeconds={0}
      />
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// BÀI VIẾT LIÊN QUAN — dạng card, dữ liệu từ lib/siloPosts.js#getPillarSiloPosts
// (cùng dữ liệu và thứ tự với SiloRelatedPosts dùng chung; chỉ đổi giao diện trên trang Pilates)
// ─────────────────────────────────────────────────────────────────────────────

function flattenSiloPosts(data) {
  if (!data) return [];
  const list = [
    ...(data.subPillars || []).map((p) => ({ ...p, label: 'Bài viết trọng tâm', tone: 'primary' })),
    ...(data.clusters || []).flatMap((g) => g.posts.map((p) => ({ ...p, label: g.name, tone: 'neutral' }))),
    ...(data.caseStudies || []).map((p) => ({ ...p, label: 'Khách hàng thực tế', tone: 'success' })),
  ];
  const seen = new Set();
  return list.filter((p) => p.url && !seen.has(p.url) && seen.add(p.url));
}

const LABEL_TONE = {
  primary: 'bg-[#105d97]/10 text-[#105d97]',
  neutral: 'bg-gray-100 text-gray-700',
  success: 'bg-emerald-50 text-emerald-700',
};

function RelatedPostCard({ post }) {
  return (
    <li>
      {/* Stretched link: anchor text chỉ là tiêu đề, lớp ::after của link phủ toàn card để bấm ở đâu cũng mở bài */}
      <article className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-[#105d97]/40 hover:shadow-md focus-within:ring-2 focus-within:ring-[#105d97]">
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-gradient-to-br from-[#105d97]/15 to-cyan-100">
          {post.thumbnail && (
            <Image
              src={post.thumbnail}
              alt=""
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 300px"
            />
          )}
        </div>
        <div className="flex flex-1 flex-col p-4">
          <span className={`self-start rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${LABEL_TONE[post.tone]}`}>
            {post.label}
          </span>
          <h3 className="mt-2 line-clamp-3 text-base font-semibold leading-snug text-gray-900 transition-colors group-hover:text-[#105d97]">
            <Link
              href={post.url}
              className="outline-none after:absolute after:inset-0 after:content-['']"
            >
              {post.title}
            </Link>
          </h3>
          <span aria-hidden="true" className="mt-auto pt-3 text-sm font-semibold text-[#105d97]">
            Đọc bài →
          </span>
        </div>
      </article>
    </li>
  );
}

function PilatesRelatedPosts({ data, posts }) {
  return (
    <div id="bai-viet-cung-chu-de-pilates">
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((p) => (
          <RelatedPostCard key={p.url} post={p} />
        ))}
      </ul>
      {data.viewAllHref && (
        <p className="mt-5">
          <Link href={data.viewAllHref} className={linkClass}>
            {data.total > posts.length ? `Xem tất cả ${data.total} bài viết →` : 'Xem tất cả bài viết chủ đề Pilates →'}
          </Link>
        </p>
      )}
      {/* Cấu trúc blog 15/12/2026: link tới hub cẩm nang (lib/hubs.js#getServiceHubLink) */}
      {data.hubLink && (
        <p className="mt-3">
          <Link href={data.hubLink.url} className={linkClass}>
            {data.hubLink.label} →
          </Link>
        </p>
      )}
    </div>
  );
}

export default function PilatesUniviPage({ siloPosts = null }) {
  // null = đóng; chuỗi = nguồn CTA đang mở form (ghi vào source của ContactForm)
  const [formSource, setFormSource] = useState(null);
  const [openFaq, setOpenFaq] = useState(null);
  const openForm = (source) => setFormSource(`Đồng phục Pilates - ${source}`);
  const relatedPosts = flattenSiloPosts(siloPosts);

  return (
    <div className="text-gray-700 container mx-auto">
      {/* Theo vị trí — gộp phần "Giải pháp" và "Theo mô hình studio" của bản trước */}
      <Section id="dong-phuc-theo-vi-tri" title="1. Đồng phục theo vị trí trong studio">
        <div className="space-y-4 leading-7">
          <p>
            Đồng phục Pilates là bộ trang phục đồng bộ cho HLV, lễ tân, quản lý và đôi khi cả học viên của studio. Nó
            phải làm được hai việc cùng lúc: HLV thị phạm và quan sát được vai, hông, cột sống, đầu gối của học viên; và
            đội ngũ trông nhất quán từ lớp học, quầy lễ tân đến ảnh đăng mạng xã hội. Mỗi vị trí một kiểu trang phục,
            nhưng chung màu và logo; studio nhỏ có thể bắt đầu với HLV rồi bổ sung dần.
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            <TextCard title="1.1. Đồng phục HLV Pilates">
              <p>
                Trang phục cần ôm vừa đủ để thị phạm rõ nhưng không gò bó; áo che tốt ở vai, nách, eo và gấu; quần đứng
                yên khi cúi, xoay, nằm. Nếu studio có Reformer, hãy để HLV tập thử trên máy trước khi chốt mẫu. Xem thêm
                bài{' '}
                <InlineLink href="/bai-viet/dong-phuc-hlv-pilates-giai-phap-thiet-ke-rieng-and-chat-lieu-cao-cap-cho-studio">
                  đồng phục HLV Pilates
                </InlineLink>
                .
              </p>
            </TextCard>
            <TextCard title="1.2. Đồng phục lễ tân và quản lý studio Pilates">
              <p>
                Lễ tân và quản lý đứng quầy, đón khách, tư vấn gói tập, nên cần vẻ lịch sự hơn đồ tập ôm sát nhưng vẫn cùng
                màu, cùng logo với đội HLV. Univi gợi ý mẫu polo{' '}
                <InlineLink href={PL15_URL}>PL15</InlineLink> (cổ bẻ, khóa kéo 1/4, phối màu sườn) may bằng{' '}
                <InlineLink href="/chat-lieu-vai">UNI COOL PIQUÉ</InlineLink> (86% Polyamide – 14% Elastane, bề mặt
                piqué mềm, chỉn chu) hoặc UNI ELITE (93% Polyester – 7% Elastane, nhẹ, thoáng, nhanh khô).
              </p>
            </TextCard>
            <TextCard title="1.3. Set đồng phục cho học viên, workshop">
              <p>
                Áo workshop, retreat, sự kiện hoặc set cho học viên nên giữ chung hệ màu và logo với đồng phục HLV, nhưng
                thiết kế đơn giản hơn để dễ phối theo nhóm. Đây là phần Member Uniform, không cần giống hệt đồ HLV dùng để
                thị phạm.
              </p>
            </TextCard>
            <TextCard title="1.4. Chuỗi nhiều cơ sở">
              <p>
                Bài toán là giữ màu, form, logo và quy cách giống nhau giữa các cơ sở. Chuỗi nên lập bộ tiêu chuẩn gồm mã
                màu thương hiệu, phiên bản logo, mẫu chuẩn, bảng size, vị trí logo và quy cách may; khi tuyển thêm HLV hay
                mở cơ sở mới, chỉ cần đối chiếu bộ tiêu chuẩn này.
              </p>
            </TextCard>
          </div>
          <p>
            Với studio và chuỗi, <InlineLink href="/giai-phap-2s">giải pháp 2S Uniform</InlineLink> gom Staff Uniform
            (HLV, lễ tân, quản lý) và Member Uniform (học viên, áo sự kiện) vào cùng một hệ nhận diện.
          </p>
        </div>
        <div className="mt-6">
          <ImageBlock
            src="/pilates/dong-phuc-pilates-03.jpg"
            alt="HLV Pilates mặc áo polo đồng phục màu tím nhạt hướng dẫn học viên trên máy Cadillac và Reformer"
            caption="Mỗi vai trò một kiểu trang phục, nhưng chung một hệ nhận diện."
          />
        </div>
      </Section>

      {/* In, thêu logo — gộp từ phần "Thiết kế theo nhận diện thương hiệu" */}
      <Section id="in-theu-logo" title="2. In, thêu logo lên đồng phục Pilates">
        <div className="space-y-3 leading-7">
          <p>
            HLV, lễ tân và quản lý là những người học viên gặp mỗi buổi, nên logo trên đồng phục là điểm chạm thương hiệu
            lặp lại hằng ngày: trong lớp học, ở quầy đón khách, trên ảnh và video của studio. Trên đồ ôm sát, logo cần
            được tính kỹ hơn áo thun thường ở ba điểm:
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong className="text-gray-900">Vị trí:</strong> ngực trái, bắp tay, phía sau vai hoặc hông legging là những
              chỗ dễ nhìn khi thị phạm. Vải co giãn làm logo giãn theo cơ thể, nên kích thước phải thử trên mẫu mặc thật.
            </li>
            <li>
              <strong className="text-gray-900">Không cấn khi nằm trên máy:</strong> ở lớp Reformer, lưng và hông tì lên
              mặt máy, nên tránh đặt hình in dày hay hình thêu ở giữa lưng, dọc cột sống và cạp quần.
            </li>
            <li>
              <strong className="text-gray-900">In/ép hay thêu theo từng nền vải:</strong> đồ tập mỏng, co giãn thường hợp
              in PET hoặc decal ép nhiệt vì lớp in mềm, giãn cùng vải; thêu hợp hơn với polo và vải dày, như logo thêu ở
              ngực trái trong dự án Home Pilates.
            </li>
          </ul>
          <p>
            Logo được duyệt trên mockup cùng mẫu vải thật và mẫu mặc thử, không chỉ trên màn hình. Trước đó, Univi hỏi
            studio vài câu để chọn phương án:
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Studio theo phong cách nào: cao cấp, tối giản, hiện đại hay năng động?</li>
            <li>Màu nhận diện chủ đạo là gì, đã có file logo gốc chưa?</li>
            <li>Đội ngũ gồm những vị trí nào: HLV, lễ tân, quản lý, học viên?</li>
            <li>HLV đứng lớp và thị phạm bao nhiêu giờ mỗi ngày, studio có lớp Reformer không?</li>
            <li>Có kế hoạch tuyển thêm HLV hoặc mở thêm cơ sở không?</li>
          </ul>
          <p>
            Về màu, studio có thể bắt đầu từ một trong ba hướng: trung tính (đen, ghi, be), pastel cho không gian theo
            phong cách wellness, hoặc tông trầm (navy, xanh than, rêu). Nhập mã HEX thương hiệu vào{' '}
            <InlineLink href="/bang-mau">bảng màu vải Univi</InlineLink> để tìm màu vải gần nhất, nhưng vẫn cần xem màu
            trên mẫu vải thật trước khi chốt. Chi tiết về cách{' '}
            <InlineLink href="/bai-viet/ao-tap-pilates-theo-nhan-dien-thuong-hieu-cho-studio">
              thiết kế đồng phục theo nhận diện studio
            </InlineLink>{' '}
            có trong bài riêng.
          </p>
        </div>
        {/* QA M2: bỏ BangMauHero (thẻ vải link "#slug" không có đích trên trang này) — thay bằng link thật tới /bang-mau */}
        <Link
          href="/bang-mau"
          className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-[#105d97]/20 bg-blue-50/60 p-4 transition hover:border-[#105d97]"
        >
          <span className="text-sm leading-6 text-gray-800 md:text-base">
            Tra màu vải theo mã HEX thương hiệu trong <strong className="text-[#105d97]">bảng màu vải Univi</strong>
          </span>
          <span aria-hidden="true" className="shrink-0 text-lg font-bold text-[#105d97]">→</span>
        </Link>
      </Section>

      {/* Reformer và Mat — đổi tên từ "Tư vấn chất liệu và form…"; bảng Pilates – Yoga – Gym lấy từ bản production */}
      <Section id="reformer-va-mat" title="3. Đồng phục Pilates cho lớp Reformer và Mat">
        <div className="space-y-4 leading-7">
          <p>
            Ở lớp Mat, áo không được tốc lên khi cuộn người, nằm ngửa hay chống tay. Ở lớp Reformer, người mặc nằm, trượt,
            đẩy trên máy, nên áo cần gọn, không có dây thừa hay chi tiết cứng ở lưng và vai; đường may không nằm ở chỗ dễ
            cấn. Một bộ đồng phục Pilates thường gồm áo tập (croptop, crop tee, áo ôm tay ngắn hoặc dài tay), legging cạp
            cao, polo cho lễ tân và quản lý, và áo khoác mặc trước, sau giờ tập.
          </p>
          <p className="font-semibold text-gray-900">So với Yoga và Gym, yêu cầu của Pilates khác ở mấy điểm sau:</p>
          <SimpleTable
            caption="So sánh yêu cầu trang phục Pilates, Yoga và Gym"
            headers={['Góc nhìn', 'Pilates', 'Yoga', 'Gym']}
            rows={[
              ['HLV cần quan sát gì', 'Vai, hông, cột sống, đầu gối và trục chuyển động', 'Tư thế, độ mở, hơi thở và sự cân bằng', 'Biên độ, kỹ thuật và lực trong bài tập'],
              ['Trang phục cần làm được gì', 'Ôm vừa đủ, không xô lệch khi cúi, xoay, nằm hoặc tập máy', 'Co giãn tốt, mềm, thoải mái trong nhiều tư thế', 'Thoát ẩm, vận động đa hướng, hợp với cường độ'],
              ['Điểm cần kiểm tra', 'Độ che phủ, hồi form, đường may và chi tiết dễ cấn', 'Cảm giác chạm da, độ mềm và độ linh hoạt', 'Độ bền, thoát ẩm và khả năng chịu vận động'],
            ]}
          />
          <p className="font-semibold text-gray-900">Tiêu chí chọn chất liệu và form:</p>
          <SimpleTable
            caption="Tiêu chí chọn chất liệu và form đồng phục Pilates"
            headers={['Tiêu chí', 'Cần kiểm tra gì', 'Gợi ý từ Univi']}
            rows={[
              ['Chất liệu', 'Cảm giác trên da, độ thoáng, bề mặt và độ che phủ', 'UNI SUPERCOOL 89% Polyamide – 11% Elastane, 180 GSM'],
              ['Co giãn và hồi form', 'Kéo thử rồi xem vải có trở về form; cổ, gấu, cạp quần có bai sau thời gian dùng không', 'Đánh giá cả độ giãn lẫn độ hồi'],
              ['Thoát ẩm', 'Mồ hôi có được dẫn ra ngoài, áo có giữ cảm giác ẩm dính không', 'Công nghệ UNI DRY'],
              ['Form dáng', 'Vai, hông, eo, gấu áo, cạp quần và đường may khi vận động thật', 'Ôm vừa đủ, kiểm tra bằng vận động thật'],
            ]}
          />
          <p>
            Tốc độ khô thực tế còn tùy cường độ tập, phòng tập và cách phơi, nên Univi không đưa ra một mốc thời gian khô cố
            định. Xem{' '}
            <InlineLink href={AO_TAP_PILATES_URL}>cách chọn áo tập Pilates</InlineLink>{' '}
            theo form, vải và màu, hoặc tìm hiểu <InlineLink href="/bai-viet/vai-super-cool-la-gi">vải UNI SUPERCOOL</InlineLink>,{' '}
            <InlineLink href="/cong-nghe-uni-dry">công nghệ UNI DRY</InlineLink> và{' '}
            <InlineLink href="/chat-lieu-vai">chất liệu vải thể thao Univi</InlineLink>.
          </p>
        </div>
        <div className="mt-6">
          <ImageBlock
            src="/pilates/dong-phuc-pilates-08.jpg"
            alt="Đội HLV mặc áo tập Pilates tay ngắn cổ khóa kéo màu hồng và legging đen cạnh máy Pilates"
            caption="Đồng phục Pilates phải theo kịp cả lớp Mat lẫn lớp máy."
          />
        </div>
      </Section>

      {/* Xưởng tại Hà Nội — đổi tên từ "Năng lực sản xuất và quy trình đặt may" (từ khóa local) */}
      <Section id="xuong-may-ha-noi" title="4. Xưởng may đồng phục Pilates tại Hà Nội">
        <div className="space-y-3 leading-7">
          <p>
            Văn phòng giao dịch của Univi ở {COMPANY_INFO.office.addressLocality}, xưởng sản xuất{' '}
            {COMPANY_INFO.factory.area} ở {COMPANY_INFO.factory.addressLocality}, Hà Nội, công suất{' '}
            {COMPANY_INFO.factory.capacity}. Xưởng có đủ các bộ phận cắt, may, in/ép, thêu, hoàn thiện và kiểm tra chất
            lượng. Studio ở Hà Nội có thể hẹn qua hotline để đến xem mẫu áo, mẫu vải trực tiếp; đơn hàng được giao toàn
            quốc.
          </p>
          <p>
            Một số đường may co giãn được thực hiện bằng máy 4 kim 6 chỉ; kỹ thuật cụ thể cho từng mã hàng sẽ được xác nhận
            khi chọn mẫu. Xem thêm{' '}
            <InlineLink href="/xuong-may-dong-phuc-univi">xưởng may đồng phục Univi</InlineLink> và{' '}
            <InlineLink href="/ho-so-nang-luc">hồ sơ năng lực</InlineLink>.
          </p>
          <ul className="grid gap-3 md:grid-cols-2">
            <li className="rounded-lg border border-gray-100 bg-gray-50/60 p-4">
              <strong className="block text-gray-900">Tư vấn theo vai trò</strong>
              Tách nhóm HLV, lễ tân, quản lý, học viên và sự kiện để chọn đúng kiểu dáng, tránh đặt dư.
            </li>
            <li className="rounded-lg border border-gray-100 bg-gray-50/60 p-4">
              <strong className="block text-gray-900">Thiết kế theo nhận diện</strong>
              Đưa logo, màu chủ đạo và vị trí logo vào phương án; mockup được duyệt cùng mẫu vải thật.
            </li>
            <li className="rounded-lg border border-gray-100 bg-gray-50/60 p-4">
              <strong className="block text-gray-900">May mẫu và mặc thử</strong>
              HLV vận động thật trong mẫu, kể cả trên Reformer nếu studio có, rồi mới chốt mẫu chuẩn.
            </li>
            <li className="rounded-lg border border-gray-100 bg-gray-50/60 p-4">
              <strong className="block text-gray-900">Lưu thông số để đặt lại</strong>
              Rập, màu, logo và bảng size được lưu cho lần tuyển thêm HLV hoặc mở cơ sở mới.
            </li>
          </ul>
          <p className="font-semibold text-gray-900">
            Quy trình đặt may 8 bước, trong đó mặc thử và vận động thật là bước không nên bỏ qua:
          </p>
        </div>

        <div className="my-6">
          <ProcessSteps variant="vertical" />
        </div>

        <div className="rounded-xl border border-gray-100 bg-gray-50 p-4 md:p-5">
          <p className="font-semibold text-gray-900">Trao đổi với đội ngũ tư vấn</p>
          <p className="mt-1 text-sm leading-6 text-gray-700">
            Gọi{' '}
            <a href={COMPANY_INFO.hotlineTel} className={linkClass}>
              {COMPANY_INFO.hotlineFormatted}
            </a>{' '}
            hoặc{' '}
            <a href={COMPANY_INFO.salesPhoneTel} className={linkClass}>
              {COMPANY_INFO.salesPhoneFormatted}
            </a>
            , nhắn{' '}
            <a href={COMPANY_INFO.social.zalo} target="_blank" rel="noopener noreferrer" className={linkClass}>
              Zalo
            </a>
            , hoặc để lại thông tin để Univi gọi lại.
          </p>
          <div className="mt-3">
            <PrimaryButton onClick={() => openForm('Năng lực - Trao đổi tư vấn')}>Để lại thông tin tư vấn</PrimaryButton>
          </div>
        </div>

        <div className="mt-6 w-full overflow-hidden rounded-lg border border-gray-200">
          <iframe
            className="aspect-video w-full"
            src="https://www.youtube.com/embed/0AABoh2a-Sk"
            title="Năng lực sản xuất đồng phục thể thao Univi"
            loading="lazy"
            allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        </div>
      </Section>

      {/* Dự án */}
      <Section id="du-an-pilates" title="5. Dự án đồng phục Pilates đã triển khai">
        <p className="mb-4 leading-7">
          Hai dự án dưới đây cho thấy cách Univi làm đồng phục cho một studio độc lập và một chuỗi studio nhiều cơ sở.
        </p>
        <div className="grid gap-5 md:grid-cols-2">
          {caseStudies.map((cs) => (
            <article key={cs.id} className="flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white">
              <Image
                src={cs.image.src}
                alt={cs.image.alt}
                width={cs.image.width}
                height={cs.image.height}
                className={`${cs.image.aspectClass} w-full object-cover`}
                sizes="(max-width: 768px) 100vw, 450px"
              />
              <div className="flex flex-1 flex-col p-4">
                <h3 className="text-base font-semibold text-gray-900 md:text-lg">{cs.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-6 text-gray-700">{cs.text}</p>
                <p className="mt-3 text-sm">
                  Đọc case study <InlineLink href={cs.caseHref}>{cs.caseLabel}</InlineLink> · Xem{' '}
                  <InlineLink href={cs.feedbackHref}>{cs.feedbackLabel}</InlineLink>
                </p>
              </div>
            </article>
          ))}
        </div>
      </Section>

      {/* Báo giá, số lượng */}
      <Section id="bao-gia-va-so-luong" title="6. Báo giá đồng phục Pilates">
        <div className="space-y-3 leading-7">
          <p>
            Giá đồng phục Pilates phụ thuộc vào món sản phẩm, chất liệu, số lượng, kiểu dáng, mức độ tùy biến, kỹ thuật in
            hoặc thêu logo, yêu cầu thiết kế theo nhận diện và bảng size. Vì vậy, studio nên gửi brief đủ thông tin thay vì
            hỏi giá cho một &quot;bộ đồ&quot; chung chung.
          </p>
          <p>
            Số lượng tối thiểu và thời gian sản xuất phụ thuộc vào mẫu, dòng vải, việc chọn mẫu có sẵn hay thiết kế riêng,
            và thời điểm đặt. Univi tư vấn theo từng cấu hình và báo lịch cụ thể khi chốt đơn.
          </p>
          <p className="font-semibold text-gray-900">Khi so sánh các báo giá, hãy nhìn vào chi phí sử dụng:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Sản phẩm có giữ được form và màu sau nhiều lần giặt không?</li>
            <li>Có hợp với hình ảnh studio không?</li>
            <li>Có dễ đặt thêm đúng màu, đúng form không?</li>
            <li>Quy trình kiểm mẫu có rõ ràng không?</li>
          </ul>
          <p>
            Tham khảo{' '}
            <InlineLink href="/bai-viet/bao-gia-dong-phuc-pilates-10-2026-cho-studio">bảng giá đồng phục Pilates</InlineLink>{' '}
            theo vị trí HLV, lễ tân, quản lý.
          </p>
          <div>
            <PrimaryButton onClick={() => openForm('Báo giá - Nhận báo giá')}>Nhận báo giá đơn hàng</PrimaryButton>
          </div>
        </div>
      </Section>

      {/* FAQ — đáp án luôn có trong HTML SSR (khớp FAQPage JSON-LD); chỉ ẩn khi đóng */}
      <Section id="cau-hoi-thuong-gap" title="7. Câu hỏi thường gặp">
        <div className="space-y-2">
          {pilatesFaqs.map(([q, a], idx) => {
            const isOpen = openFaq === idx;
            const answerId = `cau-hoi-thuong-gap-${idx + 1}`;
            return (
              <div key={q} className="border border-gray-200 rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  aria-controls={answerId}
                  className="w-full text-left p-4 font-bold text-gray-900 bg-gray-50/70 hover:bg-gray-100/80 flex items-center justify-between text-base"
                >
                  <span>{q}</span>
                  <span className="text-lg font-bold text-[#105d97] ml-2" aria-hidden="true">{isOpen ? '−' : '+'}</span>
                </button>
                <div
                  id={answerId}
                  hidden={!isOpen}
                  className="p-4 bg-white text-sm text-gray-700 leading-6 border-t border-gray-100"
                >
                  {a}
                </div>
              </div>
            );
          })}
        </div>
      </Section>

      {/* Bài viết liên quan theo silo (rendersSiloPosts = true: template không render lần 2) */}
      {relatedPosts.length > 0 && (
        <Section id="bai-viet-lien-quan" title="Bài viết liên quan">
          <PilatesRelatedPosts data={siloPosts} posts={relatedPosts} />
        </Section>
      )}

      {/* CTA cuối */}
      <Section id="nhan-tu-van" title="Nhận tư vấn và báo giá đồng phục Pilates">
        <div className="rounded-2xl bg-[#105d97] p-5 text-white shadow-lg md:p-6">
          <p className="mb-3 text-sm leading-6 text-blue-50 md:text-base">
            Gửi trước những thông tin sau để Univi tư vấn sát hơn:
          </p>
          <ul className="mb-5 list-disc space-y-1.5 pl-5 text-sm text-blue-50">
            <li>Logo gốc và mã màu thương hiệu.</li>
            <li>Số HLV, lễ tân, quản lý và học viên cần làm đồng phục.</li>
            <li>Studio có lớp Mat, lớp máy hay cả hai.</li>
            <li>Số cơ sở hiện tại và kế hoạch đặt thêm.</li>
            <li>Mẫu tham khảo, hoặc yêu cầu về form, độ che phủ và vị trí logo.</li>
          </ul>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => openForm('Cuối trang - Yêu cầu tư vấn và báo giá')}
              className="rounded-xl bg-white px-6 py-3 text-sm font-bold text-[#105d97] shadow-md transition-colors hover:bg-blue-50"
            >
              Yêu cầu tư vấn và báo giá
            </button>
            <a href={COMPANY_INFO.hotlineTel} className="text-sm font-semibold text-white underline-offset-2 hover:underline">
              Hotline {COMPANY_INFO.hotlineFormatted}
            </a>
          </div>
        </div>
      </Section>

      <ContactForm
        source={formSource || 'Đồng phục Pilates - Nhận tư vấn'}
        isModal
        isOpen={formSource !== null}
        onClose={() => setFormSource(null)}
        autoCloseSeconds={0}
      />
    </div>
  );
}

// Khối "Bài viết liên quan" được render trong bài (CategoryPageTemplate không render lần 2).
PilatesUniviPage.rendersSiloPosts = true;
