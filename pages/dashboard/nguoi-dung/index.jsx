import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { useSession } from "next-auth/react";
import toast from "react-hot-toast";
import AdminLayout from "../../../components/layout/AdminLayout";
import { ROLE_LABELS } from "../../../lib/dashboardAccess";

const PAGE_SIZE = 10;

const ROLE_BADGE = {
  admin: "bg-red-100 text-red-700",
  editor: "bg-amber-100 text-amber-700",
  user: "bg-blue-100 text-blue-700",
};

// Vai trò admin gán được (16/12/2026). Biên tập viên: chỉ viết bài mới, sửa/xoá bài của chính mình.
const ROLE_OPTIONS = ["user", "editor", "admin"];
const roleLabel = (role) => ROLE_LABELS[role] || "Người dùng";

const EMPTY_NEW_USER = { name: "", email: "", phone: "", password: "", role: "editor" };

// Mật khẩu ngẫu nhiên 12 ký tự (bỏ các ký tự dễ nhầm như 0/O, 1/l/I).
const generatePassword = () => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789@#$%";
  const arr = new Uint32Array(12);
  window.crypto.getRandomValues(arr);
  return Array.from(arr, (n) => chars[n % chars.length]).join("");
};

export default function NguoiDungPage() {
  const { data: session, status } = useSession();
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedUser, setSelectedUser] = useState(null);
  const [savingRoleId, setSavingRoleId] = useState(null);

  const handleRoleChange = async (user, role) => {
    if (role === user.role) return;
    if (role === "admin" && !window.confirm(`Cấp quyền Quản trị viên (toàn quyền) cho ${user.name}?`)) return;
    setSavingRoleId(user.id);
    try {
      const { data } = await axios.patch("/api/admin/users", { userId: user.id, role });
      setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, role: data.role } : u)));
      setSelectedUser((prev) => (prev && prev.id === user.id ? { ...prev, role: data.role } : prev));
      toast.success(`Đã đổi vai trò của ${user.name} thành ${roleLabel(data.role)}`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Không đổi được vai trò");
    } finally {
      setSavingRoleId(null);
    }
  };

  const [deletingId, setDeletingId] = useState(null);
  // Người dùng đang chờ xác nhận xoá (popup xác nhận).
  const [confirmDeleteUser, setConfirmDeleteUser] = useState(null);

  const handleDelete = (user) => setConfirmDeleteUser(user);

  const closeConfirmDelete = () => {
    if (!deletingId) setConfirmDeleteUser(null);
  };

  useEffect(() => {
    if (!confirmDeleteUser) return;
    const onKey = (e) => {
      if (e.key === "Escape") closeConfirmDelete();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [confirmDeleteUser, deletingId]);

  const confirmDelete = async () => {
    const user = confirmDeleteUser;
    if (!user) return;
    setDeletingId(user.id);
    try {
      await axios.delete("/api/admin/users", { params: { userId: user.id } });
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
      setTotal((t) => Math.max(0, t - 1));
      setSelectedUser((prev) => (prev && prev.id === user.id ? null : prev));
      toast.success(`Đã xoá tài khoản ${user.name}`);
      setConfirmDeleteUser(null);
    } catch (err) {
      toast.error(err.response?.data?.message || "Không xoá được người dùng");
    } finally {
      setDeletingId(null);
    }
  };

  // Tạo tài khoản mới (mặc định Biên tập viên)
  const [showCreate, setShowCreate] = useState(false);
  const [newUser, setNewUser] = useState(EMPTY_NEW_USER);
  const [showPassword, setShowPassword] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [createdInfo, setCreatedInfo] = useState(null); // { email, password } để admin gửi cho người dùng

  const openCreate = () => {
    setNewUser({ ...EMPTY_NEW_USER, password: generatePassword() });
    setShowPassword(true);
    setCreateError("");
    setCreatedInfo(null);
    setShowCreate(true);
  };

  const closeCreate = () => {
    if (!creating) setShowCreate(false);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreateError("");
    if (newUser.password.length < 8) {
      setCreateError("Mật khẩu phải có ít nhất 8 ký tự.");
      return;
    }
    setCreating(true);
    try {
      const { data } = await axios.post("/api/admin/users", newUser);
      setUsers((prev) => [data.user, ...prev].slice(0, PAGE_SIZE));
      setTotal((t) => t + 1);
      setCreatedInfo({ name: data.user.name, email: data.user.email, password: newUser.password, role: data.user.role });
      toast.success(`Đã tạo tài khoản ${roleLabel(data.user.role)} cho ${data.user.name}`);
    } catch (err) {
      setCreateError(err.response?.data?.message || "Không tạo được tài khoản");
    } finally {
      setCreating(false);
    }
  };

  const copyCreatedInfo = async () => {
    if (!createdInfo) return;
    const text = `Tài khoản quản trị nội dung Univi\nĐăng nhập: ${window.location.origin}/dang-nhap\nEmail: ${createdInfo.email}\nMật khẩu: ${createdInfo.password}`;
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Đã sao chép thông tin đăng nhập");
    } catch {
      toast.error("Không sao chép được, vui lòng chép tay");
    }
  };

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get("/api/admin/users", {
        params: { page: currentPage, limit: PAGE_SIZE, search },
      });
      setUsers(res.data.users || []);
      setTotal(res.data.total || 0);
    } catch (err) {
      console.error("Lỗi tải người dùng:", err);
    } finally {
      setLoading(false);
    }
  }, [currentPage, search]);

  useEffect(() => {
    if (status === "authenticated" && session?.user?.role === "admin") fetchUsers();
  }, [status, session?.user?.role, fetchUsers]);

  const handleSearch = (e) => {
    e.preventDefault();
    setSearch(searchInput);
    setCurrentPage(1);
  };

  const totalPages = Math.ceil(total / PAGE_SIZE);
  const itemStart = (currentPage - 1) * PAGE_SIZE + 1;
  const itemEnd = Math.min(currentPage * PAGE_SIZE, total);

  if (status === "loading") {
    return (
      <AdminLayout title="Quản lý người dùng">
        <p className="p-8">Đang xác thực...</p>
      </AdminLayout>
    );
  }
  if (!session || session.user.role !== "admin") {
    return (
      <AdminLayout title="Quản lý người dùng">
        <p className="p-8">Bạn không có quyền truy cập trang này.</p>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="Quản lý người dùng">
      <div className="p-6 bg-white dark:bg-slate-900 min-h-screen">
        {/* Header */}
        <div className="mb-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Quản lý người dùng</h1>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold bg-[#105d97] text-white rounded-lg hover:bg-[#0e4d7a] transition-colors"
            >
              <span className="text-base leading-none">+</span>
              Tạo biên tập viên
            </button>
          </div>
          <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
            Tổng cộng <span className="font-semibold text-blue-600">{total}</span> người dùng trong hệ thống
          </p>
          <p className="text-xs text-gray-500 dark:text-slate-400 mt-2">
            Đổi vai trò ở cột &quot;Vai trò&quot;, xoá tài khoản bằng nút &quot;Xoá&quot;. <b>Biên tập viên</b> chỉ vào được trang viết bài, được đăng bài mới và chỉ sửa/xoá bài do chính mình tạo.
          </p>
        </div>

        {/* Search */}
        <form onSubmit={handleSearch} className="flex gap-3 mb-6">
          <input
            type="text"
            placeholder="Tìm theo tên hoặc email..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="border border-gray-300 dark:border-slate-600 rounded-lg px-4 py-2 text-sm bg-white dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 w-72"
          />
          <button
            type="submit"
            className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Tìm kiếm
          </button>
          {search && (
            <button
              type="button"
              onClick={() => { setSearchInput(""); setSearch(""); setCurrentPage(1); }}
              className="px-4 py-2 text-sm bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-slate-300 rounded-lg hover:bg-gray-200 dark:hover:bg-slate-600 transition-colors"
            >
              Xóa lọc
            </button>
          )}
        </form>

        {/* Table */}
        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-lg overflow-hidden">
          <div className="px-6 py-4 bg-blue-600 dark:bg-slate-800 flex items-center justify-between">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              Danh sách người dùng
            </h3>
          </div>

          <div className="overflow-x-auto">
            {loading ? (
              <div className="flex items-center justify-center p-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                <span className="ml-3 text-gray-600 dark:text-slate-300">Đang tải...</span>
              </div>
            ) : users.length === 0 ? (
              <div className="text-center py-12 text-gray-500 dark:text-slate-400">
                <svg className="mx-auto w-12 h-12 mb-3 opacity-40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                Không tìm thấy người dùng nào
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-gray-50 dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700">
                  <tr>
                    {["STT", "Người dùng", "Email", "SĐT", "Vai trò", "Xác thực", "Ngày tạo", "Thao tác"].map((h) => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-bold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {users.map((user, i) => (
                    <tr key={user.id} className="hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors">
                      <td className="px-4 py-3 text-gray-500 dark:text-slate-400">
                        {itemStart + i}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {user.image ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img src={user.image} alt={user.name} className="w-9 h-9 rounded-full object-cover border border-gray-200" />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-blue-500 flex items-center justify-center text-white font-semibold text-sm">
                              {user.name?.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <span className="font-semibold text-gray-900 dark:text-white whitespace-nowrap">{user.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-600 dark:text-slate-300">{user.email}</td>
                      <td className="px-4 py-3 text-gray-600 dark:text-slate-300">{user.phone || <span className="text-gray-400 italic">—</span>}</td>
                      <td className="px-4 py-3">
                        <select
                          value={ROLE_OPTIONS.includes(user.role) ? user.role : "user"}
                          disabled={savingRoleId === user.id || user.id === session.user.id}
                          title={user.id === session.user.id ? "Không thể tự đổi vai trò của chính mình" : "Đổi vai trò"}
                          onChange={(e) => handleRoleChange(user, e.target.value)}
                          className={`text-xs font-semibold px-2.5 py-1 rounded-full border-0 cursor-pointer disabled:cursor-not-allowed disabled:opacity-70 ${ROLE_BADGE[user.role] || "bg-gray-100 text-gray-700"}`}
                        >
                          {ROLE_OPTIONS.map((r) => (
                            <option key={r} value={r}>{roleLabel(r)}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        {user.emailVerified ? (
                          <span className="text-xs font-medium text-green-600 flex items-center gap-1">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                            Đã xác thực
                          </span>
                        ) : (
                          <span className="text-xs font-medium text-gray-400">Chưa xác thực</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500 dark:text-slate-400 whitespace-nowrap">
                        {user.createdAt ? new Date(user.createdAt).toLocaleDateString("vi-VN") : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <button
                            onClick={() => setSelectedUser(user)}
                            className="text-xs px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                          >
                            Xem
                          </button>
                          {user.id !== session.user.id && (
                            <button
                              onClick={() => handleDelete(user)}
                              disabled={deletingId === user.id}
                              className="text-xs px-3 py-1.5 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-60"
                            >
                              {deletingId === user.id ? "Đang xoá..." : "Xoá"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="px-6 py-4 bg-gray-50 dark:bg-slate-800 border-t border-gray-200 dark:border-slate-700 flex items-center justify-between flex-wrap gap-3">
              <span className="text-sm text-gray-600 dark:text-slate-400">
                Hiển thị {itemStart}–{itemEnd} / {total} người dùng
              </span>
              <div className="flex gap-1">
                <button
                  onClick={() => setCurrentPage((p) => p - 1)}
                  disabled={currentPage === 1}
                  className="px-3.5 py-1.5 text-sm border border-gray-300 rounded-full disabled:opacity-40 hover:bg-gray-100 dark:hover:bg-slate-700 dark:border-slate-600 dark:text-slate-300"
                >
                  Trước
                </button>
                {Array.from({ length: totalPages }, (_, i) => (
                  <button
                    key={i}
                    onClick={() => setCurrentPage(i + 1)}
                    className={`w-9 h-9 flex items-center justify-center text-sm rounded-full border transition-colors ${currentPage === i + 1 ? "bg-blue-600 text-white border-blue-600" : "border-gray-300 dark:border-slate-600 hover:bg-gray-100 dark:hover:bg-slate-700 dark:text-slate-300"}`}
                  >
                    {i + 1}
                  </button>
                ))}
                <button
                  onClick={() => setCurrentPage((p) => p + 1)}
                  disabled={currentPage === totalPages}
                  className="px-3.5 py-1.5 text-sm border border-gray-300 rounded-full disabled:opacity-40 hover:bg-gray-100 dark:hover:bg-slate-700 dark:border-slate-600 dark:text-slate-300"
                >
                  Sau
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* User Detail Modal */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full">
            <div className="p-6">
              <div className="flex items-center gap-4 mb-6">
                {selectedUser.image ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={selectedUser.image} alt={selectedUser.name} className="w-16 h-16 rounded-full object-cover border-2 border-blue-500" />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold text-xl">
                    {selectedUser.name?.charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white">{selectedUser.name}</h3>
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${ROLE_BADGE[selectedUser.role] || "bg-gray-100 text-gray-700"}`}>
                    {roleLabel(selectedUser.role)}
                  </span>
                </div>
              </div>
              <div className="space-y-3 text-sm">
                {[
                  { label: "Email", value: selectedUser.email },
                  { label: "SĐT", value: selectedUser.phone || "Chưa cập nhật" },
                  { label: "Xác thực email", value: selectedUser.emailVerified ? "Đã xác thực" : "Chưa xác thực" },
                  { label: "Ngày tạo", value: selectedUser.createdAt ? new Date(selectedUser.createdAt).toLocaleDateString("vi-VN") : "—" },
                ].map((row) => (
                  <div key={row.label} className="flex justify-between py-2 border-b border-gray-100 dark:border-slate-700">
                    <span className="text-gray-500 dark:text-slate-400 font-medium">{row.label}</span>
                    <span className="text-gray-900 dark:text-white text-right">{row.value}</span>
                  </div>
                ))}
              </div>
              <div className="mt-6 flex justify-end gap-3">
                {selectedUser.id !== session.user.id && (
                  <button
                    onClick={() => handleDelete(selectedUser)}
                    disabled={deletingId === selectedUser.id}
                    className="px-5 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium transition-colors disabled:opacity-60"
                  >
                    {deletingId === selectedUser.id ? "Đang xoá..." : "Xoá tài khoản"}
                  </button>
                )}
                <button
                  onClick={() => setSelectedUser(null)}
                  className="px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Popup tạo tài khoản mới */}
      {showCreate && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
          onClick={(e) => { if (e.target === e.currentTarget) closeCreate(); }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-user-title"
        >
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full p-6 max-h-[90vh] overflow-y-auto">
            {createdInfo ? (
              <>
                <h3 id="create-user-title" className="text-lg font-bold text-gray-900 dark:text-white">
                  Đã tạo tài khoản
                </h3>
                <p className="mt-2 text-sm text-gray-600 dark:text-slate-300">
                  Gửi thông tin đăng nhập dưới đây cho <b>{createdInfo.name}</b> ({roleLabel(createdInfo.role)}).
                  Mật khẩu chỉ hiển thị một lần này.
                </p>
                <div className="mt-4 rounded-lg bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 p-4 text-sm space-y-1.5 font-mono break-all">
                  <div><span className="text-gray-500">Email:</span> {createdInfo.email}</div>
                  <div><span className="text-gray-500">Mật khẩu:</span> {createdInfo.password}</div>
                </div>
                <div className="mt-6 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={copyCreatedInfo}
                    className="px-4 py-2.5 rounded-lg bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-slate-200 hover:bg-gray-200 dark:hover:bg-slate-600 font-medium transition-colors"
                  >
                    Sao chép
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCreate(false)}
                    className="px-5 py-2.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 font-medium transition-colors"
                  >
                    Xong
                  </button>
                </div>
              </>
            ) : (
              <form onSubmit={handleCreate}>
                <h3 id="create-user-title" className="text-lg font-bold text-gray-900 dark:text-white">
                  Tạo tài khoản mới
                </h3>
                <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                  Tài khoản đăng nhập được ngay, không cần xác thực email.
                </p>
                <div className="mt-5 space-y-4">
                  <label className="block">
                    <span className="text-sm font-medium text-gray-700 dark:text-slate-300">Họ tên *</span>
                    <input
                      type="text"
                      required
                      autoFocus
                      value={newUser.name}
                      onChange={(e) => setNewUser((u) => ({ ...u, name: e.target.value }))}
                      className="mt-1 w-full border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </label>
                  <label className="block">
                    <span className="text-sm font-medium text-gray-700 dark:text-slate-300">Email đăng nhập *</span>
                    <input
                      type="email"
                      required
                      autoComplete="off"
                      value={newUser.email}
                      onChange={(e) => setNewUser((u) => ({ ...u, email: e.target.value }))}
                      className="mt-1 w-full border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </label>
                  <label className="block">
                    <span className="text-sm font-medium text-gray-700 dark:text-slate-300">Số điện thoại (không bắt buộc)</span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      pattern="[0-9]{10,11}"
                      title="10-11 chữ số"
                      value={newUser.phone}
                      onChange={(e) => setNewUser((u) => ({ ...u, phone: e.target.value.replace(/\D/g, "") }))}
                      className="mt-1 w-full border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </label>
                  <div>
                    <span className="text-sm font-medium text-gray-700 dark:text-slate-300">Mật khẩu * (ít nhất 8 ký tự)</span>
                    <div className="mt-1 flex gap-2">
                      <input
                        type={showPassword ? "text" : "password"}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        value={newUser.password}
                        onChange={(e) => setNewUser((u) => ({ ...u, password: e.target.value }))}
                        className="w-full border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="shrink-0 px-3 text-xs rounded-lg bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-slate-200 hover:bg-gray-200"
                      >
                        {showPassword ? "Ẩn" : "Hiện"}
                      </button>
                      <button
                        type="button"
                        onClick={() => { setNewUser((u) => ({ ...u, password: generatePassword() })); setShowPassword(true); }}
                        className="shrink-0 px-3 text-xs rounded-lg bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-slate-200 hover:bg-gray-200"
                      >
                        Tạo ngẫu nhiên
                      </button>
                    </div>
                  </div>
                  <label className="block">
                    <span className="text-sm font-medium text-gray-700 dark:text-slate-300">Vai trò</span>
                    <select
                      value={newUser.role}
                      onChange={(e) => setNewUser((u) => ({ ...u, role: e.target.value }))}
                      className="mt-1 w-full border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {ROLE_OPTIONS.map((r) => (
                        <option key={r} value={r}>{roleLabel(r)}</option>
                      ))}
                    </select>
                  </label>
                  {createError && (
                    <p className="text-sm text-red-600 bg-red-50 dark:bg-red-900/20 rounded-lg px-3 py-2">{createError}</p>
                  )}
                </div>
                <div className="mt-6 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={closeCreate}
                    disabled={creating}
                    className="px-5 py-2.5 rounded-lg bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-slate-200 hover:bg-gray-200 dark:hover:bg-slate-600 font-medium transition-colors disabled:opacity-60"
                  >
                    Huỷ
                  </button>
                  <button
                    type="submit"
                    disabled={creating}
                    className="px-5 py-2.5 rounded-lg bg-[#105d97] text-white hover:bg-[#0e4d7a] font-medium transition-colors disabled:opacity-60"
                  >
                    {creating ? "Đang tạo..." : "Tạo tài khoản"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Popup xác nhận xoá người dùng */}
      {confirmDeleteUser && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
          onClick={(e) => { if (e.target === e.currentTarget) closeConfirmDelete(); }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-delete-user-title"
        >
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full p-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 shrink-0 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v3.75m0 3.75h.008M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                </svg>
              </div>
              <div className="min-w-0">
                <h3 id="confirm-delete-user-title" className="text-lg font-bold text-gray-900 dark:text-white">
                  Xoá tài khoản người dùng?
                </h3>
                <p className="mt-2 text-sm text-gray-600 dark:text-slate-300">
                  Bạn sắp xoá vĩnh viễn tài khoản{" "}
                  <span className="font-semibold text-gray-900 dark:text-white">{confirmDeleteUser.name}</span>
                  {" "}(<span className="break-all">{confirmDeleteUser.email}</span>)
                  {confirmDeleteUser.role && confirmDeleteUser.role !== "user" && (
                    <> — vai trò <span className="font-semibold">{roleLabel(confirmDeleteUser.role)}</span></>
                  )}.
                </p>
                <ul className="mt-3 text-xs text-gray-500 dark:text-slate-400 list-disc pl-4 space-y-1">
                  <li>Tài khoản, liên kết đăng nhập Google và giỏ hàng sẽ bị xoá.</li>
                  <li>Bài viết người này đã đăng được giữ lại (chỉ admin sửa được).</li>
                  <li>Thao tác này <b>không hoàn tác được</b>.</li>
                </ul>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={closeConfirmDelete}
                disabled={Boolean(deletingId)}
                className="px-5 py-2.5 rounded-lg bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-slate-200 hover:bg-gray-200 dark:hover:bg-slate-600 font-medium transition-colors disabled:opacity-60"
              >
                Huỷ
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={Boolean(deletingId)}
                autoFocus
                className="px-5 py-2.5 rounded-lg bg-red-600 text-white hover:bg-red-700 font-medium transition-colors disabled:opacity-60"
              >
                {deletingId ? "Đang xoá..." : "Xoá tài khoản"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
