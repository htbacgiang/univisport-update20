import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import SiloRelatedPosts from '../SiloRelatedPosts';
import ContactForm from '../../header/ContactForm';
import ArticleImageGallery from '../../common/ArticleImageGallery';
import { FABRIC_MATERIALS } from '../../../data/fabricMaterials';
import GymMockupCollection from '../gym/GymMockupCollection';

/*
 * Pillar /dong-phuc-jumping-trampoline — trang thường (không lưới sản phẩm, không sidebar lọc).
 * JumpingHero (H1 duy nhất) → JumpingUniviPage.
 *
 * Nội dung: dong-phuc-jumping-trampoline-v3.md (01/12/2026). Các mục bản v3 tự ghi "xác nhận trước khi publish"
 * (trang đang noindex qua JUMPING_PAGE_DRAFT nên chưa ảnh hưởng index):
 *  - Quyền nêu tên khách: Fit Club, Funfit, New Body Fit, GoFit, FitCaree, Zenfit, NEXFIT.
 *  - NEXFIT: case study /bai-viet/fitback-nexfit-dong-phuc-phong-tap 404 → mục 8.2 dẫn sang trang feedback
 *    /feedback/nex-fit-club; gallery lấy từ bộ ảnh Flickr của trang feedback đó (02/12/2026).
 *  - Jumping Festival 2025 (tanktop, logo trước + sau, tháng 4/2025): đối chiếu album feedback gốc.
 *  - Cọc 50%, MOQ 10 sản phẩm (mẫu/vải có sẵn), số năm kinh nghiệm (tự tính từ 2017), 2.000 m², 100.000 sp/tháng, 500+ khách hàng.
 *  - "market" trong bản v3 đã sửa thành "maket".
 * Ảnh: bộ ảnh feedback Instructor Jumping Fitness (public/khach-hang/jumpfestiva).
 */

const BRAND = '#105d97';
const linkClass = 'font-semibold text-[#105d97] hover:underline';
const IMG = '/khach-hang/jumpfestiva';
// Số năm kinh nghiệm tự tính theo năm hiện tại (2026 → 9, 2027 → 10...).
const FOUNDED_YEAR = 2017;
const YEARS_OF_EXPERIENCE = new Date().getFullYear() - FOUNDED_YEAR;

// Ngày đăng / cập nhật: dùng cho cả dòng tác giả hiển thị và schema WebPage (pages/dong-phuc-jumping-trampoline).
// Cập nhật JUMPING_DATE_MODIFIED mỗi khi sửa nội dung đáng kể.
export const JUMPING_DATE_PUBLISHED = '2026-11-25';
export const JUMPING_DATE_MODIFIED = '2026-12-02';
const formatViDate = (iso) => iso.split('-').reverse().join('/');

// ─────────────────────────────────────────────────────────────────────────────
// UI helpers (giống trang Gym)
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

