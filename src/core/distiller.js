import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const TERM_PATTERNS = ['紫微', '天机', '太阳', '武曲', '天同', '廉贞', '天府', '太阴', '贪狼', '巨门', '天相', '天梁', '七杀', '破军', '命宫', '身宫', '财帛', '官禄', '夫妻', '疾厄', '四化', '禄存'];
const STAR_DEFINITIONS = [
  ['紫微', ['主导', '统筹', '责任', '官禄', '事业'], '重视主导、统筹、责任和格局，宜结合所落宫位观察具体呈现。'],
  ['天机', ['变化', '学习', '思考', '福德'], '强调思考、变化、学习与机巧，适合观察调整能力。'],
  ['太阳', ['表达', '外放', '照拂', '命宫'], '重视表达、外放、照拂与公众性，需看明暗与宫位主题。'],
  ['武曲', ['执行', '财务', '纪律', '财帛'], '偏执行、财务、纪律和结果导向，适合务实推进。'],
  ['天同', ['和缓', '享受', '人缘', '调适'], '偏和缓、享受、人缘与调适，也需留意安逸过度。'],
  ['廉贞', ['规则', '界线', '管理', '审美'], '带规则、界线、欲望与辨别力，宜正向用于管理和审美。'],
  ['天府', ['资源', '承载', '稳定', '积累'], '偏资源、承载、稳定和保守积累。'],
  ['太阴', ['细腻', '安全感', '资产', '女性缘'], '偏细腻、内在、安全感、资产与女性缘分。'],
  ['贪狼', ['欲望', '社交', '才艺', '开拓'], '偏欲望、社交、才艺和开拓，也需节制。'],
  ['巨门', ['口才', '辨析', '疑虑', '是非'], '偏口才、辨析、疑虑和是非，适合研究与表达。'],
  ['天相', ['协调', '制度', '服务', '辅助'], '偏协调、制度、服务和辅助管理。'],
  ['天梁', ['庇护', '原则', '长辈', '化解'], '偏庇护、原则、长辈缘和危机化解。'],
  ['七杀', ['突破', '压力', '决断', '开创'], '偏突破、压力、决断和环境开创。'],
  ['破军', ['变动', '重组', '消耗', '破旧立新'], '偏破旧立新、变动、消耗与重组。']
];
const PALACE_DEFINITIONS = [
  ['命宫', ['自我', '人生主轴', '气质', '命宫'], '自我气质、处事方式和人生主轴'],
  ['兄弟宫', ['手足', '同辈', '合作'], '手足、同辈、合作互助'],
  ['夫妻宫', ['感情', '伴侣', '关系', '婚姻'], '亲密关系、伴侣互动和关系模式'],
  ['子女宫', ['子女', '学生', '创造力'], '子女缘分、学生下属和创造力'],
  ['财帛宫', ['财帛', '财运', '金钱', '资源'], '金钱观、收入方式和资源调度'],
  ['疾厄宫', ['健康', '压力', '体质', '节律'], '体质倾向、压力反应和生活节律'],
  ['迁移宫', ['外出', '发展', '环境', '社交'], '外出发展、环境变化和社交场域'],
  ['仆役宫', ['朋友', '团队', '客户', '支持'], '朋友、团队、客户和人际支持'],
  ['官禄宫', ['事业', '职责', '成就', '官禄'], '事业路径、职责角色和成就方式'],
  ['田宅宫', ['家庭', '资产', '居住', '安全感'], '家庭资产、居住环境和安全感'],
  ['福德宫', ['精神', '兴趣', '恢复', '福德'], '精神满足、兴趣偏好和内在恢复力'],
  ['父母宫', ['长辈', '制度', '早年', '支持'], '长辈缘分、制度资源和早年支持']
];
const COMBINATION_DEFINITIONS = [
  {
    id: 'combo-career-wealth-triad',
    name: '事业财帛三方四正',
    keywords: ['事业', '财帛', '官禄', '迁移', '仆役', '三方四正'],
    summary: '事业与财帛宜合看官禄、财帛、迁移和仆役，不以单宫作确定判断。'
  },
  {
    id: 'combo-relationship-family',
    name: '感情家庭联动',
    keywords: ['感情', '夫妻', '田宅', '父母', '子女'],
    summary: '感情与家庭宜合看夫妻、田宅、父母和子女，观察互动模式而非替代个人决策。'
  },
  {
    id: 'combo-shapolang',
    name: '杀破狼动象',
    keywords: ['七杀', '破军', '贪狼', '变化', '开创'],
    summary: '七杀、破军、贪狼同时形成主题时，可视为变化、突破、开创与欲望管理线索。'
  }
];

