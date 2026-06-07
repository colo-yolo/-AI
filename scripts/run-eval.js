import { DEFAULT_DISTILLED_DIR, DEFAULT_VERIFICATION_DIR } from '../src/core/paths.js';
import { runEvaluation } from '../src/core/evaluation.js';

const summary = await runEvaluation({
  outputDir: process.env.TIANJI_EVAL_DIR || `${DEFAULT_VERIFICATION_DIR}\\eval`,
  distilledDir: process.env.TIANJI_DISTILLED_DIR || DEFAULT_DISTILLED_DIR
});

console.log(`评测目录: ${summary.outputDir}`);
console.log(`评测总数: ${summary.total}`);
console.log(`成功: ${summary.passed}`);
console.log(`失败: ${summary.failed}`);
