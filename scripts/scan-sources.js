import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { DEFAULT_DISTILLED_DIR, DEFAULT_SOURCE_ROOT } from '../src/core/paths.js';
import { scanSourceDirectory } from '../src/core/scanner.js';

const sourceRoot = process.env.TIANJI_SOURCE_ROOT || DEFAULT_SOURCE_ROOT;
const distilledDir = process.env.TIANJI_DISTILLED_DIR || DEFAULT_DISTILLED_DIR;
const extractDir = join(distilledDir, 'extracted_text');
const maxExtractMb = Number(process.env.TIANJI_MAX_EXTRACT_MB || '30');

const report = await scanSourceDirectory(sourceRoot, {
  extractText: process.env.TIANJI_SKIP_EXTRACT !== '1',
  extractDir,
  maxExtractBytes: maxExtractMb * 1024 * 1024
});

await mkdir(distilledDir, { recursive: true });
await writeFile(join(distilledDir, 'source_index.json'), JSON.stringify(report, null, 2), 'utf8');
await writeFile(join(distilledDir, 'scan_report.md'), renderScanReport(report), 'utf8');

console.log(`源目录: ${report.root}`);
console.log(`文件总数: ${report.summary.totalFiles}`);
console.log(`成功抽取: ${report.summary.extractedFiles}`);
console.log(`失败文件: ${report.summary.failedFiles}`);
console.log(`仅索引文件: ${report.summary.indexOnlyFiles}`);
console.log(`报告: ${join(distilledDir, 'scan_report.md')}`);

function renderScanReport(reportData) {
  const failed = reportData.files.filter((file) => file.status === 'failed' || file.status === 'unsupported');
  return `# 资料扫描报告

- 生成时间：${reportData.generatedAt}
- 源目录：${reportData.root}
- 文件总数：${reportData.summary.totalFiles}
- 可解析/已抽取文件：${reportData.summary.parseableFiles}
- 成功抽取文件：${reportData.summary.extractedFiles}
- 失败文件：${reportData.summary.failedFiles}
- 仅索引文件：${reportData.summary.indexOnlyFiles}
- 不支持文件：${reportData.summary.unsupportedFiles}
- 总大小：${formatBytes(reportData.summary.totalBytes)}

## 文件类型统计

| 扩展名 | 数量 |
| --- | ---: |
${Object.entries(reportData.summary.byExtension).sort((a, b) => b[1] - a[1]).map(([ext, count]) => `| ${ext} | ${count} |`).join('\n')}

## 状态统计

| 状态 | 数量 |
| --- | ---: |
${Object.entries(reportData.summary.byStatus).sort((a, b) => b[1] - a[1]).map(([status, count]) => `| ${status} | ${count} |`).join('\n')}

## 失败或不支持文件

${failed.length ? failed.map((file) => `- ${file.relativePath}：${file.reason}`).join('\n') : '- 无'}

## 完整清单

| 状态 | 类型 | 大小 | 相对路径 | 说明 |
| --- | --- | ---: | --- | --- |
${reportData.files.map((file) => `| ${file.status} | ${file.category} | ${formatBytes(file.size)} | ${file.relativePath.replaceAll('|', '\\|')} | ${file.reason.replaceAll('|', '\\|')} |`).join('\n')}
`;
}

function formatBytes(value) {
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  if (value < 1024 * 1024 * 1024) return `${(value / 1024 / 1024).toFixed(1)} MB`;
  return `${(value / 1024 / 1024 / 1024).toFixed(2)} GB`;
}
