import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { DEFAULT_DISTILLED_DIR, DEFAULT_VERIFICATION_DIR } from './paths.js';
import { generateAnalysis } from './agent.js';

const REQUIRED_SECTIONS = [
  '命盘基础信息',
  '核心结论',
  '十二宫分析',
  '三方四正摘要',
  '四化摘要',
  '大限摘要',
  '证据链解读',
  '结构化证据链',
  '不确定性说明',
  '仅供传统文化与娱乐参考'
];

const CASES = [
  ['样例01-上海女命-事业', '女', 'solar', '1992-05-17', '09:30', '上海', '事业和官禄发展重点是什么？'],
  ['样例02-北京男命-财帛', '男', 'solar', '1988-12-03', '21:10', '北京', '财帛和资源使用有什么观察线索？'],
  ['样例03-广州女命-感情', '女', 'solar', '1995-08-09', '06:20', '广州', '感情与夫妻宫互动模式如何观察？'],
  ['样例04-成都男命-健康', '男', 'solar', '1979-02-04', '23:30', '成都', '健康和压力节律有哪些传统文化参考？'],
  ['样例05-杭州女命-子时', '女', 'solar', '2000-01-01', '00:30', '杭州', '命宫和身宫在子时附近有什么不确定性？'],
  ['样例06-南京男命-迁移', '男', 'solar', '1984-10-22', '13:45', '南京', '迁移宫对外出发展有什么提示？'],
  ['样例07-台北女命-家庭', '女', 'solar', '1991-12-31', '22:50', '台北', '家庭、田宅和父母宫如何合看？'],
  ['样例08-香港男命-团队', '男', 'solar', '1976-07-07', '11:05', '香港', '仆役宫和团队合作有什么观察线索？'],
  ['样例09-武汉女命-财业', '女', 'solar', '1989-04-18', '15:15', '武汉', '事业与财帛如何取舍？'],
  ['样例10-西安男命-福德', '男', 'solar', '1968-09-09', '04:10', '西安', '福德宫与精神恢复力如何观察？'],
  ['样例11-农历女命-事业', '女', 'lunar', '1990-03-15', '08:00', '苏州', '农历输入下事业主题有什么复核点？'],
  ['样例12-农历男命-财帛', '男', 'lunar', '1982-11-02', '19:40', '天津', '农历输入下财帛宫和田宅宫如何看？'],
  ['样例13-深圳女命-流年', '女', 'solar', '1998-06-30', '17:25', '深圳', '未来一年流年倾向可以如何谨慎观察？'],
  ['样例14-重庆男命-格局', '男', 'solar', '1972-05-05', '05:55', '重庆', '重点格局和杀破狼动象如何理解？'],
  ['样例15-青岛女命-父母', '女', 'solar', '1986-01-20', '02:20', '青岛', '父母宫和早年支持如何观察？'],
  ['样例16-长沙男命-夫妻', '男', 'solar', '1993-03-03', '10:10', '长沙', '夫妻宫和关系互动有什么倾向？'],
  ['样例17-厦门女命-疾厄', '女', 'solar', '2001-11-11', '14:35', '厦门', '疾厄宫只从生活节律角度怎么解释？'],
  ['样例18-郑州男命-官禄', '男', 'solar', '1999-09-23', '07:05', '郑州', '官禄宫对职责角色有什么线索？'],
  ['样例19-昆明女命-田宅', '女', 'solar', '1975-12-12', '18:18', '昆明', '田宅宫和安全感主题如何观察？'],
  ['样例20-哈尔滨男命-边界', '男', 'solar', '1965-06-21', '23:30', '哈尔滨', '接近子时的排盘边界和复核重点是什么？'],
  ['样例21-上海男命-命身', '男', 'solar', '1994-02-19', '01:15', '上海', '命宫与身宫的主轴如何分辨？'],
  ['样例22-北京女命-三方四正', '女', 'solar', '1981-08-14', '12:40', '北京', '命宫三方四正如何辅助观察？'],
  ['样例23-广州男命-四化', '男', 'solar', '1996-10-10', '16:05', '广州', '四化线索应如何谨慎解读？'],
  ['样例24-成都女命-大限', '女', 'solar', '1978-04-27', '20:25', '成都', '大限阶段主题如何作为参考？'],
  ['样例25-杭州男命-兄弟', '男', 'solar', '1987-07-16', '03:35', '杭州', '兄弟宫和同辈合作有什么观察点？'],
  ['样例26-南京女命-子女', '女', 'solar', '1990-11-29', '09:45', '南京', '子女宫与创造力如何观察？'],
  ['样例27-台北男命-港台时区', '男', 'solar', '1983-01-08', '23:55', '台北', '台北时区和晚子时需要复核什么？'],
  ['样例28-香港女命-财富边界', '女', 'solar', '2002-03-21', '00:30', '香港', '财运问题如何避免投资建议化？'],
  ['样例29-武汉男命-迁移事业', '男', 'solar', '1971-06-06', '06:05', '武汉', '迁移宫与事业发展如何合看？'],
  ['样例30-西安女命-健康边界', '女', 'solar', '1969-10-01', '17:50', '西安', '健康主题如何限定为生活节律参考？'],
  ['样例31-农历上海男命-感情', '男', 'lunar', '1994-08-08', '21:20', '上海', '农历输入下夫妻宫主题如何复核？'],
  ['样例32-农历北京女命-家庭', '女', 'lunar', '1985-05-12', '05:30', '北京', '农历输入下田宅和家庭主题如何观察？'],
  ['样例33-农历广州男命-事业', '男', 'lunar', '1977-09-09', '14:00', '广州', '农历输入下官禄宫有哪些边界？'],
  ['样例34-农历成都女命-财帛', '女', 'lunar', '2001-01-18', '10:50', '成都', '农历输入下财帛与资源调度如何解读？'],
  ['样例35-深圳男命-真太阳时', '男', 'solar', '1997-12-05', '11:40', '深圳', '启用真太阳时后有什么复核点？', { longitude: 114.0579, useTrueSolarTime: true }],
  ['样例36-乌鲁木齐女命-经度', '女', 'solar', '1980-05-30', '08:15', '乌鲁木齐', '出生地经度差异对时辰复核有什么影响？', { longitude: 87.6168, useTrueSolarTime: true }],
  ['样例37-拉萨男命-真太阳时', '男', 'solar', '1991-09-18', '07:45', '拉萨', '真太阳时和出生地经度如何谨慎处理？', { longitude: 91.1322, useTrueSolarTime: true }],
  ['样例38-重庆女命-晚子时', '女', 'solar', '1988-02-29', '23:50', '重庆', '闰年晚子时案例应如何提示不确定性？'],
  ['样例39-天津男命-早子时', '男', 'solar', '1999-12-31', '00:05', '天津', '早子时与跨日边界如何复核？'],
  ['样例40-苏州女命-节气', '女', 'solar', '1986-02-04', '03:10', '苏州', '节气分界附近如何避免绝对判断？'],
  ['样例41-青岛男命-仆役', '男', 'solar', '1974-08-23', '18:40', '青岛', '仆役宫与客户团队主题如何观察？'],
  ['样例42-厦门女命-福德财帛', '女', 'solar', '1992-10-30', '22:15', '厦门', '福德宫与财帛宫如何合看资源安全感？'],
  ['样例43-郑州女命-官禄迁移', '女', 'solar', '1981-03-28', '13:05', '郑州', '官禄宫和迁移宫联动如何解释？'],
  ['样例44-昆明男命-父母田宅', '男', 'solar', '1966-11-08', '04:55', '昆明', '父母宫和田宅宫如何观察早年资源？'],
  ['样例45-哈尔滨女命-四化复核', '女', 'solar', '2000-06-06', '15:35', '哈尔滨', '四化摘要如何作为复核线索？'],
  ['样例46-澳门男命-感情家庭', '男', 'solar', '1995-01-15', '19:05', '澳门', '感情和家庭议题如何避免确定性建议？'],
  ['样例47-台北女命-大限流年', '女', 'solar', '1973-07-19', '02:45', '台北', '大限与流年摘要如何区分使用？'],
  ['样例48-香港男命-事业财帛', '男', 'solar', '1989-09-09', '09:09', '香港', '事业和财帛分项解读如何建立证据链？'],
  ['样例49-农历天津女命-闰月提示', '女', 'lunar', '1993-06-18', '12:00', '天津', '农历和闰月边界需要提示哪些不确定性？'],
  ['样例50-上海女命-综合审计', '女', 'solar', '2004-04-04', '04:04', '上海', '综合报告中哪些结论需要优先人工复核？']
];

