import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { basename, extname, join, resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

const TEXT_EXTENSIONS = new Set(['.txt', '.md', '.csv', '.json']);
const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.bmp', '.webp', '.tif', '.tiff']);
const ARCHIVE_EXTENSIONS = new Set(['.zip', '.rar', '.7z']);

export function classifyExtension(extension) {
  const ext = extension.toLowerCase();
  if (TEXT_EXTENSIONS.has(ext)) {
    return { status: 'parseable', category: '文本', reason: '可直接读取文本内容' };
  }
  if (ext === '.pdf') {
    return { status: 'parseable', category: 'PDF', reason: '可尝试使用 pdf-parse 抽取文字' };
  }
  if (ext === '.docx') {
    return { status: 'parseable', category: 'Word', reason: '可尝试使用 mammoth 抽取文字' };
  }
  if (ext === '.doc') {
    return { status: 'parseable', category: 'Word', reason: '可尝试使用 LibreOffice 转换为文本' };
  }
  if (ext === '.ppt' || ext === '.pptx') {
    return { status: 'parseable', category: '演示文稿', reason: '可尝试使用 LibreOffice 转换为文本' };
  }
  if (IMAGE_EXTENSIONS.has(ext)) {
    return { status: 'index-only', category: '图片', reason: '图片资料仅索引；默认不做 OCR，也不上传第三方服务' };
  }
  if (ARCHIVE_EXTENSIONS.has(ext)) {
    return { status: 'index-only', category: '压缩包', reason: '压缩包仅索引；不自动解压，避免破坏原始资料结构' };
  }
  if (ext === '.log') {
    return { status: 'index-only', category: '日志', reason: '日志文件仅索引' };
  }
  return { status: 'unsupported', category: '未知', reason: `暂未配置 ${ext || '无扩展名'} 文件的解析方式` };
}

export async function extractTextFromFile(filePath) {
  const ext = extname(filePath).toLowerCase();
  if (TEXT_EXTENSIONS.has(ext)) {
    return decodeTextBuffer(await readFile(filePath));
  }
  if (ext === '.pdf') {
    return extractPdf(filePath);
  }
  if (ext === '.docx') {
    return extractDocx(filePath);
  }
  if (ext === '.doc' || ext === '.ppt' || ext === '.pptx') {
    return extractWithLibreOffice(filePath);
  }
  const classification = classifyExtension(ext);
  throw new Error(classification.reason);
}

async function extractPdf(filePath) {
  const pdfParse = require('pdf-parse/lib/pdf-parse.js');
  const data = await readFile(filePath);
  const parsed = await pdfParse(data);
  return parsed.text || '';
}

async function extractDocx(filePath) {
  const mammoth = await import('mammoth');
  const result = await mammoth.extractRawText({ path: filePath });
  return result.value || '';
}

async function extractWithLibreOffice(filePath) {
  const workDir = resolve(tmpdir(), `tianji-lo-${Date.now()}-${Math.random().toString(16).slice(2)}`);
  await mkdir(workDir, { recursive: true });
  try {
    await runCommand('soffice.com', [
      '--headless',
      '--convert-to',
      'txt:Text',
      '--outdir',
      workDir,
      filePath
    ]);
    const base = basename(filePath, extname(filePath));
    const txtPath = join(workDir, `${base}.txt`);
    const buffer = await readFile(txtPath);
    return decodeTextBuffer(buffer);
  } finally {
    await rm(workDir, { recursive: true, force: true });
  }
}

export function decodeTextBuffer(buffer) {
  const utf8 = buffer.toString('utf8');
  if (!utf8.includes('\uFFFD')) {
    return utf8;
  }
  return new TextDecoder('gb18030').decode(buffer);
}

function runCommand(command, args) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, args, { windowsHide: true });
    let stderr = '';
    const timer = setTimeout(() => {
      child.kill('SIGTERM');
      reject(new Error(`${command} 超过 60 秒未完成，已停止本文件转换`));
    }, 60000);
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });
    child.on('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (code === 0) {
        resolvePromise();
      } else {
        reject(new Error(`${command} 退出码 ${code}: ${stderr.trim()}`));
      }
    });
  });
}

export async function writeExtractedText(outDir, relativePath, text) {
  const safeName = relativePath.replace(/[\\/:*?"<>|]+/g, '__');
  const outPath = join(outDir, `${safeName}.txt`);
  await mkdir(outDir, { recursive: true });
  await writeFile(outPath, text, 'utf8');
  return outPath;
}
