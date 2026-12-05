/* Trail Plugin Market — renders catalog.json into a static storefront.
   No framework, no build step, no network calls beyond the catalog itself. */

const state = {
  catalog: null,
  lang: "zh",
  category: "all",
  query: "",
  sort: "downloads",
};

const $ = (id) => document.getElementById(id);

const COPY = {
  zh: {
    brandSub: "扩展市场",
    console: "控制台",
    eyebrow: "TRAIL PLUGIN MARKET",
    heroTitle: "给 Trail 装上你想要的能力",
    heroLede:
      "把下面这个地址填进 Trail 的扩展设置，即可浏览、安装与更新全部扩展。所有插件包都已镜像到本仓库，不依赖第三方下载。",
    sourceLabel: "市场地址",
    copy: "复制",
    copied: "市场地址已复制",
    statPlugins: "扩展",
    statCategories: "分类",
    statUpdated: "目录更新",
    statDownloads: "累计下载",
    allPlugins: "全部扩展",
    searchPlaceholder: "搜索插件、作者或能力",
    sortLabel: "排序",
    sortDownloads: "下载最多",
    sortUpdated: "最近更新",
    sortName: "名称",
    empty: "没有匹配的扩展，换个关键词试试。",
    footMirror: "镜像自",
    footLicense: "各插件版权归其作者所有",
    allCategory: "全部",
    resultOne: "个扩展",
    resultMany: "个扩展",
    latest: "最新版本",
    downloads: "下载",
    updated: "更新于",
    author: "作者",
    publisher: "发布者",
    trust: "信任级别",
    minHost: "宿主版本",
    size: "包大小",
    permissions: "需要的权限",
    changelog: "更新说明",
    versions: "版本历史",
    install: "下载 .piplug",
    copyId: "复制插件 ID",
    idCopied: "插件 ID 已复制",
    openRepo: "查看仓库",
    close: "关闭",
    community: "社区",
    verified: "官方认证",
    yanked: "已撤回",
    view: "查看详情",
    noDesc: "这个扩展还没有写说明。",
  },
  en: {
    brandSub: "Plugin Market",
    console: "Console",
    eyebrow: "TRAIL PLUGIN MARKET",
    heroTitle: "Give Trail the capabilities you want",
    heroLede:
      "Point Trail's extension settings at the URL below to browse, install and update every plugin. All packages are mirrored in this repository — no third-party downloads.",
    sourceLabel: "Market URL",
    copy: "Copy",
    copied: "Market URL copied",
    statPlugins: "Plugins",
    statCategories: "Categories",
    statUpdated: "Catalog updated",
    statDownloads: "Total downloads",
    allPlugins: "All plugins",
    searchPlaceholder: "Search plugins, authors, capabilities",
    sortLabel: "Sort",
    sortDownloads: "Most downloaded",
    sortUpdated: "Recently updated",
    sortName: "Name",
    empty: "No plugins match. Try another keyword.",
    footMirror: "Mirrored from",
    footLicense: "Each plugin stays the property of its author",
    allCategory: "All",
    resultOne: "plugin",
    resultMany: "plugins",
    latest: "Latest",
    downloads: "Downloads",
    updated: "Updated",
    author: "Author",
    publisher: "Publisher",
    trust: "Trust",
    minHost: "Min host",
    size: "Package",
    permissions: "Permissions",
    changelog: "Changelog",
    versions: "Version history",
    install: "Download .piplug",
    copyId: "Copy plugin ID",
    idCopied: "Plugin ID copied",
    openRepo: "Open repository",
    close: "Close",
    community: "Community",
    verified: "Verified",
    yanked: "Withdrawn",
    view: "View details",
    noDesc: "This plugin has not written a description yet.",
  },
};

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

function t(key) {
  return COPY[state.lang][key] ?? COPY.zh[key] ?? key;
}

function hasChinese() {
  return (navigator.languages || [navigator.language || "en"]).some((code) =>
    /^zh/i.test(code),
  );
}

/** Catalog text for the active language, falling back to the source string. */
function text(plugin, field) {
  if (state.lang === "zh") {
    const local = plugin.i18n?.["zh-CN"]?.[field];
    if (local) return local;
  }
  return plugin[field] ?? "";
}

function latestVersion(plugin) {
  const versions = plugin.versions ?? [];
  return versions.find((v) => !v.yanked) ?? versions[0] ?? null;
}

