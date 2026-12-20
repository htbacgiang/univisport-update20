import { Schema, models, model, ObjectId, Model } from "mongoose";

// 08/12/2026: slug cũ của bài viết → bài hiện tại (collection "redirects").
// Ghi tự động khi đổi slug trong dashboard (pages/api/posts/[postId].ts); đọc ở trang bài viết trước khi 404.
// Đích được tính lại từ `post` mỗi lần truy cập → luôn 1 hop dù bài bị đổi slug nhiều lần.
// `to` chỉ để tra cứu bằng mắt (slug lúc ghi).
export interface SlugRedirectSchema {
  _id: ObjectId;
  from: string;
  to: string;
  type: "post";
  post: ObjectId;
  createdAt: Date;
}

const SlugRedirectSchemaDef = new Schema<SlugRedirectSchema>(
  {
    from: { type: String, required: true, trim: true, unique: true },
    to: { type: String, required: true, trim: true },
    type: { type: String, enum: ["post"], default: "post" },
    post: { type: Schema.Types.ObjectId, ref: "Post", required: true, index: true },
  },
  { timestamps: true, collection: "redirects" }
);

const SlugRedirect = models?.SlugRedirect || model("SlugRedirect", SlugRedirectSchemaDef);

export default SlugRedirect as Model<SlugRedirectSchema>;