export async function distillKnowledge(scanReport, distilledDir) {
  await mkdir(distilledDir, { recursive: true });
  const extractedSnippets = await loadExtractedSnippets(scanReport);
  const sourceIndexMd = renderSourceIndex(scanReport);
  const artifacts = {
    'knowledge_system.md': renderKnowledgeSystem(scanReport, extractedSnippets),
    'original_summaries.md': renderOriginalSummaries(scanReport, extractedSnippets),
    'extracted_rules.md': renderExtractedRules(extractedSnippets),
    'glossary.md': renderGlossary(extractedSnippets),
    'chart_rules.md': renderChartRules(scanReport),
    'interpretation_rules.md': renderInterpretationRules(extractedSnippets),
    'reasoning_flow.md': renderReasoningFlow(),
    'case_patterns.md': renderCasePatterns(scanReport, extractedSnippets),
    'source_index.md': sourceIndexMd
  };
  const structured = buildStructuredKnowledge(scanReport, extractedSnippets);

  const written = [];
  for (const [fileName, content] of Object.entries(artifacts)) {
    const path = join(distilledDir, fileName);
    await writeFile(path, content, 'utf8');
    written.push({ fileName, path });
  }
  await mkdir(join(distilledDir, 'structured'), { recursive: true });
  for (const [fileName, content] of Object.entries(structured)) {
    const path = join(distilledDir, 'structured', fileName);
    await writeFile(path, JSON.stringify(content, null, 2), 'utf8');
    written.push({ fileName: `structured/${fileName}`, path });
  }
  return written;
}

async function loadExtractedSnippets(scanReport) {
  const snippets = [];
  for (const file of scanReport.files || []) {
    if (!file.extractedTextPath) {
      continue;
    }
    try {
      const text = await readFile(file.extractedTextPath, 'utf8');
      snippets.push({
        source: file.relativePath,
        text: text.replace(/\s+/g, ' ').slice(0, 2000),
        terms: TERM_PATTERNS.filter((term) => text.includes(term))
      });
    } catch {
      snippets.push({ source: file.relativePath, text: file.textSample || '', terms: [] });
    }
  }
  return snippets;
}

function renderKnowledgeSystem(scanReport, snippets) {
  return `# 紫微斗数知识体系蒸馏

## 范围

本目录由本地脚本从源资料目录只读扫描和抽取生成，服务于中文紫微斗数 Agent 原型。资料类型覆盖 PDF、Word、TXT、PPT、图片和压缩包；图片与压缩包默认只建立索引，不做 OCR 或自动解压。

## 体系分层

1. 基础输入：出生年月日时、性别、出生地、时区、阳历/农历标记。
2. 历法处理：将输入信息规范化为日期、时辰、估算干支和农历字段；成熟排盘引擎主路径保留节气、真太阳时、跨时区边界的不确定性提示。
3. 排盘规则：优先使用 \`@ziweijs/core\` 生成命宫、身宫、十二宫、十四主星、辅曜、四化和大限结构，失败时降级为本地可解释原型。
4. 解读规则：以命身为核心，结合十二宫、主星、辅星、三方四正和格局提示输出倾向性分析。
5. 案例模式：从案例图片、案例文稿、听课笔记和规则文本中保留来源索引，供后续人工复核和扩充。

## 抽取摘要

- 扫描文件数：${scanReport.summary.totalFiles}
- 成功抽取文本：${scanReport.summary.extractedFiles}
- 失败文件：${scanReport.summary.failedFiles}
- 仅索引文件：${scanReport.summary.indexOnlyFiles}

## 高频术语线索

${renderTermSummary(snippets)}

## 边界

所有结论均以传统术数、文化研究与娱乐参考为定位，不输出医疗、法律、投资、婚姻决策等高风险确定性建议。
`;
}

