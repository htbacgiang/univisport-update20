import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import ContactForm from '../../header/ContactForm';
import { COMPANY_INFO } from '../../../lib/companyInfo';


const BRAND = '#105d97';
const linkClass = 'font-semibold text-[#105d97] hover:underline';
const FLICKR = 'https://live.staticflickr.com/65535';

export const FOUNDER_DATE_PUBLISHED = '2026-05-09';
export const FOUNDER_DATE_MODIFIED = '2026-12-09';
const formatViDate = (iso) => iso.split('-').reverse().join('/');

export const FOUNDER_IMAGES = {
  hero: { src: `${FLICKR}/55257891521_0dc693f1af_b.jpg`, width: 1023, height: 576, alt: 'Founder Trần Hiền, đồng sáng lập Univi Sport' },
  // Ảnh dọc 2:3 cho khung hero (ảnh `hero` ngang 16:9 ở trên vẫn dùng làm og:image).
  portrait: {
    src: 'https://media.dongphucunivi.com/avatar/tran-hien.jpg',
    width: 4764,
    height: 7146,
    alt: 'Chân dung Trần Hiền, dược sĩ và đồng sáng lập Univi Sport',
  },
  avatar: { src: `${FLICKR}/55264053742_7a4bf93a20_b.jpg`, width: 960, height: 958, alt: 'Chân dung Trần Hiền, Co-Founder Univi Sport' },
  pharmacist: { src: `${FLICKR}/55258289040_cebee0fbe5_b.jpg`, width: 1024, height: 1024, alt: 'Dược sĩ Trần Hiền năm 2016' },
  yoga: { src: `${FLICKR}/55258027103_8bd3a75162_b.jpg`, width: 729, height: 1024, alt: 'Trần Hiền, đồng sáng lập Univi Sport, tại phòng tập Yoga' },
  office: { src: `${FLICKR}/55258289010_c075b06bc2_b.jpg`, width: 1024, height: 683, alt: 'Founder Trần Hiền tại văn phòng Univi' },
  uniform: {
    src: `${FLICKR}/55255742010_fbec0f932f_b.jpg`,
    width: 1024,
    height: 683,
    alt: 'Đồng phục thể thao Univi Sport chuyên dụng cho chuỗi phòng tập Gym và Yoga tại Hà Nội',
  },
};

// Thông tin video dùng cả cho thẻ <video> và VideoObject schema (pages/dong-sang-lap-univi-sport-tran-hien).
export const FOUNDER_VIDEO = {
  src: 'https://media.dongphucunivi.com/video/gioi-thieu-tran-hien.mp4',
  title: 'Video giới thiệu Trần Hiền, đồng sáng lập Univi Sport',
  description:
    'Video giới thiệu Trần Hiền, dược sĩ và đồng sáng lập Univi Sport, thương hiệu đồng phục thể thao chuyên dụng cho phòng tập.',
  uploadDate: '2026-12-10T00:00:00+07:00',
  duration: 'PT2M30S', // 150 giây, đọc từ file mp4
  width: 720,
  height: 1280,
};

const SOCIAL_LINKS = [
  ['Fanpage', 'https://www.facebook.com/hienunivi', 'facebook.com/hienunivi'],
  ['Instagram', 'https://www.instagram.com/dstranhien/', 'instagram.com/dstranhien'],
  ['Email', 'mailto:tranhiensunnytran@gmail.com', 'tranhiensunnytran@gmail.com'],
];

// ─────────────────────────────────────────────────────────────────────────────
// UI helpers (giống trang Jumping / Gym)
// ─────────────────────────────────────────────────────────────────────────────

function Section({ id, title, children, className = '' }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`scroll-mt-24 py-2 md:py-3 ${className}`}>
      <h2 id={`${id}-title`} className="mb-1 text-xl md:text-2xl font-semibold tracking-tight text-gray-900">
        {title}
      </h2>
      {children}
    </section>
  );
}

function TextCard({ title, children }) {
  return (
    <div className="border-l-4 border-[#105d97]/25 py-1 pl-4">
      <h3 className="mb-1 text-base font-semibold text-gray-900">{title}</h3>
      <div className="text-sm leading-6 text-gray-700 md:text-base">{children}</div>
    </div>
  );
}

function Figure({ image, caption, sizes = '(max-width: 1536px) 100vw, 1536px', priority = false }) {
  return (
    <figure className="overflow-hidden rounded-lg">
      <Image
        src={image.src}
        alt={image.alt}
        width={image.width}
        height={image.height}
        sizes={sizes}
        priority={priority}
        className="h-auto w-full object-cover"
      />
      {caption && <figcaption className="px-4 py-3 text-center text-base font-medium text-gray-800">{caption}</figcaption>}
    </figure>
  );
}