function H3({ children, id }) {
  return (
    <h3 id={id} className="mt-1 scroll-mt-24 text-lg font-semibold text-gray-900">
      {children}
    </h3>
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

function Figure({ src, alt, caption, width = 1200, height = 800, sizes = '(max-width: 1536px) 100vw, 1536px' }) {
  return (
    <figure className="overflow-hidden rounded-lg">
      <Image src={src} alt={alt} width={width} height={height} sizes={sizes} className="h-auto w-full object-cover" />
      {caption && <figcaption className="px-4 py-3 text-center text-base font-medium text-gray-800">{caption}</figcaption>}
    </figure>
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

/** Bảng trên desktop, danh sách thẻ trên mobile để tránh cuộn ngang (giống trang Gym). */
function ResponsiveTable({ caption, headers, rows }) {
  return (
    <>
      <div className="hidden overflow-hidden rounded-lg border border-gray-200 md:block">
        <table className="w-full divide-y divide-gray-200 text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className="bg-[#105d97]/5">
            <tr>
              {headers.map((h) => (
                <th key={h} scope="col" className="px-4 py-3 text-left font-semibold text-gray-900">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 bg-white">
            {rows.map((row) => (
              <tr key={row[0]}>
                {row.map((cell, i) =>
                  i === 0 ? (
                    <th key={i} scope="row" className="px-4 py-3 text-left align-top font-semibold text-gray-900">
                      {cell}
                    </th>
                  ) : (
                    <td key={i} className="px-4 py-3 align-top text-gray-700">
                      {cell}
                    </td>
                  )
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="space-y-3 md:hidden" aria-label={caption}>
        {rows.map((row) => (
          <li key={row[0]} className="rounded-lg border border-gray-200 bg-white p-4">
            <p className="mb-2 font-semibold text-gray-900">{row[0]}</p>
            <dl className="space-y-1 text-sm">
              {row.slice(1).map((cell, i) => (
                <div key={i}>
                  <dt className="inline font-medium text-gray-500">{headers[i + 1]}: </dt>
                  <dd className="inline text-gray-700">{cell}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}

// Khối chất liệu trực quan: thẻ ngắn dẫn sang /chat-lieu-vai#<slug>, thay cho module FabricCatalogView
// (module đó lặp lại mô tả UNI SUPERCOOL đã có trong bảng).
const FABRIC_CARD_ORDER = ['quickdry', 'supercool', 'uniair', 'cool-pique', 'elite'];
const FABRIC_GSM = { quickdry: '180 GSM', supercool: '180 GSM', uniair: '150 GSM', 'cool-pique': '175 GSM', elite: '170 GSM' };

function FabricCards() {
  const fabrics = FABRIC_CARD_ORDER.map((id) => FABRIC_MATERIALS.find((f) => f.id === id)).filter(Boolean);
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {fabrics.map((f) => (
        <li key={f.id}>
          <Link
            href={`/chat-lieu-vai#${f.slug}`}
            className="group flex h-full flex-col overflow-hidden rounded-lg border border-gray-200 bg-white transition hover:border-[#105d97]"
          >
            <span className="relative block aspect-[4/3] w-full overflow-hidden bg-gray-50">
              <Image
                src={f.bgImage}
                alt={`Vải ${f.name.split(' - ')[0]} dùng may áo tập Jumping`}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 180px"
                className="object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </span>
            <span className="flex flex-1 flex-col p-3">
              <span className="text-sm font-semibold text-gray-900 group-hover:text-[#105d97]">{f.name.split(' - ')[0]}</span>
              <span className="mt-0.5 text-xs text-gray-500">{FABRIC_GSM[f.id]}</span>
              <span className="mt-2 text-xs font-semibold text-[#105d97]">Xem chi tiết →</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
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
// 01. HERO + SAPO
// ─────────────────────────────────────────────────────────────────────────────

export function JumpingHero() {
  const [open, setOpen] = useState(false);

  return (
    <section aria-labelledby="jumping-h1" className="mb-6 overflow-hidden rounded-xl border border-gray-100 bg-white">
      <div className="p-4 md:p-6">
        <div className="container">
          <h1 id="jumping-h1" className="text-2xl md:text-3xl font-semibold leading-tight tracking-tight text-gray-900">
            Đồng phục Jumping Trampoline cho studio, HLV và lớp tập nhóm
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            Tác giả:{' '}
            <Link href="/tac-gia/tran-hien" rel="author" className="font-semibold text-[#105d97] hover:underline">
              Trần Hiền
            </Link>
            <span aria-hidden="true"> · </span>
            Cập nhật: <time dateTime={JUMPING_DATE_MODIFIED}>{formatViDate(JUMPING_DATE_MODIFIED)}</time>
          </p>
          <div className="mt-2 space-y-1 text-base leading-7 text-gray-700">
            <p>
              Trong lớp Jumping, HLV gần như không đứng yên. Họ bật nhảy trên bạt, giơ tay thị phạm, xoay người quan sát
              học viên rồi lại bắt nhịp theo nhạc. Chiếc áo mặc suốt ca dạy vì thế phải làm được nhiều việc hơn là “đúng
              màu thương hiệu”. Nó cần để người mặc cử động thoải mái, giúp học viên nhận ra ngay ai đang hướng dẫn, lại
              phải lên hình gọn gàng khi studio quay video chiêu sinh, chụp ảnh lớp hay đứng cùng hàng trăm người trong
              một màn đồng diễn.
            </p>
            <p className="hidden md:block">
              Mỗi người nhìn bài toán đồng phục từ một góc riêng. Chủ studio lo chuyện ai mặc mẫu nào, hội viên có dùng
              chung bộ nhận diện không, lần đặt sau có giữ đúng màu và logo không. HLV quan tâm áo có dễ chịu sau vài ca
              dạy liên tiếp và có giúp mình tự tin trước lớp không. Còn người gom đơn cho lớp tập nhóm chỉ mong chọn mẫu
              nhanh, size vừa với nhiều vóc dáng và không phải nhắn hỏi từng người.
            </p>
            <p>
              Đồng Phục Univi là đơn vị <strong>TIÊN PHONG</strong> cung cấp giải pháp đồng phục thể thao chuyên nghiệp cho
              các chuỗi phòng tập và đội nhóm Gym, Fitness, Pickleball, Yoga, Running, Pilates, MMA... tại Việt Nam. Fit
              Club, Funfit, New Body Fit, GoFit, FitCaree và Zenfit là một số phòng tập, studio đã chọn Univi may đồng phục.
              Với Jumping, Univi tìm hiểu cách studio vận hành trước, rồi mới bàn đến kiểu áo, chất liệu, màu và logo.
            </p>
          </div>
          <div className="mt-4 flex gap-3 sm:flex-row">
            <PrimaryButton onClick={() => setOpen(true)}>Nhận tư vấn</PrimaryButton>
            <SecondaryLink href="#cac-mau-dong-phuc-jumping">Xem mẫu áo</SecondaryLink>
          </div>
        </div>
      </div>
      <ContactForm source="Đồng phục Jumping - Hero - Nhận tư vấn" isModal isOpen={open} onClose={() => setOpen(false)} />
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Dữ liệu nội dung
// ─────────────────────────────────────────────────────────────────────────────

const tocItems = [
  ['dong-phuc-jumping-la-gi', 'Đồng phục Jumping Trampoline là gì?'],
  ['vi-sao-can-dong-phuc-rieng', 'Vì sao studio Jumping cần đồng phục riêng?'],
  ['cac-mau-dong-phuc-jumping', 'Các mẫu đồng phục, áo tập Jumping Trampoline phổ biến'],
  ['chon-theo-doi-tuong', 'Chọn đồng phục theo từng đối tượng sử dụng'],
  ['chat-lieu', 'Cách chọn chất liệu may đồng phục, áo tập Jumping'],
  ['logo-mau-sac', 'Thiết kế logo và màu sắc đồng phục'],
  ['kinh-nghiem-dat-may', 'Kinh nghiệm đặt may cho studio và lớp tập'],
  ['du-an', 'Khách hàng đã đồng hành cùng Univi'],
  ['vi-sao-chon-univi', 'Vì sao nên chọn Univi?'],
  ['faq', 'Câu hỏi thường gặp về đồng phục Jumping Trampoline'],
];

// Thông số theo knowledge/05-chat-lieu-vai.md (khớp /chat-lieu-vai).
const fabricRows = [
  ['UNI QUICKDRY', '88% Polyester, 12% Elastane', '180 GSM', 'Cần áo thể thao nhẹ, nhanh khô, co giãn, dễ vận động'],
  ['UNI SUPERCOOL', '89% Polyamide, 11% Elastane', '180 GSM', 'Thích bề mặt mềm, mượt, mát và co giãn cao; nên đưa vào danh sách thử cho HLV/PT'],
  ['UNI AIR', '90% Polyester, 10% Elastane', '150 GSM', 'Cần áo mỏng, nhẹ, cấu trúc thoáng khí cho lớp ra nhiều mồ hôi'],
  ['UNI COOL PIQUÉ', '86% Polyamide, 14% Elastane', '175 GSM', 'Cần vẻ ngoài chỉn chu kiểu polo cho quản lý hoặc HLV trong một số bối cảnh'],
  ['UNI ELITE', '93% Polyester, 7% Elastane', '170 GSM', 'Thích bề mặt có họa tiết, nhẹ, thoáng và hình ảnh trang trọng hơn'],
];

const sizeSheetRows = [
  ['Nguyễn Thị A', 'HLV', 'Áo thun tay ngắn', 'Đen', 'M', '3', 'Có', 'Thích form hơi rộng'],
  ['Trần Thị B', 'Hội viên', 'Tanktop', 'Đen', 'L', '1', 'Không', '—'],
];

const projectGallery = {
  title: 'Hình ảnh đồng phục Jumping của Instructor Jumping Fitness',
  images: [
    ['104', 'Học viên Instructor Jumping Fitness mặc tanktop trắng Jump Higher tập Jumping ngoài trời tại Jumping Festival 2025'],
    ['105', 'Đội HLV Instructor Jumping Fitness mặc tanktop đồng phục trên sân khấu Jumping Festival 2025'],
    ['106', 'HLV và hội viên Instructor Jumping Fitness mặc tanktop đồng bộ nhận huy chương tại Jumping Festival 2025'],
    ['107', 'HLV Jumping mặc tanktop trắng in thông điệp thị phạm động tác trên trampoline'],
    ['108', 'Đội hình Instructor Jumping Fitness mặc tanktop đồng phục chụp ảnh kỷ niệm sau màn đồng diễn'],
    ['109', 'Lớp Jumping đông người mặc tanktop trắng đồng bộ tập trên trampoline ngoài trời'],
    ['110', 'Hàng trăm người mặc tanktop đồng phục tập Jumping trên trampoline tại Jumping Festival 2025'],
  ].map(([n, altText]) => ({ src: `${IMG}/${n}.webp`, altText, width: 2625, height: 2625 })),
};

// Ảnh NEXFIT: lấy từ gallery trang /feedback/nex-fit-club (Flickr, bỏ 1 ảnh trùng).
const FLICKR = 'https://live.staticflickr.com/65535';
const nexfitGallery = {
  title: 'Hình ảnh đồng phục Jumping của NEXFIT',
  images: [
    ['55572695240_df7007f82e', 1024, 683, 'Hội viên NEXFIT mặc áo đen đồng phục tập Jumping ngoài trời'],
    ['55572277931_41beac384c', 716, 1024, 'HLV NEXFIT mặc đồng phục đen thực hiện động tác thăng bằng trên trampoline'],
    ['55571244472_a13b357369', 1024, 683, 'Mặt lưng áo đồng phục NEXFIT in logo lớn trong buổi sự kiện của phòng tập'],
    ['55572695270_9430fa3aea', 766, 1024, 'Hai HLV NEXFIT mặc đồng phục đen đứng trước tường logo phòng tập'],
    ['55571244412_e13b5f2cb9', 1023, 676, 'HLV NEXFIT mặc áo đen biểu diễn Jumping trong ngày khai trương'],
    ['55572437829_2a5f4557dc', 1024, 683, 'Đội HLV NEXFIT mặc đồng phục đen tại sự kiện FitCamp'],
    ['55572277901_303dd8a73e', 1024, 768, 'Lớp Jumping NEXFIT mặc đồng phục đen tập trong phòng tập'],
    ['55571244567_d7bb7c320c', 768, 1024, 'Nhóm hội viên NEXFIT mặc áo đen đồng bộ tạo dáng trước logo phòng tập'],
    ['55572475054_b7b81bfa86', 1024, 683, 'HLV NEXFIT mặc áo đồng phục đen cầm micro dẫn buổi tập ngoài trời'],
    ['55577023382_63a9c45ec6', 1024, 683, 'Cộng đồng hội viên NEXFIT mặc đồng phục đen chụp ảnh tập thể tại FitCamp'],
    ['55578221254_f91f7acf13', 1024, 683, 'Hội viên NEXFIT mặc áo đen đồng bộ tập Jumping ngoài trời tại FitCamp'],
  ].map(([id, width, height, altText]) => ({ src: `${FLICKR}/${id}_b.jpg`, altText, width, height })),
};

// Ảnh Funfit: lấy từ gallery trang /feedback/feedback-funfit (Flickr, ảnh vuông 1024px).
const funfitGallery = {
  title: 'Hình ảnh đồng phục của Funfit',
  images: [
    ['55325596117_48964d76f9', 'Đội ngũ Funfit mặc đồng phục thể thao đen tạo dáng trước phông sự kiện team building'],
    ['55326728649_4f44080293', 'Nhân sự Funfit mặc đồng phục đen đồng bộ tập vận động theo nhạc ngoài trời'],
    ['55326672543_a0814dde37', 'HLV Funfit mặc áo đồng phục đen dẫn bài tập cho cả đội trong buổi team building'],
    ['55326672548_3afa1d7f47', 'Đội ngũ Funfit mặc đồng phục đen vận động nhóm trên bãi cỏ'],
    ['55325596172_5219ae716f', 'HLV Funfit mặc đồng phục đen hướng dẫn bài tập ngoài trời'],
    ['55326508041_a6620901a9', 'Cả đội Funfit mặc đồng phục đen đồng bộ giơ tay theo nhịp bài tập'],
  ].map(([id, altText]) => ({ src: `${FLICKR}/${id}_b.jpg`, altText, width: 1024, height: 1024 })),
};

// Ảnh New Body Fit: gallery trang /feedback/chuoi-phong-tap-new-body-fit (Flickr, ảnh vuông 1024px).
const newBodyFitGallery = {
  title: 'Hình ảnh đồng phục của New Body Fit',
  images: [
    ['55224785222_ee1ab4d494', 'HLV và hội viên New Body Fit mặc đồng phục đen tập Jumping trên trampoline tại sự kiện FitCamp ngoài trời'],
    ['55225934114_36f41ab5d4', 'Hội viên New Body Fit mặc áo đen in chữ FitCamp tập squat trên sân cỏ'],
    ['55224785182_0739702719', 'Hội viên New Body Fit mặc đồng phục đen tập plank nghiêng trong buổi FitCamp'],
    ['55225854423_1b84ea89ac', 'Hội viên New Body Fit mặc áo đồng phục đen tập bài core trên sân cỏ'],
    ['55225684926_b88d826ed8', 'Đông đảo hội viên New Body Fit mặc đồng phục đen tập luyện ngoài trời tại FitCamp'],
    ['55225934079_5146e2c36f', 'Hội viên New Body Fit mặc áo đen đi qua cổng chào thảm đỏ sự kiện FitCamp'],
    ['55225854878_4531590cff', 'HLV New Body Fit mặc đồng phục đen dẫn bài tập trên sân khấu FitCamp'],
  ].map(([id, altText]) => ({ src: `${FLICKR}/${id}_b.jpg`, altText, width: 1024, height: 1024 })),
};

// Ảnh GoFit: gallery trang /feedback/chuoi-phong-tap-gofit (Flickr).
const goFitGallery = {
  title: 'Hình ảnh đồng phục của GoFit',
  images: [
    ['55226115320_77571c5daf', 1024, 683, 'Đội ngũ GoFit mặc áo thun đen đồng phục tham gia trò chơi vận động trên sân cỏ'],
    ['55225956544_243ee11236', 1024, 683, 'Nhân sự GoFit mặc đồng phục đen tập plank theo nhóm trong buổi team building'],
    ['55225956534_2fd0bc1293', 1024, 683, 'Nhóm nhân sự GoFit mặc áo đen đồng bộ cổ vũ trong buổi team building'],
    ['55225707681_feab1bbe3d', 1024, 683, 'HLV GoFit mặc đồng phục đen dẫn bài khởi động ngoài trời'],
    ['55225707676_cbdb16bb40', 1024, 683, 'Đội ngũ GoFit mặc áo thun đen tập bài thăng bằng trên sân cỏ'],
    ['55226115285_d43e494f50', 1023, 576, 'Toàn đội GoFit mặc đồng phục đen chụp ảnh tập thể tại sự kiện team building'],
    ['55225877348_fbcee4ac6c', 1024, 683, 'Áo đồng phục GoFit màu đen in chữ GoFit Team ở lưng'],
  ].map(([id, width, height, altText]) => ({ src: `${FLICKR}/${id}_b.jpg`, altText, width, height })),
};

// FAQ — dùng cho cả nội dung hiển thị và FAQPage schema (pages/dong-phuc-jumping-trampoline).
export const jumpingFaqs = [
  [
    'Nên chọn áo nào khi tập Jumping?',
    'Không có mẫu nào đúng cho tất cả. Áo thun thể thao tay ngắn dễ bắt đầu nhất vì che phủ vừa phải. Tanktop hợp với người thích thoáng vai. Dù chọn kiểu nào, áo không nên quá rộng để khỏi bị tốc lên khi bật. HLV nên mặc thử, nâng tay, bật nhảy, xoay người và thị phạm vài động tác trước khi chốt mẫu chung cho cả đội.',
  ],
  [
    'HLV và hội viên có nên mặc cùng mẫu?',
    'Có thể cùng màu và logo, nhưng không cần cùng kiểu. HLV cần dễ nhận ra và mặc thoải mái suốt ca dạy. Hội viên cần áo dễ mặc và có tinh thần cộng đồng. Cách phổ biến là giữ chung bộ nhận diện, khác form, vị trí logo hoặc chi tiết phân vai.',
  ],
  [
    'Áo đồng diễn Jumping nên chọn kiểu gì?',
    'Tanktop hoặc áo thun nhẹ, thoáng, màu nổi trên sân khấu, logo in cả trước và sau. Vì có hạn chót, hãy chốt mẫu và thu size sớm, chuẩn bị bảng size đủ rộng cho người tham gia từ nhiều lớp.',
  ],
  [
    'Có nên bắt buộc hội viên mua áo lớp?',
    'Không nên. Hội viên thường mặc đồ riêng khi tập hằng ngày. Người mới cũng dễ thấy bị ép nếu phải mua. Áo cho ngày hội, đồng diễn hoặc áo kỷ niệm để hội viên tự chọn mua sẽ dễ được đón nhận hơn.',
  ],
  [
    'Áo đồng phục may sẵn giá rẻ có dùng cho lớp Jumping được không?',
    'Được, miễn là áo qua được bài thử bật nhảy: không tốc lên khi giơ tay, không bí khi dạy nhiều ca, che phủ đủ và form vừa người mặc. Dù chọn nhà cung cấp nào, hãy mặc thử áo mẫu một buổi dạy trước khi đặt số lượng lớn.',
  ],
  [
    'Hệ thống nhượng quyền nên quản lý đồng phục cho các điểm thế nào?',
    'Chốt một bộ đồng phục chuẩn cho mỗi điểm, lưu mẫu, mã màu, bảng size rồi quy định rõ ai đặt, ai trả. Mỗi lần mở điểm mới chỉ cần đặt lại theo bộ chuẩn để các điểm mặc giống nhau.',
  ],
  [
    'Có nên thiết kế đồng phục riêng cho studio?',
    'Nên, nếu studio muốn chuẩn hóa hình ảnh, phân biệt HLV với hội viên, đặt nhiều đợt hoặc xây dựng cộng đồng. Nếu nhu cầu còn nhỏ, cứ bắt đầu từ mẫu và vải có sẵn, nghe phản hồi của người mặc rồi hẵng mở rộng.',
  ],
  [
    'Nên chọn chất liệu nào?',
    'Chọn theo cảm giác mặc và môi trường tập. UNI QUICKDRY nhẹ, nhanh khô, co giãn. UNI SUPERCOOL mềm, mượt, mát. UNI AIR mỏng, nhẹ, thoáng. UNI COOL PIQUÉ và UNI ELITE hợp khi cần hình ảnh polo hoặc chỉn chu hơn. Dù chọn dòng nào, hãy duyệt mẫu thật thay vì chỉ dựa vào tên vải.',
  ],
  [
    'Có thể in logo studio lên áo không?',
    'Có. Univi in PET/DTF, decal PU, in chuyển nhiệt, in nổi silicone/TPU và thêu. Kỹ thuật phù hợp tùy vào màu, kích thước, vị trí logo và loại áo. Độ bền hình in phụ thuộc nhiều yếu tố kỹ thuật, nên hãy duyệt trên áo mẫu và giữ hướng dẫn bảo quản.',
  ],
  [
    'Làm sao chọn size cho lớp tập nhiều người?',
    'Dùng một bảng size chung, hướng dẫn mọi người đo giống nhau, thu thông tin bằng một biểu mẫu và nhờ từng người xác nhận. Bảng tổng hợp nên có họ tên, vai trò, mẫu, màu, size, số lượng và ghi chú. Có áo mẫu cho mọi người mặc thử thì càng ít sai size.',
  ],
  [
    'Khi nào nên đặt may đồng phục?',
    'Khi studio đã rõ mục tiêu, người mặc, bộ nhận diện và ngày cần có áo. Các mốc hay gặp là khai trương, mở điểm mới, tuyển HLV, mùa chiêu sinh cuối năm và festival. Đừng đợi sát ngày sự kiện mới bắt đầu duyệt mẫu. Mẫu có sẵn và đơn thiết kế riêng có tiến độ khác nhau, Univi sẽ báo lịch cụ thể sau khi biết mẫu, số lượng và thời điểm.',
  ],
  [
    'Cần chuẩn bị thông tin gì trước khi đặt may?',
    'Logo, màu thương hiệu, số lượng theo từng nhóm, bảng size, kiểu áo mong muốn, chất liệu muốn thử, vị trí in/thêu, tên lớp hoặc tên người nếu có, địa chỉ giao và ngày cần áo. Studio nhiều cơ sở nên chuẩn bị thêm quy ước cấp phát và hồ sơ đặt bổ sung.',
  ],
];

// Không có danh sách bài biên tập thủ công; khối silo tự động không cần loại trừ URL nào.
export const JUMPING_CURATED_ARTICLE_URLS = [];

// ─────────────────────────────────────────────────────────────────────────────
// NỘI DUNG PILLAR
// ─────────────────────────────────────────────────────────────────────────────

export default function JumpingUniviPage({ siloPosts = null }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="text-gray-700">
      <div className="mb-6 space-y-3 text-base leading-7">
        <p>
          Nếu studio của bạn có nhiều bộ môn, hãy xem thêm{' '}
          <Link href="/dong-phuc-the-thao" className={linkClass}>
            đồng phục thể thao chuyên nghiệp
          </Link>{' '}
          để đặt áo Jumping vào tổng thể nhận diện chung.
        </p>
      </div>

      <aside
        aria-labelledby="tom-tat-nhanh-title"
        className="mb-6 rounded-xl border border-[#105d97]/20 bg-[#105d97]/[0.04] p-4 md:p-5"
      >
        <h2 id="tom-tat-nhanh-title" className="mb-2 text-base font-semibold text-gray-900 md:text-lg">
          Tóm tắt nhanh
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 text-base leading-7 text-gray-700">
          <li>
            <strong>Đồng phục Jumping Trampoline</strong> là trang phục studio chọn sẵn hoặc thiết kế riêng cho HLV, nhân
            viên, hội viên và đội đồng diễn: mặc bật nhảy thoải mái, đúng nhận diện và dễ đặt theo nhóm.
          </li>
          <li>
            <strong>Kiểu áo:</strong> áo thun tay ngắn dễ bắt đầu nhất; tanktop thoáng vai, hợp đồng diễn; croptop hợp lớp
            nữ. Áo không nên quá rộng để khỏi tốc lên khi bật.
          </li>
          <li>
            <strong>Chất liệu:</strong> HLV mặc nhiều ca nên thử UNI SUPERCOOL; lớp vận động liên tục so sánh UNI QUICKDRY
            hoặc UNI AIR (150 GSM, nhẹ nhất).
          </li>
          <li>
            <strong>Đặt may:</strong> chia người mặc theo vai trò, thu size bằng một bảng chung, duyệt áo mẫu bằng động tác
            thật rồi mới sản xuất. Mẫu và vải có sẵn nhận đơn từ 10 sản phẩm.
          </li>
          <li>
            <strong>Univi</strong> tư vấn thiết kế miễn phí, sản xuất tại xưởng 2.000 m² và lưu thông số rập, màu để đặt bổ
            sung đồng bộ khi mở cơ sở mới.
          </li>
        </ul>
      </aside>

      <nav aria-label="Mục lục" className="hidden rounded-xl border border-gray-100 bg-[#105d97]/[0.03] p-4 md:block md:p-5">
        <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-[#105d97]">Nội dung chính</p>
        <ol className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
          {tocItems.map(([id, label], i) => (
            <li key={id}>
              <a href={`#${id}`} className="text-gray-700 hover:text-[#105d97] hover:underline">
                {`${i + 1}. `}
                {label}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {/* 1 */}
      <Section id="dong-phuc-jumping-la-gi" title="1. Đồng phục Jumping Trampoline là gì?">
        <p className="leading-7">
          Đồng phục Jumping Trampoline là bộ trang phục studio chọn sẵn hoặc thiết kế riêng cho những người tham gia lớp
          Jumping: HLV/Instructor, nhân viên, hội viên, đội biểu diễn và khách dự sự kiện. Một bộ đồng phục tốt cần đạt ba
          yêu cầu cùng lúc: mặc vận động thoải mái, thể hiện được thương hiệu và dễ quản lý khi đặt theo nhóm.
        </p>
        <p className="leading-7">
          Ở Việt Nam, môn này còn được gọi là Jumping Dance, Jump Dance hay nhảy bạt nhún. Dù gọi tên nào, yêu cầu với
          chiếc áo vẫn giống nhau.
        </p>

        <H3 id="dac-diem-van-dong">1.1 Jumping Trampoline có đặc điểm vận động gì?</H3>
        <p className="leading-7">
          Người tập lặp đi lặp lại các chuỗi bật nhảy trên bạt mini trampoline, kết hợp động tác tay và thân theo nhạc.
          HLV vừa tập vừa thị phạm, thỉnh thoảng đi quanh lớp để chỉnh động tác cho học viên. Vai, nách, thân áo và vạt áo
          là những chỗ dễ cấn, kéo hoặc xộc lên nhất khi nâng tay và bật nhảy.
        </p>
        <p className="leading-7">
          Tất nhiên, mỗi studio có giáo án và cường độ riêng. Khi tư vấn, Univi sẽ hỏi thêm về thời lượng ca dạy, không
          gian phòng tập, ai sẽ mặc và kiểu áo studio đang hướng tới.
        </p>

        <H3 id="van-de-trang-phuc">1.2 Những vấn đề trang phục hay gặp khi bật nhảy</H3>
        <p className="leading-7">Khi nói về lớp trampoline, người tập và HLV hay nhắc tới mấy chuyện giống nhau:</p>
        <BulletList
          items={[
            <>
              <strong>Áo bị kéo lên hoặc bay lên.</strong> Áo rộng dễ tốc lên khi bật và khi giơ tay. HLV giơ tay nhiều
              hơn học viên nên càng hay gặp.
            </>,
            <>
              <strong>Nóng và ướt mồ hôi.</strong> HLV có thể dạy nhiều ca trong ngày, có nơi ca làm kéo dài 8 tiếng. Áo
              bí và lâu khô sẽ khiến những giờ cuối ca rất khó chịu.
            </>,
            <>
              <strong>Che phủ khi bật.</strong> Với HLV và hội viên nữ, áo cần mặc chồng được lên áo ngực thể thao và
              không bị lộ khi bật nhảy.
            </>,
            <>
              <strong>Lộ vệt mồ hôi.</strong> Áo màu sáng dễ để lại vệt mồ hôi trên ảnh và video.
            </>,
          ]}
        />
        <p className="leading-7">Đây cũng là những điểm nên kiểm tra kỹ nhất khi mặc thử áo mẫu.</p>

        <H3 id="khac-ao-mua-san">1.3 Đồng phục Jumping khác áo thể thao thông thường thế nào?</H3>
        <p className="leading-7">
          Áo thể thao nào cũng mặc tập Jumping được. Nhưng ở quy mô studio, đồng phục phải giải quyết thêm hai chuyện:
        </p>
        <BulletList
          items={[
            <>
              <strong>Chuyện vận động:</strong> áo không vướng khi nâng tay, bật nhảy, thị phạm; form hợp vóc dáng và độ
              che phủ khiến người mặc thấy thoải mái.
            </>,
            <>
              <strong>Chuyện thương hiệu:</strong> logo, màu chủ đạo, cách phân biệt HLV với hội viên và khả năng đặt
              thêm cần thống nhất ngay từ đầu.
            </>,
          ]}
        />
        <p className="leading-7">
          Ảnh mẫu trông năng động chưa đủ để chốt. Hãy xem áo trên người thật, thử vùng vai, nách, thân áo và xác định rõ
          ai mặc, mặc trong hoàn cảnh nào.
        </p>
        <div className="mt-6 w-full">
          <Figure
            src={`${IMG}/he-thong-phong-tap-instructor-jumping-fitness.webp`}
            alt="HLV và học viên hệ thống Instructor Jumping Fitness mặc đồng phục Univi đồng bộ trong buổi tập ngoài trời"
            caption="Đồng phục đồng bộ của hệ thống phòng tập Instructor Jumping Fitness."
            width={2925}
            height={1950}
          />
        </div>
      </Section>

      {/* 2 */}
      <Section id="vi-sao-can-dong-phuc-rieng" title="2. Vì sao studio Jumping cần đồng phục riêng?">
        <H3 id="chuan-hoa-nhan-dien">2.1 Chuẩn hóa nhận diện studio</H3>
        <p className="leading-7">
          Hình ảnh của studio xuất hiện ở rất nhiều nơi: HLV đứng lớp, ảnh tập thể sau buổi tập, video hướng dẫn trên mạng
          xã hội, buổi tập thử, ngày hội cộng đồng. Khi màu áo, vị trí logo và kiểu dáng đồng nhất, những hình ảnh này tự
          nhiên nói cùng một ngôn ngữ.
        </p>
        <p className="leading-7">
          Đồng phục không làm lớp học hay hơn. Nhưng nó cho học viên thấy studio chăm chút cho trải nghiệm của họ.
        </p>

        <H3 id="phan-biet-vai-tro">2.2 Phân biệt HLV, nhân sự và hội viên</H3>
        <p className="leading-7">
          Học viên cần biết ngay ai đang hướng dẫn. Lễ tân và quản lý thường cần vẻ ngoài chỉn chu hơn để đón khách, tư
          vấn gói tập. Hội viên lại muốn một chiếc áo dễ mặc, mặc ra ngoài cũng được và cho cảm giác mình thuộc về lớp. Ba
          nhóm có thể dùng chung bộ nhận diện mà không cần mặc chung một mẫu. Ở những chuỗi mà HLV kiêm luôn việc tư vấn
          gói tập, càng nên tính trước để khách nhận ra ai là HLV, ai là nhân viên hỗ trợ.
        </p>
        <p className="leading-7">
          Univi gọi cách làm này là{' '}
          <Link href="/giai-phap-2s" className={linkClass}>
            2S Uniform cho chuỗi phòng tập
          </Link>
          : Staff Uniform cho đội ngũ, Member Uniform cho hội viên. Studio Jumping nhỏ có thể bắt đầu với áo HLV, khi nhu
          cầu rõ hơn thì mở rộng sang áo lớp, áo cộng đồng hoặc merchandise.
        </p>

        <H3 id="dat-them-khong-lech">2.3 Dễ cấp phát và đặt bổ sung</H3>
        <p className="leading-7">
          Studio tuyển thêm HLV, mở lớp mới, hay đơn giản là áo cũ đã đến lúc thay. Nếu ngay lần đầu đã lưu mã màu, file
          logo, form áo và thông tin đơn hàng, lần sau chỉ cần gửi lại hồ sơ cũ. Vì vậy nên xem đồng phục là một hệ thống,
          không phải đơn hàng làm xong là thôi.
        </p>
        <p className="leading-7">
          Có hai chuyện nhỏ nên thống nhất từ đầu. Thứ nhất, HLV dạy nhiều ca thì khó giặt khô kịp mỗi tối, nên mỗi người
          cần vài áo để thay giữa các ca và xoay vòng. Thứ hai, với HLV bán thời gian hoặc cộng tác viên, studio có cấp áo
          không và áo xử lý thế nào khi họ nghỉ.
        </p>

        <H3 id="ao-lop-gan-ket">2.4 Mở rộng áo hội viên và cộng đồng</H3>
        <p className="leading-7">
          Khi tập hằng ngày, hội viên Jumping thường mặc đồ riêng. Áo nhóm hợp nhất với những dịp đặc biệt: ngày hội, đồng
          diễn, buổi tập ngoài trời, ảnh kỷ niệm. Mẫu cho hội viên nên dễ mặc, nhận diện rõ, nhưng không cần phân vai chi
          tiết như áo HLV.
        </p>
        <p className="leading-7">
          Nên để hội viên tự chọn mua thay vì bắt buộc. Người mới tập dễ thấy mình bị ép nếu cả lớp phải mua cùng một bộ.
          Nếu muốn hội viên mới có đồ tập phù hợp ngay từ đầu, studio có thể cân nhắc tặng một chiếc áo khi đăng ký gói
          tập.
        </p>
        <div className="mx-auto mt-4 w-full">
          <Figure
            src={`/jumping/jump24.jpg`}
            alt="Hội viên lớp Jumping mặc áo thun thể thao đen phối cam đồng bộ, tập trên trampoline trong phòng tập"
            caption="Áo thun phối màu theo nhận diện giúp cả lớp Jumping trông đồng bộ khi tập trong phòng."
            width={2560}
            height={1707}
            sizes="(max-width: 1536px) 100vw, 1536px"
          />
        </div>
      </Section>

      {/* 3 */}
      <Section id="cac-mau-dong-phuc-jumping" title="3. Các mẫu đồng phục, áo tập Jumping Trampoline phổ biến">
        <p className="leading-7">
          Các mẫu dưới đây được chọn từ danh mục đồng phục Gym và thể thao của Univi, sau đó điều chỉnh form, chất liệu và
          màu theo từng studio.
        </p>

        <H3 id="ao-tanktop">3.1 Áo tanktop hoặc áo ba lỗ</H3>
        <p className="leading-7">
          Tanktop thoáng vai và cánh tay, cho hình ảnh năng động. Dù vậy, không phải HLV nào cũng thích mặc, cũng không
          phải studio nào cũng cho phép. Trước khi chốt, hãy kiểm tra độ che phủ, cảm giác ở vùng nách và hỏi người mặc
          xem họ có tự tin khi lên video hay đứng trước học viên không.
        </p>
        <div className="mx-auto mt-4 w-full">
          <Figure
            src={'/jumping/jump-fitness-fastival.png'}
            alt="Tanktop trắng in thông điệp Jump Higher – Live Stronger của Jumping Festival 2025, học viên tập trên trampoline ngoài trời"
            caption="Tanktop in thông điệp Univi may cho Jumping Festival 2025 của Instructor Jumping Fitness."
            width={1254}
            height={1254}
            sizes="(max-width: 1536px) 100vw, 1536px"
          />
        </div>

        <H3 id="ao-thun-tay-ngan">3.2 Áo thun thể thao tay ngắn</H3>
        <p className="leading-7">
          Đây là lựa chọn an toàn để bắt đầu vì che phủ vừa phải và dễ đồng bộ cho cả đội. Mẫu nào hợp với lớp Jumping
          của bạn thì cần thử form thực tế; các mã mẫu ở{' '}
          <a href="#mau-ao-tham-khao" className={linkClass}>
            mục 3.8
          </a>{' '}
          chỉ là điểm xuất phát.
        </p>

        <H3 id="ao-croptop">3.3 Áo croptop hoặc thiết kế nữ</H3>
        <p className="leading-7">
          Croptop hợp với lớp nữ hoặc nhóm muốn hình ảnh trẻ trung. Cần chốt rõ áo ngắn đến đâu, có bị xộc lên khi bật
          nhảy không và phối với quần nào. Lớp có nhiều vóc dáng thì nên có thêm phương án áo thun hoặc form dài hơn, để
          ai cũng chọn được kiểu mình thấy thoải mái.
        </p>

        <H3 id="ao-hlv-instructor">3.4 Áo HLV/Instructor</H3>
        <p className="leading-7">
          Áo HLV cần ba điều: đứng cuối lớp vẫn nhận ra, mặc cả ca dạy không khó chịu và khớp với bộ nhận diện studio. Áo
          HLV có thể dùng cùng màu nền với áo hội viên, chỉ khác vị trí logo, chi tiết phối hoặc dòng chữ ghi vai trò. HLV
          thường xuyên quay video nên mặc thử áo mẫu trước khi chốt số lượng.
        </p>
        <div className="mx-auto mt-4 w-full">
          <Figure
            src={`https://live.staticflickr.com/65535/55326672543_a0814dde37_b.jpg`}
            alt="HLV Funfit mặc áo đồng phục đen in logo dẫn bài tập cho đội ngũ ngoài trời"
            caption="Áo HLV màu đen in logo giúp người dẫn bài nổi bật trước cả nhóm (Funfit)."
            width={1024}
            height={1024}
            sizes="(max-width: 1536px) 100vw, 1536px"
          />
        </div>

        <H3 id="quan-phoi-bo">3.5 Quần và trang phục phối bộ</H3>
        <p className="leading-7">
          Nên xem quần cùng lúc với áo, vì học viên nhìn thấy cả bộ khi HLV bật nhảy và xoay người. Chất liệu và độ nén
          của quần cần được Univi xác nhận theo từng mẫu cụ thể. Khi trao đổi, hãy nói rõ bạn cần chỉ áo, bộ áo quần hay
          cả hệ trang phục cho sự kiện.
        </p>

        <H3 id="ao-dong-dien">3.6 Áo đồng diễn và festival</H3>
        <p className="leading-7">
          Đồng diễn là lúc đồng phục được nhìn thấy nhiều nhất: hàng trăm người cùng nhảy trên sân khấu, xuất hiện trong
          ảnh tổng và video. Logo nên in cả trước và sau để chụp từ hướng nào cũng thấy thương hiệu và thông điệp chương
          trình. Với Jumping Festival 2025, ban tổ chức chọn tanktop do Univi may, in logo hai mặt (xem{' '}
          <a href="#du-an" className={linkClass}>
            mục 8
          </a>
          ).
        </p>
        <p className="leading-7">
          Sự kiện có hạn chót cố định, nên hãy chốt mẫu và thu size sớm. Người tham gia đến từ nhiều lớp, nhiều vóc dáng,
          vì vậy bảng size cần đủ rộng.
        </p>
        <div className="mx-auto mt-4 w-full">
          <Figure
            src={`https://live.staticflickr.com/65535/55225684926_b88d826ed8_b.jpg`}
            alt="Đông đảo hội viên New Body Fit mặc đồng phục đen tập luyện ngoài trời tại sự kiện FitCamp"
            caption="Đồng phục cùng màu giúp hàng trăm người tham gia FitCamp của New Body Fit đồng bộ trong ảnh tổng."
            width={1024}
            height={1024}
            sizes="(max-width: 1536px) 100vw, 1536px"
          />
        </div>

        <H3 id="ao-lop-su-kien">3.7 Đồng phục lớp và sự kiện</H3>
        <p className="leading-7">
          Lớp tập nhóm thường chọn một mẫu áo chung, in logo ở ngực hoặc lưng, thêm tên lớp hoặc thông điệp sự kiện. Nếu dự
          kiến đặt nhiều đợt, hãy lưu lại maket đã duyệt, mã màu, vị trí in và bảng size để các đợt sau không bị lệch.
        </p>

        <H3 id="mau-ao-tham-khao">3.8 Mẫu áo tập tham khảo cho lớp Jumping</H3>
        <p className="leading-7">
          Các mẫu dưới đây chia theo kiểu cổ, mỗi nhóm hiện vài mẫu đại diện. Chọn một mã mẫu để xem nhanh, bấm “Xem thêm”
          nếu muốn xem đủ, sau đó gửi yêu cầu để Univi phối lại theo màu và logo của studio.
        </p>
        <div className="mt-4">
          <GymMockupCollection previewCount={3} sourceLabel="Đồng phục Jumping" />
        </div>
        <div className="mt-6 flex flex-col items-start gap-3 rounded-lg border border-[#105d97]/20 bg-[#105d97]/[0.03] p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm leading-6 text-gray-700 md:text-base">
            Đã có logo và màu thương hiệu? Gửi cho Univi để nhận bản phối màu áo tập Jumping theo nhận diện studio.
          </p>
          <PrimaryButton onClick={() => setOpen(true)}>Yêu cầu phối màu</PrimaryButton>
        </div>
      </Section>

      {/* 4 */}
      <Section id="chon-theo-doi-tuong" title="4. Chọn đồng phục theo từng đối tượng sử dụng">
        <H3 id="chu-studio">4.1 Chủ studio và nhân sự vận hành</H3>
        <p className="leading-7">
          Chủ studio cần một hệ hình ảnh quản lý được. Câu hỏi đầu tiên nên là: ai mặc hằng ngày, ai chỉ mặc khi dạy
          Jumping, ai cần mẫu lịch sự hơn để đón khách và tư vấn? Trả lời xong thì dựng một bộ nhận diện chung, rồi chia
          biến thể theo vai trò. Chuỗi có nhiều bộ môn (Jumping,{' '}
          <Link href="/dong-phuc-pilates" className={linkClass}>
            Pilates
          </Link>
          ,{' '}
          <Link href="/dong-phuc-yoga" className={linkClass}>
            Yoga
          </Link>
          , Cycling...) có thể chọn vải khác nhau cho từng môn mà vẫn giữ chung một nhận diện.
        </p>
        <p className="leading-7">
          Studio có nhiều cơ sở nên lưu lại thiết kế đã duyệt, file logo, màu vải, kỹ thuật in/thêu và quy ước size. Nếu
          muốn mở rộng đồng phục ra ngoài lớp Jumping, bạn có thể tham khảo{' '}
          <Link href="/dong-phuc-gym" className={linkClass}>
            giải pháp đồng phục phòng tập cho Gym và Fitness
          </Link>
          .
        </p>
        <div className="mx-auto mt-4 w-full">
          <Figure
            src={`https://live.staticflickr.com/65535/55223739725_830fba3726_b.jpg`}
            alt="Nhân sự FitCaree mặc áo đen in chữ FitCaree Team ở lưng trong buổi họp toàn hệ thống"
            caption="Áo nhân sự in tên đội ở lưng giúp nhận diện đội ngũ FitCaree trong sự kiện nội bộ."
            width={1024}
            height={683}
            sizes="(max-width: 1536px) 100vw, 1536px"
          />
        </div>

        <H3 id="nhuong-quyen">4.2 Hệ thống nhượng quyền và chuỗi nhiều điểm</H3>
        <p className="leading-7">
          Nhiều hệ thống Jumping mở rộng bằng nhượng quyền. Điểm mới mở nhanh, người vận hành thường là đối tác mới được
          đào tạo. Bài toán đồng phục ở đây là làm sao điểm mở sau vẫn mặc giống điểm đầu tiên.
        </p>
        <p className="leading-7">
          Cách làm gọn là chốt một bộ đồng phục chuẩn cho mỗi điểm, ví dụ vài áo HLV và một áo quản lý, rồi lưu mẫu, mã
          màu, bảng size. Mỗi lần mở điểm chỉ cần đặt lại theo bộ này. Hệ thống cũng nên quy định rõ ai đặt và ai trả: văn
          phòng hệ thống hay chủ điểm.
        </p>

        <H3 id="diem-tap-nho">4.3 Điểm tập nhỏ, chủ kiêm HLV</H3>
        <p className="leading-7">
          Ở nhiều điểm tập nhỏ, một người vừa là chủ, vừa đứng lớp, vừa tự bỏ tiền mua áo. Ngân sách có hạn thì không cần
          làm cả hệ một lúc. Bạn có thể bắt đầu từ mẫu và vải có sẵn (nhận đơn từ 10 sản phẩm) cho mình và vài HLV, ưu
          tiên chiếc áo dạy nhiều ca vẫn thoải mái và lên video gọn gàng. Thời điểm hợp lý là trước khai trương hoặc trước
          khi quay video chiêu sinh.
        </p>

        <H3 id="hlv-instructor">4.4 HLV/Instructor Jumping</H3>
        <p className="leading-7">
          HLV cần chiếc áo theo kịp động tác thị phạm: không cấn, không kéo, không xộc vạt giữa chừng. Những lỗi này chỉ lộ
          ra khi mặc thử và vận động thật. Nhìn tên vải hay ảnh mockup thì không biết được.
        </p>
        <p className="leading-7">
          HLV cũng là gương mặt của studio trong lớp. Logo cần đủ rõ khi đứng trước học viên nhưng không to đến mức mất cân
          đối hay vướng khi vận động. HLV có thương hiệu cá nhân hoặc phụ trách lớp riêng có thể thêm tên lớp ở vị trí phụ,
          sau khi đã thống nhất với nhận diện chung.
        </p>
        <p className="leading-7">
          Áo không đẹp hoặc không vừa là lý do phổ biến khiến HLV ngại mặc đồng phục. Hãy cho HLV mặc thử và góp ý, hoặc
          cho chọn giữa hai kiểu như tanktop và áo thun, để áo được mặc thật chứ không nằm trong tủ. HLV tự mở lớp tại nhà
          hay khu dân cư thường tự mua áo với số lượng ít. Áo của họ có thể mang tên lớp hoặc thương hiệu cá nhân.
        </p>

        <H3 id="hoi-vien">4.5 Hội viên</H3>
        <p className="leading-7">
          Hội viên quan tâm áo mặc có dễ chịu không, kiểu dáng có dễ dùng không, mặc vào có thấy mình là một phần của lớp
          không. Đừng bắt hội viên mặc y mẫu HLV. Giữ chung màu và logo là đủ, form và kiểu áo có thể khác.
        </p>
        <p className="leading-7">
          Hội viên Jumping phần lớn là nữ, từ các bạn trẻ đến phụ nữ trung niên, nhiều người mới bắt đầu tập. Form áo vì
          thế cần vừa nhiều dáng người, không chỉ dáng thon.
        </p>

        <H3 id="lop-tap-nhom">4.6 Lớp tập nhóm và cộng đồng</H3>
        <p className="leading-7">
          Người gom đơn cần một quy trình gọn: chọn mẫu, thống nhất màu, nhận mockup, thu size, rà tên và chốt số lượng.
          Lớp ít người hoặc nhiều vóc dáng khác nhau thì nên chọn mẫu dễ mặc, gửi bảng size rõ ràng và cho mọi người thời
          gian kiểm tra lại lựa chọn của mình.
        </p>

        <H3 id="doi-bieu-dien">4.7 Đội biểu diễn và sự kiện</H3>
        <p className="leading-7">
          Đội biểu diễn cần nổi bật trên ảnh và video. Màu, hình in và chi tiết phối vẫn nên duyệt trên áo mẫu, tốt nhất là
          cho cả đội đứng cạnh nhau để xem tổng thể có cân không. Còn áo lên đèn sân khấu trông thế nào thì phải thử tại
          chỗ, vì mỗi hệ đèn cho một kết quả khác.
        </p>
        <div className="mx-auto mt-4 w-full">
          <Figure
            src={'https://live.staticflickr.com/65535/55223495193_420c97e39d_b.jpg'}
            alt="Đội ngũ FitCaree mặc đồng phục đen đồng bộ chụp ảnh tập thể ngoài trời"
            caption="Đồng phục cùng màu giúp đội ngũ FitCaree đồng bộ trong ảnh tập thể."
            width={1024}
            height={683}
            sizes="(max-width: 1536px) 100vw, 1536px"
          />
        </div>
      </Section>

      {/* 5 */}
      <Section id="chat-lieu" title="5. Cách chọn chất liệu may đồng phục, áo tập Jumping">
        <p className="leading-7">
          Vải nên chọn theo cảm giác mặc, cường độ vận động, không gian studio và người sử dụng. Univi hiện có năm dòng vải
          chuẩn:
        </p>
        <div className="my-4">
          <ResponsiveTable
            caption="Năm dòng vải chuẩn của Univi"
            headers={['Dòng vải', 'Thành phần', 'Định lượng', 'Khi nào nên cân nhắc cho Jumping']}
            rows={fabricRows}
          />
        </div>
        <p className="leading-7">
          Thông số lấy từ{' '}
          <Link href="/chat-lieu-vai" className={linkClass}>
            hệ thống chất liệu thể thao Univi
          </Link>
          .{' '}
          <Link href="/cong-nghe-uni-dry" className={linkClass}>
            UNI DRY
          </Link>{' '}
          là tên một công nghệ, không phải dòng vải riêng.
        </p>

        <H3 id="chon-theo-cam-giac">5.1 Chọn theo cảm giác mặc</H3>
        <p className="leading-7">
          HLV mặc nhiều giờ liền và thích bề mặt mềm, mát thì nên thử UNI SUPERCOOL trước. Lớp vận động liên tục, cần áo
          nhẹ và nhanh khô thì UNI QUICKDRY hoặc UNI AIR đáng để so sánh. Đây là gợi ý để bắt đầu thử. Không có dòng vải
          nào hợp với tất cả mọi người.
        </p>

        <H3 id="chon-theo-do-thoang">5.2 Chọn theo độ thoáng và quản lý ẩm</H3>
        <p className="leading-7">
          Phòng tập Jumping đông người thường khá nóng. Khi so sánh vải, hãy để ý định lượng, cấu trúc bề mặt, khả năng
          thoát hơi ẩm và cảm giác áo lúc đang vận động. Cách chắc nhất vẫn là mặc thử và vận động thật.
        </p>

        <H3 id="chon-theo-co-gian">5.3 Chọn theo độ co giãn và hồi form</H3>
        <p className="leading-7">
          Cả năm dòng vải đều có Elastane, tỷ lệ từ 7% đến 14%. Nhưng áo co giãn tốt và giữ form lâu hay không còn tùy cấu
          trúc vải, rập và cách may. Tỷ lệ Elastane chỉ là một phần của câu chuyện.
        </p>

        <H3 id="mac-thu">5.4 Xem và duyệt mẫu trước khi sản xuất</H3>
        <p className="leading-7">
          Hãy cầm mẫu vải, mặc thử áo hoặc duyệt áo mẫu trước khi chốt. Lúc thử, làm đúng các động tác trong lớp: nâng
          tay, nghiêng người, bật nhẹ, xoay thân và đứng ở tư thế giảng dạy. Áo mẫu không thay được khâu kiểm tra sau sản
          xuất, nhưng giúp phát hiện sớm lỗi form và những chỗ gây khó chịu.
        </p>

        <H3 id="chi-tiet-dong-vai">5.5 Xem chi tiết từng dòng vải</H3>
        <p className="leading-7">
          Chọn một dòng vải để xem đặc tính, ứng dụng và các mẫu áo phù hợp trên trang chất liệu.
        </p>
        <div className="mt-4">
          <FabricCards />
        </div>
      </Section>

      {/* 6 */}
      <Section id="logo-mau-sac" title="6. Thiết kế logo và màu sắc đồng phục">
        <H3 id="phoi-mau">6.1 Phối màu theo nhận diện studio</H3>
        <p className="leading-7">
          Bắt đầu từ mã màu thương hiệu, màu chủ đạo trong không gian studio và màu trang phục HLV đang mặc.{' '}
          <Link href="/bang-mau" className={linkClass}>
            Bảng màu vải Univi
          </Link>{' '}
          giúp đối chiếu nhanh, nhưng màu trên màn hình luôn lệch ít nhiều so với vải thật, nên vẫn cần xem mẫu vải.
        </p>
        <p className="leading-7">
          Nếu sẽ đặt nhiều đợt, hãy lưu mã màu và maket đã duyệt, đừng chỉ lưu ảnh chụp màn hình. Logo nhiều màu cần thử
          trên cả nền sáng lẫn nền tối. Logo tối giản thì chú ý độ tương phản và khoảng trống quanh logo.
        </p>
        <p className="leading-7">
          Màu tối, nhất là đen, che vệt mồ hôi tốt hơn màu sáng nên hợp với áo HLV mặc hằng ngày. Áo đồng diễn thì ngược
          lại: màu tươi hoặc màu chủ đạo của thương hiệu sẽ nổi hơn trong ảnh tổng.
        </p>

        <H3 id="vi-tri-logo">6.2 Vị trí logo theo vai trò</H3>
        <BulletList
          items={[
            <>
              <strong>Logo ngực:</strong> gọn, nhận diện tốt ở khoảng cách gần; logo nhỏ trước ngực hợp với áo mặc hằng
              ngày.
            </>,
            <>
              <strong>Logo lưng:</strong> dễ thấy trong ảnh lớp hoặc khi HLV đứng trước học viên.
            </>,
            <>
              <strong>Logo trước và sau:</strong> hợp với áo sự kiện, đồng diễn, khi ảnh được chụp từ nhiều hướng.
            </>,
            <>
              <strong>Tên lớp hoặc tên HLV:</strong> là chi tiết phụ, chỉ thêm khi thật sự cần cho việc quản lý hoặc xây
              dựng cộng đồng.
            </>,
          ]}
        />
        <p className="leading-7">
          Ví dụ, studio có thể dùng logo ngực cho áo HLV và logo lưng cỡ lớn cho áo cộng đồng. Đây chỉ là một cách phối,
          không phải công thức bắt buộc.
        </p>

        <H3 id="in-hay-theu">6.3 In hay thêu?</H3>
        <p className="leading-7">
          Univi có các kỹ thuật in PET/DTF, decal PU, in chuyển nhiệt, in nổi silicone/TPU và thêu. Logo nhiều màu, có
          hình ảnh hoặc chuyển màu thường in PET/DTF. Logo đơn sắc hợp với decal PU. Thêu hay dùng cho áo polo và đồng phục
          cần vẻ chỉn chu.
        </p>
        <p className="leading-7">
          Hình in bền đến đâu phụ thuộc vào màng PET, mực, keo, máy ép, nhiệt độ và tay nghề thợ. Vì thế, cách chắc chắn
          nhất là duyệt hình in trên áo mẫu và làm theo hướng dẫn bảo quản đi kèm.
        </p>
      </Section>

      {/* 7 */}
      <Section id="kinh-nghiem-dat-may" title="7. Kinh nghiệm đặt may cho studio và lớp tập">
        <H3 id="buoc-1">7.1 Xác định mục tiêu đặt hàng</H3>
        <p className="leading-7">
          Bạn cần áo HLV mặc hằng ngày, đồng phục nhân viên, áo lớp Jumping, áo sự kiện, hay cả hệ staff lẫn member? Câu
          trả lời sẽ quyết định mẫu áo, số lượng, mức độ cá nhân hóa và cách đặt thêm sau này.
        </p>
        <p className="leading-7">
          Nên xác định luôn mốc cần có áo. Đồng phục Jumping thường được đặt trước khai trương, khi mở điểm mới, khi tuyển
          thêm HLV, trước mùa chiêu sinh cuối năm, trước khi quay video quảng bá hoặc trước một festival. Biết mốc sớm thì
          có đủ thời gian duyệt mẫu.
        </p>

        <H3 id="buoc-2">7.2 Lập danh sách người mặc</H3>
        <p className="leading-7">
          Chia danh sách theo HLV, nhân viên, hội viên, khách dự sự kiện và đội biểu diễn. Đừng gộp tất cả thành một dòng
          “áo Jumping”, vì mỗi nhóm có thể cần form, logo và cách cấp phát khác nhau.
        </p>

        <H3 id="buoc-3">7.3 Chọn mẫu, vải và màu</H3>
        <p className="leading-7">
          Chọn ra vài phương án sản xuất được, rồi so sánh khi vận động và cảm giác mặc. Trang{' '}
          <Link href="/dong-phuc-gym" className={linkClass}>
            đồng phục Gym
          </Link>{' '}
          và{' '}
          <Link href="/dong-phuc-fitness-center" className={linkClass}>
            đồng phục Fitness Center
          </Link>{' '}
          có nhiều ví dụ về cách phân vai đồng phục để bạn tham khảo. Mẫu riêng cho Jumping thì nên trao đổi trực tiếp với
          tư vấn viên.
        </p>

        <H3 id="buoc-4">7.4 Chuẩn bị logo và yêu cầu nhận diện</H3>
        <p className="leading-7">
          Gửi file logo, màu thương hiệu, vị trí muốn in, tên lớp hoặc tên người nếu có. Nói rõ logo dùng cho áo nhân
          viên, hội viên hay sự kiện. Univi tư vấn thiết kế và concept theo nhận diện studio miễn phí.
        </p>

        <H3 id="buoc-5">7.5 Thu thập size có kiểm soát</H3>
        <p className="leading-7">
          Gửi cho mọi người cùng một bảng size, hướng dẫn đo theo cùng một cách và nhờ từng người xác nhận lại. Lớp đông
          thì người gom đơn nên lập bảng gồm họ tên, vai trò, mẫu áo, màu, size, số lượng và ghi chú. Tin nhắn rải rác
          trong nhóm chat rất dễ sót, đừng dùng nó làm nguồn duy nhất. Một biểu mẫu online gửi qua nhóm Zalo của lớp, kèm
          hướng dẫn tự đo, sẽ gọn hơn nhiều.
        </p>
        <div className="mt-4">
          <ResponsiveTable
            caption="Bảng thu size mẫu cho lớp Jumping"
            headers={['Họ tên', 'Vai trò', 'Mẫu áo', 'Màu', 'Size', 'Số lượng', 'In tên', 'Ghi chú']}
            rows={sizeSheetRows}
          />
        </div>

        <H3 id="buoc-6">7.6 Duyệt mockup và áo mẫu</H3>
        <p className="leading-7">
          Kiểm tra chính tả trên logo, màu nền, tỷ lệ và vị trí in, form áo, chi tiết may. Với đơn thiết kế riêng, cần chốt
          áo mẫu thật trước khi sản xuất cả lô. Mockup đẹp trên màn hình chưa chắc đã đẹp trên áo.
        </p>

        <H3 id="buoc-7">7.7 Xác nhận trước khi sản xuất</H3>
        <p className="leading-7">
          Rà lại lần cuối: maket, chất liệu, màu, size, số lượng, kỹ thuật in/thêu, địa chỉ giao, người nhận và yêu cầu
          đóng gói riêng nếu có. Sau khi duyệt, khách đặt cọc 50% để vào sản xuất và thanh toán phần còn lại khi nhận
          hàng. Sau bước này, xưởng lên đơn theo maket đã duyệt, lấy vải và phụ liệu, rồi cắt, may, in/thêu, là, đóng gói
          và giao hàng.
        </p>

        <H3 id="buoc-8">7.8 Lưu hồ sơ để đặt bổ sung</H3>
        <p className="leading-7">
          Lưu bản thiết kế cuối, mã màu, file logo, bảng size và ghi chú các lần duyệt. Khi studio mở thêm cơ sở, tuyển
          thêm HLV hay muốn làm thêm Member Uniform, bộ hồ sơ này giúp hai bên trao đổi nhanh hơn nhiều.
        </p>
        <p className="leading-7">
          Về số lượng, mẫu và vải có sẵn nhận đơn từ 10 sản phẩm. Đơn thiết kế riêng sẽ được tư vấn số lượng tùy theo mẫu.
          Thời gian cũng vậy: mẫu có sẵn giao nhanh, còn đơn thiết kế riêng thì Univi báo lịch cụ thể sau khi biết số lượng
          và thời điểm cần áo. Xem thêm{' '}
          <Link href="/huong-dan-dat-hang" className={linkClass}>
            hướng dẫn đặt hàng
          </Link>
          .
        </p>
      </Section>

      {/* 8 */}
      <Section id="du-an" title="8. Khách hàng đã đồng hành cùng Univi">
        <p className="leading-7">
          Univi đã may đồng phục cho nhiều phòng tập và studio có lớp Jumping hoặc lớp tập nhóm. Mỗi nơi có mô hình lớp
          học, bộ nhận diện và đội ngũ khác nhau, nên Univi không áp một mẫu chung mà tư vấn theo cách từng đơn vị vận hành.
        </p>

        <H3 id="instructor-jumping-fitness">8.1 Instructor Jumping Fitness</H3>
        <p className="leading-7">
          Trong danh sách khách hàng phòng tập và CLB của Univi, Instructor Jumping Fitness là cái tên gắn trực tiếp nhất
          với Jumping. Univi may tanktop chính thức cho Jumping Festival 2025 (tháng 4/2025) do hệ thống này tổ chức. Logo
          được in cả trước và sau để toàn bộ đội hình đồng diễn đồng bộ và mang thông điệp của chương trình. Bạn có thể xem
          phản hồi của khách tại trang{' '}
          <Link href="/feedback/he-thong-phong-tap-instructor-jumping-fitness" className={linkClass}>
            hệ thống phòng tập Instructor Jumping Fitness
          </Link>
          .
        </p>
        <div className="mt-6">
          <ArticleImageGallery images={projectGallery.images} title={projectGallery.title} />
        </div>

        <H3 id="nexfit">8.2 NEXFIT và cộng đồng Jumping</H3>
        <p className="leading-7">
          Ở NEXFIT, Jumping Trampoline là một trong các hoạt động của cộng đồng hội viên. Bộ áo của NEXFIT dùng nền đen,
          logo thương hiệu và đường may raglan, mặc được cả trong phòng tập lẫn các buổi sinh hoạt ngoài trời. Xem thêm
          hình ảnh tại trang{' '}
          <Link href="/feedback/nex-fit-club" className={linkClass}>
            feedback đồng phục NEXFIT
          </Link>
          .
        </p>
        <div className="mt-6">
          <ArticleImageGallery images={nexfitGallery.images} title={nexfitGallery.title} />
        </div>

        <H3 id="funfit">8.3 Funfit</H3>
        <p className="leading-7">
          Funfit là hệ thống phòng tập thông minh có Jumping Trampoline trong nhóm bộ môn vận động cường độ cao. Lớp ra
          nhiều mồ hôi, hệ thống lại mở thêm cơ sở liên tục, nên đồng phục phải vừa thoáng, co giãn khi bật nhảy, vừa giữ
          đúng màu và form ở mọi điểm. Univi tư vấn UNI QUICKDRY cho hội viên và hoạt động thể chất mạnh, UNI SUPERCOOL cho
          đội ngũ HLV/PT, thiết kế concept và mockup theo bộ nhận diện của Funfit. Thông số rập và màu vải được lưu lại để
          mỗi lần mở cơ sở mới, đơn đặt sau vẫn đồng bộ với lứa áo trước. Xem chi tiết tại trang{' '}
          <Link href="/feedback/feedback-funfit" className={linkClass}>
            feedback đồng phục Funfit
          </Link>
          .
        </p>
        <div className="mt-6">
          <ArticleImageGallery images={funfitGallery.images} title={funfitGallery.title} />
        </div>

        <H3 id="new-body-fit">8.4 New Body Fit</H3>
        <p className="leading-7">
          New Body Fit có nhiều bộ môn từ Gym, Fitness đến các lớp vận động cường độ cao. HLV phải thị phạm liên tục nên
          đồng phục cần co giãn, nhanh khô và giữ form gọn gàng suốt ca làm việc. Univi dùng UNI QUICKDRY và UNI
          SUPERCOOL cho đội ngũ HLV và hội viên, duyệt mẫu qua concept và mockup trước khi sản xuất, đồng thời lưu thông số
          rập và màu vải để đặt bổ sung đồng bộ khi hệ thống mở thêm chi nhánh. Trong sự kiện FitCamp, đồng phục được mặc
          cho cả phần tập Jumping trên trampoline lẫn các bài tập ngoài trời. Xem chi tiết tại trang{' '}
          <Link href="/feedback/chuoi-phong-tap-new-body-fit" className={linkClass}>
            feedback đồng phục New Body Fit
          </Link>
          .
        </p>
        <div className="mt-6">
          <ArticleImageGallery images={newBodyFitGallery.images} title={newBodyFitGallery.title} />
        </div>

        <H3 id="gofit">8.5 GoFit</H3>
        <p className="leading-7">
          Với GoFit, đồng phục được làm cho đội ngũ PT và nhân sự mặc trong buổi team building ngoài trời, nơi mọi người
          vận động liên tục nhiều giờ. Univi chọn UNI SUPERCOOL (89% Polyamide, 11% Elastane, 180 GSM) cho cảm giác mềm,
          mát và co giãn, áo nền tối giản in logo GoFit và chữ “GoFit Team” ở lưng để cả đội đồng bộ trong ảnh tập thể. Xem
          chi tiết tại trang{' '}
          <Link href="/feedback/chuoi-phong-tap-gofit" className={linkClass}>
            feedback đồng phục GoFit
          </Link>
          .
        </p>
        <div className="mt-6">
          <ArticleImageGallery images={goFitGallery.images} title={goFitGallery.title} />
        </div>

        <H3 id="phong-tap-khac">8.6 Các phòng tập, studio khác</H3>
        <p className="leading-7">
          Fit Club,{' '}
          <Link href="/feedback/feedback-fitcaree" className={linkClass}>
            FitCaree
          </Link>{' '}
          và{' '}
          <Link href="/feedback/chuoi-phong-tap-zenfit" className={linkClass}>
            Zenfit
          </Link>{' '}
          cũng là những phòng tập, studio đã chọn Univi may đồng phục.
        </p>
        <p className="leading-7">
          Nếu muốn xem thêm hình ảnh thực tế, bạn có thể tham khảo{' '}
          <Link href="/ho-so-nang-luc" className={linkClass}>
            hồ sơ năng lực
          </Link>{' '}
          của Univi hoặc liên hệ trực tiếp để nhận ảnh mẫu phù hợp với mô hình studio của mình.
        </p>
      </Section>

      {/* 9 */}
      <Section id="vi-sao-chon-univi" title="9. Vì sao nên chọn Univi?">
        <H3 id="tu-duy-giai-phap">9.1 Tư duy giải pháp B2B</H3>
        <p className="leading-7">
          Univi không dừng ở việc “in logo lên áo”. Với một studio, đồng phục có thể gồm áo nhân viên, áo HLV/Instructor,
          áo hội viên, áo lớp và cả những lần đặt thêm về sau. Univi bắt đầu bằng việc tìm hiểu ai mặc, mặc trong bối cảnh
          nào và studio muốn thể hiện điều gì, rồi mới đề xuất sản phẩm.
        </p>

        <H3 id="vai-co-thong-so">9.2 Hệ thống chất liệu thể thao rõ ràng</H3>
        <p className="leading-7">
          Năm dòng vải chuẩn đều có thành phần và định lượng cụ thể, nên cuộc trao đổi bắt đầu từ thông số thật thay vì
          những tên gọi chung chung. Khách hàng được xem mẫu vải, so sánh bề mặt và chọn theo nhu cầu.
        </p>

        <H3 id="san-xuat-tai-xuong">9.3 Năng lực sản xuất và bộ phận chuyên trách</H3>
        <p className="leading-7">
          Univi hoạt động từ năm {FOUNDED_YEAR}, đến nay đã có {YEARS_OF_EXPERIENCE}+ năm kinh nghiệm, xưởng chính rộng 2.000 m², công suất 100.000 sản
          phẩm mỗi tháng và đã phục vụ hơn 500 doanh nghiệp, phòng tập, CLB.
        </p>
        <p className="leading-7">
          Xưởng có các bộ phận riêng cho điều phối, mẫu và kỹ thuật, in/ép, may, hoàn thiện và QC. Kỹ thuật in/thêu được
          chọn theo logo và loại áo của từng đơn.
        </p>
        <div className="mt-4 w-full overflow-hidden rounded-lg border border-gray-200">
          <iframe
            className="aspect-video w-full"
            src="https://www.youtube.com/embed/ljbyhOmCJJY"
            title="Xưởng may đồng phục Univi – công suất 100.000 áo/tháng"
            loading="lazy"
            allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        </div>

        <H3 id="duyet-ao-mau">9.4 Duyệt áo mẫu trước khi sản xuất</H3>
        <p className="leading-7">
          Khách nhận áo mẫu để kiểm tra form, đường may, màu và logo trước khi Univi sản xuất cả đơn. Với Jumping, đây là
          lúc HLV hoặc đại diện lớp mặc thử, nâng tay, bật nhảy và chỉ ra chỗ nào cần chỉnh.
        </p>

        <H3 id="duyet-mau-luu-thong-so">9.5 Lưu mẫu chuẩn cho các lần đặt sau</H3>
        <p className="leading-7">
          Univi lưu file thiết kế, mã màu và bảng size của từng khách. Khi chuỗi mở điểm mới hoặc studio tuyển thêm HLV,
          đơn đặt sau khớp màu và form với lần trước, không phải làm lại từ đầu.
        </p>

        <H3 id="nhieu-nhom-khach">9.6 Phục vụ được nhiều nhóm khách hàng</H3>
        <p className="leading-7">
          Chủ studio có thể bắt đầu với đội HLV rồi mở rộng sang hội viên. HLV có thể cần mẫu riêng theo vai trò. Lớp tập
          nhóm cần bảng size và logo thống nhất. Ban tổ chức đồng diễn cần hàng trăm người đồng bộ và giao đúng hạn. Bốn
          nhu cầu này khác nhau nên Univi tư vấn riêng cho từng nhu cầu thay vì đưa một mẫu áo cho tất cả.
        </p>
        <p className="leading-7">
          Muốn tìm hiểu thêm về cách Univi sản xuất và kiểm soát chất lượng, bạn có thể xem{' '}
          <Link href="/xuong-may-dong-phuc-univi" className={linkClass}>
            xưởng sản xuất đồng phục Univi
          </Link>
          .
        </p>
      </Section>

      {/* 10 */}
      <Section id="faq" title="10. Câu hỏi thường gặp về đồng phục Jumping Trampoline">
        <div className="space-y-3">
          {jumpingFaqs.map(([q, a]) => (
            <details key={q} className="group rounded-lg border border-gray-200 bg-white">
              <summary className="flex min-h-[44px] cursor-pointer items-center px-4 py-3 font-semibold text-gray-900">{q}</summary>
              <p className="border-t border-gray-100 px-4 py-3 text-sm leading-6 text-gray-700 md:text-base">{a}</p>
            </details>
          ))}
        </div>
      </Section>

      <Section id="ket-luan" title="Kết luận">
        <p className="leading-7">
          Đồng phục Jumping Trampoline nên được làm từ chuyển động thật của lớp học và cách studio vận hành thật. Chủ studio
          cần một hệ nhận diện quản lý được. HLV cần áo thoải mái, chuyên nghiệp khi thị phạm. Lớp tập nhóm và ban tổ chức
          đồng diễn cần quy trình chọn mẫu, gom size và duyệt thiết kế rõ ràng. Tách đúng ba nhu cầu này thì một bộ đồng
          phục có thể phục vụ cả đội ngũ, hội viên lẫn cộng đồng mà vẫn giữ chung một hình ảnh thương hiệu.
        </p>
      </Section>

      <section aria-labelledby="jumping-cta-title" className="mt-4 rounded-xl p-5 text-white md:p-8" style={{ backgroundColor: BRAND }}>
        <p className="text-base font-semibold uppercase tracking-[0.15em] text-blue-100">Your uniform, your brand!</p>
        <h2 id="jumping-cta-title" className="mt-1 text-xl font-semibold tracking-tight md:text-2xl">
          Xây dựng hình ảnh studio Jumping chuyên nghiệp cùng đồng phục Univi
        </h2>
        <p className="mt-3 leading-7 text-blue-50">
          Nếu bạn cần tư vấn{' '}
          <Link href="/lien-he" className="font-semibold text-white underline underline-offset-2 hover:text-blue-100">
            thiết kế đồng phục thể thao theo nhận diện studio
          </Link>
          , hãy gửi cho Univi logo, số lượng dự kiến, nhóm người mặc và bối cảnh sử dụng. Univi sẽ cùng bạn chọn mẫu, chất
          liệu, kỹ thuật in logo và lên quy trình duyệt mẫu phù hợp.
        </p>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-[#105d97] hover:bg-blue-50"
          >
            Nhận tư vấn
          </button>
          <a
            href="#cac-mau-dong-phuc-jumping"
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-white/60 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
          >
            Xem mẫu áo
          </a>
        </div>
        <div className="mt-5 grid gap-1 text-sm text-blue-50">
          <p>
            <span className="font-semibold">Văn phòng:</span> Nhà D14, ngõ 180 đường Thanh Bình, phường Hà Đông, thành phố Hà Nội · giao hàng toàn quốc
          </p>
          <p>
            <span className="font-semibold">Hotline/Zalo:</span> 0834.204.999 · 0961.567.997
          </p>
        </div>
      </section>

      {/* Khối tự động theo silo Jumping — chỉ hiện khi có bài viết chọn chủ đề "Jumping Trampoline" */}
      {siloPosts && (
        <Section id="bai-viet-lien-quan" title="Bài viết liên quan" className="mt-6">
          <SiloRelatedPosts data={siloPosts} bare id="bai-viet-cung-chu-de-jumping" />
        </Section>
      )}

      <ContactForm source="Đồng phục Jumping - Nhận tư vấn" isModal isOpen={open} onClose={() => setOpen(false)} />
    </div>
  );
}
