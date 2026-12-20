"use client";
import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Database,
  Plus,
  Pencil,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Eye,
  EyeOff,
} from "lucide-react";

const CATEGORY_LABELS = {
  "dong-phuc-gym": "Đồng phục Gym",
  "dong-phuc-yoga": "Đồng phục Yoga",
  "dong-phuc-pilates": "Đồng phục Pilates",
  "dong-phuc-pickleball": "Đồng phục Pickleball",
  "dong-phuc-chay-bo": "Đồng phục Chạy bộ",
  "dong-phuc-mma": "Đồng phục MMA",
  "dong-phuc-golf-tennis": "Đồng phục Golf - Tennis",
  "dong-phuc-ao-gio": "Đồng phục Áo Gió",
  "dong-phuc-ao-polo": "Đồng phục Áo Polo",
  "dong-phuc-ao-thun": "Đồng phục Áo Thun",
  "dong-phuc-so-mi": "Đồng phục Sơ mi",
  "dong-phuc-vest-cong-so": "Đồng phục Vest công sở",
  "dong-phuc-doanh-nghiep": "Đồng phục Doanh nghiệp",
  "dong-phuc-teambuilding": "Đồng phục Teambuilding",
  "bao-ho-lao-dong": "Bảo hộ lao động",
  "dong-phuc-bao-ho-lao-dong": "Bảo hộ lao động",
  "phu-kien-qua-tang": "Phụ kiện & Quà tặng",
  "phu-kien-qua-tang-doanh-nghiep": "Phụ kiện & Quà tặng",
};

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

export default function ProductsTable() {
  const PAGE_SIZE = 5;
  const [currentPage, setCurrentPage] = useState(1);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch("/api/products");
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.err || "Không thể tải danh sách sản phẩm");
      }
      setProducts(data.products || []);
    } catch (err) {
      setError(err.message || "Không thể tải danh sách sản phẩm");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const total = products.length;
  const totalPages = Math.ceil(total / PAGE_SIZE) || 1;
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const itemStart = total === 0 ? 0 : startIndex + 1;
  const itemEnd = Math.min(startIndex + PAGE_SIZE, total);
  const displayedProducts = products.slice(startIndex, startIndex + PAGE_SIZE);

  return (
    <div className="bg-white border border-[#e2e8f0] rounded-[10px] overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3 px-5 py-4 border-b border-[#f1f5f9]">
        <div className="flex items-center gap-2">
          <Database className="w-4 h-4 text-[#105d97] shrink-0" />
          <h3 className="text-sm font-bold uppercase tracking-[0.04em] text-[#105d97] m-0">
            Danh sách sản phẩm
          </h3>
          {!loading && (
            <span className="ml-1 px-2 py-0.5 text-xs font-semibold rounded-full bg-[#105d97]/10 text-[#105d97]">
              {total}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/dashboard/them-san-pham"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#16a34a] hover:bg-[#15803d] rounded-lg transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Thêm sản phẩm
          </Link>
          <Link
            href="/dashboard/san-pham"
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
          Đang tải danh sách sản phẩm...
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
                  <th className="px-5 py-3 text-xs font-semibold text-[#475569] uppercase tracking-wider">Sản phẩm</th>
                  <th className="px-5 py-3 text-xs font-semibold text-[#475569] uppercase tracking-wider">Mã SP</th>
                  <th className="px-5 py-3 text-xs font-semibold text-[#475569] uppercase tracking-wider">Danh mục</th>
                  <th className="px-5 py-3 text-xs font-semibold text-[#475569] uppercase tracking-wider whitespace-nowrap">Giá</th>
                  <th className="px-5 py-3 text-xs font-semibold text-[#475569] uppercase tracking-wider whitespace-nowrap">Trạng thái</th>
                  <th className="px-5 py-3 text-xs font-semibold text-[#475569] uppercase tracking-wider text-center w-28">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f5f9]">
                {displayedProducts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-sm text-[#94a3b8]">
                      Chưa có sản phẩm nào
                    </td>
                  </tr>
                ) : (
                  displayedProducts.map((product, i) => {
                    const key = product.id ?? product._id;
                    const categoryLabel =
                      product.categoryNameVN ||
                      CATEGORY_LABELS[product.category] ||
                      product.category ||
                      "Không xác định";

                    return (
                      <tr key={key} className="hover:bg-[#f8fafc] transition-colors duration-100">
                        <td className="px-5 py-3.5 text-sm text-[#64748b]">{startIndex + i + 1}</td>
                        <td className="px-5 py-3.5 max-w-[300px]">
                          <div className="flex items-center gap-3">
                            {product.image ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={product.image}
                                alt={product.name || "Sản phẩm"}
                                className="w-10 h-10 rounded-lg object-cover border border-[#e2e8f0] shrink-0"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-lg bg-[#f1f5f9] border border-[#e2e8f0] flex items-center justify-center shrink-0">
                                <Database className="w-4 h-4 text-[#94a3b8]" />
                              </div>
                            )}
                            <Link
                              href={`/dashboard/them-san-pham/?id=${product.id}`}
                              className="text-sm font-semibold text-[#0f172a] hover:text-[#105d97] line-clamp-2 transition-colors"
                              title={product.name}
                            >
                              {product.name || "N/A"}
                            </Link>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <span className="font-mono text-xs font-medium text-[#475569] bg-[#f8fafc] px-2 py-0.5 rounded border border-[#e2e8f0]">
                            {product.maSanPham || "N/A"}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-sm text-[#374151] whitespace-nowrap">
                          {categoryLabel}
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          {product.price && product.price > 0 ? (
                            <span className="text-sm font-semibold text-[#0f172a]">
                              {Number(product.price).toLocaleString("vi-VN")}đ
                            </span>
                          ) : (
                            <span className="text-xs font-medium text-[#64748b]">Liên hệ</span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            {product.isFeatured && (
                              <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                                Nổi bật
                              </span>
                            )}
                            {product.isNew && (
                              <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-sky-100 text-sky-800">
                                Mới
                              </span>
                            )}
                            {!product.isFeatured && !product.isNew && (
                              <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
                                Thường
                              </span>
                            )}
                            {product.visibleOnHome !== false ? (
                              <span title="Đang hiện trang chủ" className="text-emerald-600">
                                <Eye className="w-3.5 h-3.5" />
                              </span>
                            ) : (
                              <span title="Đang ẩn trang chủ" className="text-[#94a3b8]">
                                <EyeOff className="w-3.5 h-3.5" />
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-center whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {product.slug && (
                              <a
                                href={`/san-pham/${product.slug}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center justify-center w-8 h-8 bg-[#f8fafc] text-[#475569] border border-[#e2e8f0] rounded-lg hover:bg-[#f1f5f9] hover:text-[#105d97] transition-colors"
                                title="Xem sản phẩm ngoài trang"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                            <Link
                              href={`/dashboard/them-san-pham/?id=${product.id}`}
                              className="inline-flex items-center justify-center w-8 h-8 bg-[#f0f7ff] text-[#105d97] border border-[#bfdbfe] rounded-lg hover:bg-[#dbeafe] transition-colors"
                              title="Chỉnh sửa sản phẩm"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </Link>
                          </div>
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
                trong <span className="font-semibold text-[#0f172a]">{total}</span> sản phẩm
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
