# 部署 PaperLab

## 本地开发

```bash
pnpm install --frozen-lockfile
pnpm dev
```

`pnpm dev` 使用 Node.js 默认监听 `0.0.0.0:8766`，仅提供网页及所需依赖文件。通过 `http://localhost:8766` 访问，完成后按 Ctrl+C 关闭。可用 `node scripts/dev.mjs --host 127.0.0.1 --port 8766` 指定监听地址及端口。

## 静态站点

```bash
pnpm build
```

构建只复制网页源码、默认示例、浏览器需要的依赖模块及许可文件到 `dist/`；可直接托管在静态网站服务。每次构建重新生成 `dist/`。将 `dist/` 设置为网站根目录，配置 HTTPS 及 JavaScript (`.js`、`.mjs`) 的正确 MIME 类型。静态站点无需 Node.js 或 Python 后端。应用资源使用相对路径，通常也可部署于站点子路径。

本地检查构建结果：

```bash
node scripts/dev.mjs --host 127.0.0.1 --dist
```

使用浏览器打开 `http://localhost:8766`，确认编辑器、样式、示例文章和 Word 导出可用。

## AI 客户端运行环境

MCP 与 CLI 需要源码及 Node.js 运行依赖。可以选择完整安装（用于开发和测试）或仅安装运行依赖（用于自动化调用）：

```bash
pnpm install --frozen-lockfile --prod
pnpm exec playwright install chromium
```

对于 Linux 主机，根据环境按需安装 Chromium 系统依赖。调用方式见 [MCP 与程序化接口](mcp.md)。
