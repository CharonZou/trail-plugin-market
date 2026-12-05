# Trail Plugin Market

Trail 扩展市场 · 客户端默认数据源 + 站点 + 后台。

The catalog this repository publishes is the marketplace source the Trail
desktop client reads. Packages are served from this repository over the raw
GitHub host, and every install is verified against the SHA-256 in the catalog.

**市场地址 / Market URL:** https://charonzou.github.io/trail-plugin-market/catalog.json
（页面在浏览器里直接 `fetch('./catalog.json')`，不依赖 raw.githubusercontent 的 CORS。）

- 扩展总数 / Plugins: **136**
- 分类 / Categories: **13**（每个扩展可属多个分类，其中 42 个跨类）
- 目录 / Catalog: [`catalog.json`](./catalog.json)
- 机器可读索引 / Index: [`index.json`](./index.json)
- 插件包 / Packages: [`packages/`](./packages)
- 站点 / Site: <https://charonzou.github.io/trail-plugin-market/>
- 后台 / Console: [`console.html`](./console.html)
- 上游镜像 / Upstream: <https://github.com/vastsa/pi-desktop-plugins>

## 客户端接入 / Client

```text
CATALOG  https://raw.githubusercontent.com/CharonZou/trail-plugin-market/main/catalog.json
PACKAGE  artifactBaseUrl + versions[].url   →  https://raw.githubusercontent.com/.../packages/<id>-<version>.piplug
VERIFY   versions[].shasum  (SHA-256)
```

`catalog.json` 声明 `artifactBaseUrl`，包地址保持相对路径，因此换域名或迁对象存储
只需改这一处，136 条记录不用动。

## 站点 / The site

GitHub Pages 直接从 `main` 根目录发布，没有构建步骤：

```text
index.html          商店页（中文/英文，跟随浏览器语言，可手动切换）
assets/site.css     设计令牌、卡片、抽屉、深色模式
assets/site.js      读取 catalog.json 渲染检索/筛选/排序/详情，无框架
404.html            未命中页面
.nojekyll           让 Pages 原样发布静态文件
```

站点完全由 `catalog.json` 驱动：分类、数量、下载量、版本、权限与更新说明都来自目录本身，
镜像更新后页面无需改动。本地预览：

```bash
node -e "require('http').createServer((q,s)=>require('fs').readFile('.'+(q.url==='/'?'/index.html':q.url),(e,b)=>{s.writeHead(e?404:200);s.end(b)})).listen(8788)"
# http://127.0.0.1:8788/
```


## 分类目录 / Categories

| 分类 Category | 中文 | 数量 Count |
| --- | --- | ---: |
| [Agents & Workflow](./categories/agents-workflow/README.md) | 智能体与工作流 | 22 |
| [Models & Providers](./categories/ai-models/README.md) | 模型与供应商 | 13 |
| [Desktop & System](./categories/desktop-system/README.md) | 桌面与系统 | 16 |
| [Developer Tools](./categories/developer-tools/README.md) | 开发工具 | 32 |
| [Fun](./categories/fun/README.md) | 娱乐休闲 | 1 |
| [Integrations](./categories/integrations/README.md) | 第三方接入 | 11 |
| [Media & Creative](./categories/media-creative/README.md) | 媒体与创意 | 5 |
| [Memory & Knowledge](./categories/memory-knowledge/README.md) | 记忆与知识库 | 15 |
| [Productivity](./categories/productivity/README.md) | 效率工具 | 27 |
| [Search & Web](./categories/search-web/README.md) | 联网与检索 | 4 |
| [Themes](./categories/themes/README.md) | 外观主题 | 15 |
| [Usage & Analytics](./categories/usage-analytics/README.md) | 用量与统计 | 12 |
| [Writing & Docs](./categories/writing/README.md) | 写作与文档 | 4 |

另有两个不带标签的内部分类 id：`official`（3）、`template`（3）。分类计数按
catalog 里 `plugins[].categories` 统计，跨类扩展会在多行重复计数。

## 目录结构 / Layout

```text
├── index.html            # 市场站点：检索/筛选/排序/详情抽屉，深色随系统
├── assets/               # site.css · site.js · favicon.svg
├── console.html          # 纯前端后台：直连 GitHub API 发版
├── 404.html              # 未命中页面
├── .nojekyll             # 让 Pages 原样发布静态文件，不走 Jekyll
├── catalog.json          # 客户端契约：136 条，包地址相对 artifactBaseUrl
├── catalog.raw.json      # 上游原始目录（绝对 URL 备份）
├── index.json            # 按分类聚合的机器可读索引
├── packages/             # 全部 .piplug 插件包（zip），合计约 144 MiB
├── categories/<id>/      # 每个分类的清单 README
└── build-index.mjs       # 生成 index.json 与分类清单
```

## 发版 / Publishing

`console.html` 直连 GitHub API，不需要服务端：

1. 填入有 `repo` 权限的 Personal Access Token（只存在浏览器 localStorage）
2. 新建插件 → 写入 `catalog.json`
3. 发布版本 → 上传 `packages/<id>-<version>.piplug`、浏览器内算 SHA-256、追加版本记录

## 校验 / Verification

每个插件包的 SHA-256 与 `catalog.json` 中 `versions[].shasum` 一一对应，客户端下载后
先校验再解包。

## 授权 / Licensing

插件包由 22 位发布者创作，本仓库按分类镜像分发，未对包内容另行授权；对外分发前
需逐个确认原作者许可。

_Mirrored at: 2026-12-01T17:56:18.286Z_