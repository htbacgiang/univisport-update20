// Bucket R2 riêng, KHÔNG công khai, cho dữ liệu cá nhân (CV ứng viên).
// Dùng chung tài khoản và khoá R2 với bucket ảnh (lib/r2.ts); khoá API phải có quyền trên bucket này.
// Không gắn custom domain hay bật r2.dev cho bucket này: file chỉ xem được qua link có chữ ký, hết hạn nhanh.
import { readFile } from "fs/promises";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import r2Client, { isR2Configured } from "./r2";

export const R2_PRIVATE_BUCKET_NAME = process.env.R2_PRIVATE_BUCKET_NAME || "";

export const isPrivateR2Configured = (): boolean => Boolean(isR2Configured() && R2_PRIVATE_BUCKET_NAME);

export async function putPrivateObject(filePath: string, key: string, contentType: string) {
  if (!isPrivateR2Configured()) throw new Error("Chưa cấu hình R2_PRIVATE_BUCKET_NAME");
  await r2Client.send(
    new PutObjectCommand({
      Bucket: R2_PRIVATE_BUCKET_NAME,
      Key: key,
      Body: await readFile(filePath),
      ContentType: contentType,
      CacheControl: "private, no-store",
    })
  );
  return key;
}

/** Link tải có chữ ký, mặc định hết hạn sau 10 phút. */
export async function getPrivateDownloadUrl(key: string, downloadName?: string, expiresIn = 600) {
  if (!isPrivateR2Configured()) throw new Error("Chưa cấu hình R2_PRIVATE_BUCKET_NAME");
  const safeName = (downloadName || key.split("/").pop() || "cv").replace(/[^\w.\-]+/g, "_");
  return getSignedUrl(
    r2Client,
    new GetObjectCommand({
      Bucket: R2_PRIVATE_BUCKET_NAME,
      Key: key,
      ResponseContentDisposition: `inline; filename="${safeName}"`,
      ResponseCacheControl: "private, no-store",
    }),
    { expiresIn }
  );
}

export async function deletePrivateObject(key: string) {
  if (!isPrivateR2Configured() || !key) return;
  await r2Client.send(new DeleteObjectCommand({ Bucket: R2_PRIVATE_BUCKET_NAME, Key: key }));
}
