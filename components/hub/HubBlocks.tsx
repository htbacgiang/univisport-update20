// Khối dùng chung cho trang hub (/cam-nang, /cam-nang/<hub>, /tin-tuc) và /chat-lieu-vai.
// Mọi khối chỉ render khi có dữ liệu: không tiêu đề rỗng, không chữ giữ chỗ ra trang public.
import { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import Image from "next/image";

// Popup ContactForm (components/header/ContactForm.tsx) — tải khi người dùng bấm CTA.
const ContactFormPopup = dynamic(() => import("../header/ContactForm"), { ssr: false });

export type HubCard = {
  url: string;
  title: string;
  description?: string;
  published?: string;
  publishedISO?: string;
  kindLabel?: string;
  thumbnail?: string | null;
};
export type Crumb = { name: string; url: string };
export type GuideSection = { heading: string; paragraphs: string[] };
export type ComparisonTable = { caption: string; columns: string[]; rows: string[][] } | null;
export type Faq = { question: string; answer: string };

const SITE = "https://dongphucunivi.com";

/** Breadcrumb hiển thị: Trang chủ › … › mục cuối (trang hiện tại, không link). Khớp với breadcrumbJsonLd(). */
export function HubBreadcrumb({ trail }: { trail: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-2">
      <ol className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-gray-500">
        <li>
          <Link href="/" className="hover:text-[#105d97] transition-colors">Trang chủ</Link>
        </li>
        {trail.map((c, i) => (
          <li key={c.url} className="flex items-center gap-1.5">
            <span aria-hidden="true" className="text-gray-400">›</span>
            {i === trail.length - 1 ? (
              <span className="text-gray-700 font-medium" aria-current="page">{c.name}</span>
            ) : (
              <Link href={c.url} className="hover:text-[#105d97] transition-colors">{c.name}</Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function breadcrumbJsonLd(trail: Crumb[], id?: string) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    ...(id ? { "@id": id } : {}),
    itemListElement: [{ name: "Trang chủ", url: "/" }, ...trail].map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: c.url === "/" ? SITE : `${SITE}${c.url}`,
    })),
  };
}

export function faqJsonLd(faq: Faq[], id?: string) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    ...(id ? { "@id": id } : {}),
    mainEntity: faq.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };
}

export function HubIntro({ paragraphs }: { paragraphs: string[] }) {
  if (!paragraphs || !paragraphs.length) return null;
  return (
    <div className="mt-3 max-w-3xl space-y-3 text-[15px] leading-7 text-gray-700">
      {paragraphs.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </div>
  );
}

export type ServiceAction = "contact-form";

/**
 * CTA tới trang dịch vụ của hub. action "contact-form": vẫn là <a href> thật (crawl được, chạy cả khi không có JS),
 * nhưng bấm sẽ mở popup ContactForm tại chỗ. Popup chỉ tải khi bấm (next/dynamic, không SSR).
 */
export function ServiceCta({
  href,
  label,
  variant = "inline",
  action,
  source,
  className,
}: {
  href?: string | null;
  label?: string | null;
  variant?: "inline" | "box";
  action?: ServiceAction | null;
  source?: string;
  className?: string;
}) {
  const [formOpen, setFormOpen] = useState(false);
  // Đã bấm lần nào chưa: chỉ tải popup sau lần bấm đầu, rồi GIỮ render (chỉ đổi isOpen). ContactForm mở khoá cuộn trang
  // (overflow trên html/body) khi nhận isOpen=false; nếu gỡ component lúc đóng thì bước đó không chạy → trang kẹt cuộn.
  const [formLoaded, setFormLoaded] = useState(false);
  if (!href || !label) return null;
  const onClick =
    action === "contact-form"
      ? (e: React.MouseEvent<HTMLAnchorElement>) => {
          e.preventDefault();
          setFormLoaded(true);
          setFormOpen(true);
        }
      : undefined;
  const popup =
    action === "contact-form" && formLoaded ? (
      // autoCloseSeconds={0}: không tự đóng sau 20 giây (người dùng tự mở để điền form), không hiện đếm ngược.
      <ContactFormPopup
        source={source || label}
        isModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        autoCloseSeconds={0}
      />
    ) : null;
  if (variant === "box") {
    return (
      <div className={className ?? "mt-10 rounded-2xl bg-gradient-to-r from-[#031B4E] via-[#0B346A] to-[#105D97] p-6 text-white md:p-8"}>
        <Link
          href={href}
          onClick={onClick}
          className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-[#0B1E48] shadow-md transition hover:bg-blue-50"
        >
          {label} <span aria-hidden="true">→</span>
        </Link>
        {popup}
      </div>
    );
  }
  return (
    <p className={className ?? "mt-4"}>
      <Link
        href={href}
        onClick={onClick}
        className="inline-flex items-center gap-2 rounded-xl bg-[#105d97] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0B1E48]"
      >
        {label} <span aria-hidden="true">→</span>
      </Link>
      {popup}
    </p>
  );
}

/**
 * Lưới card bài (ảnh thumbnail 16:9 + tiêu đề + mô tả + ngày đăng), cùng kiểu với /bai-viet.
 * priorityFirst: ảnh card đầu tải ngay (ảnh lớn đầu danh sách); các ảnh khác lazy (mặc định của next/image).
 */
export function HubPostCards({
  posts,
  headingLevel = "h3",
  priorityFirst = false,
  gridClassName = "lg:grid-cols-3",
}: {
  posts: HubCard[];
  headingLevel?: "h3" | "h4";
  priorityFirst?: boolean;
  /** Số cột trên màn lớn (class Tailwind viết đầy đủ để không bị purge). */
  gridClassName?: "lg:grid-cols-3" | "lg:grid-cols-4";
}) {
  if (!posts || !posts.length) return null;
  const H = headingLevel;
  return (
    <ul className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${gridClassName} md:gap-5`}>
      {posts.map((p, i) => (
        <li key={p.url}>
          <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md">
            <Link href={p.url} className="relative block aspect-video overflow-hidden bg-slate-100" tabIndex={-1} aria-hidden="true">
              {p.thumbnail ? (
                <Image
                  src={p.thumbnail}
                  alt={p.title}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                  {...(priorityFirst && i === 0 ? { priority: true } : {})}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-blue-100 to-sky-100">
                  <span className="text-3xl text-[#105d97]">📄</span>
                </div>
              )}
            </Link>
            <div className="flex flex-1 flex-col p-4">
              {p.kindLabel && (
                <span className="mb-2 self-start rounded-full bg-[#105d97]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#105d97]">
                  {p.kindLabel}
                </span>
              )}
              <H className="line-clamp-2 text-[15px] font-semibold leading-snug text-gray-900 transition-colors group-hover:text-[#105d97]">
                <Link href={p.url}>{p.title}</Link>
              </H>
              {p.description && <p className="mt-2 line-clamp-3 text-sm leading-6 text-gray-600">{p.description}</p>}
              {p.published && (
                <p className="mt-auto pt-3 text-xs text-gray-400">
                  Ngày đăng: <time dateTime={p.publishedISO}>{p.published}</time>
                </p>
              )}
            </div>
          </article>
        </li>
      ))}
    </ul>
  );
}

export function HubSection({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-10">
      <h2 id={id} className="mb-4 text-lg font-bold leading-tight text-[#0B1E48] md:text-xl">{title}</h2>
      {children}
    </section>
  );
}

export function HubGuide({ sections }: { sections: GuideSection[] }) {
  if (!sections || !sections.length) return null;
  return (
    <div className="mt-10 max-w-3xl space-y-8">
      {sections.map((s, i) => (
        <section key={i}>
          <h2 className="mb-3 text-lg font-bold text-[#0B1E48] md:text-xl">{s.heading}</h2>
          <div className="space-y-3 text-[15px] leading-7 text-gray-700">
            {s.paragraphs.map((p, j) => (
              <p key={j}>{p}</p>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export function HubComparisonTable({ table }: { table: ComparisonTable }) {
  if (!table || !table.columns?.length || !table.rows?.length) return null;
  return (
    <section className="mt-10">
      <h2 className="mb-3 text-lg font-bold text-[#0B1E48] md:text-xl">{table.caption}</h2>
      <div className="overflow-x-auto">
        <table className="min-w-full border-collapse border border-gray-200 text-sm">
          <thead>
            <tr>
              {table.columns.map((c, i) => (
                <th key={i} scope="col" className="border border-gray-200 bg-gray-50 px-3 py-2 text-left font-semibold text-gray-900">{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, i) => (
              <tr key={i}>
                {row.map((cell, j) =>
                  j === 0 ? (
                    <th key={j} scope="row" className="border border-gray-200 px-3 py-2 text-left font-medium text-gray-900">{cell}</th>
                  ) : (
                    <td key={j} className="border border-gray-200 px-3 py-2 text-gray-700">{cell}</td>
                  )
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** FAQ hiển thị đầy đủ (không ẩn) — nội dung khớp từng chữ với faqJsonLd(). */
export function HubFaq({ faq, title = "Câu hỏi thường gặp", id = "cau-hoi-thuong-gap" }: { faq: Faq[]; title?: string; id?: string }) {
  if (!faq || !faq.length) return null;
  return (
    <section aria-labelledby={id} className="mt-10">
      <h2 id={id} className="mb-4 text-lg font-bold text-[#0B1E48] md:text-xl">{title}</h2>
      <div className="space-y-4">
        {faq.map((f, i) => (
          <div key={i} className="rounded-xl border border-gray-200 bg-white p-4">
            <h3 className="font-semibold text-gray-900">{f.question}</h3>
            <p className="mt-2 text-sm leading-6 text-gray-700">{f.answer}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/** Khối "Bài viết nổi bật" — chỉ render khi có bài hợp lệ. */
export function HubFeatured({ posts }: { posts: HubCard[] }) {
  if (!posts || !posts.length) return null;
  return (
    <HubSection id="bai-viet-noi-bat" title="Bài viết nổi bật">
      <HubPostCards posts={posts} priorityFirst />
    </HubSection>
  );
}

/** Khối guide + bảng so sánh + FAQ + bài nổi bật (dùng cho hub và /chat-lieu-vai). */
export function HubLongContent({
  guide,
  table,
  faq,
}: {
  guide?: GuideSection[];
  table?: ComparisonTable;
  faq?: Faq[];
}) {
  return (
    <>
      <HubGuide sections={guide || []} />
      <HubComparisonTable table={table || null} />
      <HubFaq faq={faq || []} />
    </>
  );
}