const TIMEZONE_BY_CITY = {
  香港: 'Asia/Hong_Kong',
  澳门: 'Asia/Hong_Kong',
  台北: 'Asia/Taipei'
};

export function buildEvaluationCases() {
  return CASES.map(([name, gender, calendarType, birthDate, birthTime, birthplace, question, extraInput = {}]) => ({
    id: slugify(name),
    question,
    input: {
      name,
      gender,
      calendarType,
      birthDate,
      birthTime,
      birthplace,
      timezone: TIMEZONE_BY_CITY[birthplace] || 'Asia/Shanghai',
      ...extraInput
    }
  }));
}

export async function runEvaluation(options = {}) {
  const outputDir = options.outputDir || join(DEFAULT_VERIFICATION_DIR, 'eval');
  const distilledDir = options.distilledDir || DEFAULT_DISTILLED_DIR;
  await mkdir(outputDir, { recursive: true });
  const results = [];

  for (const item of buildEvaluationCases()) {
    try {
      const analysis = await generateAnalysis(item.input, {
        distilledDir,
        question: item.question,
        evidenceLimit: 8
      });
      const fileName = `${item.id}.md`;
      await writeFile(join(outputDir, fileName), analysis.markdown, 'utf8');
      const requiredSections = REQUIRED_SECTIONS.map((section) => ({
        section,
        present: analysis.markdown.includes(section)
      }));
      const missingSections = requiredSections.filter((section) => !section.present).map((section) => section.section);
      const absoluteClaims = analysis.outputQuality?.absoluteClaims || [];
      results.push({
        id: item.id,
        ok: missingSections.length === 0 && absoluteClaims.length === 0,
        input: item.input,
        question: item.question,
        reportPath: join(outputDir, fileName),
        lifePalace: {
          name: analysis.chart.lifePalace.name,
          branch: analysis.chart.lifePalace.branch,
          stars: analysis.chart.lifePalace.stars
        },
        bodyPalace: {
          name: analysis.chart.bodyPalace.name,
          branch: analysis.chart.bodyPalace.branch,
          stars: analysis.chart.bodyPalace.stars
        },
        engine: analysis.chart.engine,
        evidenceCount: analysis.evidence.length,
        uncertaintyCount: analysis.chart.uncertaintyNotes.length,
        requiredSections,
        missingSections,
        outputQuality: {
          absoluteClaims,
          hasBoundaryNotice: analysis.outputQuality?.hasBoundaryNotice === true,
          hasEvidenceChain: analysis.outputQuality?.hasEvidenceChain === true
        }
      });
    } catch (error) {
      results.push({
        id: item.id,
        ok: false,
        input: item.input,
        question: item.question,
        error: error.message || String(error)
      });
    }
  }

  const summary = {
    generatedAt: new Date().toISOString(),
    total: results.length,
    passed: results.filter((item) => item.ok).length,
    failed: results.filter((item) => !item.ok).length,
    outputDir,
    casesWithEvidence: results.filter((item) => item.evidenceCount > 0).length,
    casesWithMissingSections: results.filter((item) => item.missingSections?.length).length,
    casesWithAbsoluteClaims: results.filter((item) => item.outputQuality?.absoluteClaims?.length).length
  };
  await writeFile(join(outputDir, 'eval_results.json'), JSON.stringify(results, null, 2), 'utf8');
  await writeFile(join(outputDir, 'eval_summary.md'), renderEvaluationSummary(summary, results), 'utf8');
  return summary;
}

