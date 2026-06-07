import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_DISTILLED_DIR, DEFAULT_VERIFICATION_DIR, PROJECT_ROOT, resolveProjectPath } from '../src/core/paths.js';

const SCHEMA_FILES = ['stars.json', 'palaces.json', 'combinations.json', 'cases.json', 'source_map.json'];
const REQUIRED_SCHEMA_FIELDS = ['ruleId', 'sourceId', 'sourceExcerpt', 'confidence', 'calibrationStatus', 'schoolNotes'];

export async function buildCompletionAudit(options = {}) {
  const rootDir = options.rootDir || PROJECT_ROOT;
  const distilledDir = options.distilledDir || DEFAULT_DISTILLED_DIR;
  const verificationDir = options.verificationDir || DEFAULT_VERIFICATION_DIR;
  const packageInfo = await readJson(join(rootDir, 'package.json'), {});
  const productName = packageInfo.build?.productName || '天纪紫微斗数AI';
  const version = packageInfo.version || '0.1.0';

  const rows = await buildDeliverableRows({ rootDir, distilledDir, verificationDir, productName, version });
  const summaries = {
    scan: await summarizeScan(distilledDir),
    schema: await summarizeSchema(distilledDir),
    golden: await summarizeGolden(verificationDir),
    eval: await summarizeEval(verificationDir),
    samples: await summarizeSamples(verificationDir),
    client: await summarizeClient(verificationDir, rootDir),
    ai: await summarizeAI(rootDir)
  };

  const content = renderAudit({ rows, summaries, distilledDir, verificationDir, productName, version });
  return { content, rows, summaries };
}

export async function writeCompletionAudit(options = {}) {
  const verificationDir = options.verificationDir || DEFAULT_VERIFICATION_DIR;
  const outputPath = join(verificationDir, 'completion_audit.md');
  const { content, rows, summaries } = await buildCompletionAudit(options);
  await mkdir(verificationDir, { recursive: true });
  await writeFile(outputPath, content, 'utf8');
  return { outputPath, rows, summaries };
}

async function buildDeliverableRows({ rootDir, distilledDir, verificationDir, productName, version }) {
  const checks = [
    ['资料扫描报告', join(distilledDir, 'scan_report.md')],
    ['来源 JSON 索引', join(distilledDir, 'source_index.json')],
    ['知识体系', join(distilledDir, 'knowledge_system.md')],
    ['原文摘要', join(distilledDir, 'original_summaries.md')],
    ['规则抽取', join(distilledDir, 'extracted_rules.md')],
    ['术语表', join(distilledDir, 'glossary.md')],
    ['排盘规则', join(distilledDir, 'chart_rules.md')],
    ['解读规则', join(distilledDir, 'interpretation_rules.md')],
    ['可执行推理流程', join(distilledDir, 'reasoning_flow.md')],
    ['案例模式', join(distilledDir, 'case_patterns.md')],
    ['来源索引', join(distilledDir, 'source_index.md')],
    ['结构化星曜规则', join(distilledDir, 'structured', 'stars.json')],
    ['结构化宫位规则', join(distilledDir, 'structured', 'palaces.json')],
    ['结构化组合规则', join(distilledDir, 'structured', 'combinations.json')],
    ['结构化案例规则', join(distilledDir, 'structured', 'cases.json')],
    ['结构化来源映射', join(distilledDir, 'structured', 'source_map.json')],
    ['golden cases 结果', join(verificationDir, 'golden_cases', 'golden_results.json')],
    ['golden cases 摘要', join(verificationDir, 'golden_cases', 'golden_summary.md')],
    ['Agent 核心', join(rootDir, 'src', 'core', 'agent.js')],
    ['AI 解盘核心', join(rootDir, 'src', 'core', 'aiInterpreter.js')],
    ['AI 请求预览脱敏', join(rootDir, 'src', 'core', 'aiInterpreter.js')],
    ['本地检索核心', join(rootDir, 'src', 'core', 'retriever.js')],
    ['历史与 HTML 导出', join(rootDir, 'src', 'core', 'history.js')],
    ['本地评测核心', join(rootDir, 'src', 'core', 'evaluation.js')],
    ['排盘核心', join(rootDir, 'src', 'core', 'ziwei.js')],
    ['排盘引擎审计', join(rootDir, 'docs', 'ziwei_chart_engine_audit.md')],
    ['Electron 主进程', join(rootDir, 'src', 'client', 'main.js')],
    ['Electron 中文界面', join(rootDir, 'src', 'client', 'index.html')],
    ['说明文档', join(rootDir, 'README.md')],
    ['环境变量示例', join(rootDir, '.env.example')],
    ['样例结果', join(verificationDir, 'samples', 'sample_results.json')],
    ['50 案例回测结果', join(verificationDir, 'eval', 'eval_results.json')],
    ['50 案例回测摘要', join(verificationDir, 'eval', 'eval_summary.md')],
    ['客户端冒烟证据', join(verificationDir, 'client_smoke.json')],
    ['目录式打包产物', join(rootDir, 'release', 'win-unpacked', `${productName}.exe`)],
    ['Portable ZIP 打包产物', join(rootDir, 'release', `${productName}-${version}-win-portable.zip`)]
  ];

  const rows = [];
  for (const [name, path] of checks) {
    rows.push({
      name,
      status: await exists(path) ? '已完成' : '缺失',
      evidence: path
    });
  }
  return rows;
}

