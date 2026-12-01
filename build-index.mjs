// Build a categorized mirror of the Trail plugin marketplace.
// Reads catalog.raw.json, verifies local packages, rewrites URLs to this repo,
// emits a mirrored catalog.json, a category index, and per-category READMEs.
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from "node:fs";
import { join, basename } from "node:path";
import { createHash } from "node:crypto";

const root = process.cwd();
const cat = JSON.parse(readFileSync(join(root, "catalog.raw.json"), "utf8"));

const labels = cat.categoryLabels ?? {};
const order = Object.keys(labels);

// Plugins the source catalog left uncategorized; map to the best-fit bucket.
const categoryFallback = {
  "local.task-board": "productivity",
  "local.chrome-cdp": "integrations",
  "io.github.linuxdazhao.side-questions": "agents-workflow",
  "io.github.yoruamekaze.paste-image": "productivity",
};
for (const p of cat.plugins) {
  if (!Array.isArray(p.categories) || !p.categories.length) {
    p.categories = [categoryFallback[p.id] ?? "productivity"];
  }
}

// Group plugins by their primary category (first listed), keep a secondary
// list for cross-tagged entries.
const byCat = new Map(order.map((c) => [c, []]));
const uncategorized = [];

for (const p of cat.plugins) {
  const cats = Array.isArray(p.categories) && p.categories.length ? p.categories : [];
  const primary = cats.find((c) => byCat.has(c)) ?? "productivity";
  byCat.get(primary).push(p);
}

// Verify local packages exist and their checksum matches the catalog.
// Only the latest version per plugin is mirrored; retained history entries
// keep their original (center) URL and are excluded from install offers.
const pkgDir = join(root, "packages");
const problems = [];
for (const p of cat.plugins) {
  p.versions.forEach((v, i) => {
    const file = join(pkgDir, basename(v.url));
    const latest = i === 0;
    if (latest) {
      if (!existsSync(file)) {
        problems.push(`missing latest: ${v.url}`);
        return;
      }
      const bytes = readFileSync(file);
      const sha = createHash("sha256").update(bytes).digest("hex");
      if (v.shasum && sha !== v.shasum) {
        problems.push(`checksum mismatch: ${v.url}`);
      }
      v.sizeBytes = bytes.length;
      v.url = `packages/${basename(v.url)}`;
    } else {
      // Drop unretained historical packages so the catalog lists only what
      // this mirror actually serves.
      v.url = "";
      v.shasum = "";
      v.sizeBytes = 0;
    }
  });
  // Keep only the retained latest version in the mirrored catalog.
  p.versions = p.versions.slice(0, 1);
}

// Mirrored catalog: same schema, artifact base points at this repo raw host.
const mirror = {
  ...cat,
  artifactBaseUrl: "https://raw.githubusercontent.com/CharonZou/trail-plugin-market/main",
  generatedAt: new Date().toISOString(),
  plugins: cat.plugins,
};
writeFileSync(join(root, "catalog.json"), JSON.stringify(mirror, null, 2) + "\n");

// Category index (machine readable).
const index = {
  providerId: mirror.providerId,
  name: mirror.name,
  homepage: mirror.homepage,
  updatedAt: mirror.updatedAt,
  pluginCount: cat.plugins.length,
  categories: [...byCat.entries()].map(([key, items]) => ({
    id: key,
    label: labels[key] ?? key,
    count: items.length,
    plugins: items.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      author: p.author,
      categories: p.categories,
      verified: p.verified ?? false,
      trust: p.trust ?? "community",
      downloads: p.downloads ?? 0,
      latestVersion: p.versions[0]?.version ?? "0.0.0",
      permissions: p.versions[0]?.permissions ?? [],
      package: `packages/${basename(p.versions[0].url)}`,
    })),
  })),
};
writeFileSync(join(root, "index.json"), JSON.stringify(index, null, 2) + "\n");

// Per-category README directories.
const catDir = join(root, "categories");
mkdirSync(catDir, { recursive: true });

const zh = (key) => labels[key]?.["zh-CN"] ?? labels[key]?.en ?? key;
const en = (key) => labels[key]?.en ?? key;

for (const [key, items] of byCat) {
  if (!items.length) continue;
  const dir = join(catDir, key);
  mkdirSync(dir, { recursive: true });
  const lines = [
    `# ${en(key)} · ${zh(key)}`,
    "",
    `共 **${items.length}** 个扩展。`,
    "",
    "| ID | 名称 | 作者 | 版本 | 权限 | 下载 |",
    "| --- | --- | --- | --- | --- | --- |",
  ];
  for (const p of items) {
    const v = p.versions[0];
    const perms = (v?.permissions ?? []).join(", ");
    lines.push(
      `| \`${p.id}\` | ${p.name} | ${p.author} | ${v?.version ?? "-"} | ${perms || "-"} | ${p.downloads ?? 0} |`,
    );
  }
  writeFileSync(join(dir, "README.md"), lines.join("\n") + "\n");
}

// Top-level README.
const total = cat.plugins.length;
const readmeLines = [
  "# Trail Plugin Market",
  "",
  `Trail 扩展市场全量镜像 · Full mirror of the Trail plugin marketplace.`,
  "",
  `- 扩展总数 / Plugins: **${total}**`,
  `- 分类数 / Categories: **${byCat.size}**`,
  `- 原始市场 / Source: ${cat.homepage ?? "https://plugins.aiuo.net"}`,
  `- 目录文件 / Catalog: [\`catalog.json\`](./catalog.json)`,
  `- 分类索引 / Index: [\`index.json\`](./index.json)`,
  `- 插件包 / Packages: [\`packages/\`](./packages)`,
  "",
  "## 分类目录 / Categories",
  "",
  "| 分类 Category | 中文 | 数量 Count |",
  "| --- | --- | --- |",
];
for (const [key, items] of byCat) {
  if (!items.length) continue;
  readmeLines.push(`| [${en(key)}](./categories/${key}/README.md) | ${zh(key)} | ${items.length} |`);
}
readmeLines.push(
  "",
  "## 目录结构 / Layout",
  "",
  "```text",
  "├── catalog.json          # 与市场同构的扩展目录（URL 已指向本仓库）",
  "├── index.json            # 按分类聚合的机器可读索引",
  "├── packages/             # 全部 .piplug 插件包（zip）",
  "└── categories/<id>/      # 每个分类的清单 README",
  "```",
  "",
  "## 校验 / Verification",
  "",
  "每个插件包的 SHA-256 与 `catalog.json` 中 `versions[].shasum` 对应。",
  "",
  `_镜像生成时间 / Mirrored at: ${new Date().toISOString()}_`,
  "",
);
writeFileSync(join(root, "README.md"), readmeLines.join("\n"));

console.log(`plugins=${total} categories=${byCat.size} problems=${problems.length}`);
if (problems.length) {
  console.log(problems.join("\n"));
  process.exit(1);
}
