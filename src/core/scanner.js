import { readdir, stat } from 'node:fs/promises';
import { extname, relative } from 'node:path';
import { classifyExtension, extractTextFromFile, writeExtractedText } from './extractors.js';

export async function scanSourceDirectory(root, options = {}) {
  const files = [];
  const rootStat = await stat(root);
  if (!rootStat.isDirectory()) {
    throw new Error(`源资料路径不是目录: ${root}`);
  }

  await walk(root, root, files, options);
  files.sort((a, b) => a.relativePath.localeCompare(b.relativePath, 'zh-Hans-CN'));

  const summary = summarizeFiles(files);
  return {
    generatedAt: new Date().toISOString(),
    root,
    summary,
    files
  };
}

async function walk(root, current, files, options) {
  const entries = await readdir(current, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = `${current}\\${entry.name}`;
    if (entry.isDirectory()) {
      await walk(root, fullPath, files, options);
      continue;
    }
    if (!entry.isFile()) {
      continue;
    }
    const info = await stat(fullPath);
    const extension = extname(entry.name).toLowerCase();
    const classification = classifyExtension(extension);
    const item = {
      fullPath,
      relativePath: relative(root, fullPath),
      name: entry.name,
      extension,
      size: info.size,
      lastModified: info.mtime.toISOString(),
      status: classification.status,
      category: classification.category,
      reason: classification.reason
    };

    if (options.extractText && classification.status === 'parseable') {
      try {
        if (options.maxExtractBytes && item.size > options.maxExtractBytes) {
          throw new Error(`文件大小 ${item.size} 超过默认抽取上限 ${options.maxExtractBytes}，已保留索引；可调高 TIANJI_MAX_EXTRACT_MB 后重试`);
        }
        const text = await extractTextFromFile(fullPath);
        item.status = 'extracted';
        item.textLength = text.length;
        item.textSample = text.replace(/\s+/g, ' ').slice(0, 160);
        if (options.extractDir) {
          item.extractedTextPath = await writeExtractedText(options.extractDir, item.relativePath, text);
        }
      } catch (error) {
        item.status = 'failed';
        item.reason = error.message;
      }
    }

    files.push(item);
  }
}

function summarizeFiles(files) {
  const byExtension = {};
  const byStatus = {};
  let totalBytes = 0;
  for (const file of files) {
    byExtension[file.extension || '(none)'] = (byExtension[file.extension || '(none)'] || 0) + 1;
    byStatus[file.status] = (byStatus[file.status] || 0) + 1;
    totalBytes += file.size;
  }
  return {
    totalFiles: files.length,
    totalBytes,
    byExtension,
    byStatus,
    parseableFiles: files.filter((file) => file.status === 'parseable' || file.status === 'extracted').length,
    extractedFiles: files.filter((file) => file.status === 'extracted').length,
    failedFiles: files.filter((file) => file.status === 'failed').length,
    indexOnlyFiles: files.filter((file) => file.status === 'index-only').length,
    unsupportedFiles: files.filter((file) => file.status === 'unsupported').length
  };
}
