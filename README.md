# Trail Plugin Market

Trail 扩展市场全量镜像 · Full mirror of the Trail plugin marketplace.

- 扩展总数 / Plugins: **136**
- 分类数 / Categories: **13**
- 原始市场 / Source: https://github.com/vastsa/pi-desktop-plugins
- 目录文件 / Catalog: [`catalog.json`](./catalog.json)
- 分类索引 / Index: [`index.json`](./index.json)
- 插件包 / Packages: [`packages/`](./packages)

## 分类目录 / Categories

| 分类 Category | 中文 | 数量 Count |
| --- | --- | --- |
| [Agents & Workflow](./categories/agents-workflow/README.md) | 智能体与工作流 | 22 |
| [Models & Providers](./categories/ai-models/README.md) | 模型与供应商 | 11 |
| [Desktop & System](./categories/desktop-system/README.md) | 桌面与系统 | 14 |
| [Developer Tools](./categories/developer-tools/README.md) | 开发工具 | 25 |
| [Fun](./categories/fun/README.md) | 娱乐休闲 | 1 |
| [Integrations](./categories/integrations/README.md) | 第三方接入 | 5 |
| [Media & Creative](./categories/media-creative/README.md) | 媒体与创意 | 4 |
| [Memory & Knowledge](./categories/memory-knowledge/README.md) | 记忆与知识库 | 10 |
| [Productivity](./categories/productivity/README.md) | 效率工具 | 17 |
| [Search & Web](./categories/search-web/README.md) | 联网与检索 | 3 |
| [Themes](./categories/themes/README.md) | 外观主题 | 14 |
| [Usage & Analytics](./categories/usage-analytics/README.md) | 用量与统计 | 10 |

## 目录结构 / Layout

```text
├── catalog.json          # 与市场同构的扩展目录（URL 已指向本仓库）
├── index.json            # 按分类聚合的机器可读索引
├── packages/             # 全部 .piplug 插件包（zip）
└── categories/<id>/      # 每个分类的清单 README
```

## 校验 / Verification

每个插件包的 SHA-256 与 `catalog.json` 中 `versions[].shasum` 对应。

_镜像生成时间 / Mirrored at: 2026-12-01T17:56:18.286Z_
