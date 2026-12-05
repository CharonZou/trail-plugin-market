// Generate one identity mark per plugin, plus a full logo wall for the README.
//
// The marketplace has no artwork for most plugins, so this derives a mark the
// same way the Trail client does: a category colour family plus a glyph chosen
// from the plugin's own words. Deterministic — rerunning over an unchanged
// catalog rewrites identical files.
//
//   node build-logos.mjs
//
// Output: logos/<plugin-id>.svg and assets/plugin-wall.svg
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const catalog = JSON.parse(readFileSync(join(root, "catalog.json"), "utf8"));
const plugins = catalog.plugins ?? [];

// ── glyphs ─────────────────────────────────────────────────
// 24×24 frame, stroked, so a mark stays legible at 16px.

const GLYPHS = {
  workflow: `M7 12h10M5.2 12a2.2 2.2 0 1 0 3.6 0 2.2 2.2 0 1 0-3.6 0M15.2 12a2.2 2.2 0 1 0 3.6 0 2.2 2.2 0 1 0-3.6 0`,
  sparkle: `M12 4l1.9 4.8L18.7 10.7l-4.8 1.9L12 17.4l-1.9-4.8L5.3 10.7l4.8-1.9zM18 16.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z`,
  monitor: `M4 5h16v11H4zM9.5 20h5M12 16v4`,
  terminal: `M3.5 5h17v14h-17zM7 9.5l3 2.5-3 2.5M12.5 15h4.5`,
  plug: `M9 3.5V8M15 3.5V8M6 8h12v3a6 6 0 0 1-12 0zM12 17v3.5`,
  play: `M9 6.5l9 5.5-9 5.5z`,
  book: `M5 4.5h8.5A3.5 3.5 0 0 1 17 8v11.5H8.5A3.5 3.5 0 0 1 5 16zM5 16a3 3 0 0 1 3-3h9`,
  check: `M12 4.2a7.8 7.8 0 1 0 0 15.6 7.8 7.8 0 1 0 0-15.6M8.4 12.2l2.5 2.5 4.9-5.2`,
  search: `M11 4.8a6.2 6.2 0 1 0 0 12.4 6.2 6.2 0 1 0 0-12.4M15.6 15.6l4 4`,
  palette: `M12 3.5a8.5 8.5 0 1 0 0 17h1.8a1.9 1.9 0 0 0 0-3.8h-1a1.9 1.9 0 0 1 0-3.8h3.4a4.4 4.4 0 0 0 4.3-4.6A8.5 8.5 0 0 0 12 3.5M8 8.5v.1M6.5 12v.1M9.5 15v.1`,
  chart: `M4 19.5h16M8 19.5v-6M12 19.5V8M16 19.5v-9.5`,
  pen: `M4 20l4.2-1L19 8.2 15.8 5 5 15.8zM14 6.8l3.2 3.2`,
  image: `M4 5.5h16v13H4zM4 15.5l4.2-4.2 4.1 4.1 3-3 4.7 4.7M15.8 9.4v.1`,
  bot: `M5 8.5h14a1.8 1.8 0 0 1 1.8 1.8v6.4A1.8 1.8 0 0 1 19 18.5H5a1.8 1.8 0 0 1-1.8-1.8v-6.4A1.8 1.8 0 0 1 5 8.5M12 4.5v4M9.5 16v-1.6M14.5 16v-1.6M9.2 12.3v.1M14.8 12.3v.1`,
  clock: `M12 3.8a8.2 8.2 0 1 0 0 16.4 8.2 8.2 0 1 0 0-16.4M12 7.6V12l3 1.9`,
  shield: `M12 3.5l7 3v5c0 4.6-3 8-7 9-4-1-7-4.4-7-9v-5zM9 12l2.2 2.2 3.9-4.1`,
};

const RULES = [
  ["workflow", /编排|orchestr|工作流|workflow|pipeline/i],
  ["shield", /安全|security|权限|permission|审计|audit|加密|密钥|secret|vault|隐私/i],
  ["clock", /cron|定时|调度|schedul|自动化|automation|提醒|remind|timer|闹钟/i],
  ["image", /图片|图像|image|photo|截图|screenshot|像素|pixel|绘画|paint|画布/i],
  ["bot", /\bbot\b|机器人|robot|助手|assistant|聊天|对话|chat/i],
  ["check", /test|warden|测试|pytest|jest|vitest|断言|todo|task|任务/i],
  ["chart", /用量|额度|quota|usage|统计|计量|账|billing|budget|余额/i],
  ["palette", /主题|theme|配色|palette|外观|design|设计|css|样式/i],
  ["sparkle", /\bai\b|gpt|llm|模型|model|智能|agent|prompt|推理|embedding|向量/i],
  ["play", /video|视频|剪辑|剪映|字幕|capcut|ffmpeg|audio|音频|music|音乐|语音|tts|asr/i],
  ["book", /便签|note|笔记|markdown|文档|\bdoc\b|写作|write|journal|日记|备忘|memory|记忆|知识/i],
  ["search", /search|搜索|检索|research|爬|scrape|crawl/i],
  ["terminal", /code|代码|vscode|终端|terminal|shell|git\b|构建|build|cli\b/i],
  ["monitor", /桌面|desktop|系统|system|窗口|window|monitor|进程|性能/i],
  ["plug", /\bmcp\b|connector|连接|接入|集成|hook|webhook|\bapi\b|网关|gateway|browser|浏览器|网页|web\b/i],
];

