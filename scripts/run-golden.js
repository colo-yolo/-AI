import { DEFAULT_DISTILLED_DIR, DEFAULT_VERIFICATION_DIR } from '../src/core/paths.js';
import { runGoldenCases } from '../src/core/goldenCases.js';

const summary = await runGoldenCases({
  outputDir: process.env.TIANJI_GOLDEN_DIR || `${DEFAULT_VERIFICATION_DIR}\\golden_cases`,
  distilledDir: process.env.TIANJI_DISTILLED_DIR || DEFAULT_DISTILLED_DIR
});

console.log(`golden case 目录: ${summary.outputDir}`);
console.log(`golden case 总数: ${summary.total}`);
console.log(`基线一致: ${summary.passed}`);
console.log(`待人工校勘: ${summary.needsReview}`);
