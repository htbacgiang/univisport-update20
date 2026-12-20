import { FinalPost } from "../components/editor";
import { PostDetail } from "./types";

export const generateFormData = (post: FinalPost) => {
  const formData = new FormData();
  for (let key in post) {
    const value = (post as any)[key];
    if (value === undefined || value === null) continue;
    
    if (key === "tags" && typeof value === "string" && value.trim()) {
      const tags = value.split(",").map((tag: string) => tag.trim());
      formData.append("tags", JSON.stringify(tags));
    } else if (key === "meta") {
      // Gửi đúng giá trị người dùng nhập. Không tự lấy đoạn mở đầu bài hay tiêu đề làm meta khi để trống
      // (Bước 9.5): API sẽ từ chối, tránh meta bị cắt giữa chữ như 7 bài sửa ngày 09/12/2026.
      formData.append("meta", typeof value === "string" ? value.trim() : "");
    } else if (key === "thumbnail") {
      if (value instanceof File) {
        formData.append("thumbnail", value);
      } else if (typeof value === "string") {
        formData.append("thumbnailUrl", value);
      }
    } else if (key === "isFeatured") {
      formData.append("isFeatured", value ? "true" : "false");
    } else if (key === "isDirectPost") {
      formData.append("isDirectPost", value ? "true" : "false");
    } else if (key === "faqs") {
      formData.append("faqs", JSON.stringify(value || []));
    } else {
      formData.append(key, value);
    }
  }

  return formData;
};

export const filterPosts = (posts: PostDetail[], postToFilter: PostDetail) => {
  return posts.filter((post) => {
    return post.id !== postToFilter.id;
  });
};

export const trimText = (text: string, trimBy: number) => {
  if (text.length <= trimBy) return text;
  return text.substring(0, trimBy).trim() + "...";
};