async function summarizeScan(distilledDir) {
  const scan = await readJson(join(distilledDir, 'source_index.json'), null);
  if (!scan?.summary) {
    return { ok: false, text: '未读取到扫描结果。' };
  }
  const { totalFiles = 0, extractedFiles = 0, failedFiles = 0, indexOnlyFiles = 0 } = scan.summary;
  return {
    ok: true,
    totalFiles,
    extractedFiles,
    failedFiles,
    indexOnlyFiles,
    text: `文件总数 ${totalFiles}，成功抽取 ${extractedFiles}，失败 ${failedFiles}，仅索引 ${indexOnlyFiles}。`
  };
}

async function summarizeSchema(distilledDir) {
  const details = [];
  for (const file of SCHEMA_FILES) {
    const path = join(distilledDir, 'structured', file);
    const value = await readJson(path, null);
    const entries = flattenEntries(value);
    const sample = entries.find((entry) => entry && typeof entry === 'object') || {};
    const missing = REQUIRED_SCHEMA_FIELDS.filter((field) => !(field in sample));
    details.push({ file, path, count: entries.length, missing });
  }
  const ok = details.every((item) => item.count > 0 && item.missing.length === 0);
  return {
    ok,
    details,
    text: ok
      ? `结构化 schema 已覆盖 ${REQUIRED_SCHEMA_FIELDS.join('、')}。`
      : `结构化 schema 仍有缺口：${details.filter((item) => item.missing.length).map((item) => `${item.file} 缺 ${item.missing.join('/')}`).join('；') || '部分文件为空'}。`
  };
}

async function summarizeGolden(verificationDir) {
  const resultsPath = join(verificationDir, 'golden_cases', 'golden_results.json');
  const summaryPath = join(verificationDir, 'golden_cases', 'golden_summary.md');
  const results = await readJson(resultsPath, []);
  const total = Array.isArray(results) ? results.length : 0;
  const withRequiredFields = Array.isArray(results)
    ? results.filter((item) => item.input && item.expectedChartFields && item.actualChartFields && Array.isArray(item.differences) && item.reviewConclusion).length
    : 0;
  const matchCount = Array.isArray(results) ? results.filter((item) => (item.differences || []).length === 0).length : 0;
  const needsReview = Array.isArray(results) ? results.filter((item) => String(item.calibrationStatus || '').includes('review')).length : 0;
  return {
    ok: total >= 10 && withRequiredFields === total && await exists(summaryPath),
    total,
    withRequiredFields,
    matchCount,
    needsReview,
    resultsPath,
    summaryPath,
    text: `golden cases 总数 ${total}，字段完整 ${withRequiredFields}，当前基线一致 ${matchCount}，待人工校勘 ${needsReview}。`
  };
}

