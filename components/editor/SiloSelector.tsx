// Ô chọn Chủ đề (silo) cho bài viết — cấu trúc silo ảo 24/11/2026.
// Không đổi URL bài viết; chỉ phân loại để dựng breadcrumb, "Bài cùng chủ đề" và bộ lọc /bai-viet?silo=.
import { FC, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { SILOS, OTHER_SPORT_PILLARS, POST_ROLES } from "../../lib/siloConfig";

export interface SiloValue {
  silo: string;
  cluster: string;
  isCaseStudy: boolean;
  parentUrl: string;
  siloRole: string;
}

export const EMPTY_SILO: SiloValue = { silo: "", cluster: "", isCaseStudy: false, parentUrl: "", siloRole: "" };

interface Props {
  value: SiloValue;
  onChange(value: SiloValue): void;
  /** Bài mới / bài đã có silo: bắt buộc chọn. */
  required?: boolean;
}

type Options = { clusters: Record<string, string[]>; parents: { url: string; label: string; silo: string }[] };

const inputClass =
  "w-full px-3.5 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#105d97] focus:border-transparent outline-none text-sm";

const SiloSelector: FC<Props> = ({ value, onChange, required }) => {
  const [options, setOptions] = useState<Options>({ clusters: {}, parents: [] });

  useEffect(() => {
    axios
      .get("/api/posts/silo-options")
      .then(({ data }) => setOptions({ clusters: data.clusters || {}, parents: data.parents || [] }))
      .catch(() => {
        /* Không có gợi ý vẫn nhập tay được */
      });
  }, []);

  const set = (patch: Partial<SiloValue>) => onChange({ ...value, ...patch });

  const clusterOptions = options.clusters[value.silo] || [];
  const parentOptions = useMemo(
    () => options.parents.filter((p) => !value.silo || p.silo === value.silo),
    [options.parents, value.silo]
  );
  const otherSportError =
    value.silo === "the-thao-khac" && !(OTHER_SPORT_PILLARS as Record<string, string>)[value.parentUrl];

  return (
    <div className="space-y-3">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Chủ đề (silo) {required && <span className="text-red-500">*</span>}
        </label>
        <select
          className={inputClass}
          value={value.silo}
          onChange={(e) => set({ silo: e.target.value, cluster: "", parentUrl: "" })}
        >
          <option value="">— Chưa phân loại —</option>
          {SILOS.map((s: any) => (
            <option key={s.key} value={s.key}>
              {s.key === "none" ? "Ngoài silo (trang tin cậy)" : s.label}
            </option>
          ))}
        </select>
        {required && !value.silo && (
          <p className="text-xs text-red-600 mt-1">Bắt buộc chọn trước khi đăng/công khai.</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Cụm chủ đề (cluster)</label>
        <input
          className={inputClass}
          list="silo-cluster-options"
          value={value.cluster}
          onChange={(e) => set({ cluster: e.target.value })}
          placeholder="VD: PT & HLV"
          disabled={!value.silo}
        />
        <datalist id="silo-cluster-options">
          {clusterOptions.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Vai trò trong silo</label>
        <select
          className={inputClass}
          value={value.siloRole}
          onChange={(e) => set({ siloRole: e.target.value })}
          disabled={!value.silo}
        >
          <option value="">— Chưa chọn —</option>
          {POST_ROLES.map((r: string) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Trang cha (parentUrl)</label>
        <input
          className={inputClass}
          list="silo-parent-options"
          value={value.parentUrl}
          onChange={(e) => set({ parentUrl: e.target.value.trim() })}
          placeholder="/dong-phuc-gym hoặc /bai-viet/..."
          disabled={!value.silo}
        />
        <datalist id="silo-parent-options">
          {parentOptions.map((p) => (
            <option key={p.url} value={p.url}>
              {p.label}
            </option>
          ))}
        </datalist>
        {otherSportError && (
          <p className="text-xs text-red-600 mt-1">
            Môn thể thao khác: trang cha phải là {Object.keys(OTHER_SPORT_PILLARS).join(", ")}
          </p>
        )}
      </div>

      <label className="flex items-center gap-2 text-sm text-gray-700">
        <input
          type="checkbox"
          checked={value.isCaseStudy}
          onChange={(e) => set({ isCaseStudy: e.target.checked })}
        />
        Case study (khách hàng thực tế)
      </label>
    </div>
  );
};

export default SiloSelector;