function formatDate(iso) {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(state.lang === "zh" ? "zh-CN" : "en", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

function formatBytes(bytes) {
  if (!bytes && bytes !== 0) return "—";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const rounded = value >= 10 || unit === 0 ? Math.round(value) : value.toFixed(1);
  return `${rounded} ${units[unit]}`;
}

function formatCount(value) {
  return new Intl.NumberFormat(state.lang === "zh" ? "zh-CN" : "en", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value ?? 0);
}

function packageUrl(version) {
  if (!version?.url) return null;
  if (/^https?:/i.test(version.url)) return version.url;
  return version.url.replace(/^\.?\//, "");
}

function categoryLabel(id) {
  const labels = state.catalog?.categoryLabels?.[id];
  if (!labels) return id;
  return state.lang === "zh" ? labels["zh-CN"] || labels.en || id : labels.en || id;
}

function tileStyle(plugin) {
  const category = plugin.categories?.[0] ?? "productivity";
  const base = CATEGORY_HUE[category] ?? 220;
  let hash = 0;
  for (const char of plugin.id) hash = (hash * 31 + char.charCodeAt(0)) % 23;
  const hue = (base + hash - 11 + 360) % 360;
  return `background:linear-gradient(145deg, hsl(${hue} 48% 56%), hsl(${(hue + 18) % 360} 46% 40%))`;
}

function initials(plugin) {
  const name = text(plugin, "name") || plugin.id;
  const letters = Array.from(name.trim());
  return letters[0]?.toUpperCase() ?? "?";
}

function filtered() {
  const needle = state.query.trim().toLowerCase();
  return (state.catalog?.plugins ?? [])
    .filter((plugin) => {
      if (state.category !== "all" && !(plugin.categories ?? []).includes(state.category)) {
        return false;
      }
      if (!needle) return true;
      const haystack = [
        plugin.id,
        plugin.name,
        plugin.description,
        plugin.author,
        plugin.publisherId,
        ...(plugin.categories ?? []),
        ...Object.values(plugin.i18n ?? {}).flatMap((entry) =>
          entry && typeof entry === "object" ? [entry.name, entry.description] : [],
        ),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(needle);
    })
    .sort((a, b) => {
      if (state.sort === "name") {
        return String(text(a, "name")).localeCompare(String(text(b, "name")), state.lang);
      }
      if (state.sort === "updated") {
        const left = latestVersion(a)?.publishedAt ?? "";
        const right = latestVersion(b)?.publishedAt ?? "";
        return right.localeCompare(left);
      }
      return (b.downloads ?? 0) - (a.downloads ?? 0);
    });
}

function renderChips() {
  const chips = $("chips");
  const plugins = state.catalog?.plugins ?? [];
  const counts = new Map();
  for (const plugin of plugins) {
    for (const category of plugin.categories ?? []) {
      counts.set(category, (counts.get(category) ?? 0) + 1);
    }
  }

  const entries = [
    { id: "all", label: t("allCategory"), count: plugins.length },
    ...Object.keys(state.catalog?.categoryLabels ?? {})
      .filter((id) => counts.has(id))
      .map((id) => ({ id, label: categoryLabel(id), count: counts.get(id) })),
  ];

  chips.replaceChildren(
    ...entries.map((entry) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "chip";
      button.setAttribute("role", "tab");
      button.setAttribute("aria-selected", String(entry.id === state.category));
      button.dataset.category = entry.id;
      const label = document.createElement("span");
      label.textContent = entry.label;
      const count = document.createElement("span");
      count.className = "chip-count";
      count.textContent = String(entry.count);
      button.append(label, count);
      button.addEventListener("click", () => {
        state.category = entry.id;
        renderChips();
        renderGrid();
      });
      return button;
    }),
  );
}

function cardFor(plugin) {
  const version = latestVersion(plugin);
  const card = document.createElement("article");
  card.className = "card";

  const hit = document.createElement("button");
  hit.type = "button";
  hit.className = "card-hit";
  hit.setAttribute("aria-label", `${t("view")}: ${text(plugin, "name")}`);

  const head = document.createElement("div");
  head.className = "card-head";

  const tile = document.createElement("span");
  tile.className = "tile";
  tile.setAttribute("aria-hidden", "true");
  tile.style.cssText = tileStyle(plugin);
  tile.textContent = initials(plugin);

  const ident = document.createElement("span");
  ident.className = "card-ident";
  const name = document.createElement("span");
  name.className = "card-name";
  name.textContent = text(plugin, "name") || plugin.id;
  const meta = document.createElement("span");
  meta.className = "card-meta";
  meta.textContent = [plugin.author || plugin.publisherId || "—", version ? `v${version.version}` : ""]
    .filter(Boolean)
    .join(" · ");
  ident.append(name, meta);
  head.append(tile, ident);

  const desc = document.createElement("p");
  desc.className = "card-desc";
  desc.textContent = text(plugin, "description") || t("noDesc");

  const tags = document.createElement("div");
  tags.className = "card-tags";
  for (const category of (plugin.categories ?? []).slice(0, 2)) {
    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = categoryLabel(category);
    tags.append(tag);
  }
  if (plugin.trust === "verified" || plugin.verified) {
    const tag = document.createElement("span");
    tag.className = "tag sage";
    tag.textContent = t("verified");
    tags.append(tag);
  }

  hit.append(head, desc, tags);
  hit.addEventListener("click", () => openDrawer(plugin));

  const foot = document.createElement("div");
  foot.className = "card-foot";
  const downloads = document.createElement("span");
  downloads.textContent =
    state.lang === "zh"
      ? `${formatCount(plugin.downloads)} 次下载`
      : `${formatCount(plugin.downloads)} downloads`;
  foot.append(downloads);

  const url = packageUrl(version);
  if (url) {
    const link = document.createElement("a");
    link.className = "dl-btn";
    link.href = url;
    link.setAttribute("download", "");
    link.textContent = ".piplug";
    foot.append(link);
  }

  card.append(hit, foot);
  return card;
}

function renderGrid() {
  const grid = $("grid");
  const results = filtered();
  $("empty").hidden = results.length > 0;
  $("result-line").textContent = `${results.length} ${t("resultMany")}`;
  grid.replaceChildren(...results.map(cardFor));
}

function renderStats() {
  const plugins = state.catalog?.plugins ?? [];
  const labels = Object.keys(state.catalog?.categoryLabels ?? {});
  // Only categories the site can name are counted, so the tile and the chip
  // row never disagree.
  const used = new Set(
    plugins.flatMap((plugin) =>
      (plugin.categories ?? []).filter((category) => labels.includes(category)),
    ),
  );
  $("stat-plugins").textContent = String(plugins.length);
  $("stat-categories").textContent = String(used.size);
  $("stat-updated").textContent = formatDate(
    state.catalog?.updatedAt || state.catalog?.generatedAt,
  );
  const downloads = plugins.reduce((sum, plugin) => sum + (plugin.downloads ?? 0), 0);
  $("stat-downloads").textContent = formatCount(downloads);
}

let lastFocused = null;

function openDrawer(plugin) {
  lastFocused = document.activeElement;
  const body = $("drawer-body");
  const version = latestVersion(plugin);
  body.replaceChildren();

  const close = document.createElement("button");
  close.type = "button";
  close.className = "drawer-close";
  close.setAttribute("aria-label", t("close"));
  close.innerHTML =
    '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  close.addEventListener("click", closeDrawer);
  body.append(close);

  const head = document.createElement("div");
  head.className = "drawer-head";
  const tile = document.createElement("span");
  tile.className = "tile";
  tile.setAttribute("aria-hidden", "true");
  tile.style.cssText = tileStyle(plugin);
  tile.textContent = initials(plugin);

  const ident = document.createElement("div");
  const title = document.createElement("h2");
  title.className = "drawer-title";
  title.id = "drawer-title";
  title.textContent = text(plugin, "name") || plugin.id;
  const sub = document.createElement("p");
  sub.className = "drawer-sub";
  sub.textContent = [
    plugin.author || plugin.publisherId || "—",
    version ? `v${version.version}` : "",
    formatDate(version?.publishedAt),
  ]
    .filter(Boolean)
    .join(" · ");
  const id = document.createElement("code");
  id.className = "drawer-id";
  id.textContent = plugin.id;
  ident.append(title, sub, id);
  head.append(tile, ident);
  body.append(head);

  const desc = document.createElement("p");
  desc.className = "drawer-desc";
  desc.textContent = text(plugin, "description") || t("noDesc");
  body.append(desc);

  const facts = document.createElement("section");
  facts.className = "drawer-section";
  const factsTitle = document.createElement("h3");
  factsTitle.textContent = t("latest");
  const kv = document.createElement("dl");
  kv.className = "kv";
  const rows = [
    [t("downloads"), formatCount(plugin.downloads)],
    [t("updated"), formatDate(version?.publishedAt)],
    [t("minHost"), version?.minPiDesktop || "—"],
    [t("size"), formatBytes(version?.sizeBytes)],
    [t("trust"), plugin.trust === "verified" ? t("verified") : t("community")],
  ];
  for (const [label, value] of rows) {
    const dt = document.createElement("dt");
    dt.textContent = label;
    const dd = document.createElement("dd");
    dd.textContent = value;
    kv.append(dt, dd);
  }
  facts.append(factsTitle, kv);
  body.append(facts);

  const permissions = version?.permissions ?? [];
  if (permissions.length) {
    const section = document.createElement("section");
    section.className = "drawer-section";
    const heading = document.createElement("h3");
    heading.textContent = t("permissions");
    const list = document.createElement("ul");
    list.className = "perm-list";
    for (const permission of permissions) {
      const item = document.createElement("li");
      item.textContent = permission;
      list.append(item);
    }
    section.append(heading, list);
    body.append(section);
  }

  if (version?.changelog) {
    const section = document.createElement("section");
    section.className = "drawer-section";
    const heading = document.createElement("h3");
    heading.textContent = t("changelog");
    const log = document.createElement("pre");
    log.className = "changelog";
    log.textContent = version.changelog;
    section.append(heading, log);
    body.append(section);
  }

  const versions = (plugin.versions ?? []).slice(0, 8);
  if (versions.length > 1) {
    const section = document.createElement("section");
    section.className = "drawer-section";
    const heading = document.createElement("h3");
    heading.textContent = t("versions");
    const list = document.createElement("ul");
    list.className = "versions";
    for (const entry of versions) {
      const item = document.createElement("li");
      const left = document.createElement("span");
      const name = document.createElement("span");
      name.className = "v-name";
      name.textContent = `v${entry.version}`;
      const meta = document.createElement("span");
      meta.className = "v-meta";
      meta.textContent = ` · ${formatDate(entry.publishedAt)}${entry.yanked ? ` · ${t("yanked")}` : ""}`;
      left.append(name, meta);
      item.append(left);
      const url = packageUrl(entry);
      if (url) {
        const link = document.createElement("a");
        link.className = "v-link";
        link.href = url;
        link.setAttribute("download", "");
        link.textContent = formatBytes(entry.sizeBytes);
        item.append(link);
      }
      list.append(item);
    }
    section.append(heading, list);
    body.append(section);
  }

  const actions = document.createElement("div");
  actions.className = "drawer-actions";
  const url = packageUrl(version);
  if (url) {
    const download = document.createElement("a");
    download.className = "primary-btn";
    download.href = url;
    download.setAttribute("download", "");
    download.textContent = t("install");
    actions.append(download);
  }
  const copy = document.createElement("button");
  copy.type = "button";
  copy.className = "secondary-btn";
  copy.textContent = t("copyId");
  copy.addEventListener("click", () => copyText(plugin.id, t("idCopied")));
  actions.append(copy);
  body.append(actions);

  $("drawer").hidden = false;
  $("drawer-scrim").hidden = false;
  document.body.style.overflow = "hidden";
  close.focus();
}

function closeDrawer() {
  $("drawer").hidden = true;
  $("drawer-scrim").hidden = true;
  document.body.style.overflow = "";
  lastFocused?.focus?.();
}

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    toast.hidden = true;
  }, 1800);
}