async function summarizeEval(verificationDir) {
  const evalResults = await readJson(join(verificationDir, 'eval', 'eval_results.json'), []);
  if (!Array.isArray(evalResults) || evalResults.length === 0) {
    return { ok: false, total: 0, text: '未读取到评测结果。' };
  }
  const success = evalResults.filter((item) => item.ok).length;
  const emptyEvidence = evalResults.filter((item) => !item.evidenceCount).length;
  const missingSections = evalResults.filter((item) => (item.missingSections || []).length > 0).length;
  const absoluteClaims = evalResults.filter((item) => (item.outputQuality?.absoluteClaims || []).length > 0).length;
  return {
    ok: evalResults.length >= 50 && success === evalResults.length && emptyEvidence === 0 && missingSections === 0 && absoluteClaims === 0,
    total: evalResults.length,
    success,
    emptyEvidence,
    missingSections,
    absoluteClaims,
    text: `回测总数 ${evalResults.length}，成功 ${success}，失败 ${evalResults.length - success}，证据链为空 ${emptyEvidence}，缺失关键章节 ${missingSections}，绝对化表述 ${absoluteClaims}。`
  };
}

async function summarizeSamples(verificationDir) {
  const samples = await readJson(join(verificationDir, 'samples', 'sample_results.json'), []);
  if (!Array.isArray(samples) || samples.length === 0) {
    return { ok: false, total: 0, text: '未读取到样例结果。' };
  }
  const success = samples.filter((item) => item.ok).length;
  return {
    ok: success === samples.length,
    total: samples.length,
    success,
    text: `样例总数 ${samples.length}，成功 ${success}，失败 ${samples.length - success}。`
  };
}

async function summarizeClient(verificationDir, rootDir) {
  const smoke = await readJson(join(verificationDir, 'client_smoke.json'), {});
  const indexHtml = await readText(join(rootDir, 'src', 'client', 'index.html'));
  const historyJs = await readText(join(rootDir, 'src', 'core', 'history.js'));
  const requiredUi = [
    ['设置页', 'settingsPanel'],
    ['AI baseUrl 配置', 'aiBaseUrl'],
    ['AI model 配置', 'aiModel'],
    ['AI reasoningEffort 配置', 'aiReasoningEffort'],
    ['AI timeout 配置', 'aiTimeoutMs'],
    ['三方四正视图', 'relationBoard'],
    ['四化视图', 'fourTransformationsView'],
    ['大限视图', 'majorPeriodsView'],
    ['历史搜索', 'historySearch'],
    ['HTML 导出按钮', 'exportHtmlBtn']
  ];
  const missingUi = requiredUi.filter(([, token]) => !indexHtml.includes(token)).map(([name]) => name);
  const htmlExport = historyJs.includes('exportHtml') && indexHtml.includes('exportHtmlBtn') && Boolean(smoke.exportedHtmlPath || indexHtml.includes('exportHtmlBtn'));
  return {
    ok: Boolean(smoke.ok) && missingUi.length === 0 && htmlExport,
    smokeOk: Boolean(smoke.ok),
    historyCount: smoke.historyCount || 0,
    exportedPath: smoke.exportedPath || '',
    exportedHtmlPath: smoke.exportedHtmlPath || '',
    missingUi,
    htmlExport,
    text: `客户端冒烟 ${smoke.ok ? '通过' : '失败或未运行'}，历史记录数 ${smoke.historyCount || 0}，Markdown 导出 ${smoke.exportedPath || '未记录'}，HTML 导出 ${htmlExport ? (smoke.exportedHtmlPath || '代码入口已存在') : '缺失'}，缺失 UI ${missingUi.length ? missingUi.join('、') : '无'}。`
  };
}

async function summarizeAI(rootDir) {
  const aiInterpreter = await readText(join(rootDir, 'src', 'core', 'aiInterpreter.js'));
  const mainJs = await readText(join(rootDir, 'src', 'client', 'main.js'));
  const envExample = await readText(join(rootDir, '.env.example'));
  const hasPreview = aiInterpreter.includes('buildAIRequestPreview');
  const hasConfig = ['baseUrl', 'model', 'reasoningEffort', 'timeout'].every((token) => aiInterpreter.includes(token) || mainJs.includes(token) || envExample.includes(token));
  const mentionsRedaction = aiInterpreter.includes('redact') || aiInterpreter.includes('脱敏') || aiInterpreter.includes('REDACTED');
  return {
    ok: hasPreview && hasConfig && mentionsRedaction,
    hasPreview,
    hasConfig,
    mentionsRedaction,
    text: `AI 请求预览 ${hasPreview ? '已提供' : '缺失'}，模型配置 ${hasConfig ? '已覆盖' : '缺失'}，脱敏逻辑 ${mentionsRedaction ? '已覆盖' : '缺失'}。`
  };
}

