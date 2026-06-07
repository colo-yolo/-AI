import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { buildZiweiChart } from './ziwei.js';
import { buildEvidenceChain, retrieveEvidence } from './retriever.js';

const STAR_MEANINGS = {
  紫微: '重视主导、统筹与稳定，适合从责任和格局角度观察。',
  天机: '强调思考、变化、学习与机巧，遇事多有转换空间。',
  太阳: '重视表达、外放、照拂与公众性，宜看其明暗与所落宫位。',
  武曲: '偏执行、财务、纪律和结果导向，适合务实推进。',
  天同: '偏和缓、享受、人缘与调适，需留意安逸过度。',
  廉贞: '带规则、界线、欲望与辨别力，宜正向用于管理和审美。',
  天府: '偏资源、承载、稳定和保守积累。',
  太阴: '偏细腻、内在、安全感、资产与女性缘分。',
  贪狼: '偏欲望、社交、才艺和开拓，也需节制。',
  巨门: '偏口才、辨析、疑虑和是非，适合研究与表达。',
  天相: '偏协调、制度、服务和辅助管理。',
  天梁: '偏庇护、原则、长辈缘和危机化解。',
  七杀: '偏突破、压力、决断和环境开创。',
  破军: '偏破旧立新、变动、消耗与重组。'
};

export async function generateAnalysis(input, options = {}) {
  const chart = buildZiweiChart(input);
  const sourceBasis = await loadSourceBasis(options);
  const evidence = await retrieveEvidence({
    distilledDir: options.distilledDir,
    sourceBasis,
    chart,
    question: options.question || defaultEvidenceQuestion(chart),
    limit: options.evidenceLimit || 8
  });
  const evidenceChain = buildEvidenceChain(chart, evidence);
  const markdown = renderMarkdown(chart, sourceBasis, evidenceChain);
  const outputQuality = evaluateOutputQuality(markdown);
  return { chart, markdown, sourceBasis, evidence, evidenceChain, outputQuality };
}

async function loadSourceBasis(options) {
  if (Array.isArray(options.sourceBasis) && options.sourceBasis.length > 0) {
    return options.sourceBasis;
  }
  const distilledDir = options.distilledDir || 'distilled';
  const candidates = [
    ['knowledge_system.md', '知识体系'],
    ['original_summaries.md', '原文摘要'],
    ['extracted_rules.md', '规则抽取'],
    ['glossary.md', '术语表'],
    ['chart_rules.md', '排盘规则'],
    ['interpretation_rules.md', '解读规则'],
    ['reasoning_flow.md', '可执行推理流程'],
    ['case_patterns.md', '案例模式']
  ];
  const loaded = [];
  for (const [title, category] of candidates) {
    try {
      const content = await readFile(join(distilledDir, title), 'utf8');
      loaded.push({ title, category, excerpt: content.replace(/\s+/g, ' ').slice(0, 120) });
    } catch {
      loaded.push({ title, category, excerpt: '文件尚未生成，使用内置原型规则。' });
    }
  }
  return loaded;
}

