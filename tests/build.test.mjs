import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { chromium } from 'playwright';
import { createWebServer } from '../scripts/web-server.mjs';
import { webFiles, webLicenseFiles } from '../scripts/web-files.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));

async function startServer(directory) {
  const server = createWebServer(directory);
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  return { origin: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((resolve) => server.close(resolve)) };
}

test('开发服务只提供公开网页资源', async () => {
  const server = await startServer(root);
  try {
    assert.equal((await fetch(server.origin)).status, 200);
    assert.equal((await fetch(`${server.origin}/sample.md`)).status, 200);
    assert.equal((await fetch(`${server.origin}/package.json`)).status, 404);
  } finally { await server.close(); }
});

test('静态构建仅包含公开文件，实际浏览器可生成 DOCX', { timeout: 60000 }, async () => {
  const dist = path.join(root, 'dist');
  const expected = [...webFiles, ...webLicenseFiles].sort();
  const entries = await readdir(dist, { recursive: true, withFileTypes: true });
  const actual = entries.filter((entry) => entry.isFile()).map((entry) => path.relative(dist, path.join(entry.parentPath, entry.name)).split(path.sep).join('/')).sort();
  assert.deepEqual(actual, expected);
  for (const file of expected) assert.deepEqual(await readFile(path.join(dist, file)), await readFile(path.join(root, file)));
  const server = await startServer(dist);
  let browser;
  try {
    browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(server.origin);
    await page.waitForFunction(() => window.paperLabReady === true);
    assert.equal(await page.locator('#preview h2').count(), 6);
    const result = await page.evaluate(async () => {
      const doc = await window.paperLab.exportDocx();
      return { bytes: doc.size, signature: Array.from(new Uint8Array(await doc.slice(0, 4).arrayBuffer())) };
    });
    assert.ok(result.bytes > 0);
    assert.deepEqual(result.signature, [80, 75, 3, 4]);
    assert.deepEqual(errors, []);
  } finally {
    try { await browser?.close(); } finally { await server.close(); }
  }
});