function renderOriginalSummaries(scanReport, snippets) {
  const rows = snippets.slice(0, 40).map((item) => {
    const terms = item.terms.length ? item.terms.join('、') : '未命中特定术语';
    return `## ${item.source}

- 资料类别：原文摘要
- 关键词：${terms}
- 摘要：${summarizeText(item.text)}
`;
  });
  return `# 原文摘要

本文件保存从可解析资料中提取的原文摘要。摘要只用于资料定位和 Agent 引用，不替代原文校勘。

## 扫描概况

- 文件总数：${scanReport.summary.totalFiles}
- 成功抽取文本：${scanReport.summary.extractedFiles}
- 失败文件：${scanReport.summary.failedFiles}
- 仅索引文件：${scanReport.summary.indexOnlyFiles}

${rows.join('\n') || '暂无成功抽取文本。'}
`;
}

function renderExtractedRules(snippets) {
  const ruleRows = [
    ['输入规则', '出生年月日时、性别、出生地、时区和历法类型是排盘输入的最小集合。'],
    ['历法规则', '阳历输入先转农历，农历输入按用户提供值处理；节气、闰月、真太阳时和子初换日需作为不确定性提示。'],
    ['命身规则', '命宫与身宫是报告主轴，十二宫分项围绕命身展开，不单宫绝对定论。'],
    ['宫位规则', '事业看官禄、财帛、迁移和仆役；感情家庭看夫妻、田宅、父母和子女；健康只作生活节律参考。'],
    ['星曜规则', '十四主星和辅星作为倾向线索，需结合宫位、三方四正、格局和流派差异。'],
    ['表达规则', '所有预测类语句使用“倾向、可能、线索、需复核”等非绝对措辞。']
  ];
  const sourceLines = snippets
    .filter((item) => item.terms.length > 0)
    .slice(0, 20)
    .map((item) => `- ${item.source}：命中 ${item.terms.join('、')}；片段：${item.text.slice(0, 160)}`);
  return `# 规则抽取

## 可执行规则

${ruleRows.map(([name, text]) => `- **${name}**：${text}`).join('\n')}

## 资料证据片段

${sourceLines.join('\n') || '- 暂无命中术语的抽取片段。'}

## 风险控制规则

- 不输出医疗诊断、法律判断、投资建议或婚姻决策结论。
- 对无法抽取的图片、压缩包、大文件和结构异常 PDF，只保留来源索引与失败原因。
- 引用资料时优先引用蒸馏文件名和资料类别，避免声称已完整阅读无法解析文件。
`;
}

function renderGlossary(snippets) {
  const found = new Set(snippets.flatMap((item) => item.terms));
  const terms = TERM_PATTERNS.map((term) => {
    const seen = found.has(term) ? '源资料抽取文本中出现' : '内置规则术语，待后续人工补充来源摘录';
    return `- **${term}**：紫微斗数常用术语。${seen}。Agent 解读时只作为倾向性线索，不单独定吉凶。`;
  });
  return `# 术语表

${terms.join('\n')}
`;
}

