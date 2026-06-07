import { app, BrowserWindow, dialog, ipcMain } from 'electron';
import { dirname, join } from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import { DEFAULT_DISTILLED_DIR, DEFAULT_VERIFICATION_DIR } from '../core/paths.js';
import { generateAnalysis } from '../core/agent.js';
import { buildAIRequestPreview, loadAIConfig, loadEnvFiles, requestAIInterpretation } from '../core/aiInterpreter.js';
import { exportHtml, exportMarkdown, listHistoryRecords, saveHistoryRecord } from '../core/history.js';

const isSmoke = process.argv.includes('--smoke');

async function createWindow() {
  const window = new BrowserWindow({
    width: 1180,
    height: 820,
    minWidth: 980,
    minHeight: 680,
    title: '天纪紫微斗数AI',
    backgroundColor: '#f5f2ea',
    webPreferences: {
      preload: join(app.getAppPath(), 'src', 'client', 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  await window.loadFile(join(app.getAppPath(), 'src', 'client', 'index.html'));
}

function getHistoryDir() {
  return join(app.getPath('userData'), 'history');
}

function getAIEnvFiles() {
  return [
    join(process.cwd(), '.env'),
    join(dirname(process.execPath), '.env'),
    join(app.getPath('userData'), '.env'),
    join(app.getAppPath(), '.env')
  ];
}

ipcMain.handle('analysis:generate', async (_event, input) => {
  return generateAnalysis(input, { distilledDir: DEFAULT_DISTILLED_DIR });
});

ipcMain.handle('analysis:aiQuestion', async (_event, payload) => {
  return requestAIInterpretation({
    input: payload.input,
    question: payload.question
  }, {
    distilledDir: DEFAULT_DISTILLED_DIR,
    env: getConfiguredAIEnv(payload.aiConfig)
  });
});

ipcMain.handle('analysis:aiPreview', async (_event, payload) => {
  const analysis = payload.analysis || await generateAnalysis(payload.input, { distilledDir: DEFAULT_DISTILLED_DIR });
  const config = loadAIConfig(getConfiguredAIEnv(payload.aiConfig));
  return buildAIRequestPreview({
    analysis,
    question: payload.question,
    config
  });
});

ipcMain.handle('history:save', async (_event, payload) => {
  return saveHistoryRecord(getHistoryDir(), payload);
});

ipcMain.handle('history:list', async () => {
  return listHistoryRecords(getHistoryDir());
});

ipcMain.handle('history:export', async (_event, id) => {
  return exportMarkdown(getHistoryDir(), id);
});

ipcMain.handle('history:exportHtml', async (_event, id) => {
  return exportHtml(getHistoryDir(), id);
});

ipcMain.handle('file:exportMarkdown', async (_event, payload) => {
  const result = await dialog.showSaveDialog({
    title: '导出分析报告',
    defaultPath: `${payload.name || '紫微斗数分析'}.md`,
    filters: [{ name: 'Markdown', extensions: ['md'] }]
  });
  if (result.canceled || !result.filePath) {
    return { canceled: true };
  }
  await writeFile(result.filePath, payload.markdown, 'utf8');
  return { canceled: false, path: result.filePath };
});

ipcMain.handle('file:exportHtml', async (_event, payload) => {
  const result = await dialog.showSaveDialog({
    title: '导出 HTML 分析报告',
    defaultPath: `${payload.name || '紫微斗数分析'}.html`,
    filters: [{ name: 'HTML', extensions: ['html'] }]
  });
  if (result.canceled || !result.filePath) {
    return { canceled: true };
  }
  await writeFile(result.filePath, renderHtmlFromMarkdown(payload.markdown, payload.name), 'utf8');
  return { canceled: false, path: result.filePath };
});

function buildAIEnv(aiConfig = {}) {
  const env = { ...process.env };
  const mappings = [
    ['aiApiKey', 'OPENAI_API_KEY'],
    ['aiBaseUrl', 'OPENAI_BASE_URL'],
    ['aiModel', 'OPENAI_MODEL'],
    ['aiReasoningEffort', 'OPENAI_REASONING_EFFORT'],
    ['aiTimeoutMs', 'OPENAI_TIMEOUT_MS']
  ];
  for (const [inputKey, envKey] of mappings) {
    if (aiConfig[inputKey]) {
      env[envKey] = aiConfig[inputKey];
    }
  }
  return env;
}

function getConfiguredAIEnv(aiConfig = {}) {
  loadEnvFiles(getAIEnvFiles());
  return buildAIEnv(aiConfig);
}

function renderHtmlFromMarkdown(markdown, name = '紫微斗数分析') {
  const body = String(markdown || '')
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
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(name)} - 紫微斗数分析</title>
</head>
<body>${body}</body>
</html>
`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

app.whenReady().then(async () => {
  await mkdir(getHistoryDir(), { recursive: true });
  if (isSmoke) {
    const result = await generateAnalysis({
      name: '客户端冒烟测试',
      gender: '女',
      calendarType: 'solar',
      birthDate: '1990-06-15',
      birthTime: '13:30',
      birthplace: '南京',
      timezone: 'Asia/Shanghai'
    }, { distilledDir: DEFAULT_DISTILLED_DIR });
    const record = await saveHistoryRecord(getHistoryDir(), {
      input: result.chart.profile,
      markdown: result.markdown
    });
    const exported = await exportMarkdown(getHistoryDir(), record.id);
    const htmlExported = await exportHtml(getHistoryDir(), record.id);
    const history = await listHistoryRecords(getHistoryDir());
    const evidence = {
      ok: true,
      generatedAt: new Date().toISOString(),
      recordId: record.id,
      markdownLength: result.markdown.length,
      palaceCount: result.chart.palaces.length,
      evidenceCount: result.evidence.length,
      historyCount: history.length,
      exportedPath: exported.path,
      exportedHtmlPath: htmlExported.path,
      requiredSections: ['命盘基础信息', '十二宫分析', '证据链解读', '事业与财帛', '财运与资源', '感情与家庭', '健康与身心', '主要依据', '仅供传统文化与娱乐参考'].map((section) => ({
        section,
        present: result.markdown.includes(section)
      }))
    };
    await mkdir(DEFAULT_VERIFICATION_DIR, { recursive: true });
    await writeFile(join(DEFAULT_VERIFICATION_DIR, 'client_smoke.json'), JSON.stringify(evidence, null, 2), 'utf8');
    console.log(`CLIENT_SMOKE_OK ${record.id} ${result.markdown.length} ${exported.path} ${htmlExported.path}`);
    app.quit();
    return;
  }
  await createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', async () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    await createWindow();
  }
});
