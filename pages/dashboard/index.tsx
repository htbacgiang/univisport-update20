import { getSession } from "next-auth/react";
import UniformOrdersTable from "../../components/backend/dashboard/UniformOrdersTable";
import CustomDataTable from "../../components/backend/dashboard/CustomDataTable";
import BlogPostsTable from "../../components/backend/dashboard/BlogPostsTable";
import ProductsTable from "../../components/backend/dashboard/ProductsTable";
import AdminLayout from "../../components/layout/AdminLayout";
import { GetServerSidePropsContext } from "next";
import { LayoutGrid } from "lucide-react";

export default function Dashboard({ user }: { user: { role: string } }) {
  return (
    <AdminLayout title="Dashboard">
      <div className="p-6 bg-[#f8fafc] min-h-screen space-y-5">

        {/* ── Header ── */}
        <div className="flex items-center gap-2.5">
          <LayoutGrid className="w-5 h-5 text-[#105d97] shrink-0" />
          <h1 className="text-[1.375rem] font-bold text-[#0f172a] m-0">Dashboard</h1>
        </div>

        {/* ── 1. Quản lý đơn may đồng phục ── */}
        <UniformOrdersTable />

        {/* ── 2. Danh sách liên hệ ── */}
        <CustomDataTable />

        {/* ── 3. Bài viết blog ── */}
        <BlogPostsTable />

        {/* ── 4. Danh sách sản phẩm ── */}
        <ProductsTable />

      </div>
    </AdminLayout>
  );
}

export async function getServerSideProps(context: GetServerSidePropsContext) {
  const session = await getSession(context);

  if (!session || !session.user || (session.user as { role?: string }).role !== "admin") {
    return {
      redirect: { destination: "/", permanent: false },
    };
  }

  return { props: { user: session.user as { role: string } } };
}
