import axios from "axios";
import { GetServerSidePropsContext, NextPage } from "next";
import { getSession } from "next-auth/react";
import { useRouter } from "next/router";
import { useState } from "react";
import { toast } from "react-toastify";
import Editor, { FinalPost } from "../../../components/editor";
import AdminLayout from "../../../components/layout/AdminLayout";
import { generateFormData } from "../../../utils/helper";
import { canAccessDashboard } from "../../../lib/dashboardAccess";

interface Props { }

const Create: NextPage<Props> = () => {
  const [creating, setCreating] = useState(false);
  const router = useRouter();

  // Trả true/false để editor biết đã lưu (bỏ cảnh báo "thay đổi chưa lưu" khi thoát).
  const handleSubmit = async (post: FinalPost): Promise<boolean> => {
    setCreating(true);
    try {
      const formData = generateFormData(post);
      const { data } = await axios.post("/api/posts", formData);
      toast.success("Đăng bài viết mới thành công!");
      router.push("/dashboard/bai-viet/update/" + data.post.slug);
      return true;
    } catch (error: any) {
      console.warn("Lỗi khi tạo bài viết:", error.response?.status, error.response?.data);
      toast.error(error.response?.data?.error || "Có lỗi xảy ra khi tạo bài viết mới!");
      return false;
    } finally {
      setCreating(false);
    }
  };

  return (
    <AdminLayout title="Thêm bài viết mới">
      <div className="min-h-screen bg-slate-50 p-6 dark:bg-slate-900">

        {/* Editor */}
        <div className="w-full">
          <Editor onSubmit={handleSubmit} busy={creating} />
        </div>
      </div>
    </AdminLayout>
  );
};

export default Create;

export async function getServerSideProps(context: GetServerSidePropsContext) {
  const session = await getSession(context);

  // Admin và biên tập viên đều được viết bài mới.
  if (!session || !session.user || !canAccessDashboard((session.user as { role?: string }).role)) {
    return {
      redirect: { destination: "/dang-nhap", permanent: false },
    };
  }

  return { props: {} };
}
