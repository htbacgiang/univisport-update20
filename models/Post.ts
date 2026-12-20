import { Schema, models, model, ObjectId, Model } from "mongoose";
import { SILO_KEYS } from "../lib/siloConfig";

// title, content, slug, tags, thumbnail, meta, author, date
export interface PostModelSchema {
  _id: ObjectId;
  title: string;
  /** Title SEO (thẻ <title>, og/twitter). Trống → dùng title. title là H1 hiển thị trên trang (16/12/2026). */
  seoTitle?: string;
  slug: string;
  meta: string;
  content: string;
  category: string;
  tags: string[];
  thumbnail?: { url: string; public_id: string };
  author: ObjectId;
  createdAt: Date;
  focusKeyword?: string;
  isDraft?: boolean;
  isFeatured?: boolean;
  featuredOrder?: number;
  isDirectPost?: boolean;
  faqs?: { question: string; answer: string }[];
  postAuthor?: ObjectId;
  keywords?: string;
  // Silo ảo (24/11/2026) — xem lib/siloConfig.js và silo-mapping.csv. Không ảnh hưởng URL.
  silo?: string;
  cluster?: string;
  isCaseStudy?: boolean;
  parentUrl?: string;
  siloRole?: string;
}

const PostSchema = new Schema<PostModelSchema>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    // Title SEO riêng cho Google (ngắn, có từ khóa + brand). H1 trên trang vẫn là `title` (16/12/2026).
    seoTitle: {
      type: String,
      trim: true,
      default: "",
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
  },
    meta: {
      type: String,
      required: true,
      trim: true,
    },
    keywords: {
      type: String,
      trim: true,
    },
    tags: {
      type: [String],
    },
    thumbnail: {
      type: Object,
      url: String,
      public_id: String,
    },
    author: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    focusKeyword: {
      type: String,
      trim: true,
    },
    isDraft: {
      type: Boolean,
      default: false,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    featuredOrder: {
      type: Number,
      default: null,
    },
    isDirectPost: {
      type: Boolean,
      default: false,
    },
    faqs: {
      type: [{ question: String, answer: String }],
      default: [],
    },
    postAuthor: {
      type: Schema.Types.ObjectId,
      ref: "Author",
      default: null,
    },
    // Không đặt default/required: bài cũ chưa phân loại giữ nguyên (undefined) cho đến khi
    // chạy scripts/silo-import.cjs --apply. Bài mới bắt buộc chọn silo ở tầng API.
    silo: {
      type: String,
      enum: SILO_KEYS,
    },
    cluster: {
      type: String,
      trim: true,
    },
    isCaseStudy: {
      type: Boolean,
    },
    parentUrl: {
      type: String,
      trim: true,
    },
    // Giá trị cột "role" trong CSV (Sub-pillar, Bài hỗ trợ, Case study…) — dùng để xếp Sub-pillar lên trước.
    siloRole: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

const Post = models?.Post || model("Post", PostSchema);

export default Post as Model<PostModelSchema>;