async function copyText(value, message) {
  try {
    await navigator.clipboard.writeText(value);
  } catch {
    const area = document.createElement("textarea");
    area.value = value;
    document.body.append(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  showToast(message);
}

function applyLanguage() {
  document.documentElement.dataset.lang = state.lang;
  document.documentElement.lang = state.lang === "zh" ? "zh-CN" : "en";
  document.title = state.lang === "zh" ? "Trail 扩展市场" : "Trail Plugin Marketplace";
  for (const node of document.querySelectorAll("[data-i18n]")) {
    const key = node.dataset.i18n;
    if (COPY[state.lang][key]) node.textContent = COPY[state.lang][key];
  }
  for (const node of document.querySelectorAll("[data-i18n-placeholder]")) {
    const key = node.dataset.i18nPlaceholder;
    if (COPY[state.lang][key]) node.placeholder = COPY[state.lang][key];
  }
}

function wire() {
  $("copy-market").addEventListener("click", () => {
    copyText($("market-url").textContent.trim(), t("copied"));
  });

  $("lang-toggle").addEventListener("click", () => {
    state.lang = state.lang === "zh" ? "en" : "zh";
    applyLanguage();
    renderStats();
    renderChips();
    renderGrid();
  });

  $("search").addEventListener("input", (event) => {
    state.query = event.target.value;
    renderGrid();
  });

  $("sort").addEventListener("change", (event) => {
    state.sort = event.target.value;
    renderGrid();
  });

  $("drawer-scrim").addEventListener("click", closeDrawer);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !$("drawer").hidden) closeDrawer();
    if (event.key === "/" && document.activeElement !== $("search")) {
      event.preventDefault();
      $("search").focus();
    }
  });

  window.addEventListener(
    "scroll",
    () => document.querySelector(".site-head").classList.toggle("scrolled", window.scrollY > 4),
    { passive: true },
  );
}

function renderSkeleton() {
  $("grid").replaceChildren(
    ...Array.from({ length: 6 }, () => {
      const node = document.createElement("div");
      node.className = "skeleton";
      return node;
    }),
  );
}

async function boot() {
  state.lang = hasChinese() ? "zh" : "en";
  applyLanguage();
  wire();
  renderSkeleton();
  try {
    const response = await fetch("./catalog.json", { cache: "no-cache" });
    if (!response.ok) throw new Error(`catalog ${response.status}`);
    state.catalog = await response.json();
  } catch (error) {
    $("grid").replaceChildren();
    $("result-line").textContent = String(error.message);
    return;
  }
  renderStats();
  renderChips();
  renderGrid();
}

boot();