// Ảnh đi kèm đoạn văn dài: thẻ có viền + bóng, mobile giới hạn bề rộng, desktop dính theo khi cuộn qua phần chữ.
function SideFigure({ image, caption, className = '' }) {
  return (
    <figure className={`mx-auto w-full max-w-sm md:sticky md:top-24 md:max-w-none ${className}`}>
      <div className="overflow-hidden rounded-xl bg-gray-100 shadow-lg ring-1 ring-black/5">
        <Image
          src={image.src}
          alt={image.alt}
          width={image.width}
          height={image.height}
          sizes="(max-width: 768px) 384px, (max-width: 1024px) 280px, 340px"
          className="h-auto w-full object-cover"
        />
      </div>
      {caption && <figcaption className="mt-2 text-center text-sm italic text-gray-600">{caption}</figcaption>}
    </figure>
  );
}

function Quote({ children }) {
  return (
    <blockquote className="my-3 rounded-r-lg border-l-4 border-[#105d97] bg-[#105d97]/[0.04] px-4 py-3 text-base italic leading-7 text-gray-800">
      {children}
    </blockquote>
  );
}

function PrimaryButton({ onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#105d97] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0e4f82] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#105d97]"
    >
      {children}
    </button>
  );
}

function SecondaryLink({ href, children }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-gray-800 transition hover:border-[#105d97] hover:text-[#105d97]"
    >
      {children}
    </Link>
  );
}