function renderChartRules(scanReport) {
  return `# 排盘规则库

## 输入规范

- 日期：YYYY-MM-DD。
- 时间：HH:mm，按用户填写时区记录。
- 性别：男/女/其他文本均保留，但解读不输出性别决定论。
- 出生地：用于来源记录；常见城市会推断经度，启用真太阳时时仍建议人工复核经度。

## 当前可执行流程

1. 校验出生日期与时间。
2. 处理历法：阳历输入调用 \`@ziweijs/core\` 的 \`ziwei.bySolar\`；农历输入调用 \`ziwei.byLunisolar\`；同时保留 \`lunar-typescript\` 生成稳定的农历年月日数值。
3. 将出生时间映射为十二时辰：23:00-00:59 为子时，其后每两小时一支，并把成熟库时辰文本标准化为地支。
4. 标准化成熟库输出：命宫、身宫、十二宫、主星、辅星、五行局、生年四化、自化、大限区间和 horoscope 摘要。
5. 输出 \`engine\` 元数据，记录 provider、version、status、method、capabilities 和 fallback 原因。
6. 如果成熟排盘引擎调用失败，自动降级为本地原型规则：命宫以寅宫起正月按时辰逆行估算，身宫按时辰顺行估算，十四主星和辅星按原型步长布入十二宫。

## 算法限制

- \`@ziweijs/core@0.3.0\` 标注仍在积极开发中，具体流派口径仍需结合源资料人工校勘。
- 节气边界、闰月校验、子初换日、跨时区、夏令时、真太阳时、飞星四化和流年细推仍会影响严肃排盘。
- 当前规则优先保证可解释、可测试和可追踪，不声称等同任何单一传统派别。
- 源资料中可解析文件数为 ${scanReport.summary.parseableFiles}，后续可用明确案例继续校勘成熟库输出。
`;
}

function renderInterpretationRules(snippets) {
  return `# 解读规则库

## 输出结构

1. 命盘基础信息。
2. 命宫/身宫。
3. 十二宫分析。
4. 主星/辅星解释。
5. 重点格局。
6. 事业/财运/感情/健康/家庭分项。
7. 不确定性说明。
8. 主要依据与边界提示。

## 解读原则

- 先看命宫与身宫，再看相关主题宫位。
- 对事业与财帛，合看官禄、财帛、迁移和仆役。
- 对感情与家庭，合看夫妻、田宅、父母、子女。
- 对健康，仅输出生活节律、压力管理和传统文化层面的倾向提醒，不替代医生意见。
- 对格局，只描述“可能的倾向”和“观察线索”，避免绝对化预测。

## 来源摘录线索

${snippets.slice(0, 12).map((item) => `- ${item.source}：${item.text.slice(0, 180)}`).join('\n') || '- 暂无成功抽取文本，使用内置规则。'}
`;
}

function renderReasoningFlow() {
  return `# 可执行推理流程

## Agent 流程

1. 接收用户输入：姓名/称呼、性别、出生日期、出生时间、出生地、时区、阳历或农历。
2. 校验输入格式：日期必须为 YYYY-MM-DD，时间必须为 HH:mm，缺少必填项时返回错误。
3. 历法处理：成熟排盘引擎优先使用 \`@ziweijs/core\`；阳历调用 \`ziwei.bySolar\`，农历调用 \`ziwei.byLunisolar\`，并提示闰月、节气和流派边界需人工复核。
4. 时辰处理：23:00-00:59 为子时，其后每两小时对应一个地支。
5. 排盘：生成命宫、身宫、十二宫、十四主星、辅星、五行局、四化摘要、大限摘要和不确定性说明；成熟库失败时降级为本地原型。
6. 检索蒸馏依据：读取知识体系、术语表、排盘规则、解读规则、案例模式和来源索引。
7. 生成报告：输出命盘基础信息、命宫/身宫、十二宫分析、主星/辅星解释、重点格局、事业/财运/感情/健康/家庭分项。
8. 风险约束：加入不确定性说明和“仅供传统文化与娱乐参考”边界提示。
9. 保存或导出：客户端可保存历史记录，并导出 Markdown。

## 输出约束

- 使用倾向性语言，不使用绝对化预测。
- 健康内容只谈生活节律、压力反应和传统文化观察，不替代医生意见。
- 财运内容只谈资源使用习惯和收入方式观察，不提供投资建议。
- 感情内容只谈互动模式和观察线索，不替代个人婚姻决策。

## 主要依据

- \`chart_rules.md\`：排盘算法与边界情况。
- \`interpretation_rules.md\`：分项解读规则。
- \`glossary.md\`：术语解释。
- \`case_patterns.md\`：案例资料索引与复用模式。
- \`source_index.md\`：资料来源追踪。

再次提示：本流程仅供传统文化与娱乐参考。
`;
}

