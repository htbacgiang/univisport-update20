"use client";
import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Package,
  Plus,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  ExternalLink,
} from "lucide-react";

const STATUS_BADGE = {
  pending: {
    label: "Chờ xác nhận",
    badge: "bg-amber-50 text-amber-800 border-amber-200",
  },
  in_production: {
    label: "Đang sản xuất",
    badge: "bg-blue-50 text-blue-800 border-blue-200",
  },
  completed: {
    label: "Xưởng đã xong",
    badge: "bg-purple-50 text-purple-800 border-purple-200",
  },
  delivering: {
    label: "Đang giao",
    badge: "bg-sky-50 text-sky-800 border-sky-200",
  },
  delivered: {
    label: "Đã giao",
    badge: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  cancelled: {
    label: "Đã hủy",
    badge: "bg-rose-50 text-rose-800 border-rose-200",
  },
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

export default function UniformOrdersTable() {
  const PAGE_SIZE = 5;
  const [currentPage, setCurrentPage] = useState(1);
  const [orders, setOrders] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`/api/admin/uniform-orders?page=${currentPage}&limit=${PAGE_SIZE}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Không thể tải danh sách đơn may đồng phục");
      }
      setOrders(data.orders || []);
      setTotal(data.total ?? (data.orders ? data.orders.length : 0));
    } catch (err) {
      setError(err.message || "Không thể tải danh sách đơn may đồng phục");
    } finally {
      setLoading(false);
    }
  }, [currentPage]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      const res = await fetch(`/api/admin/uniform-orders/${orderId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error("Không thể cập nhật trạng thái");
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId || o._id === orderId ? { ...o, status: newStatus } : o
        )
      );
    } catch (err) {
      console.error("Lỗi khi đổi trạng thái đơn:", err);
    }
  };

  const totalPages = Math.ceil(total / PAGE_SIZE) || 1;
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const itemStart = total === 0 ? 0 : startIndex + 1;
  const itemEnd = Math.min(startIndex + PAGE_SIZE, total);

  return (
    <div className="bg-white border border-[#e2e8f0] rounded-[10px] overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3 px-5 py-4 border-b border-[#f1f5f9]">
        <div className="flex items-center gap-2">
          <Package className="w-4 h-4 text-[#105d97] shrink-0" />
          <h3 className="text-sm font-bold uppercase tracking-[0.04em] text-[#105d97] m-0">
            Quản lý đơn may đồng phục
          </h3>
          {!loading && (
            <span className="ml-1 px-2 py-0.5 text-xs font-semibold rounded-full bg-[#105d97]/10 text-[#105d97]">
              {total}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/dashboard/don-hang"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#105d97] hover:bg-[#0e4e80] rounded-lg transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Tạo đơn mới
          </Link>
          <Link
            href="/dashboard/don-hang"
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
          Đang tải danh sách đơn đồng phục...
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
                  <th className="px-5 py-3 text-xs font-semibold text-[#475569] uppercase tracking-wider">Mã đơn</th>
                  <th className="px-5 py-3 text-xs font-semibold text-[#475569] uppercase tracking-wider">Khách hàng</th>
                  <th className="px-5 py-3 text-xs font-semibold text-[#475569] uppercase tracking-wider w-20">Mockup</th>
                  <th className="px-5 py-3 text-xs font-semibold text-[#475569] uppercase tracking-wider text-center">Số lượng</th>
                  <th className="px-5 py-3 text-xs font-semibold text-[#475569] uppercase tracking-wider">Hạn giao</th>
                  <th className="px-5 py-3 text-xs font-semibold text-[#475569] uppercase tracking-wider">Tài chính</th>
                  <th className="px-5 py-3 text-xs font-semibold text-[#475569] uppercase tracking-wider">Trạng thái</th>
                  <th className="px-5 py-3 text-xs font-semibold text-[#475569] uppercase tracking-wider text-center w-20">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f5f9]">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-5 py-10 text-center text-sm text-[#94a3b8]">
                      Chưa có đơn may đồng phục nào
                    </td>
                  </tr>
                ) : (
                  orders.map((o) => {
                    const id = o.id || o._id;
                    const mockup = o.mockupFull || o.mockupFront || o.mockupBack;
                    const statusInfo = STATUS_BADGE[o.status] || STATUS_BADGE.pending;

                    return (
                      <tr key={id} className="hover:bg-[#f8fafc] transition-colors duration-100">
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <Link
                            href="/dashboard/don-hang"
                            className="font-mono font-bold text-xs text-[#105d97] hover:underline block"
                          >
                            #{o.orderCode}
                          </Link>
                          <span className="text-[11px] text-rose-600 font-medium block mt-0.5">
                            {o.reportDate ? `Biên bản: ${o.reportDate}` : o.orderDate || "—"}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="text-sm font-semibold text-[#0f172a] m-0">{o.customerName}</p>
                          <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#64748b] mt-0.5">
                            {o.customerPhone && <span>{o.customerPhone}</span>}
                            {o.channel && (
                              <span className="bg-[#f1f5f9] px-1.5 py-0.5 rounded text-[11px] font-semibold text-[#105d97]">
                                {o.channel}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          {mockup ? (
                            <div className="w-11 h-11 rounded-lg border border-[#e2e8f0] bg-white p-0.5 overflow-hidden">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={mockup}
                                alt={o.orderCode || "Mockup"}
                                className="w-full h-full object-contain"
                              />
                            </div>
                          ) : (
                            <div className="w-11 h-11 rounded-lg bg-[#f8fafc] border border-dashed border-[#cbd5e1] flex items-center justify-center text-[10px] text-[#94a3b8]">
                              —
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-center whitespace-nowrap">
                          <span className="text-sm font-bold text-[#dc2626] block leading-tight">
                            {o.totalQuantity || 0}
                          </span>
                          <span className="text-[11px] text-[#64748b]">
                            Nam {o.totalMen || 0} / Nữ {o.totalWomen || 0}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          {o.deliveryDate ? (
                            <span className="text-xs font-semibold text-[#0369a1] block">
                              Trả: {o.deliveryDate}
                            </span>
                          ) : (
                            <span className="text-xs text-[#94a3b8]">Chưa hẹn</span>
                          )}
                          {o.completionDate && (
                            <span className="text-[11px] text-[#64748b] block mt-0.5">
                              Xong: {o.completionDate}
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          {o.totalAmount > 0 ? (
                            <div className="text-xs">
                              <span className="font-bold text-[#0f172a] block">
                                {Number(o.totalAmount).toLocaleString("vi-VN")} đ
                              </span>
                              {o.remaining > 0 && (
                                <span className="text-[11px] text-[#dc2626] font-medium block">
                                  Còn: {Number(o.remaining).toLocaleString("vi-VN")} đ
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-[#94a3b8]">—</span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <select
                            value={o.status || "pending"}
                            onChange={(e) => handleStatusChange(id, e.target.value)}
                            className={`text-xs font-semibold px-2.5 py-1 rounded-lg border outline-none cursor-pointer ${statusInfo.badge}`}
                          >
                            <option value="pending">Chờ xác nhận</option>
                            <option value="in_production">Đang sản xuất</option>
                            <option value="completed">Xưởng đã xong</option>
                            <option value="delivering">Đang giao</option>
                            <option value="delivered">Đã giao</option>
                            <option value="cancelled">Đã hủy</option>
                          </select>
                        </td>
                        <td className="px-5 py-3.5 text-center">
                          <Link
                            href="/dashboard/don-hang"
                            className="inline-flex items-center justify-center w-8 h-8 bg-[#f0f7ff] text-[#105d97] border border-[#bfdbfe] rounded-lg hover:bg-[#dbeafe] transition-colors"
                            title="Mở trang quản lý đơn hàng"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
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
                trong <span className="font-semibold text-[#0f172a]">{total}</span> đơn đồng phục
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
