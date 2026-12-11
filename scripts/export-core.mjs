import { readFile, realpath, stat, mkdir, open, rename, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright';
import { marked } from 'marked';
import { validateLayout } from '../layout.js';
import { createWebServer } from './web-server.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
// 命令行和 Agent 工具复用同一导出实现。
export async function exportArticle({ input: inputPath, output: outputPath, title: documentTitle, config: settings = {}, signal }) {
  let server;
  let browser;
  let temporary;
  let timeout;
  let removeCancel;
  try {
    const input = await realpath(inputPath);
    const base = path.dirname(input);
    if ((await stat(input)).size > 2 * 1024 * 1024) throw new Error('Markdown 超过 2 MB');
    const config = validateLayout(settings);
    const images = {};
    const tokens = marked.lexer(await readFile(input, 'utf8'), { gfm: true });
    await Promise.all(marked.walkTokens(tokens, async (token) => {
      if (token.type !== 'image') return;
      if (/^data:image\/(png|jpeg|webp|gif);base64,/i.test(token.href)) return;
      if (/^[a-z][a-z\d+.-]*:|^[/\\]/i.test(token.href)) throw new Error('AI 导出仅支持正文目录内的相对图片路径或内嵌图片');
      const image = await realpath(path.resolve(base, decodeURIComponent(token.href)));
      const relative = path.relative(base, image);
      if (relative.startsWith(`..${path.sep}`) || relative === '..' || path.isAbsolute(relative)) throw new Error('图片路径不能超出正文所在目录');
      const mime = { '.png': 'png', '.jpg': 'jpeg', '.jpeg': 'jpeg', '.webp': 'webp', '.gif': 'gif' }[path.extname(image).toLowerCase()];
      if (!mime || (await stat(image)).size > 5 * 1024 * 1024) throw new Error('图片格式无效或超过 5 MB');
      const id = `local-image:${randomUUID()}`;
      images[id] = `data:image/${mime};base64,${(await readFile(image)).toString('base64')}`;
      token.href = id;
    }));
    const markdown = marked.parser(tokens);
    server = createWebServer(root);
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
    const origin = `http://127.0.0.1:${server.address().port}`;
    signal?.throwIfAborted();
    browser = await chromium.launch();
    const cancel = () => { void browser.close().catch(() => {}); };
    signal?.addEventListener('abort', cancel, { once: true });
    removeCancel = () => signal?.removeEventListener('abort', cancel);
    timeout = setTimeout(cancel, 90000);
    signal?.throwIfAborted();
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    // AI 输入不触发外网请求；远程图片和未处理的 HTML 图片会明确导出失败。
    await page.route('**/*', (route) => route.request().url().startsWith(`${origin}/`) ? route.continue() : route.abort());
    await page.goto(origin);
    await page.waitForFunction(() => window.paperLabReady === true);
    const title = documentTitle ?? path.basename(input, path.extname(input));
    await page.evaluate((article) => window.paperLab.load(article), { markdown, title, config, images });
    const bytes = await page.evaluate(async () => {
      const blob = await window.paperLab.exportDocx();
      return Array.from(new Uint8Array(await blob.arrayBuffer()));
    });
    signal?.throwIfAborted();
    const output = path.resolve(outputPath);
    await mkdir(path.dirname(output), { recursive: true });
    const staging = `${output}.${randomUUID()}.tmp`;
    const file = await open(staging, 'wx');
    temporary = staging;
    try { await file.writeFile(new Uint8Array(bytes)); } finally { await file.close(); }
    signal?.throwIfAborted();
    await rename(temporary, output);
    temporary = undefined;
    return { ok: true, output, bytes: bytes.length, config };
  } finally {
    clearTimeout(timeout);
    removeCancel?.();
    try {
      if (temporary) await rm(temporary, { force: true });
    } finally {
      try { await browser?.close(); }
      finally { if (server?.listening) await new Promise((resolve) => server.close(resolve)); }
    }
  }
}