function renderCasePatterns(scanReport, snippets) {
  const caseFiles = (scanReport.files || []).filter((file) => /案例|命盘|紫微/.test(file.relativePath));
  return `# 案例模式

## 案例资料来源

${caseFiles.map((file) => `- ${file.relativePath}（${file.category}，${file.status}：${file.reason}）`).join('\n') || '- 未识别到案例文件。'}

## 可复用模式

- 以案例命盘图和文字记录建立“星曜落宫 -> 事件描述 -> 不确定性”三段式索引。
- 对图片案例只保留文件名、目录语义和大小，待后续 OCR 或人工转录。
- 对文字案例优先摘取出生信息、命宫、主星、事件关键词和老师讲解口径。

## 已抽取案例片段

${snippets.filter((item) => /案例|命盘|紫微/.test(item.source + item.text)).slice(0, 10).map((item) => `- ${item.source}：${item.text.slice(0, 220)}`).join('\n') || '- 暂无可用案例片段。'}
`;
}

function renderSourceIndex(scanReport) {
  return `# 来源索引

| 状态 | 类型 | 大小 | 相对路径 | 说明 |
| --- | --- | ---: | --- | --- |
${scanReport.files.map((file) => `| ${file.status} | ${file.category} | ${file.size} | ${file.relativePath.replaceAll('|', '\\|')} | ${file.reason.replaceAll('|', '\\|')} |`).join('\n')}
`;
}

function buildStructuredKnowledge(scanReport, snippets) {
  return {
    'stars.json': STAR_DEFINITIONS.map(([name, keywords, summary], index) => enrichRuleEntry({
      id: `star-${index + 1}-${name}`,
      ruleId: `star-${index + 1}-${name}`,
      type: 'star',
      name,
      keywords,
      summary,
      sourceRefs: findSourceRefs(snippets, [name, ...keywords])
    }, '星曜规则')),
    'palaces.json': PALACE_DEFINITIONS.map(([name, keywords, topic], index) => enrichRuleEntry({
      id: `palace-${index + 1}-${name}`,
      ruleId: `palace-${index + 1}-${name}`,
      type: 'palace',
      name,
      topic,
      keywords,
      summary: `${name}主看${topic}，解读时需结合命身、三方四正、主星辅星与具体问题。`,
      sourceRefs: findSourceRefs(snippets, [name, ...keywords])
    }, '宫位规则')),
    'combinations.json': COMBINATION_DEFINITIONS.map((definition) => enrichRuleEntry({
      ruleId: definition.id,
      type: 'combination',
      ...definition,
      sourceRefs: findSourceRefs(snippets, definition.keywords)
    }, '组合规则')),
    'cases.json': buildCaseEntries(scanReport, snippets),
    'source_map.json': buildSourceMap(scanReport)
  };
}

function enrichRuleEntry(entry, schoolNote) {
  const firstSource = entry.sourceRefs?.[0] || {};
  const sourceId = buildSourceId(firstSource.title || firstSource.category || entry.name || entry.id);
  const sourceExcerpt = firstSource.excerpt || entry.summary || '该规则为内置结构化条目，等待人工校勘。';
  return {
    ...entry,
    ruleId: entry.ruleId || entry.id,
    sourceId,
    sourceExcerpt,
    confidence: firstSource.calibration === 'auto-extracted' ? 0.72 : 0.48,
    calibrationStatus: firstSource.calibration === 'auto-extracted' ? 'auto-extracted-pending-review' : 'built-in-pending-review',
    schoolNotes: [
      schoolNote,
      '紫微斗数不同流派在安星、四化、身宫、辅曜取法上可能存在差异，需人工校勘。'
    ]
  };
}

