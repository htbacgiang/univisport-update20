import axios from "axios";
import {
  GetServerSideProps,
  InferGetServerSidePropsType,
  NextPage,
} from "next";
import { useState } from "react";
import { toast } from "react-toastify";
import Editor, { FinalPost } from "../../../../components/editor";
import AdminLayout from "../../../../components/layout/AdminLayout";
import db from "../../../../utils/db";
import Post from "../../../../models/Post";
import { generateFormData } from "../../../../utils/helper";
import { Pencil } from "lucide-react";
import { getSession } from "next-auth/react";
import { canManagePost } from "../../../../lib/adminAuth";
import { EDITOR_HOME } from "../../../../lib/dashboardAccess";

interface PostResponse extends FinalPost {
  id: string;
  isDraft?: boolean;
}

type Props = InferGetServerSidePropsType<typeof getServerSideProps>;

const Update: NextPage<Props> = ({ post }) => {
  const [updating, setUpdating] = useState(false);
  // Trả true/false để editor biết đã lưu (bỏ cảnh báo "thay đổi chưa lưu" khi thoát).
  const handleSubmit = async (post: FinalPost): Promise<boolean> => {
    setUpdating(true);
    try {
      // we have to generate FormData
      const formData = generateFormData(post);

      // submit our post
      const { data } = await axios.patch("/api/posts/" + post.id, formData);
      toast.success("Cập nhật bài viết thành công!");
      if (data?.warning) toast.warning(data.warning);
      return true;
    } catch (error: any) {
      console.warn("Lỗi khi cập nhật bài viết:", error.response?.status, error.response?.data);
      const errMsg = error.response?.data?.error || "Có lỗi xảy ra khi cập nhật bài viết!";
      toast.error(errMsg);
      return false;
    } finally {
      setUpdating(false);
    }
  };

  return (
    <AdminLayout title="Cập nhật bài viết">
      <div className="min-h-screen bg-slate-50 p-6 dark:bg-slate-900">
        <div className="mb-5 flex items-center gap-2.5">
          <Pencil className="h-5 w-5 shrink-0 text-[#105d97] dark:text-[#7cb8ea]" />
          <h1 className="m-0 text-[1.375rem] font-bold text-slate-900 dark:text-slate-100">
            Cập nhật bài viết
          </h1>
        </div>
        <div className="overflow-hidden rounded-[10px] border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
          <Editor
            initialValue={post}
            onSubmit={handleSubmit}
            busy={updating}
            btnTitle="Cập nhật"
          />
        </div>
      </div>
    </AdminLayout>
  );
};

interface ServerSideResponse {
  post: PostResponse;
}
export const getServerSideProps: GetServerSideProps<
  ServerSideResponse
> = async (context) => {
  try {
    const slug = context.query.slug as string;

    const session = await getSession(context);
    if (!session?.user) {
      return { redirect: { destination: "/dang-nhap", permanent: false } };
    }

    await db.connectDb();

    const post = await Post.findOne({ slug });
    if (!post) return { notFound: true };

    // Admin sửa mọi bài; biên tập viên chỉ bài do chính mình tạo.
    if (!canManagePost(session, post)) {
      return { redirect: { destination: EDITOR_HOME, permanent: false } };
    }

    const { _id, meta, title, seoTitle, content, thumbnail, tags, category, isDraft, isFeatured, focusKeyword, isDirectPost, faqs, postAuthor, keywords, silo, cluster, isCaseStudy, parentUrl, siloRole } = post;

    return {
      props: {
        post: {
          id: _id.toString(),
          title,
          seoTitle: seoTitle || "",
          content,
          tags: tags.join(", "),
          thumbnail: thumbnail?.url || "",
          slug,
          category: category || "",
          meta,
          isDraft: isDraft || false,
          isFeatured: isFeatured || false,
          isDirectPost: isDirectPost || false,
          focusKeyword: focusKeyword || "",
          faqs: faqs ? faqs.map((faq: any) => ({ question: faq.question, answer: faq.answer })) : [],
          postAuthorId: postAuthor ? postAuthor.toString() : "",
          keywords: keywords || "",
          silo: silo || "",
          cluster: cluster || "",
          isCaseStudy: Boolean(isCaseStudy),
          parentUrl: parentUrl || "",
          siloRole: siloRole || "",
        },
      },
    };
  } catch (error) {
    return { notFound: true };
  }
};

export default Update;
