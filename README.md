# PaperLab · 文章排版工坊

**Markdown 排版、公众号富文本与 Word 文档生成工具。**

版本：1.0.0

官网：[paperlab.snakelis.top](https://paperlab.snakelis.top/)

PaperLab 支持浏览器实时排版，以及通过 CLI、JSON 和 MCP 自动生成 DOCX。网页和自动化工具共用同一套排版参数及渲染逻辑，适合日常写作、图文排版和 AI 内容生产流程。

![PaperLab 排版工作台](docs/images/workbench.png)

## 功能

- Markdown 编辑、实时预览、标题及本地草稿保存。
- 9 款文章主题、18 款主题色、自定义颜色、8 款代码块配色。
- 字体、字号、行距、段落缩进、预览宽度、图注和外链引用。
- 本地图片插入、粘贴、拖放以及表格插入。
- 导出 Markdown、带内联样式的 HTML、含嵌入图片的 DOCX 和排版配置 JSON。
- 复制适合公众号编辑器的 HTML 富文本和纯文本。
- MCP stdio 与命令行接口，支持 AI 或其他自动化程序复用排版配置。
- 响应式界面和本地依赖，文章可在浏览器中离线处理（需先启动本地 HTTP 服务）。

## 快速开始

获取源码并进入项目目录。推荐使用 Node.js 22 LTS、pnpm 10.32.1。自动导出需要 Chromium，运行自动化测试另需 Python 3。

```bash
pnpm install --frozen-lockfile
pnpm dev
```

访问 `http://localhost:8766`。请通过 HTTP 打开页面，直接打开 HTML 文件无法加载 ES Modules。

网页使用方式：编辑或导入 Markdown，选择主题和颜色，插入图片，核对实时预览，随后导出 Word、HTML、Markdown 或复制公众号富文本。点击「保存 AI 配置」可保存可复用的 JSON。

## 自动排版

安装 Chromium（一次即可）：

```bash
pnpm exec playwright install chromium
```

导出文章样例：

```bash
node scripts/export.mjs --input sample.md --config examples/layout.json --output artifacts/article.docx
```

参数 `--input` 和 `--output` 必填，输出使用 `.docx` 扩展名。`--config` 可省略，`--title` 默认为输入文件名。命令退出时自动关闭临时本地服务和浏览器。成功时 stdout 输出单行 JSON（包含 `ok`、`output`、`bytes`、完整 `config`），失败时 stderr 输出错误 JSON 并以非零状态退出。成功导出后才替换指定的输出文件。

查看完整样式目录：

```bash
node scripts/export.mjs --list-styles
```

### MCP 与 JSON 调用

PaperLab 提供两个工具：

| 工具 | 用途 |
| --- | --- |
| `list_layout_styles` | 查询主题、颜色、字体和排版参数 |
| `format_article` | 将工作目录中的 Markdown 和图片转换为 DOCX |

MCP 客户端通过 stdio 启动本地进程：

```bash
node scripts/mcp.mjs --workspace /absolute/path/to/article-workspace
```

已有的 Markdown 和图片放在指定工作目录内。网页草稿与该目录独立保存。工具返回文件路径、大小、SHA-256 及实际排版配置，可供调用方读取和交付文件。

完整客户端配置、JSON 请求、返回结构、错误码和 Node.js / 浏览器调用说明见 [MCP 与程序化接口](docs/mcp.md)。

### 排版参数

网页、CLI 和 MCP 使用相同参数校验，所有数值选项均使用 JSON 字符串。

| 字段 | 可选值 | 默认值 |
| --- | --- | --- |
| `theme` | `journal`, `editorial`, `technical`, `minimal`, `classic`, `business`, `elegant`, `bold`, `notebook` | `journal` |
| `accent` | 颜色预设 ID 或六位十六进制色值 | `#087f74` |
| `font` | `theme`, `sans`, `serif`, `kai`, `fang`, `heiti`, `deng` | `theme` |
| `fontSize` | `"12"` 至 `"24"`（px） | `"16"` |
| `lineHeight` | `"1.5"`, `"1.7"`, `"1.9"`, `"2.1"`, `"2.3"` | `"1.9"` |
| `width` | `"375"`, `"480"`, `"680"`（预览宽度 px） | `"375"` |
| `codeTheme` | `dark`, `light`, `warm`, `github`, `monokai`, `nord`, `dracula`, `solarized` | `dark` |
| `caption` | `none`, `alt`, `title` | `none` |
| `captionFormat` | `plain`, `numbered` | `plain` |
| `paragraphStyle` | `normal`, `indent`, `compact` | `normal` |
| `footnotes` | `true` 或 `false` | `true` |

[基础配置](examples/layout.json) · [组合配置](examples/layout-rich.json) · [MCP 配置](examples/mcp.config.example.json) · [JSON 请求](examples/agent-request.json)

## 图片与数据

支持 PNG、JPEG、WebP、GIF，每张图片原始文件不超过 5 MB、2400 万像素。WebP 和 GIF 本地插入时转换为静态 PNG，Word 中使用静态图片。文件导入和自动化接口传入的 Markdown 限制为 2 MB；标题最多 200 字符。手动编辑的草稿可保存至浏览器存储容量上限。含内嵌图片的 Markdown 导出文件可能超过导入限制。

浏览器使用 LocalStorage 保存草稿、配置及引用的本地图片，清理站点数据会清除草稿。Markdown 导出可随文稿携带本地图片。网页正文中的网络图片会请求相应地址；Word 导出需要能够读取图片数据。自动化工具仅支持输入文稿目录内的相对图片路径或内嵌图片，禁用浏览器外网请求。

PaperLab 使用 DOMPurify 对 Markdown 渲染的 HTML 进行净化。内容在本机处理，项目本身不提供文章上传、云端草稿、账号或自动发布服务。

## 部署与开发

生成独立静态站点：

```bash
pnpm build
```

将 `dist/` 作为静态站点根目录，详见 [部署说明](docs/deployment.md)。

运行测试：

```bash
pnpm exec playwright install chromium
pnpm test
pnpm run test:agent
pnpm run test:build
```

测试覆盖浏览器交互、Markdown/HTML/Word 导出、图片嵌入、配置校验、MCP / JSON 调用及静态构建。测试截图和文档位于 `artifacts/`。已安装并配置 Codex CLI 的开发者还可以执行 `pnpm run simulate:codex`，通过真实模型调用验证 MCP 集成；该命令会产生模型调用消耗。

| 文件 | 职责 |
| --- | --- |
| `index.html`, `style.css`, `app.js` | 页面、排版渲染及导出交互 |
| `layout.js` | 共享样式目录与配置验证 |
| `docx-export.js` | 从 HTML 生成原生 Word 文档 |
| `agent-tools.js` | 工具定义与工作目录内的文档生成 |
| `scripts/` | CLI、MCP、自动导出及静态构建 |
| `tests/` | 浏览器与工具集成测试 |

## 使用限制

Word、浏览器与公众号编辑器使用不同的排版引擎。Word 的字体、分页、换行以及部分 CSS 效果可能有差异，需核对目标文件实际显示效果。公众号对富文本、图片转存及 DOCX 导入的兼容性取决于目标编辑器。代码块使用整体配色，当前未提供逐词语法高亮。

## 许可

PaperLab 源码采用 [MIT License](LICENSE)。第三方依赖遵循各自的许可证；静态构建保留所用浏览器库的许可文件。

欢迎贡献，详见 [CONTRIBUTING.md](CONTRIBUTING.md)。版本变更见 [CHANGELOG.md](CHANGELOG.md)。
