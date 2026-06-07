import { config as loadDotenv } from 'dotenv';
import { existsSync } from 'node:fs';
import { resolveProjectPath } from './paths.js';
import { generateAnalysis } from './agent.js';
import { retrieveEvidence } from './retriever.js';

const DEFAULT_BASE_URL = 'https://starcasktapi.qzz.io/v1';
const DEFAULT_MODEL = 'gpt5.5';
const DEFAULT_REASONING_EFFORT = 'xhigh';
const DEFAULT_TIMEOUT_MS = 60000;
const BOUNDARY_NOTICE = '仅供传统文化与娱乐参考，不构成医疗、法律、投资、婚姻或其他高风险决策建议。';

export function loadEnvFiles(paths = [resolveProjectPath('.env')]) {
  for (const filePath of paths.filter(Boolean)) {
    if (existsSync(filePath)) {
      loadDotenv({ path: filePath, override: false });
    }
  }
}

export function loadAIConfig(env = process.env) {
  const apiKey = String(env.OPENAI_API_KEY || '').trim();
  if (!apiKey) {
    throw new Error('未配置 AI 解盘 API Key。请在本地 .env 中设置 OPENAI_API_KEY，密钥不要写入源码或文档。');
  }

  return {
    apiKey,
    baseUrl: normalizeBaseUrl(env.OPENAI_BASE_URL || DEFAULT_BASE_URL),
    model: String(env.OPENAI_MODEL || DEFAULT_MODEL).trim(),
    reasoningEffort: String(env.OPENAI_REASONING_EFFORT || DEFAULT_REASONING_EFFORT).trim(),
    timeoutMs: parseTimeout(env.OPENAI_TIMEOUT_MS)
  };
}

export function buildAIRequestPayload({ analysis, question, config }) {
  const safeQuestion = normalizeQuestion(question);
  const safeBasis = summarizeSourceBasis(analysis.sourceBasis || []);
  const safeEvidence = summarizeEvidence(analysis.evidence || analysis.evidenceChain || []);
  const chartSummary = summarizeChart(analysis.chart);
  const localReport = trimText(redactSensitivePaths(analysis.markdown || ''), 7000);

  return {
    model: config.model,
    reasoning_effort: config.reasoningEffort,
    temperature: 0.2,
    messages: [
      {
        role: 'system',
        content: [
          '你是一个中文紫微斗数解盘 Agent，基于本地已生成命盘、规则摘要和蒸馏资料索引回答。',
          `所有结论都必须定位为：${BOUNDARY_NOTICE}`,
          '不得给出医疗、法律、投资、婚姻决策等高风险确定性建议；涉及这些主题时只提供文化研究角度的倾向观察和复核建议。',
          '不得声称读取了原始资料全文；引用依据时只引用用户提供的蒸馏文件标题、类别或命盘字段。',
          '回答要围绕用户的具体问题，保留不确定性说明，避免“必然、一定、注定”等绝对化表述。'
        ].join('\n')
      },
      {
        role: 'user',
        content: [
          '请针对下面的问题做紫微斗数解盘。',
          `用户问题：${safeQuestion}`,
          '',
          '命盘摘要：',
          JSON.stringify(chartSummary, null, 2),
          '',
          '本地规则报告摘要：',
          localReport,
          '',
          '检索到的证据链：',
          JSON.stringify(safeEvidence, null, 2),
          '',
          '可引用的蒸馏资料依据：',
          JSON.stringify(safeBasis, null, 2),
          '',
          '输出要求：',
          '1. 先直接回答用户问题，再说明命盘依据。',
          '2. 至少列出一个“命盘观察点”，并说明对应宫位/星曜/组合。',
          '3. 必须引用“检索到的证据链”或蒸馏资料标题作为主要依据。',
          '4. 结尾列出“主要依据”和“不确定性说明”。',
          `5. 必须包含边界提示：${BOUNDARY_NOTICE}`
        ].join('\n')
      }
    ]
  };
}

