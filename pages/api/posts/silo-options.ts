// GET /api/posts/silo-options — gợi ý cho ô Silo ở form dashboard (admin + biên tập viên, chỉ đọc).
// Trả về cluster đang dùng theo từng silo và danh sách trang cha có thể chọn
// (pillar trong lib/siloConfig.js + bài có siloRole = Sub-pillar). Chỉ đọc DB.
import type { NextApiHandler } from "next";
import db from "../../../utils/db";
import Post from "../../../models/Post";
import { requireStaff } from "../../../lib/adminAuth";
import { SILOS, OTHER_SPORT_PILLARS, ROLE_SUB_PILLAR } from "../../../lib/siloConfig";
import { postPath } from "../../../lib/slugFixes";

const isNonEmptyString = (v: unknown): v is string => typeof v === "string" && v.trim() !== "";

const handler: NextApiHandler = async (req, res) => {
  // Chỉ đọc: không có nhánh ghi.
  if (req.method !== "GET") {
    res.setHeader("Allow", ["GET"]);
    return res.status(405).json({ error: "Method not allowed" });
  }
  if (!(await requireStaff(req, res))) return; // admin + biên tập viên (chỉ đọc)
  res.setHeader("Cache-Control", "private, no-store");

  try {
    await db.connectDb();
    const rows = await Post.aggregate([
      { $match: { silo: { $exists: true, $ne: null }, cluster: { $nin: [null, ""] } } },
      { $group: { _id: { silo: "$silo", cluster: "$cluster" } } },
    ]);

    // 17/12/2026: dữ liệu nhập từ CSV/script có thể lệch kiểu (cluster là số/mảng, silo không phải chuỗi).
    // Trước đây localeCompare trên giá trị không phải chuỗi ném TypeError → 500 cho mọi người đã đăng nhập.
    const clusterSets: Record<string, Set<string>> = {};
    let skipped = 0;
    rows.forEach((r: any) => {
      const silo = r?._id?.silo;
      const raw = r?._id?.cluster;
      const values = Array.isArray(raw) ? raw : [raw];
      if (!isNonEmptyString(silo)) {
        skipped++;
        return;
      }
      values.forEach((c: unknown) => {
        const name = typeof c === "number" ? String(c) : isNonEmptyString(c) ? c.trim() : "";
        if (!name) {
          skipped++;
          return;
        }
        (clusterSets[silo] ||= new Set()).add(name);
      });
    });
    if (skipped) console.warn(`silo-options: bỏ qua ${skipped} nhóm silo/cluster sai kiểu dữ liệu`);
    const clusters: Record<string, string[]> = {};
    Object.entries(clusterSets).forEach(([silo, set]) => {
      clusters[silo] = Array.from(set).sort((a, b) => a.localeCompare(b, "vi"));
    });

    const subPillars = await Post.find({ siloRole: ROLE_SUB_PILLAR, isDraft: { $ne: true } })
      .select("slug title silo isDirectPost")
      .lean();

    const parents: { url: string; label: string; silo: string }[] = [];
    const seen = new Set<string>();
    const addParent = (url: string, label: string, silo: string) => {
      if (!url || seen.has(url)) return;
      seen.add(url);
      parents.push({ url, label, silo });
    };
    SILOS.forEach((s: any) => {
      if (s.pillarUrl) addParent(s.pillarUrl, `Pillar: ${s.pillarName}`, s.key);
    });
    Object.entries(OTHER_SPORT_PILLARS as Record<string, string>).forEach(([url, name]) =>
      addParent(url, `Pillar: ${name}`, "the-thao-khac")
    );
    subPillars.forEach((p: any) => {
      if (!isNonEmptyString(p?.slug)) return;
      addParent(postPath(p), `Sub-pillar: ${p.title || p.slug}`, isNonEmptyString(p.silo) ? p.silo : "");
    });

    res.json({ clusters, parents });
  } catch (error: any) {
    console.error("silo-options:", error?.stack || error);
    res.status(500).json({ error: "Lỗi máy chủ!" });
  }
};

export default handler;
