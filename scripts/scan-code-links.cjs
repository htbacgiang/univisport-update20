#!/usr/bin/env node
// Quét link nội bộ VIẾT CỨNG trong code (components/, pages/, lib/, data/) — CHỈ BÁO CÁO, không sửa file.
// Cùng bộ phân loại với scripts/fix-internal-links.cjs (redirect thật / 404 / nháp).
//   node scripts/scan-code-links.cjs
const fs = require("fs");
const path = require("path");
const { connect, disconnect } = require("./lib/db.cjs");
const { loadContext, parseHref, resolvePath } = require("./lib/linkResolver.cjs");

const ROOT = path.join(__dirname, "..");
const DIRS = ["components", "pages", "lib", "data"];
const SKIP = [/[\\/]pages[\\/]api[\\/]/, /[\\/]pages[\\/]dashboard[\\/]/, /[\\/]components[\\/](backend|admin|editor)[\\/]/];
// href="/x", href={'/x'}, href: '/x', ['nhãn', '/x', ...] — chuỗi bắt đầu bằng / hoặc https://dongphucunivi.com
const LINK_RE = /(["'`])((?:https?:\/\/(?:www\.)?dongphucunivi\.com)?\/(?:bai-viet\/|dong-phuc|san-pham\/|[a-z0-9-]+)[^"'`\s{}$]*)\1/g;

const files = [];
const walk = (dir) => {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (SKIP.some((re) => re.test(full + path.sep))) continue;
    if (fs.statSync(full).isDirectory()) walk(full);
    else if (/\.(jsx?|tsx?)$/.test(name)) files.push(full);
  }
};
DIRS.forEach((d) => fs.existsSync(path.join(ROOT, d)) && walk(path.join(ROOT, d)));

(async () => {
  const db = await connect();
  const ctx = await loadContext(db);
  await disconnect();
  const out = [];
  for (const file of files) {
    const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
    lines.forEach((line, i) => {
      if (/^\s*(\/\/|\*)/.test(line)) return; // bỏ comment
      let m;
      LINK_RE.lastIndex = 0;
      while ((m = LINK_RE.exec(line))) {
        const href = m[2];
        if (/\.(jpe?g|png|webp|gif|svg|mp4|pdf|ico|xml|txt|css|js)(\?|$)/i.test(href)) continue;
        const parsed = parseHref(href);
        if (!parsed) continue;
        const r = resolvePath(ctx, parsed.pathname);
        if (r.status === "ok" || r.status === "unknown") continue;
        out.push(`${path.relative(ROOT, file)}:${i + 1}  [${r.status}] ${href}${r.to ? `  → ${r.to}` : ""}`);
      }
    });
  }
  console.log(out.length ? out.join("\n") : "Không có link viết cứng đi qua redirect / 404.");
})().catch((e) => { console.error(e); process.exit(1); });
