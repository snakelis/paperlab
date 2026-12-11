# MCP 与程序化接口

PaperLab 为 AI 客户端和应用程序提供 MCP stdio、JSON CLI、普通 CLI、Node.js 与浏览器调用入口。所有入口共用 [README 中的排版参数](../README.md#排版参数)。

## 安装及工作目录

在源码目录执行：

```bash
pnpm install --frozen-lockfile
pnpm exec playwright install chromium
```

推荐 Node.js 22，客户端须能启动 Node.js 进程，且使用同一运行环境的绝对路径。Linux 缺少 Chromium 系统库时，可执行 `pnpm exec playwright install --with-deps chromium`。

创建独立的文章工作目录，例如：

```text
article-workspace/
  article.md
  images/
    photo.png
```

Markdown 本地图片写作 `![图片说明](images/photo.png "图注")`，相对于文稿所在目录解析。支持 PNG、JPEG、WebP、GIF、中文文件名及子目录。文稿限制 2 MB，图片原始文件限制 5 MB、2400 万像素。图片真实路径必须位于文稿目录内，支持内嵌 data URL；自动导出不访问网络图片。HTML 内的本地图片路径不会自动解析。

## MCP stdio

客户端配置示例（替换绝对路径）：

```json
{
  "mcpServers": {
    "paperlab": {
      "command": "node",
      "args": [
        "/absolute/path/to/paperlab/scripts/mcp.mjs",
        "--workspace",
        "/absolute/path/to/article-workspace"
      ]
    }
  }
}
```

客户端将启动 `node scripts/mcp.mjs --workspace <path>`，使用标准输入输出交换逐行 JSON-RPC 消息。服务支持协议版本 `2025-11-25`、`2025-06-18`、`2025-03-26`、`2024-11-05` 的基本工具调用，包括初始化、ping、发现、调用及取消。网页与 MCP 进程分别运行，无需 API Key 或固定网页服务端口。

### `list_layout_styles`

参数为 `{}`，返回 `ok`、`workspace`、`defaults`、`options`、`themes`、`colors`、`codeThemes`、`fonts`。调用方可先读取完整目录再选择排版配置。

### `format_article`

```json
{
  "input": "article.md",
  "title": "文章排版示例",
  "config": {
    "theme": "bold",
    "accent": "violet",
    "fontSize": "18",
    "caption": "title",
    "captionFormat": "numbered"
  }
}
```

`input` 必填，使用工作目录内 `.md` 或 `.markdown` 相对路径。`title` 可省略（默认为文件名，最多 200 字符）；`config` 可省略（使用默认值）。未知参数、越界路径、错误的排版值及不可读取的图片均会失败。

成功时返回 `ok: true`、`input`、完整生效的 `config` 以及 `artifact` 对象：

| `artifact` 字段 | 含义 |
| --- | --- |
| `id` | 本次产物的 UUID |
| `path` | 相对于工作目录的文件路径 |
| `absolutePath` | 同一运行环境可读取的绝对路径 |
| `mimeType` | DOCX MIME 类型 |
| `bytes` | 文件实际字节数 |
| `sha256` | 文件 SHA-256 |

文档生成目录结构：

```text
.paperlab-output/<id>/
  article.docx
  layout.json
  manifest.json
```

每次成功调用生成独立产物，保留历史版本。`layout.json` 保存生效参数，`manifest.json` 保存返回结果。路径为本地文件位置，调用方自行读取或传递文档。失败任务会清理自己的产物目录。

失败时返回 `ok: false` 与 `error.code` / `error.message`。MCP 返回的 `structuredContent` 与文本 `content` 均包含工具结果，工具失败时 `isError` 为 `true`。

| 错误码 | 说明 |
| --- | --- |
| `INVALID_ARGUMENT` | 请求参数或配置非法 |
| `OUTSIDE_WORKSPACE` | 文稿或输出位置超出工作目录 |
| `FILE_NOT_FOUND` | 文稿或图片不存在 |
| `EXPORT_FAILED` | 图片读取或文档生成失败等导出错误 |
| `CANCELLED` | 调用已取消 |
| `BUSY` | 当前进程已有导出任务 |
| `UNKNOWN_TOOL` | 未知工具名（MCP 使用 JSON-RPC 参数错误） |

单个 MCP 进程同时处理一次导出。生成过程启动临时 loopback HTTP 服务及无界面 Chromium，结束后关闭。

## JSON 命令行

试用时可将 `sample.md` 复制到文章工作目录并重命名为 `article.md`，然后用下方请求示例导出。

```bash
node scripts/agent.mjs --list-tools
node scripts/agent.mjs --workspace /absolute/path/to/article-workspace --request examples/agent-request.json
```

请求文件顶层为 `name` 和 `arguments`。省略 `--request` 时，从 stdin 读取一个 JSON 对象。请求最多 1 MB。stdout 输出单行 JSON，成功退出码 0，失败退出码 1；非法请求返回 `INVALID_REQUEST`。程序可使用独立参数数组启动 Node.js 进程。

## 普通 CLI

```bash
node scripts/export.mjs --list-styles
node scripts/export.mjs --input article.md --config examples/layout.json --output article.docx
```

输出路径由调用者指定。`--title` 和 `--config` 可省略，`--input` 与 `--output` 必填。

## Node.js 直接调用

```js
import { createToolRunner, toolDefinitions } from './agent-tools.js';

const callTool = await createToolRunner('/absolute/path/to/article-workspace');
const catalog = await callTool('list_layout_styles');
const result = await callTool('format_article', { input: 'article.md' });
```

`toolDefinitions` 提供工具名、描述与 JSON Schema。`callTool` 的第三个参数可传入 `{ signal }` 以支持取消。

## 浏览器接口

网页初始化完成后（`window.paperLabReady === true`），可调用：

```js
window.paperLab.load({ markdown: '## 示例', title: '文章标题', config: {} });
const config = window.paperLab.getConfig();
const blob = await window.paperLab.exportDocx();
```

`load` 还接受 `images` 对象，用于将 `local-image:<uuid>` 标记关联到受支持的 data URL 图片。`exportDocx()` 返回 DOCX Blob。
