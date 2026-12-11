import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { webFiles, webLicenseFiles } from './web-files.mjs';

const allowed = new Set([...webFiles, ...webLicenseFiles]);

// 开发服务、构建预览和自动导出使用同一文件清单。
export function createWebServer(root) {
  return createServer(async (req, res) => {
    try {
      if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405, { Allow: 'GET, HEAD' }).end(); return; }
      const name = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html';
      if (!allowed.has(name)) { res.writeHead(404).end(); return; }
      const content = await readFile(path.join(root, name));
      const mime = name.endsWith('.html') ? 'text/html' : /\.m?js$/.test(name) ? 'text/javascript' : name.endsWith('.css') ? 'text/css' : 'text/plain';
      res.writeHead(200, { 'Content-Type': `${mime}; charset=utf-8`, 'Content-Length': content.length, 'Cache-Control': 'no-store' });
      res.end(req.method === 'HEAD' ? undefined : content);
    } catch (error) { res.writeHead(error.code === 'ENOENT' ? 404 : 500).end(); }
  });
}