function BulletList({ items }) {
  return (
    <ul className="list-disc space-y-1 pl-5 leading-7">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// HERO (H1 duy nhất)
// ─────────────────────────────────────────────────────────────────────────────

export function FounderHero() {
  const [open, setOpen] = useState(false);

  return (
    <section aria-labelledby="founder-h1" className="mb-6 overflow-hidden rounded-xl border border-gray-100 bg-white">
      <div className="grid gap-8 p-4 md:p-6 lg:grid-cols-[1fr_360px] lg:items-center lg:gap-10">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-[#105d97]">Câu chuyện người sáng lập</p>
          <h1 id="founder-h1" className="mt-1 text-2xl md:text-3xl font-semibold leading-tight tracking-tight text-gray-900">
            Trần Hiền - Đồng sáng lập thương hiệu Univi Sport
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            Tác giả:{' '}
            <Link href="/tac-gia/tran-hien" rel="author" className="font-semibold text-[#105d97] hover:underline">
              Trần Hiền
            </Link>
            <span aria-hidden="true"> · </span>
            Cập nhật: <time dateTime={FOUNDER_DATE_MODIFIED}>{formatViDate(FOUNDER_DATE_MODIFIED)}</time>
          </p>
          <div className="mt-2 space-y-1 text-base leading-7 text-gray-700">
            <p>
              Có những người bắt đầu kinh doanh vì tiền. Có những người bắt đầu vì đam mê. Còn Hiền bắt đầu vì chính cơ
              thể của mình đã nói không thể chịu đựng thêm được nữa.
            </p>
            <p>
              Đó là câu chuyện của{' '}
              <Link href="/tac-gia/tran-hien" className={linkClass}>
                Trần Hiền
              </Link>
              , dược sĩ và là Đồng sáng lập <strong>Univi Sport</strong>, thương hiệu thời trang thể thao thuần Việt đang
              cung cấp đồng phục chuyên dụng cho hàng chục chuỗi phòng tập lớn tại Việt Nam.
            </p>
          </div>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {SOCIAL_LINKS.map(([label, href, text]) => (
              <li key={label}>
                <span className="text-gray-500">{label}: </span>
                <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer nofollow" className={linkClass}>
                  {text}
                </a>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-3">
            <PrimaryButton onClick={() => setOpen(true)}>Nhận tư vấn đồng phục</PrimaryButton>
            <SecondaryLink href="#hanh-trinh">Đọc câu chuyện</SecondaryLink>
          </div>
        </div>
        <figure className="relative mx-auto w-full max-w-[340px] lg:max-w-none">
          {/* Khối màu thương hiệu lệch sau ảnh */}
          <div
            aria-hidden="true"
            className="absolute inset-0 translate-x-3 translate-y-3 rounded-2xl bg-gradient-to-br from-[#105d97] to-[#0b3f66] opacity-90"
          />
          <div className="relative aspect-square overflow-hidden rounded-2xl bg-gray-100 shadow-xl ring-1 ring-black/5">
            <Image
              src={FOUNDER_IMAGES.portrait.src}
              alt={FOUNDER_IMAGES.portrait.alt}
              fill
              sizes="(max-width: 1024px) 340px, 360px"
              priority
              className="object-cover object-[50%_15%]"
            />

          </div>
        </figure>
      </div>
      <ContactForm source="Founder Trần Hiền - Hero - Nhận tư vấn" isModal isOpen={open} onClose={() => setOpen(false)} />
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Dữ liệu nội dung
// ─────────────────────────────────────────────────────────────────────────────

const tocItems = [
  ['hanh-trinh', 'Từ phòng bệnh viện đến phòng tập'],
  ['thay-doi', 'Khi em bé được 6 tháng, Hiền bắt đầu thay đổi'],
  ['tran-tro', 'Nỗi trăn trở của người vừa yêu thể thao, vừa hiểu chất liệu'],
  ['tu-duy-duoc-si', 'Tư duy dược sĩ khi chọn vải'],
  ['univi-sport', 'Univi Sport: không chỉ là đồng phục, là lớp da thứ hai'],
  ['xuong-2000m2', 'Từ ý tưởng đến xưởng 2.000 m²'],
  ['ket-qua', 'Kết quả và điều Hiền muốn tiếp tục xây dựng'],
  ['dong-hanh', 'Đồng hành cùng Univi Sport'],
  ['faq', 'Câu hỏi thường gặp'],
];

const quickFacts = [
  ['Vai trò', 'Đồng sáng lập (Co-Founder) Univi Sport – Đồng Phục Univi'],
  ['Học vấn', 'Đại học Dược Hà Nội'],
  ['Trước Univi', 'Trình dược viên cho các hãng dược phẩm Mỹ và Thụy Sĩ, làm việc tại các bệnh viện tuyến trung ương'],
  ['Bộ môn gắn bó', 'Yoga, chạy bộ'],
  ['Triết lý thương hiệu', '“Gốc vững – Diện sang”'],
  ['Đơn vị chủ quản', `${COMPANY_INFO.legalName} · MST ${COMPANY_INFO.taxCode}`],
];

const stats = [
  ['2.000 m²+', 'xưởng sản xuất tại Chương Mỹ, Hà Nội'],
  ['~100', 'công nhân may chuyên nghiệp'],
  ['~100.000', 'sản phẩm mỗi tháng'],
];

export const founderFaqs = [
  [
    'Trần Hiền là ai?',
    'Trần Hiền là dược sĩ, tốt nghiệp Đại học Dược Hà Nội năm 2016, và là đồng sáng lập (Co-Founder) Univi Sport – Đồng Phục Univi, đơn vị sản xuất đồng phục thể thao chuyên dụng cho các chuỗi phòng tập và doanh nghiệp tại Việt Nam.',
  ],
  [
    'Nền tảng dược sĩ giúp gì cho việc làm đồng phục thể thao?',
    'Trần Hiền chọn vải theo cách đánh giá một sản phẩm dược: xem thành phần sợi (Polyester, Polyamide, Elastane), cấu tạo, công dụng rồi mới đến trải nghiệm người mặc; kiểm tra độ co giãn, hồi form, độ bí, giữ mùi và form áo sau nhiều lần giặt thay vì chỉ nhìn và sờ.',
  ],
  [
    'Xưởng sản xuất của Univi ở đâu, công suất bao nhiêu?',
    'Xưởng Univi rộng hơn 2.000 m² tại phường Chương Mỹ, Hà Nội, với gần 100 công nhân và công suất khoảng 100.000 sản phẩm mỗi tháng. Văn phòng giao dịch ở Nhà D14, ngõ 180 đường Thanh Bình, phường Hà Đông, Hà Nội.',
  ],
  [
    'Thương hiệu Đồng Phục Univi được định vị như thế nào trên thị trường?',
    'Đồng Phục Univi là đơn vị TIÊN PHONG cung cấp giải pháp đồng phục thể thao chuyên nghiệp cho các chuỗi phòng tập và đội nhóm tập Gym, Fitness, Pickleball, Yoga, Running tại Việt Nam. Chúng tôi sản xuất trực tiếp tại xưởng với mô hình B2B toàn quốc, không qua trung gian.',
  ],
  [
    'Univi áp dụng công nghệ thoát ẩm nào cho các dòng sản phẩm đồng phục thể thao?',
    'Univi ứng dụng công nghệ UNI DRY độc quyền với cơ chế thoát ẩm một chiều, giúp dẫn mồ hôi từ bề mặt da ra lớp vải ngoài để bay hơi nhanh chóng. Điều này đảm bảo người mặc luôn khô thoáng, thoải mái khi vận động cường độ cao và hoàn toàn an toàn, lành tính cho da.',
  ],
  [
    'Chính sách đặt hàng tối thiểu và quyền lợi khi làm việc với Univi như thế nào?',
    'Univi nhận đơn hàng từ 10 sản phẩm trở lên với các mẫu và vải có sẵn, hỗ trợ miễn phí thiết kế concept và mockup 3D theo nhận diện thương hiệu. Chúng tôi cam kết lưu trữ thông số rập và màu vải để đồng bộ cho các chuỗi phòng tập khi mở rộng chi nhánh.',
  ],
];

// ─────────────────────────────────────────────────────────────────────────────
// NỘI DUNG
// ─────────────────────────────────────────────────────────────────────────────

export default function TranHienFounderPage() {
  const [open, setOpen] = useState(false);

  return (
    <div className="text-gray-700">
      <aside
        aria-labelledby="ho-so-nhanh-title"
        className="mb-6 rounded-xl border border-[#105d97]/20 bg-[#105d97]/[0.04] p-4 md:p-5"
      >
        <div className="flex items-center gap-4">
          <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border-2 border-white shadow md:h-20 md:w-20">
            <Image src={FOUNDER_IMAGES.avatar.src} alt={FOUNDER_IMAGES.avatar.alt} fill sizes="80px" className="object-cover" />
          </div>
          <div>
            <h2 id="ho-so-nhanh-title" className="text-base font-semibold text-gray-900 md:text-lg">
              Hồ sơ nhanh: Trần Hiền
            </h2>
            <p className="text-sm text-gray-600">Dược sĩ · Co-Founder Univi Sport</p>
          </div>
        </div>
        <p className="mt-3 text-base leading-7 text-gray-800">
          <strong>Trần Hiền</strong> là dược sĩ, tốt nghiệp Đại học Dược Hà Nội năm 2016, và là đồng sáng lập{' '}
          <strong>Univi Sport - Đồng Phục Univi</strong>. Từ nền tảng dược và trải nghiệm tập Yoga, chạy bộ, chị xây dựng
          xưởng may đồng phục thể thao hơn 2.000 m² tại Hà Nội, cung cấp đồng phục cho các chuỗi phòng tập và doanh nghiệp
          trên toàn quốc.
        </p>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          {quickFacts.map(([k, v], i) => (
            <div
              key={k}
              className={`rounded-lg border-l-4 border-[#105d97] bg-white px-4 py-3 shadow-sm ring-1 ring-gray-100 transition-shadow hover:shadow-md ${
                // Số mục lẻ: mục cuối trải hết 2 cột cho khỏi trống một ô
                quickFacts.length % 2 === 1 && i === quickFacts.length - 1 ? 'sm:col-span-2' : ''
                }`}
            >
              <dt className="text-xs font-semibold uppercase tracking-wide text-[#105d97]">{k}</dt>
              <dd className="mt-1 text-[15px] leading-6 text-gray-800">{v}</dd>
            </div>
          ))}
        </dl>
      </aside>

      <nav aria-label="Mục lục" className="hidden rounded-xl border border-gray-100 bg-[#105d97]/[0.03] p-4 md:block md:p-5">
        <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-[#105d97]">Nội dung chính</p>
        <ol className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
          {tocItems.map(([id, label], i) => (
            <li key={id}>
              <a href={`#${id}`} className="text-gray-700 hover:text-[#105d97] hover:underline">
                {id === 'faq' ? label : `${i + 1}. ${label}`}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {/* 1 */}
      <Section id="hanh-trinh" title="1. Từ phòng bệnh viện đến phòng tập: hành trình bắt đầu bằng một cơ thể kiệt sức">
        <div className="mt-2 grid gap-6 md:grid-cols-[1fr_280px] md:items-start lg:grid-cols-[1fr_340px] lg:gap-8">
          <div className="space-y-2">
            <p className="leading-7">
              Tốt nghiệp Đại học Dược Hà Nội năm 2016, Hiền bắt đầu sự nghiệp với vai trò trình dược viên tại các hãng dược
              phẩm Mỹ và Thụy Sĩ. Mỗi ngày đặt chân vào bệnh viện (Bạch Mai, Viện Nhiệt Đới TW, Viện E), Hiền chứng kiến
              cảnh bệnh nhân từ các tỉnh đổ về, la liệt chờ khám. Câu hỏi cứ lặp đi lặp lại trong đầu cô:
            </p>
            <Quote>Tại sao chúng ta không tự chăm sóc sức khỏe từ sớm?</Quote>
            <p className="leading-7">
              Nhưng nghĩ là một chuyện. Hiền thời đó cũng không ngoại lệ: làm việc cật lực, livestream bán hàng triền miên
              gần 2 năm cho đến khi phổi yếu dần, ho khạc quanh năm, mất giọng. Đến nỗi cô không còn nhận ra chính mình.
            </p>
            <p className="leading-7">
              Rồi cột mốc thay đổi tất cả đến: Hiền sinh em bé đầu tiên. Nội tiết rối loạn, thiếu máu, đau thắt lưng, vai
              gáy, người uể oải. Một cô gái từng tràn đầy năng lượng bỗng trở nên yếu ớt theo cách chính bản thân cô không
              thể chấp nhận.
            </p>
          </div>
          <SideFigure image={FOUNDER_IMAGES.pharmacist} />
        </div>
      </Section>

      {/* 2 */}
      <Section id="thay-doi" title="2. Khi em bé được 6 tháng, Hiền bắt đầu thay đổi">
        {/* Nội dung lấy từ docs/knowledge/26-founder-tran-hien.md (tư liệu gốc câu chuyện founder). */}
        <div className="space-y-2">
          <p className="leading-7">
            Khi em bé được 6 tháng và sức khỏe đã ổn định trở lại, Hiền quyết định không để mình sống trong trạng thái mệt
            mỏi thêm nữa. Hành trình chăm sóc sức khỏe chủ động của cô bắt đầu từ những việc cơ bản nhất: ăn uống khoa học
            hơn, vận động mỗi ngày, và nghiêm túc, kỷ luật với chính bản thân.
          </p>
          <div className="grid gap-4 md:grid-cols-3">
            <TextCard title="Yoga là điểm khởi đầu">
              Yoga không chỉ giúp cơ thể khỏe lên mà còn thay đổi lớn về tinh thần. Ngay từ những ngày đầu tập, Hiền cảm
              nhận rõ sự khác biệt: dẻo dai hơn, linh hoạt hơn và có thêm năng lượng tích cực mỗi ngày.
            </TextCard>
            <TextCard title="Rồi đến chạy bộ">
              Từ Yoga, Hiền tìm đến chạy bộ và thêm các bộ môn khác để vận động nhiều hơn, tăng cường trao đổi chất. Thể
              thao dần trở thành một phần của lịch sinh hoạt hằng ngày.
            </TextCard>
            <TextCard title="Ăn uống khoa học, kỷ luật mỗi ngày">
              Thay đổi chế độ ăn uống đi cùng vận động đều đặn. Không phải vài buổi tập hứng khởi rồi bỏ, mà là thói quen
              được duy trì nghiêm túc mỗi ngày.
            </TextCard>
          </div>
          <p className="leading-7">Với Hiền, dinh dưỡng mới là phần quyết định:</p>
          <Quote>
            Sức khỏe thể chất tốt phụ thuộc 80% vào dinh dưỡng bạn đưa vào cơ thể mỗi ngày, và 20% vào việc bạn vận động,
            tập luyện thể dục thể thao.
          </Quote>
          <p className="leading-7">
            Kết hợp ăn uống khoa học và vận động phù hợp, sức khỏe của Hiền thay đổi rõ rệt. Cô yêu thể thao hơn, yêu Yoga,
            yêu chạy bộ, và hiểu rõ vận động quan trọng thế nào với cả sức khỏe thể chất lẫn tinh thần.
            Tình yêu ấy lớn dần, thôi thúc Hiền tìm hiểu sâu hơn về trang phục thể thao, bắt đầu từ chính nhu cầu tập luyện
            của bản thân. Và cô sớm nhận ra: những bộ đồ tập chất lượng tốt, vải cao cấp hầu hết đến từ các thương hiệu lớn
            trên thế giới với giá thành cao, người có thu nhập trung bình rất khó tiếp cận. Đó là hạt giống cho những trăn
            trở ở phần tiếp theo.
          </p>

        </div>
      </Section>

      {/* 3 */}
      <Section id="tran-tro" title="3. Nỗi trăn trở của một người vừa yêu thể thao, vừa hiểu chất liệu">
        {/* Hàng 1: ảnh trái (xen kẽ với mục 1 ảnh phải), cao đúng bằng cột chữ bên cạnh để hai cột cân nhau. */}
        <div className="mt-2 grid gap-6 md:grid-cols-[280px_1fr] lg:grid-cols-[340px_1fr] lg:gap-8">
          <figure className="relative mx-auto aspect-[3/4] w-full max-w-sm overflow-hidden rounded-xl bg-gray-100 shadow-lg ring-1 ring-black/5 md:aspect-auto md:h-full md:min-h-[380px] md:max-w-none">
            <Image
              src={FOUNDER_IMAGES.yoga.src}
              alt={FOUNDER_IMAGES.yoga.alt}
              fill
              sizes="(max-width: 768px) 384px, (max-width: 1024px) 280px, 340px"
              className="object-cover object-top"
            />
          </figure>
          <div className="space-y-3">
            {/* Nội dung lấy từ docs/knowledge/26-founder-tran-hien.md (tư liệu gốc mục 7 và 8). */}
            <p className="leading-7">
              Trong quá trình tập luyện và tìm hiểu thị trường, Hiền có dịp tiếp xúc với nhiều chủ chuỗi phòng tập. Họ là
              những người trực tiếp vận hành và phát triển cộng đồng tập luyện, nơi hội tụ những người yêu thể thao và tiếp
              xúc với trang phục thể thao chuyên dụng mỗi ngày. Lắng nghe họ, cô nhận ra một nỗi trăn trở chung mà chưa ai
              thực sự giải quyết triệt để:
            </p>
            <Quote>
              Làm sao có được{' '}
              <Link href="/dong-phuc-the-thao" className={linkClass}>
                đồng phục thể thao
              </Link>{' '}
              đảm bảo nhận diện thương hiệu, chất lượng thực sự tốt, mà chi phí lại tối ưu cho phòng tập?
            </Quote>
            <p className="leading-7">
              Thực trạng lúc đó, và phần lớn vẫn còn tồn tại đến hôm nay, có thể tóm lại trong ba điểm:
            </p>
            <ul className="space-y-2">
              {[
                [
                  'Hàng tốt thì đắt.',
                  'Đồng phục thể thao chất lượng cao hầu hết đến từ thương hiệu nước ngoài, giá thành chưa hợp với bài toán chi phí của phần lớn chủ phòng tập.',
                ],
                [
                  'Hàng trong nước chưa đi đúng ngách.',
                  'Các đơn vị sản xuất nội địa chưa thực sự nghiên cứu sâu về đồng phục chuyên dụng cho phòng tập.',
                ],
                [
                  'Người mặc chịu thiệt.',
                  'Họ phải chấp nhận hàng giá rẻ, chất lượng kém, ảnh hưởng trực tiếp đến trải nghiệm tập luyện.',
                ],
              ].map(([title, text]) => (
                <li key={title} className="flex gap-3 leading-7">
                  <span aria-hidden="true" className="mt-2.5 h-2 w-2 shrink-0 rounded-full bg-[#105d97]" />
                  <span>
                    <strong className="text-gray-900">{title}</strong> {text}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Hàng 2: phần còn lại chạy toàn chiều rộng */}
        <div className="mt-5 space-y-3">
          <p className="leading-7">
            Điều khiến Hiền trăn trở hơn cả là một nghịch lý: rất nhiều thương hiệu thời trang thể thao nổi tiếng thế giới
            đang được sản xuất tại Việt Nam, mang nhãn <em>“Made in Vietnam”</em>. Với nền tảng dược sĩ và thói quen luôn
            hỏi “tại sao”, cô đặt câu hỏi:
          </p>
          <Quote>
            Năng lực công nhân Việt Nam đủ sức làm ra sản phẩm chất lượng quốc tế. Vậy tại sao chúng ta chưa làm tốt cho
            chính thị trường nội địa?
          </Quote>
          <p className="leading-7">
            Thời điểm đó cũng là lúc nhu cầu tập luyện tăng mạnh. Sau đại dịch Covid-19, việc rèn luyện sức khỏe không còn
            là thói quen của riêng thành thị mà lan ra khắp các địa phương, trở thành lối sống của nhiều người, từ trẻ nhỏ
            đến người lớn tuổi. Và một bộ đồ tập không chỉ cần thoải mái, mà còn phải đẹp, có phong cách, giúp người mặc tự
            tin trong từng buổi tập.
          </p>
          <p className="leading-7">
            Con đường ấy không dễ, bởi ngách đồng phục thể thao tại Việt Nam khi đó còn nhỏ và ít được chú trọng. Nhưng hình
            ảnh những người tập luyện mặc đồng phục mỗi ngày trở thành động lực lớn nhất để Hiền theo
            đuổi. Vậy tại sao không làm mới, không cải tiến?
          </p>
          <p className="rounded-lg bg-[#105d97] px-4 py-3 text-center text-base font-semibold leading-7 text-white md:text-lg">
            Những câu hỏi đó đã khai sinh ra Univi Sport.
          </p>
        </div>
      </Section>

      {/* 4 */}
      <Section id="tu-duy-duoc-si" title="4. Tư duy dược sĩ khi chọn vải">
        <p className="leading-7">
          Học dược dạy Hiền nhìn vào thành phần trước khi tin vào bề ngoài. Cô mang đúng cách làm đó sang việc chọn vải cho
          đồng phục:
        </p>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <TextCard title="Nhìn thành phần trước">
            Sợi gì, tỷ lệ Polyester, Polyamide, Elastane ra sao, và mỗi thành phần ảnh hưởng thế nào tới cảm giác khi mặc.
          </TextCard>
          <TextCard title="Không đánh giá bằng mắt hay tay">
            Thứ cần quan tâm là độ co giãn, khả năng hồi form, độ bí, mức giữ mùi và form áo sau nhiều lần giặt.
          </TextCard>
          <TextCard title="Luôn hỏi “tại sao”">
            Vì sao vải này mát, vì sao áo kia nhanh bai, vì sao logo đổi màu. Mỗi câu trả lời là một tiêu chí khi duyệt vải.
          </TextCard>
          <TextCard title="Bắt đầu từ người mặc">
            PT, runner, người tập gym hay lễ tân không có cùng nhu cầu, nên không thể dùng chung một lựa chọn cho tất cả.
          </TextCard>
        </div>
        <p className="mt-3 leading-7">
          Hiền tóm lại: đi từ thành phần, cấu tạo, công dụng rồi mới đến trải nghiệm. Chỉ khác là thứ được nghiên cứu hôm nay
          không còn là viên thuốc mà là chiếc áo thể thao. Bạn có thể xem các dòng vải Univi đang dùng tại trang{' '}
          <Link href="/chat-lieu-vai" className={linkClass}>
            chất liệu vải
          </Link>
          .
        </p>
        {/* Video dọc: từ md trở lên đặt trong khung ngang 16:9 nền đen (viền đen 2 bên); mobile giữ tỉ lệ dọc gốc. */}
        <figure className="mt-4">
          <div className="overflow-hidden rounded-xl bg-black shadow-lg md:aspect-video">
            <video
              src={FOUNDER_VIDEO.src}
              title={FOUNDER_VIDEO.title}
              controls
              playsInline
              preload="metadata"
              className="block h-auto w-full md:h-full md:object-contain"
            >
              Trình duyệt của bạn không hỗ trợ phát video.
            </video>
          </div>
        </figure>
      </Section>

      {/* 5 */}
      <Section id="univi-sport" title="5. Univi Sport: không chỉ là đồng phục, là lớp da thứ hai">
        <p className="leading-7">
          <strong>Đồng Phục Univi</strong> ra đời với một triết lý rõ ràng: <strong>“Gốc vững – Diện sang”</strong>.
        </p>
        <div className="mt-3 grid gap-4 md:grid-cols-3">
          <TextCard title="Gốc vững">
            Chất liệu vải được nghiên cứu kỹ lưỡng, kiểm định độc lập tại Viện kiểm nghiệm được Nhà nước công nhận. Đây là
            điều rất ít đơn vị sản xuất đồng phục tại Việt Nam cam kết được.
          </TextCard>
          <TextCard title="Diện sang">
            Thiết kế thời thượng, phom dáng nghiên cứu theo tỷ lệ cơ thể người Việt, màu sắc đa dạng với hàng chục lựa chọn
            cho một mẫu.
          </TextCard>
          <TextCard title="Công nghệ UNI DRY">
            Cơ chế “van một chiều” độc quyền của Univi giúp mồ hôi thoát ra ngoài, không thấm ngược vào da. Người tập vận
            động cường độ cao vẫn khô thoáng, mát mẻ.
          </TextCard>
        </div>
      </Section>

      {/* 6 */}
      <Section id="xuong-2000m2" title="6. Từ ý tưởng đến xưởng 2.000 m²: hành trình không bằng phẳng">
        <p className="leading-7">
          Hiền bắt đầu từ con số 0: không vốn, không mối quan hệ, không kinh nghiệm ngành may mặc. Những lô hàng đầu tiên
          nhập về không bán được vì chưa hiểu thị trường. Thất bại. Rút kinh nghiệm. Học lại.
        </p>
        <p className="leading-7">Bài học lớn nhất Hiền rút ra từ giai đoạn đó:</p>
        <Quote>“Bạn có thể kinh doanh bằng một chiếc túi rỗng, nhưng không thể kinh doanh bằng một chiếc đầu rỗng.”</Quote>
        <p className="leading-7">
          Sau nhiều năm kiên trì, <strong>Univi Sport</strong> ngày nay sở hữu{' '}
          <Link href="/xuong-may-dong-phuc-univi" className={linkClass}>
            xưởng sản xuất
          </Link>{' '}
          hơn 2.000 m² tại phường Chương Mỹ, Hà Nội. Quy trình khép kín từ chọn vải đến đóng gói, không qua trung gian, giúp
          giá thành tối ưu và chất lượng đồng đều cho mỗi đơn hàng.
        </p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-3 hidden md:block">
          {stats.map(([value, label]) => (
            <li key={label} className="rounded-lg border border-gray-200 bg-white p-4 text-center">
              <p className="text-2xl font-semibold text-[#105d97]">{value}</p>
              <p className="mt-1 text-sm text-gray-600">{label}</p>
            </li>
          ))}
        </ul>
        <div className="mt-6 w-full">
          <Figure image={FOUNDER_IMAGES.office} caption="Founder Trần Hiền tại văn phòng Univi." />
        </div>
      </Section>

      {/* 7 */}
      <Section id="ket-qua" title="7. Kết quả và điều Hiền muốn tiếp tục xây dựng">
        <p className="leading-7">
          Univi Sport hiện là nhà cung cấp đồng phục cho{' '}
          <Link href="/feedback" className={linkClass}>
            hàng chục chuỗi phòng tập lớn tại Việt Nam
          </Link>
          , trong đó có <strong>KickFit Sports, Fitcare, FitCaree, ZENFIT, Welly Fitness</strong> và nhiều đơn vị khác. Khách
          hàng doanh nghiệp lớn như <strong>Sun Group, Sun World, Thanh Cong Group, Tập đoàn Than Khoáng sản Việt Nam</strong>{' '}
          cũng tin tưởng lựa chọn Univi cho đồng phục nhân viên.
        </p>
        <p className="leading-7">
          Phản hồi từ người dùng gói gọn trong một từ: <strong>WOW</strong>. Chất liệu mềm mịn sánh ngang thương hiệu quốc tế,
          nhưng giá thành rất Việt Nam.
        </p>
        <div className="my-6 w-full">
          <Figure image={FOUNDER_IMAGES.uniform} caption="Đồng phục Univi Sport cho chuỗi phòng tập Gym và Yoga." />
        </div>
        <p className="leading-7">
          Điều Hiền muốn tiếp tục xây dựng không chỉ là một thương hiệu kinh doanh. Đó là một hệ sinh thái{' '}
          <strong>“Made in Vietnam” đáng tự hào</strong>, nơi người Việt được mặc đồ thể thao chất lượng cao do chính tay
          người Việt tạo ra, với giá thành thực sự phù hợp.
        </p>
        <BulletList
          items={[
            'Sản phẩm chất lượng cao.',
            'Giá trị kép cho người tiêu dùng và người lao động.',
            'Xa hơn là lan tỏa tinh thần vận động, chăm sóc sức khỏe chủ động đến cộng đồng.',
          ]}
        />
      </Section>

      {/* 8 */}
      <Section id="dong-hanh" title="8. Đồng hành cùng Univi Sport">
        <p className="leading-7">
          Nếu bạn là chủ phòng tập đang tìm giải pháp đồng phục chuyên dụng, một doanh nghiệp cần{' '}
          <Link href="/dong-phuc-doanh-nghiep" className={linkClass}>
            đồng phục nhân viên
          </Link>{' '}
          chất lượng cao, hay đơn giản là muốn trở thành một phần của hành trình xây dựng thương hiệu Việt,{' '}
          <strong>Univi Sport sẵn sàng đồng hành.</strong>
        </p>
        <BulletList
          items={[
            'Thiết kế miễn phí trong 1 giờ theo yêu cầu.',
            'Giao hàng trong 2–3 ngày với mẫu có sẵn.',
            'Hỗ trợ mẫu thử trước khi đặt hàng đại trà.',
          ]}
        />
      </Section>

      {/* FAQ */}
      <Section id="faq" title="Câu hỏi thường gặp">
        <div className="space-y-2">
          {founderFaqs.map(([q, a]) => (
            <details key={q} className="group rounded-lg border border-gray-200 bg-white">
              <summary className="flex min-h-[44px] cursor-pointer items-center px-4 py-3 font-semibold text-gray-900">{q}</summary>
              <p className="border-t border-gray-100 px-4 py-3 text-sm leading-6 text-gray-700 md:text-base">{a}</p>
            </details>
          ))}
        </div>
      </Section>

      <p className="mt-4 border-t border-gray-100 pt-3 text-sm leading-6 text-gray-500">
        Nguồn thông tin: câu chuyện và quan điểm do Trần Hiền chia sẻ; số liệu xưởng, pháp nhân ({COMPANY_INFO.legalName},
        MST {COMPANY_INFO.taxCode}) theo hồ sơ của Univi. Đăng ngày{' '}
        <time dateTime={FOUNDER_DATE_PUBLISHED}>{formatViDate(FOUNDER_DATE_PUBLISHED)}</time>, cập nhật{' '}
        <time dateTime={FOUNDER_DATE_MODIFIED}>{formatViDate(FOUNDER_DATE_MODIFIED)}</time>.
      </p>

      <section aria-labelledby="founder-cta-title" className="mt-4 rounded-xl p-5 text-white md:p-8" style={{ backgroundColor: BRAND }}>
        <p className="text-base font-semibold uppercase tracking-[0.15em] text-blue-100">Your uniform, your brand!</p>
        <h2 id="founder-cta-title" className="mt-1 text-xl font-semibold tracking-tight md:text-2xl">
          Univi Sports Uniform: đồng phục thể thao Việt, chất lượng quốc tế
        </h2>
        <p className="mt-3 leading-7 text-blue-50">
          Gửi cho Univi logo, số lượng dự kiến và nhóm người mặc. Đội ngũ của Hiền sẽ cùng bạn chọn mẫu, chất liệu, kỹ thuật
          in logo và gửi{' '}
          <Link href="/lien-he" className="font-semibold text-white underline underline-offset-2 hover:text-blue-100">
            mockup thiết kế miễn phí
          </Link>
          .
        </p>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-[#105d97] hover:bg-blue-50"
          >
            Nhận tư vấn
          </button>
          <Link
            href="/feedback"
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-white/60 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
          >
            Xem khách hàng
          </Link>
        </div>
        <div className="mt-5 grid gap-1 text-sm text-blue-50">
          <p>
            <span className="font-semibold">Văn phòng giao dịch:</span> Nhà D14, ngõ 180 đường Thanh Bình, phường Hà Đông,
            thành phố Hà Nội · phục vụ toàn quốc
          </p>
          <p>
            <span className="font-semibold">Hotline/Zalo:</span>{' '}
            <a href="tel:0834204999" className="hover:underline">0834.204.999</a> ·{' '}
            <a href="tel:0961567997" className="hover:underline">0961.567.997</a>
          </p>
          <p>
            <span className="font-semibold">Giờ làm việc:</span> 08:00 – 18:00, Thứ 2 – Thứ 7
          </p>
          <p>
            <span className="font-semibold">Email:</span>{' '}
            <a href="mailto:dongphucunivi@gmail.com" className="hover:underline">dongphucunivi@gmail.com</a>
          </p>
        </div>
      </section>

      <ContactForm source="Founder Trần Hiền - Nhận tư vấn" isModal isOpen={open} onClose={() => setOpen(false)} />
    </div>
  );
}
