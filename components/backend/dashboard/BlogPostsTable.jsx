"use client";
import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Notebook,
  SquarePen,
  Pencil,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  CalendarDays,
} from "lucide-react";

function getPageNumbers(currentPage, totalPages) {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);
  if (start > 2) pages.push("...");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < totalPages - 1) pages.push("...");
  pages.push(totalPages);
  return pages;
}

export default function BlogPostsTable() {
  const PAGE_SIZE = 5;
  const [currentPage, setCurrentPage] = useState(1);
  const [posts, setPosts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchPosts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(
        `/api/posts?limit=${PAGE_SIZE}&pageNo=${currentPage - 1}&includeDrafts=true`
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Không thể tải danh sách bài viết blog");
      }
      setPosts(data.posts || []);
      setTotal(data.totalPosts ?? (data.posts ? data.posts.length : 0));
    } catch (err) {
      setError(err.message || "Không thể tải danh sách bài viết blog");
    } finally {
      setLoading(false);
    }
  }, [currentPage]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const totalPages = Math.ceil(total / PAGE_SIZE) || 1;
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const itemStart = total === 0 ? 0 : startIndex + 1;
  const itemEnd = Math.min(startIndex + PAGE_SIZE, total);

  const formatDate = (val) => {
    try {
      const d = new Date(val);
      if (isNaN(d.getTime())) return "—";
      return d.toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    } catch {
      return "—";
    }
  };

  return (
    <div className="bg-white border border-[#e2e8f0] rounded-[10px] overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3 px-5 py-4 border-b border-[#f1f5f9]">
        <div className="flex items-center gap-2">
          <Notebook className="w-4 h-4 text-[#105d97] shrink-0" />
          <h3 className="text-sm font-bold uppercase tracking-[0.04em] text-[#105d97] m-0">
            Bài viết blog
          </h3>
          {!loading && (
            <span className="ml-1 px-2 py-0.5 text-xs font-semibold rounded-full bg-[#105d97]/10 text-[#105d97]">
              {total}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/dashboard/them-bai-viet"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#16a34a] hover:bg-[#15803d] rounded-lg transition-colors"
          >
            <SquarePen className="w-3.5 h-3.5" />
            Thêm bài viết
          </Link>
          <Link
            href="/dashboard/bai-viet"
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#105d97] bg-[#f0f7ff] border border-[#bfdbfe] hover:bg-[#e0f2fe] rounded-lg transition-colors"
          >
            Xem tất cả
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center gap-2.5 py-12 text-[#64748b] text-sm">
          <div className="w-5 h-5 border-2 border-[#105d97] border-t-transparent rounded-full animate-spin" />
          Đang tải danh sách bài viết...
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="flex items-center gap-2 mx-5 my-4 px-4 py-3 bg-[#fef2f2] border border-[#fecaca] rounded-lg text-[#dc2626] text-sm">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      {/* Table */}
      {!loading && !error && (
        <>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-[#f1f5f9] text-left">
                  <th className="px-5 py-3 text-xs font-semibold text-[#475569] uppercase tracking-wider w-12">STT</th>
                  <th className="px-5 py-3 text-xs font-semibold text-[#475569] uppercase tracking-wider">Tiêu đề</th>
                  <th className="px-5 py-3 text-xs font-semibold text-[#475569] uppercase tracking-wider">Đường dẫn</th>
                  <th className="px-5 py-3 text-xs font-semibold text-[#475569] uppercase tracking-wider whitespace-nowrap">Ngày tạo</th>
                  <th className="px-5 py-3 text-xs font-semibold text-[#475569] uppercase tracking-wider whitespace-nowrap">Trạng thái</th>
                  <th className="px-5 py-3 text-xs font-semibold text-[#475569] uppercase tracking-wider text-center w-24">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f5f9]">
                {posts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-sm text-[#94a3b8]">
                      Chưa có bài viết blog nào
                    </td>
                  </tr>
                ) : (
                  posts.map((post, i) => {
                    const viewHref = post.isDirectPost
                      ? `/${post.slug}${post.isDraft ? "?preview=1" : ""}`
                      : `/bai-viet/${post.slug}${post.isDraft ? "?preview=1" : ""}`;

                    return (
                      <tr key={post.id} className="hover:bg-[#f8fafc] transition-colors duration-100">
                        <td className="px-5 py-3.5 text-sm text-[#64748b]">{startIndex + i + 1}</td>
                        <td className="px-5 py-3.5 max-w-[340px]">
                          <div className="flex items-center gap-3">
                            {post.thumbnail ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={post.thumbnail}
                                alt={post.title}
                                className="w-12 h-9 rounded-md object-cover border border-[#e2e8f0] shrink-0"
                              />
                            ) : (
                              <div className="w-12 h-9 rounded-md bg-[#f1f5f9] border border-[#e2e8f0] flex items-center justify-center shrink-0">
                                <Notebook className="w-4 h-4 text-[#94a3b8]" />
                              </div>
                            )}
                            <Link
                              href={`/dashboard/bai-viet/update/${post.slug}`}
                              className="text-sm font-semibold text-[#0f172a] hover:text-[#105d97] line-clamp-2 transition-colors"
                              title={post.title}
                            >
                              {post.title}
                            </Link>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 max-w-[220px]">
                          <a
                            href={viewHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-xs text-[#475569] hover:text-[#105d97] bg-[#f8fafc] hover:bg-[#f0f7ff] px-2 py-1 rounded border border-[#e2e8f0] max-w-full truncate transition-colors"
                            title={viewHref}
                          >
                            <span className="truncate">{post.slug}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <div className="flex items-center gap-1.5 text-sm text-[#64748b]">
                            <CalendarDays className="w-3.5 h-3.5 text-[#94a3b8] shrink-0" />
                            {formatDate(post.createdAt)}
                          </div>
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              post.isDraft
                                ? "bg-amber-100 text-amber-800"
                                : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            {post.isDraft ? "Bản nháp" : "Đã xuất bản"}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-center whitespace-nowrap">
                          <Link
                            href={`/dashboard/bai-viet/update/${post.slug}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#105d97] bg-[#f0f7ff] border border-[#bfdbfe] hover:bg-[#dbeafe] transition-colors"
                            title="Chỉnh sửa bài viết"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Sửa
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {total > 0 && (
            <div className="flex items-center justify-between flex-wrap gap-3 px-5 py-3.5 border-t border-[#f1f5f9] bg-[#f8fafc]">
              <span className="text-sm text-[#64748b]">
                Hiển thị{" "}
                <span className="font-semibold text-[#0f172a]">
                  {itemStart}–{itemEnd}
                </span>{" "}
                trong <span className="font-semibold text-[#0f172a]">{total}</span> bài viết
              </span>
              {totalPages > 1 && (
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="flex items-center justify-center w-9 h-9 text-sm font-medium text-[#374151] border border-[#d1d5db] rounded-full bg-white hover:bg-[#f3f4f6] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    title="Trang trước"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  {getPageNumbers(currentPage, totalPages).map((page, idx) =>
                    page === "..." ? (
                      <span key={`ellipsis-${idx}`} className="px-1.5 text-sm text-[#64748b]">
                        …
                      </span>
                    ) : (
                      <button
                        key={page}
                        onClick={() => setCurrentPage(page)}
                        className={`w-9 h-9 flex items-center justify-center text-sm font-medium rounded-full border transition-colors ${
                          currentPage === page
                            ? "bg-[#105d97] text-white border-[#105d97]"
                            : "bg-white text-[#374151] border-[#d1d5db] hover:bg-[#f3f4f6]"
                        }`}
                      >
                        {page}
                      </button>
                    )
                  )}
                  <button
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="flex items-center justify-center w-9 h-9 text-sm font-medium text-[#374151] border border-[#d1d5db] rounded-full bg-white hover:bg-[#f3f4f6] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    title="Trang tiếp"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
