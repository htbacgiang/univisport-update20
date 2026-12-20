import Joi, { ObjectSchema } from "joi";
import { isValidObjectId } from "mongoose";

export const errorMessages = {
  INVALID_TITLE: "Title is missing!",
  INVALID_SLUG: "Slug is missing!",
  INVALID_META: "Vui lòng nhập Meta description (120–160 ký tự).",
  INVALID_CONTENT: "Post content is missing!",
};

// Meta giữ chỗ do bản nháp tự điền (pages/api/posts/draft.ts) hoặc bản cũ của utils/helper.ts.
// Không được coi là meta thật khi xuất bản (Bước 9.5).
const PLACEHOLDER_METAS = ["bản nháp bài viết", "bài viết univisport"];
export const isPlaceholderMeta = (meta: string, title?: string) => {
  const m = String(meta || "").trim().toLowerCase();
  if (!m) return true;
  if (PLACEHOLDER_METAS.includes(m)) return true;
  return Boolean(title) && m === String(title).trim().toLowerCase();
};

export const postValidationSchema = Joi.object().keys({
  title: Joi.string().required().messages({
    "string.empty": errorMessages.INVALID_TITLE,
    "any.required": errorMessages.INVALID_TITLE,
  }),
  content: Joi.string().required().messages({
    "string.empty": errorMessages.INVALID_CONTENT,
    "any.required": errorMessages.INVALID_CONTENT,
  }),
  slug: Joi.string().required().messages({
    "string.empty": errorMessages.INVALID_SLUG,
    "any.required": errorMessages.INVALID_SLUG,
  }),
  meta: Joi.string().required().messages({
    "string.empty": errorMessages.INVALID_META,
    "any.required": errorMessages.INVALID_META,
  }),

});

export const commentValidationSchema = Joi.object().keys({
  belongsTo: Joi.string()
    // .required()
    .custom((value, helper) => {
      if (!isValidObjectId(value)) return helper.error("any.invalid");
      return true;
    })
    .messages({
      "any.invalid": "Post id should be presented as belongsTo!",
      "string.empty": "Invalid belongsTo!",
    }),
  content: Joi.string().required().messages({
    "string.empty": "Content is missing inside comment!",
  }),
});

export const validateSchema = (schema: ObjectSchema, value: any) => {
  const { error } = schema.validate(value, {
    errors: { label: "key", wrap: { label: false, array: false } },
    allowUnknown: true,
  });

  if (error) return error.details[0].message;

  return "";
};