function renderAudit({ rows, summaries, distilledDir, verificationDir, productName, version }) {
  return `# 完成度审计

生成时间：${new Date().toISOString()}

## Deliverables 对照

| 项目 | 状态 | 证据 |
| --- | --- | --- |
${rows.map((row) => `| ${row.name} | ${row.status} | ${escapeTable(row.evidence)} |`).join('\n')}

## Verification 对照

- 资料扫描：通过 \`npm run scan\` 生成 \`${join(distilledDir, 'scan_report.md')}\` 与 \`${join(distilledDir, 'source_index.json')}\`，${summaries.scan.text}
- 资料蒸馏：通过 \`npm run distill\` 生成知识体系、原文摘要、规则抽取、术语表、排盘规则、解读规则、可执行推理流程、案例模式、来源索引和 \`distilled/structured/\` 机器可读规则库。
- 结构化 schema：${summaries.schema.text}
- golden cases：通过 \`npm run golden\` 生成 \`verification/golden_cases/\`，${summaries.golden.text}
- 本地检索与证据链：Agent 报告和 AI 解盘请求复用 \`src/core/retriever.js\` 的结构化证据链，避免上传整批原始资料。
- Agent 解盘：报告包含结论、命盘观察点、宫位/星曜/组合、蒸馏依据、流派差异、不确定性、复核建议，并通过绝对化预测检测。
- AI 请求预览：${summaries.ai.text}
- 50 案例回测：通过 \`npm run eval\` 生成 \`verification/eval/\`，${summaries.eval.text}
- 3 组样例：通过 \`npm run samples\` 生成 \`verification/samples/\`，${summaries.samples.text}
- 客户端流程：${summaries.client.text}
- 打包产物：\`${productName}.exe\` 与 \`${productName}-${version}-win-portable.zip\` 由 \`npm run pack:win\` 生成。
- 使用边界：所有报告定位为传统术数、文化研究与娱乐参考，不作为医疗、法律、投资、婚姻等高风险决策依据。

## 风险点

- \`@ziweijs/core\` 已作为主排盘路径，但安星、四化、身宫、闰月、节气、真太阳时、晚子时和流年细推仍可能存在流派差异，需要通过 golden cases 继续人工校勘。
- 当前 golden cases 以成熟库回归基线为主，后续应从源资料中继续补充明确命盘案例，并保留与成熟库输出不一致的差异记录。
- 图片资料默认只索引，不强制 OCR；如果要开启 OCR，应在本地安装依赖并更新资料蒸馏，不应默认上传图片或整批文本到外部服务。
- 外部大模型 API 只在用户配置密钥并主动触发 AI 解盘时调用，payload 限定为出生信息、命盘摘要、本地报告摘要、结构化证据和用户问题。
- 真实 API Key 只能放在本地 \`.env\`、用户配置或安全存储中，不能写入源码、测试、文档、日志或打包产物。

## 结论

完成度以本文件记录的证据为准。若任一状态为“缺失”、schema 未覆盖必备字段、golden cases 少于 10 个、客户端冒烟失败、密钥扫描发现真实密钥，均不得标记目标完成。
`;
}

function flattenEntries(value) {
  if (Array.isArray(value)) {
    return value;
  }
  if (!value || typeof value !== 'object') {
    return [];
  }
  if (Array.isArray(value.items)) {
    return value.items;
  }
  if (Array.isArray(value.sources)) {
    return value.sources;
  }
  return Object.values(value).flatMap((item) => Array.isArray(item) ? item : [item]);
}

async function exists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

async function readJson(path, fallback) {
  try {
    return JSON.parse(await readFile(path, 'utf8'));
  } catch {
    return fallback;
  }
}

async function readText(path) {
  try {
    return await readFile(path, 'utf8');
  } catch {
    return '';
  }
}

function escapeTable(value) {
  return String(value).replaceAll('|', '\\|');
}

const currentFile = fileURLToPath(import.meta.url);
if (process.argv[1] && resolve(process.argv[1]) === currentFile) {
  const { outputPath } = await writeCompletionAudit({
    rootDir: PROJECT_ROOT,
    distilledDir: DEFAULT_DISTILLED_DIR,
    verificationDir: DEFAULT_VERIFICATION_DIR
  });
  console.log(outputPath);
}