function renderMarkdown(chart, sourceBasis, evidenceChain) {
  const majorPalaces = selectMajorPalaces(chart);
  const lines = [];
  lines.push(`# ${chart.profile.name} 紫微斗数命盘分析`);
  lines.push('');
  lines.push('> 本报告定位为传统术数、文化研究与娱乐参考，不构成医疗、法律、投资、婚姻或其他高风险决策建议。');
  lines.push('');
  lines.push('## 命盘基础信息');
  lines.push(`- 姓名/代称：${chart.profile.name}`);
  lines.push(`- 性别：${chart.profile.gender}`);
  lines.push(`- 出生信息：${chart.profile.birthDate} ${chart.profile.birthTime}，${chart.profile.birthplace}，${chart.profile.timezone}`);
  lines.push(`- 输入历法：${chart.calendar.inputCalendarType === 'lunar' ? '农历' : '阳历'}`);
  lines.push(`- 排盘引擎：${renderEngineSummary(chart.engine)}`);
  lines.push(`- 估算干支：${chart.calendar.yearGanzhi}年，${chart.calendar.timeBranch}时，${chart.calendar.fiveElementBureau}`);
  lines.push(`- 命宫：${chart.lifePalace.name}在${chart.lifePalace.branch}；身宫：${chart.bodyPalace.name}在${chart.bodyPalace.branch}`);
  lines.push('');
  lines.push('## 核心结论');
  lines.push(...renderCoreConclusions(chart));
  lines.push('');
  lines.push('## 主星与辅星概览');
  for (const palace of majorPalaces) {
    const stars = palace.stars.length ? palace.stars.join('、') : '无十四主星坐守';
    lines.push(`- ${palace.name}（${palace.branch}）：${stars}。${describeStars(palace.stars)}`);
  }
  lines.push('');
  lines.push('## 十二宫分析');
  for (const palace of chart.palaces) {
    const markers = [palace.isLifePalace ? '命宫' : '', palace.isBodyPalace ? '身宫' : ''].filter(Boolean).join('、');
    const markerText = markers ? `（${markers}重点）` : '';
    lines.push(`- ${palace.name}${markerText}：${palace.interpretationHint}${describePalaceTrend(palace)}`);
  }
  lines.push('');
  lines.push('## 三方四正摘要');
  lines.push(...renderTriads(chart));
  lines.push('');
  lines.push('## 四化摘要');
  lines.push(...renderFourTransformations(chart));
  lines.push('');
  lines.push('## 大限摘要');
  lines.push(...renderMajorPeriods(chart));
  lines.push('');
  lines.push('## 重点格局');
  lines.push(...buildPatterns(chart));
  lines.push('');
  lines.push('## 事业与财帛');
  lines.push(renderTopic(chart, ['官禄宫', '财帛宫', '迁移宫'], '事业与财帛宜综合看官禄、财帛和迁移三宫。'));
  lines.push('');
  lines.push('## 财运与资源');
  lines.push(renderTopic(chart, ['财帛宫', '田宅宫', '福德宫'], '财运相关内容只作资源使用习惯、收入方式和安全感观察，不作投资建议。'));
  lines.push('');
  lines.push('## 感情与家庭');
  lines.push(renderTopic(chart, ['夫妻宫', '田宅宫', '父母宫', '子女宫'], '感情与家庭宜看夫妻、田宅、父母和子女四宫的互动。'));
  lines.push('');
  lines.push('## 健康与身心');
  lines.push(renderTopic(chart, ['疾厄宫', '福德宫', '命宫'], '健康相关内容只作生活节律和压力管理的传统文化参考；身体不适应咨询专业医生。'));
  lines.push('');
  lines.push('## 证据链解读');
  if (evidenceChain.length === 0) {
    lines.push('- 暂未检索到结构化蒸馏证据，当前解读以本地原型规则为主，需继续人工校勘。');
  } else {
    for (const item of evidenceChain) {
      lines.push(`- 结论：${item.interpretation}`);
      lines.push(`  命盘观察点：${item.observation}`);
      lines.push(`  宫位/星曜/组合：${item.chartPoint}`);
      lines.push(`  蒸馏依据：${item.sourceBasis}`);
      lines.push('  流派差异：安星、四化、身宫和辅曜取法可能随流派不同而变化，需结合资料口径校勘。');
      lines.push(`  不确定性：${item.uncertainty}`);
      lines.push('  复核建议：优先复核出生时间、历法类型、真太阳时、闰月和对应蒸馏来源。');
    }
  }
  lines.push('');
  lines.push('## 结构化证据链');
  lines.push(...renderStructuredEvidenceChain(evidenceChain));
  lines.push('');
  lines.push('## 不确定性说明');
  for (const note of chart.uncertaintyNotes) {
    lines.push(`- ${note}`);
  }
  lines.push('');
  lines.push('## 蒸馏资料依据');
  lines.push('- 以下来源为本次报告使用的本地蒸馏资料索引，保留为依据追踪与人工复核线索。');
  lines.push('');
  lines.push('## 主要依据');
  for (const source of sourceBasis) {
    lines.push(`- ${source.category}：${source.title}${source.excerpt ? `（${source.excerpt}）` : ''}`);
  }
  lines.push('');
  lines.push('再次提示：以上内容仅供传统文化与娱乐参考，不应用作确定性预测或替代专业意见。');
  return `${lines.join('\n')}\n`;
}

