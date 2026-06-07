import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { DEFAULT_DISTILLED_DIR } from '../src/core/paths.js';
import { distillKnowledge } from '../src/core/distiller.js';

const distilledDir = process.env.TIANJI_DISTILLED_DIR || DEFAULT_DISTILLED_DIR;
const sourceIndexPath = join(distilledDir, 'source_index.json');
const report = JSON.parse(await readFile(sourceIndexPath, 'utf8'));
const written = await distillKnowledge(report, distilledDir);

console.log(`蒸馏目录: ${distilledDir}`);
for (const artifact of written) {
  console.log(`生成: ${artifact.fileName}`);
}