export function buildAIRequestPreview({ analysis, question, config }) {
  const payload = buildAIRequestPayload({ analysis, question, config });
  const promptText = payload.messages.map((message) => message.content).join('\n\n');
  return {
    provider: {
      baseUrl: config.baseUrl,
      model: config.model,
      reasoningEffort: config.reasoningEffort,
      timeoutMs: config.timeoutMs
    },
    contextStats: {
      messageCount: payload.messages.length,
      promptChars: promptText.length,
      evidenceCount: analysis.evidence?.length || analysis.evidenceChain?.length || 0,
      sourceBasisCount: analysis.sourceBasis?.length || 0
    },
    redactedPayload: {
      model: payload.model,
      reasoning_effort: payload.reasoning_effort,
      temperature: payload.temperature,
      messages: payload.messages.map((message) => ({
        role: message.role,
        content: redactSensitivePaths(message.content)
      }))
    }
  };
}

export async function requestAIInterpretation(payload, options = {}) {
  const safeQuestion = normalizeQuestion(payload.question);
  if (Array.isArray(options.envFiles)) {
    loadEnvFiles(options.envFiles);
  } else if (options.loadDotEnv !== false && !options.env && !options.config) {
    loadEnvFiles();
  }

  const config = options.config || loadAIConfig(options.env || process.env);
  const analysis = payload.analysis || await generateAnalysis(payload.input, {
    distilledDir: options.distilledDir,
    sourceBasis: options.sourceBasis,
    question: safeQuestion
  });
  if (!analysis.evidence) {
    analysis.evidence = await retrieveEvidence({
      distilledDir: options.distilledDir,
      sourceBasis: analysis.sourceBasis,
      chart: analysis.chart,
      question: safeQuestion,
      limit: 8
    });
  }
  const requestPayload = buildAIRequestPayload({ analysis, question: safeQuestion, config });
  const fetchImpl = options.fetch || globalThis.fetch;
  if (typeof fetchImpl !== 'function') {
    throw new Error('当前 Node/Electron 环境不支持 fetch，无法调用 AI 解盘接口。');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.timeoutMs);
  try {
    const response = await fetchImpl(`${config.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(requestPayload),
      signal: controller.signal
    });

    if (!response.ok) {
      const text = await safeReadResponseText(response);
      throw new Error(`AI 解盘请求失败（HTTP ${response.status}）：${trimText(text, 500) || response.statusText}`);
    }

    const data = await response.json();
    const markdown = ensureBoundaryNotice(extractAIText(data));
    return {
      markdown,
      provider: {
        baseUrl: config.baseUrl,
        model: config.model,
        reasoningEffort: config.reasoningEffort
      },
      sourceBasis: summarizeSourceBasis(analysis.sourceBasis || []),
      evidence: summarizeEvidence(analysis.evidence || [])
    };
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error(`AI 解盘请求超时，请检查网络或调大 OPENAI_TIMEOUT_MS（当前 ${config.timeoutMs}ms）。`);
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

function summarizeChart(chart) {
  return {
    profile: chart.profile,
    engine: {
      provider: chart.engine?.provider,
      version: chart.engine?.version,
      status: chart.engine?.status,
      method: chart.engine?.method,
      capabilities: chart.engine?.capabilities
    },
    calendar: chart.calendar,
    lifePalace: summarizePalace(chart.lifePalace),
    bodyPalace: summarizePalace(chart.bodyPalace),
    palaces: chart.palaces.map(summarizePalace),
    fourTransformations: summarizeFourTransformations(chart.fourTransformations || []),
    periods: summarizePeriods(chart.periods),
    uncertaintyNotes: chart.uncertaintyNotes
  };
}

function summarizePalace(palace) {
  return {
    name: palace.name,
    branch: palace.branch,
    topic: palace.topic,
    stars: palace.stars,
    isLifePalace: palace.isLifePalace,
    isBodyPalace: palace.isBodyPalace,
    interpretationHint: palace.interpretationHint
  };
}

function summarizeFourTransformations(items) {
  return items.slice(0, 12).map((item) => ({
    type: item.type,
    palaceName: item.palaceName,
    branch: item.branch,
    star: item.star,
    transformation: item.transformation,
    selfType: item.selfType
  }));
}

function summarizePeriods(periods = {}) {
  return {
    direction: periods.direction,
    major: (periods.major || []).slice(0, 12).map((item) => ({
      palaceName: item.palaceName,
      branch: item.branch,
      range: item.range
    })),
    horoscope: (periods.horoscope || []).slice(0, 12).map((item) => ({
      palaceName: item.palaceName,
      age: item.age,
      yearly: item.yearly,
      yearlyText: item.yearlyText
    }))
  };
}

function summarizeSourceBasis(sourceBasis) {
  return sourceBasis.map((source) => ({
    category: redactSensitivePaths(source.category || '未分类'),
    title: redactSensitivePaths(source.title || '未命名蒸馏文件'),
    excerpt: trimText(redactSensitivePaths(source.excerpt || ''), 360)
  }));
}

function summarizeEvidence(evidence) {
  return evidence.map((item) => ({
    type: redactSensitivePaths(item.type || 'evidence'),
    name: redactSensitivePaths(item.name || item.observation || '未命名证据'),
    score: item.score,
    matchedTerms: Array.isArray(item.matchedTerms) ? item.matchedTerms.slice(0, 8).map(redactSensitivePaths) : [],
    summary: trimText(redactSensitivePaths(item.summary || item.interpretation || ''), 420),
    chartPoint: trimText(redactSensitivePaths(item.chartPoint || item.observation || ''), 260),
    sourceRefs: (item.sourceRefs || []).slice(0, 3).map((source) => ({
      title: redactSensitivePaths(source.title || ''),
      category: redactSensitivePaths(source.category || ''),
      excerpt: trimText(redactSensitivePaths(source.excerpt || ''), 260),
      calibration: redactSensitivePaths(source.calibration || '')
    }))
  }));
}

function extractAIText(data) {
  const chatContent = data?.choices?.[0]?.message?.content;
  if (typeof chatContent === 'string' && chatContent.trim()) {
    return chatContent.trim();
  }
  if (Array.isArray(chatContent)) {
    const combined = chatContent
      .map((part) => part?.text || part?.content || '')
      .filter(Boolean)
      .join('\n')
      .trim();
    if (combined) return combined;
  }
  if (typeof data?.output_text === 'string' && data.output_text.trim()) {
    return data.output_text.trim();
  }
  if (Array.isArray(data?.output)) {
    const combined = data.output
      .flatMap((item) => item?.content || [])
      .map((part) => part?.text || part?.content || '')
      .filter(Boolean)
      .join('\n')
      .trim();
    if (combined) return combined;
  }
  throw new Error('AI 解盘接口返回为空，未找到可展示的文本内容。');
}

function ensureBoundaryNotice(markdown) {
  if (markdown.includes('仅供传统文化与娱乐参考')) {
    return `${markdown.trim()}\n`;
  }
  return `${markdown.trim()}\n\n> ${BOUNDARY_NOTICE}\n`;
}

async function safeReadResponseText(response) {
  try {
    return await response.text();
  } catch {
    return '';
  }
}

function normalizeBaseUrl(value) {
  const text = String(value || DEFAULT_BASE_URL).trim();
  return text.replace(/\/+$/g, '');
}

function normalizeQuestion(question) {
  const safeQuestion = String(question || '').trim();
  if (!safeQuestion) {
    throw new Error('请输入需要 AI 解盘的具体问题。');
  }
  return safeQuestion;
}

function parseTimeout(value) {
  const parsed = Number(value || DEFAULT_TIMEOUT_MS);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_TIMEOUT_MS;
}

function trimText(text, limit) {
  const safeText = String(text || '');
  return safeText.length > limit ? `${safeText.slice(0, limit)}\n[内容已截断]` : safeText;
}

function redactSensitivePaths(text) {
  return String(text || '')
    .replace(/E:\\BaiduNetdiskDownload\\天纪训练记录[^\s，。；、)）\]}]*/g, '[源资料路径已省略]')
    .replace(/distilled[\\/]+extracted_text[^\s，。；、)）\]}]*/gi, '[抽取文本路径已省略]');
}