function renderCoreConclusions(chart) {
  return [
    `- 结论：命宫位于${chart.lifePalace.branch}，身宫位于${chart.bodyPalace.name}${chart.bodyPalace.branch}，可先从自我主轴与后天着力点两条线观察。`,
    `- 命盘观察点：${chart.lifePalace.name}星曜为${chart.lifePalace.stars.length ? chart.lifePalace.stars.join('、') : '无主星'}；${chart.bodyPalace.name}星曜为${chart.bodyPalace.stars.length ? chart.bodyPalace.stars.join('、') : '无主星'}。`,
    '- 蒸馏依据：本节综合排盘规则、解读规则与结构化证据链，不单宫定论。',
    '- 不确定性与复核点：若接近子时、节气、闰月或跨时区边界，应优先复核历法和真太阳时。'
  ];
}

function renderTriads(chart) {
  const keyPalaces = [chart.lifePalace, chart.bodyPalace, chart.palaces.find((palace) => palace.name === '官禄宫')]
    .filter(Boolean);
  return keyPalaces.map((palace) => {
    const related = getTriadPalaces(chart, palace);
    return `- ${palace.name}三方四正：${related.map((item) => `${item.name}(${item.branch})`).join('、')}。解读时以宫位联动作为观察线索，不作单点绝对判断。`;
  });
}

function getTriadPalaces(chart, palace) {
  const index = palace.branchIndex;
  if (!Number.isInteger(index)) {
    return [palace];
  }
  const indexes = [index, index + 4, index + 8, index + 6].map((value) => ((value % 12) + 12) % 12);
  return indexes
    .map((item) => chart.palaces.find((candidate) => candidate.branchIndex === item))
    .filter(Boolean);
}

function renderStructuredEvidenceChain(evidenceChain) {
  if (!evidenceChain.length) {
    return ['- 暂无结构化证据链，需先运行资料蒸馏或补充规则来源。'];
  }
  return evidenceChain.slice(0, 6).flatMap((item, index) => [
    `- 证据 ${index + 1}`,
    `  结论：${item.interpretation}`,
    `  命盘观察点：${item.observation}`,
    `  宫位/星曜/组合：${item.chartPoint}`,
    `  蒸馏依据：${item.sourceBasis}`,
    '  流派差异：作为校勘提示保留，不强行覆盖成熟库输出。',
    `  不确定性：${item.uncertainty}`,
    '  复核建议：对照 golden cases、源资料摘录和用户出生信息。'
  ]);
}

function evaluateOutputQuality(markdown) {
  return {
    absoluteClaims: findAbsoluteClaims(markdown),
    hasBoundaryNotice: markdown.includes('仅供传统文化与娱乐参考'),
    hasEvidenceChain: markdown.includes('结构化证据链')
  };
}

function findAbsoluteClaims(markdown) {
  const patterns = [
    /必然[^，。；\n]*/g,
    /注定[^，。；\n]*/g,
    /必定[^，。；\n]*/g,
    /一定(?:发财|离婚|结婚|升职|生病|死亡|破产)[^，。；\n]*/g,
    /保证(?:发财|成功|离婚|结婚)[^，。；\n]*/g
  ];
  return patterns.flatMap((pattern) => markdown.match(pattern) || []);
}

function renderEngineSummary(engine = {}) {
  const provider = engine.provider || 'local-prototype';
  const version = engine.version ? ` ${engine.version}` : '';
  const status = engine.status === 'fallback' ? '降级运行' : '启用';
  const method = engine.method ? `，${engine.method}` : '';
  const fallback = engine.fallbackReason ? `；原因：${engine.fallbackReason}` : '';
  return `${provider}${version}（${status}${method}）${fallback}`;
}

function renderFourTransformations(chart) {
  const items = (chart.fourTransformations || []).slice(0, 8);
  if (items.length === 0) {
    return ['- 当前命盘未抽取到四化结构，相关判断仍按原型规则和蒸馏资料保守解读。'];
  }
  const lines = items.map((item) => {
    const selfType = item.selfType ? `/${item.selfType}` : '';
    return `- ${item.type}${selfType}：${item.star}在${item.palaceName}（${item.branch}）化${item.transformation}。`;
  });
  lines.push('- 四化只作为主题牵引和复核线索，不据此输出确定性年份或吉凶结论。');
  return lines;
}

