import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const HISTORY_FILE = 'history.json';

export async function saveHistoryRecord(dataDir, payload) {
  await mkdir(dataDir, { recursive: true });
  const records = await listHistoryRecords(dataDir);
  const record = {
    id: buildId(payload.input?.name),
    createdAt: new Date().toISOString(),
    input: payload.input,
    markdown: payload.markdown
  };
  records.unshift(record);
  await writeFile(join(dataDir, HISTORY_FILE), JSON.stringify(records, null, 2), 'utf8');
  return record;
}

export async function listHistoryRecords(dataDir) {
  try {
    const text = await readFile(join(dataDir, HISTORY_FILE), 'utf8');
    const parsed = JSON.parse(text);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function exportMarkdown(dataDir, id) {
  const records = await listHistoryRecords(dataDir);
  const record = records.find((item) => item.id === id);
  if (!record) {
    throw new Error(`未找到历史记录: ${id}`);
  }
  const exportDir = join(dataDir, 'exports');
  await mkdir(exportDir, { recursive: true });
  const safeName = `${record.createdAt.slice(0, 10)}-${record.input?.name || 'ziwei'}-${record.id}`.replace(/[\\/:*?"<>|]+/g, '_');
  const path = join(exportDir, `${safeName}.md`);
  await writeFile(path, record.markdown, 'utf8');
  return { path };
}

export async function exportHtml(dataDir, id) {
  const records = await listHistoryRecords(dataDir);
  const record = records.find((item) => item.id === id);
  if (!record) {
    throw new Error(`未找到历史记录: ${id}`);
  }
  const exportDir = join(dataDir, 'exports');
  await mkdir(exportDir, { recursive: true });
  const safeName = `${record.createdAt.slice(0, 10)}-${record.input?.name || 'ziwei'}-${record.id}`.replace(/[\\/:*?"<>|]+/g, '_');
  const path = join(exportDir, `${safeName}.html`);
  await writeFile(path, renderHtmlReport(record), 'utf8');
  return { path };
}

function buildId(name = 'record') {
  const safe = String(name).replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'record';
  return `${Date.now()}-${safe}-${Math.random().toString(16).slice(2, 8)}`;
}

function renderHtmlReport(record) {
  const body = markdownToHtml(record.markdown || '');
  const title = escapeHtml(`${record.input?.name || '紫微斗数'}分析报告`);
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
  <style>
    body { margin: 0; padding: 32px; color: #27231d; background: #f5f2ea; font-family: "Microsoft YaHei", sans-serif; line-height: 1.75; }
    main { max-width: 980px; margin: 0 auto; background: #fffdf7; border: 1px solid #d8d0c1; padding: 28px; }
    h1, h2, h3 { color: #6f2119; line-height: 1.28; }
    blockquote { margin: 16px 0; padding: 12px 14px; border-left: 4px solid #b48735; background: #fff8e8; }
    li { margin: 4px 0; }
  </style>
</head>
<body>
  <main>${body}</main>
</body>
</html>
`;
}

function markdownToHtml(markdown) {
  return String(markdown || '')
    .split('\n')
    .map((line) => {
      if (line.startsWith('# ')) return `<h1>${escapeHtml(line.slice(2))}</h1>`;
      if (line.startsWith('## ')) return `<h2>${escapeHtml(line.slice(3))}</h2>`;
      if (line.startsWith('### ')) return `<h3>${escapeHtml(line.slice(4))}</h3>`;
      if (line.startsWith('> ')) return `<blockquote>${escapeHtml(line.slice(2))}</blockquote>`;
      if (line.startsWith('- ')) return `<li>${escapeHtml(line.slice(2))}</li>`;
      if (!line.trim()) return '';
      return `<p>${escapeHtml(line)}</p>`;
    })
    .join('\n')
    .replace(/(<li>.*?<\/li>\n?)+/gs, (match) => `<ul>${match}</ul>`);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}