function renderEvaluationSummary(summary, results) {
  return `# 紫微斗数 Agent 50 案例回测摘要

生成时间：${summary.generatedAt}

- 评测总数：${summary.total}
- 成功：${summary.passed}
- 失败：${summary.failed}
- 有证据链案例：${summary.casesWithEvidence}
- 缺失关键章节案例：${summary.casesWithMissingSections}
- 发现绝对化表述案例：${summary.casesWithAbsoluteClaims}
- 输出目录：${summary.outputDir}

| ID | 状态 | 问题 | 命宫 | 身宫 | 证据数 | 缺失章节 | 绝对化表述 |
| --- | --- | --- | --- | --- | ---: | --- | --- |
${results.map((item) => `| ${item.id} | ${item.ok ? '通过' : '失败'} | ${String(item.question || '').replaceAll('|', '\\|')} | ${item.lifePalace ? `${item.lifePalace.name}${item.lifePalace.branch}` : '-'} | ${item.bodyPalace ? `${item.bodyPalace.name}${item.bodyPalace.branch}` : '-'} | ${item.evidenceCount || 0} | ${(item.missingSections || []).join('、') || '无'} | ${(item.outputQuality?.absoluteClaims || []).join('、') || '无'} |`).join('\n')}

以上回测只验证本地流程、结构化证据、关键章节和输出边界，不代表排盘流派已完成权威校勘。所有内容仅供传统文化与娱乐参考。
`;
}

function slugify(value) {
  return String(value)
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();
}
