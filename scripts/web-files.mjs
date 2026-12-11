// 静态发布与自动导出共用文件清单，保持浏览器依赖和路径一致。
export const webFiles = [
  'index.html',
  'style.css',
  'app.js',
  'layout.js',
  'docx-export.js',
  'sample.md',
  'node_modules/marked/lib/marked.esm.js',
  'node_modules/dompurify/dist/purify.es.mjs',
  'node_modules/docx/dist/index.mjs',
  'node_modules/docx/dist/html.mjs',
  'node_modules/docx/dist/math.mjs',
];

export const webLicenseFiles = [
  'LICENSE',
  'node_modules/marked/LICENSE',
  'node_modules/dompurify/LICENSE',
  'node_modules/dompurify/LICENSE-MPL',
  'node_modules/docx/LICENSE',
];
