import { copyFile, mkdir, rm, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { webFiles, webLicenseFiles } from './web-files.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, 'dist');
const files = [...webFiles, ...webLicenseFiles];
// 缺少构建依赖时保留上次完整的输出。
await Promise.all(files.map((file) => access(path.join(root, file))));

await rm(output, { recursive: true, force: true });
for (const file of files) {
  const target = path.join(output, file);
  await mkdir(path.dirname(target), { recursive: true });
  await copyFile(path.join(root, file), target);
}
process.stdout.write('PaperLab 静态站点已生成至 dist/\n');
