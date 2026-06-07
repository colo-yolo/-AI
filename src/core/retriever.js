import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const STRUCTURED_FILES = ['stars.json', 'palaces.json', 'combinations.json', 'cases.json'];
const RAW_PATH_PATTERNS = [
  /E:\\BaiduNetdiskDownload\\天纪训练记录[^\s，。；、)）\]}]*/g,
  /distilled[\\/]+extracted_text[^\s，。；、)）\]}]*/gi
];

export async function retrieveEvidence(options = {}) {
  const question = String(options.question || '').trim();
  const chart = options.chart;
  const limit = options.limit || 8;
  const terms = collectQueryTerms(question, chart);
  const entries = await loadStructuredEntries(options.distilledDir);
  const fallbackEntries = entries.length ? entries : buildFallbackEntries(options.sourceBasis || []);
  const scored = fallbackEntries
    .map((entry) => ({
      ...sanitizeEntry(entry),
      score: scoreEntry(entry, terms)
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || String(a.name || a.title).localeCompare(String(b.name || b.title), 'zh-CN'));

  return scored.slice(0, limit).map((entry, index) => ({
    rank: index + 1,
    id: entry.id || `${entry.type || 'evidence'}-${index + 1}`,
    type: entry.type || 'source',
    name: entry.name || entry.title || '未命名证据',
    score: entry.score,
    matchedTerms: terms.filter((term) => entryText(entry).includes(term)).slice(0, 8),
    summary: entry.summary || entry.topic || entry.excerpt || '',
    sourceRefs: (entry.sourceRefs || []).slice(0, 3)
  }));
}

export function buildEvidenceChain(chart, evidence) {
  const lifePalace = chart?.lifePalace;
  const bodyPalace = chart?.bodyPalace;
  const keyEvidence = evidence.slice(0, 5);
  return keyEvidence.map((item) => {
    const firstSource = item.sourceRefs?.[0];
    return {
      observation: buildObservation(chart, item),
      chartPoint: `${lifePalace?.name || '命宫'}在${lifePalace?.branch || '未定'}；${bodyPalace?.name || '身宫'}在${bodyPalace?.branch || '未定'}；相关依据：${item.name}`,
      sourceBasis: firstSource ? `${firstSource.category}：${firstSource.title}` : item.name,
      interpretation: item.summary || '该依据用于辅助判断用户问题，不单独定吉凶。',
      uncertainty: '需结合准确历法、流派取法、三方四正和人工校勘，不作确定性预测。'
    };
  });
}

async function loadStructuredEntries(distilledDir) {
  if (!distilledDir) {
    return [];
  }
  const entries = [];
  for (const fileName of STRUCTURED_FILES) {
    try {
      const text = await readFile(join(distilledDir, 'structured', fileName), 'utf8');
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed)) {
        entries.push(...parsed);
      }
    } catch {
      // Structured artifacts are optional during tests and first-run use.
    }
  }
  return entries;
}

function buildFallbackEntries(sourceBasis) {
  return sourceBasis.map((source, index) => ({
    id: `fallback-${index + 1}`,
    type: 'source',
    name: source.title,
    keywords: [source.title, source.category],
    summary: source.excerpt || source.category || source.title,
    sourceRefs: [{
      title: source.title,
      category: source.category || '蒸馏资料',
      excerpt: source.excerpt || '',
      calibration: 'markdown-summary'
    }]
  }));
}

function scoreEntry(entry, terms) {
  const text = entryText(entry);
  let score = 0;
  for (const term of terms) {
    if (!term) continue;
    if (text.includes(term)) {
      score += term.length > 1 ? 3 : 1;
    }
  }
  if (entry.type === 'palace') score += 1;
  if (entry.type === 'star') score += 1;
  if (entry.type === 'source' && score === 0) score = 1;
  return score;
}

function collectQueryTerms(question, chart) {
  const terms = new Set();
  tokenize(question).forEach((term) => terms.add(term));
  for (const palace of chart?.palaces || []) {
    terms.add(palace.name);
    terms.add(palace.branch);
    terms.add(palace.topic);
    for (const star of palace.stars || []) {
      terms.add(star);
    }
    if (palace.isLifePalace) terms.add('命宫');
    if (palace.isBodyPalace) terms.add('身宫');
  }
  for (const term of inferTopicTerms(question)) {
    terms.add(term);
  }
  return [...terms].filter(Boolean);
}

function inferTopicTerms(question) {
  const pairs = [
    [/事业|工作|职业|升职|官禄/, ['事业', '官禄宫', '迁移宫', '仆役宫']],
    [/财|钱|收入|资源|投资/, ['财帛', '财帛宫', '田宅宫', '福德宫']],
    [/感情|婚|伴侣|关系/, ['感情', '夫妻宫', '田宅宫']],
    [/健康|身体|压力|睡眠/, ['健康', '疾厄宫', '福德宫']],
    [/家庭|父母|子女|房/, ['家庭', '父母宫', '子女宫', '田宅宫']],
    [/流年|未来|今年|明年/, ['流年', '四化', '大限', '不确定性']]
  ];
  return pairs.flatMap(([pattern, terms]) => (pattern.test(question) ? terms : []));
}

function tokenize(text) {
  return String(text || '')
    .split(/[^\p{L}\p{N}]+/u)
    .map((item) => item.trim())
    .filter((item) => item.length >= 2);
}

function buildObservation(chart, item) {
  if (item.type === 'palace') {
    const palace = chart?.palaces?.find((entry) => entry.name === item.name);
    if (palace) {
      const stars = palace.stars.length ? palace.stars.join('、') : '无十四主星坐守';
      return `${palace.name}在${palace.branch}，星曜为${stars}`;
    }
  }
  if (item.type === 'star') {
    const palaces = chart?.palaces?.filter((palace) => palace.stars?.includes(item.name)) || [];
    if (palaces.length) {
      return `${item.name}见于${palaces.map((palace) => `${palace.name}(${palace.branch})`).join('、')}`;
    }
  }
  return `依据“${item.name || item.title}”辅助观察命盘主题`;
}

function sanitizeEntry(entry) {
  const clone = JSON.parse(JSON.stringify(entry));
  return sanitizeValue(clone);
}

function sanitizeValue(value) {
  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }
  if (value && typeof value === 'object') {
    const next = {};
    for (const [key, child] of Object.entries(value)) {
      if (key === 'extractedTextPath' || key === 'absolutePath') {
        continue;
      }
      next[key] = sanitizeValue(child);
    }
    return next;
  }
  if (typeof value === 'string') {
    return RAW_PATH_PATTERNS.reduce((text, pattern) => text.replace(pattern, '[源资料路径已省略]'), value);
  }
  return value;
}

function entryText(entry) {
  return JSON.stringify(entry);
}