/** Category hue families; the per-plugin offset keeps neighbours distinct. */
const CATEGORY_HUE = {
  "agents-workflow": 258,
  "ai-models": 284,
  "desktop-system": 214,
  "developer-tools": 222,
  fun: 12,
  integrations: 20,
  "media-creative": 352,
  "memory-knowledge": 300,
  themes: 330,
  "search-web": 205,
  "usage-analytics": 194,
  writing: 34,
};

function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function glyphFor(plugin) {
  // Name and id only: the category already picks the colour family, and
  // matching it here would stamp every "agents-workflow" plugin with the same
  // workflow glyph.
  const haystack = `${plugin.name ?? ""} ${plugin.id}`;
  for (const [glyph, pattern] of RULES) {
    if (pattern.test(haystack)) return glyph;
  }
  return ["sparkle", "plug", "book", "terminal"][hash(plugin.id) % 4];
}

function hslToHex(h, s, l) {
  const sat = s / 100;
  const light = l / 100;
  const k = (n) => (n + h / 30) % 12;
  const a = sat * Math.min(light, 1 - light);
  const f = (n) => light - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const toHex = (v) => Math.round(v * 255).toString(16).padStart(2, "0");
  return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`;
}

function markFor(plugin) {
  const glyph = glyphFor(plugin);
  const category = (plugin.categories ?? [])[0] ?? "productivity";
  const base = CATEGORY_HUE[category] ?? 220;
  const offset = (hash(`${plugin.id}:${glyph}`) % 25) - 12;
  const hue = (base + offset + 360) % 360;
  return {
    glyph,
    from: hslToHex(hue, 58, 58),
    to: hslToHex((hue + 16) % 360, 56, 41),
    id: "g" + hash(plugin.id).toString(36),
  };
}

const escapeXml = (value) =>
  String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]);

/** One standalone 128×128 mark. */
function logoSvg(mark) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128" role="img">
  <defs>
    <linearGradient id="${mark.id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${mark.from}"/>
      <stop offset="1" stop-color="${mark.to}"/>
    </linearGradient>
  </defs>
  <rect width="128" height="128" rx="30" fill="url(#${mark.id})"/>
  <g transform="translate(28 28) scale(3)" fill="none" stroke="#ffffff" stroke-width="1.7"
     stroke-linecap="round" stroke-linejoin="round">${GLYPHS[mark.glyph] ? `<path d="${GLYPHS[mark.glyph]}"/>` : ""}</g>
</svg>
`;
}

const names = (plugin) => plugin.i18n?.["zh-CN"]?.name || plugin.name || plugin.id;

// ── write one logo per plugin ──────────────────────────────

const logoDir = join(root, "assets/logos/plugins");
rmSync(logoDir, { recursive: true, force: true });
mkdirSync(logoDir, { recursive: true });

for (const plugin of plugins) {
  writeFileSync(join(logoDir, `${plugin.id}.svg`), logoSvg(markFor(plugin)), "utf8");
}

// ── the wall ───────────────────────────────────────────────
// Grouped by primary category, sorted by downloads inside each group, so the
// README image reads as a catalogue rather than an unsorted dump.

const labels = catalog.categoryLabels ?? {};
const order = Object.keys(labels);

// A plugin can sit in several display categories, and the README table counts
// it in each one, so the strips do the same rather than guessing a "primary".
const groups = new Map(
  order.map((id) => [
    id,
    plugins
      .filter((plugin) => (plugin.categories ?? []).includes(id))
      .sort((a, b) => (b.downloads ?? 0) - (a.downloads ?? 0)),
  ]),
);

/**
 * Fit text into a column by estimated advance width: CJK glyphs take roughly
 * one em, Latin about 0.72 em, so a character count would overflow on Chinese
 * names and waste space on English ones.
 */
function truncate(text, maxWidth, fontPx) {
  const chars = Array.from(String(text));
  let width = 0;
  let out = "";
  for (const char of chars) {
    const advance = /[\u2e80-\u9fff\uff00-\uffef]/.test(char) ? fontPx : fontPx * 0.72;
    if (width + advance > maxWidth) return `${out.trimEnd()}…`;
    width += advance;
    out += char;
  }
  return out;
}

