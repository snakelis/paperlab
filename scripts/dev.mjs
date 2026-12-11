import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { createWebServer } from './web-server.mjs';

const { values } = parseArgs({ options: {
  host: { type: 'string', default: '0.0.0.0' },
  port: { type: 'string', default: '8766' },
  dist: { type: 'boolean', default: false },
} });
const root = fileURLToPath(new URL(values.dist ? '../dist/' : '../', import.meta.url));
const server = createWebServer(root);
server.listen(Number(values.port), values.host, () => {
  process.stdout.write(`PaperLab: http://localhost:${server.address().port}\n`);
});
