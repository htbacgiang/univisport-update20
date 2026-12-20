// ToastContainer chung cho mọi trang /dashboard (react-toastify).
// Gắn ở _app (không phải AdminLayout) để toast còn hiện sau khi chuyển trang,
// vd. "Đăng bài thành công" rồi chuyển sang trang sửa bài.
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

export default function DashboardToasts() {
  return <ToastContainer position="top-right" autoClose={3500} newestOnTop pauseOnFocusLoss={false} />;
}