function findSourceRefs(snippets, keywords) {
  const refs = snippets
    .filter((snippet) => keywords.some((keyword) => (snippet.source + snippet.text).includes(keyword)))
    .slice(0, 5)
    .map((snippet) => ({
      title: snippet.source,
      category: '蒸馏片段',
      excerpt: summarizeText(snippet.text).slice(0, 220),
      calibration: 'auto-extracted'
    }));
  if (refs.length > 0) {
    return refs;
  }
  return [{
    title: '内置原型规则',
    category: '待人工校勘',
    excerpt: '该条目来自项目内置术语表，尚需结合源资料继续人工校勘。',
    calibration: 'built-in-pending-review'
  }];
}

function buildCaseEntries(scanReport, snippets) {
  const caseFiles = (scanReport.files || []).filter((file) => /案例|命盘|紫微/.test(file.relativePath));
  const snippetCases = snippets
    .filter((item) => /案例|命盘|紫微/.test(item.source + item.text))
    .slice(0, 20)
    .map((item, index) => enrichRuleEntry({
      id: `case-snippet-${index + 1}`,
      ruleId: `case-snippet-${index + 1}`,
      type: 'case',
      title: item.source,
      keywords: item.terms.length ? item.terms : ['案例', '命盘'],
      summary: summarizeText(item.text).slice(0, 260),
      sourceRefs: [{
        title: item.source,
        category: '案例片段',
        excerpt: item.text.slice(0, 220),
        calibration: 'auto-extracted'
      }]
    }, '案例规则'));
  const fileCases = caseFiles.slice(0, 80).map((file, index) => ({
    id: `case-file-${index + 1}`,
    ruleId: `case-file-${index + 1}`,
    type: 'case',
    title: file.relativePath,
    keywords: ['案例', '命盘', '紫微'],
    summary: `${file.category}资料，状态：${file.status}；${file.reason}`,
    sourceRefs: [{
      title: file.relativePath,
      category: file.category,
      excerpt: file.reason,
      calibration: file.status === 'extracted' ? 'source-index-extracted' : 'source-index-only'
    }]
  })).map((entry) => enrichRuleEntry(entry, '案例来源索引'));
  return [...snippetCases, ...fileCases];
}

function buildSourceMap(scanReport) {
  return (scanReport.files || []).map((file) => ({
    ruleId: `source-map-${buildSourceId(file.relativePath)}`,
    sourceId: buildSourceId(file.relativePath),
    relativePath: file.relativePath,
    category: file.category,
    status: file.status,
    reason: file.reason,
    size: file.size,
    sourceExcerpt: `${file.category}资料，状态：${file.status}；${file.reason || '保留来源索引，待人工复核。'}`.slice(0, 220),
    confidence: file.status === 'extracted' ? 0.72 : 0.45,
    calibration: file.status === 'extracted' ? 'auto-extracted' : 'index-only',
    calibrationStatus: file.status === 'extracted' ? 'auto-extracted-pending-review' : 'source-index-only',
    schoolNotes: [
      file.status === 'extracted'
        ? '来源文本已本地抽取，仍需结合原始资料人工校勘。'
        : '当前仅建立来源索引，图片、压缩包或解析失败资料需后续 OCR/人工转录。'
    ]
  }));
}

function buildSourceId(value) {
  const normalized = String(value || 'source')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
  return `src-${normalized || 'source'}`;
}

function renderTermSummary(snippets) {
  const counts = new Map();
  for (const snippet of snippets) {
    for (const term of snippet.terms) {
      counts.set(term, (counts.get(term) || 0) + 1);
    }
  }
  const rows = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  if (rows.length === 0) {
    return '- 暂无可统计术语，等待抽取文本生成。';
  }
  return rows.map(([term, count]) => `- ${term}：${count} 个文本片段出现`).join('\n');
}

function summarizeText(text) {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) {
    return '该资料未抽取到可读正文。';
  }
  const firstSentence = cleaned.split(/[。！？.!?]/).find((part) => part.trim().length > 12);
  return `${(firstSentence || cleaned).slice(0, 220)}。`;
}
