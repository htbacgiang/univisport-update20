import { model, models, Schema, Types } from "mongoose";

const ApplicationSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    jobId: { type: Types.ObjectId, ref: "Job" },
    position: { type: String },
    message: { type: String },
    // CV cũ (link công khai). CV mới chỉ lưu cvKey trong bucket riêng, xem qua link có chữ ký (lib/r2Private.ts).
    cvUrl: { type: String },
    cvKey: { type: String, default: "" },
    cvFileName: { type: String, default: "" },
    // Băm IP người nộp (có salt) để giới hạn số lần nộp; không lưu IP gốc, không trả ra API.
    ipHash: { type: String, default: "", select: false },
    status: {
      type: String,
      enum: ["pending", "reviewed", "rejected", "accepted"],
      default: "pending",
    },
  },
  {
    timestamps: true,
  }
);

ApplicationSchema.index({ ipHash: 1, createdAt: -1 });

export const Application = models.Application || model("Application", ApplicationSchema);