const FONT = "system-ui, -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif";

function tile(x, y, mark, size = 38) {
  const scale = (size / 24) * 0.55;
  const inset = (size - 24 * scale) / 2;
  return `<g>
    <defs><linearGradient id="${mark.id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${mark.from}"/><stop offset="1" stop-color="${mark.to}"/></linearGradient></defs>
    <rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${size * 0.26}" fill="url(#${mark.id})"/>
    <g transform="translate(${x + inset} ${y + inset}) scale(${scale})" fill="none" stroke="#ffffff" stroke-width="${1.8 / (scale * 0.42)}" stroke-linecap="round" stroke-linejoin="round"><path d="${GLYPHS[mark.glyph]}"/></g>
  </g>`;
}

// ── one labelled strip per category ────────────────────────
// 840px wide so GitHub renders it at native size (README column ≈ 880px);
// wider than that and the labels shrink below legibility.

const STRIP_W = 840;
const STRIP_PAD = 24;
const STRIP_COLS = 4;
const STRIP_CELL_W = (STRIP_W - STRIP_PAD * 2) / STRIP_COLS;
const STRIP_CELL_H = 62;

const stripDir = join(root, "assets/logos");
mkdirSync(stripDir, { recursive: true });
// Only clear the strips; the per-plugin marks live in the plugins/ subfolder.
for (const entry of readdirSync(stripDir)) {
  if (entry.endsWith(".svg")) rmSync(join(stripDir, entry));
}

for (const [category, list] of groups) {
  if (!list.length) continue;
  const label = labels[category]?.["zh-CN"] ?? labels[category]?.en ?? category;
  const rows = Math.ceil(list.length / STRIP_COLS);
  const height = 46 + rows * STRIP_CELL_H + 18;

  const items = list
    .map((plugin, index) => {
      const x = STRIP_PAD + (index % STRIP_COLS) * STRIP_CELL_W;
      const ty = 46 + Math.floor(index / STRIP_COLS) * STRIP_CELL_H;
      const mark = markFor(plugin);
      return `${tile(x, ty, mark, 40)}
    <text x="${x + 52}" y="${ty + 18}" font-family="${FONT}" font-size="12.5" font-weight="600" fill="#20211c">${escapeXml(truncate(names(plugin), STRIP_CELL_W - 58, 12.5))}</text>
    <text x="${x + 52}" y="${ty + 35}" font-family="ui-monospace, SFMono-Regular, Consolas, monospace" font-size="9.5" fill="#8a8b80">${escapeXml(truncate(plugin.id, STRIP_CELL_W - 78, 9.5))}</text>`;
    })
    .join("\n");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${STRIP_W}" height="${height}" viewBox="0 0 ${STRIP_W} ${height}" role="img" aria-label="${escapeXml(label)} 插件标识">
  <rect width="${STRIP_W}" height="${height}" fill="#fbfbf8"/>
  <text x="${STRIP_PAD}" y="30" font-family="${FONT}" font-size="16" font-weight="700" fill="#20211c">${escapeXml(label)}</text>
  <text x="${STRIP_PAD + 8 + Array.from(label).length * 17}" y="30" font-family="${FONT}" font-size="12" fill="#8a8b80">${list.length}</text>
${items}
</svg>
`;
  writeFileSync(join(stripDir, `${category}.svg`), svg, "utf8");
}

// ── the overview wall ─────────────────────────────────────
// Icons only, so it stays a compact banner instead of a wall of 6px labels.

const WALL_COLS = 17;
const WALL_CELL = 52;
const WALL_PAD = 14;
const wallRows = Math.ceil(plugins.length / WALL_COLS);
const wallW = WALL_PAD * 2 + WALL_COLS * WALL_CELL;
const wallH = WALL_PAD * 2 + wallRows * WALL_CELL;

const wallItems = plugins
  .map((plugin, index) => {
    const x = WALL_PAD + (index % WALL_COLS) * WALL_CELL + 6;
    const ty = WALL_PAD + Math.floor(index / WALL_COLS) * WALL_CELL + 6;
    return tile(x, ty, markFor(plugin), 40);
  })
  .join("\n");

const wall = `<svg xmlns="http://www.w3.org/2000/svg" width="${wallW}" height="${wallH}" viewBox="0 0 ${wallW} ${wallH}" role="img" aria-label="Trail 扩展市场全部插件标识">
  <rect width="${wallW}" height="${wallH}" fill="#fbfbf8"/>
${wallItems}
</svg>
`;

writeFileSync(join(root, "assets/plugin-wall.svg"), wall, "utf8");

console.log(
  `logos: ${plugins.length} files · strips ${groups.size} · wall ${wallW}×${wallH} · ${readdirSync(logoDir).length} on disk`,
);