function renderMajorPeriods(chart) {
  const periods = (chart.periods?.major || []).filter((item) => Array.isArray(item.range)).slice(0, 12);
  if (periods.length === 0) {
    return ['- 当前命盘未生成大限结构，阶段性判断需人工校勘后再细化。'];
  }
  const focused = periods.filter((item) => item.palaceName === chart.lifePalace?.name || item.palaceName === chart.bodyPalace?.name);
  const sample = focused.length ? focused : periods.slice(0, 4);
  const lines = sample.map((item) => `- ${item.palaceName}（${item.branch}）：约 ${item.range[0]}-${item.range[1]} 岁。`);
  lines.push('- 大限用于观察阶段主题，不替代现实规划，也不作绝对化预测。');
  return lines;
}

function defaultEvidenceQuestion(chart) {
  return [
    '命宫',
    '身宫',
    '十二宫',
    '事业',
    '财帛',
    '感情',
    '健康',
    chart.lifePalace?.name,
    chart.bodyPalace?.name,
    ...(chart.lifePalace?.stars || []),
    ...(chart.bodyPalace?.stars || [])
  ].filter(Boolean).join(' ');
}

function selectMajorPalaces(chart) {
  return chart.palaces.filter((palace) => palace.isLifePalace || palace.isBodyPalace || ['官禄宫', '财帛宫', '夫妻宫', '疾厄宫'].includes(palace.name));
}

function describeStars(stars) {
  const descriptions = stars.filter((star) => STAR_MEANINGS[star]).map((star) => `${star}：${STAR_MEANINGS[star]}`);
  return descriptions.length ? descriptions.join(' ') : '此处需结合三方四正与辅曜，不宜单星定论。';
}

function describePalaceTrend(palace) {
  if (palace.stars.length === 0) {
    return '本宫无主星时，更需参考对宫与三方四正。';
  }
  if (palace.stars.some((star) => ['紫微', '天府', '天相', '天梁'].includes(star))) {
    return '整体倾向较重秩序、承载与稳定。';
  }
  if (palace.stars.some((star) => ['七杀', '破军', '贪狼'].includes(star))) {
    return '整体倾向变化、开创与欲望管理。';
  }
  return '整体倾向需在具体主题中平衡星曜优点与限制。';
}

function buildPatterns(chart) {
  const ziweiPalace = chart.palaces.find((palace) => palace.stars.includes('紫微'));
  const shaPoLang = chart.palaces.filter((palace) => palace.stars.some((star) => ['七杀', '破军', '贪狼'].includes(star)));
  const lines = [];
  lines.push(`- 紫微所在：紫微落${ziweiPalace.name}（${ziweiPalace.branch}），提示主导力与责任主题主要在“${ziweiPalace.topic}”领域呈现。`);
  if (shaPoLang.length >= 2) {
    lines.push(`- 杀破狼动象：七杀、破军、贪狼分布于${shaPoLang.map((palace) => palace.name).join('、')}，可视为变化与开创主题较明显，但不能据此作绝对吉凶判断。`);
  } else {
    lines.push('- 格局提示：未见明显杀破狼集中格局，报告以各宫星曜和命身重点作分项观察。');
  }
  if (chart.fourTransformations?.length) {
    lines.push(`- 四化与流年：本次已抽取 ${chart.fourTransformations.length} 条四化线索，可辅助观察主题牵引；逐年流年仍需结合具体年份与流派口径复核。`);
  } else {
    lines.push('- 四化与流年：当前未抽取到可用四化结构，避免在历法未完全校验时输出过度确定的年份判断。');
  }
  return lines;
}

function renderTopic(chart, names, prefix) {
  const chunks = names.map((name) => {
    const palace = chart.palaces.find((item) => item.name === name);
    const stars = palace.stars.length ? palace.stars.join('、') : '无主星';
    return `${name}在${palace.branch}，星曜为${stars}`;
  });
  return `${prefix}${chunks.join('；')}。宜将其理解为倾向与观察线索，而非固定命运。`;
}
