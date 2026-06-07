import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { DEFAULT_DISTILLED_DIR, DEFAULT_VERIFICATION_DIR } from './paths.js';
import { buildZiweiChart } from './ziwei.js';

const GOLDEN_CASES = [
  ['golden-01-shanghai-solar-career', '上海阳历女命事业校勘', '事业与官禄', '资料案例索引/上海女命样例', {
    name: '上海女命校勘',
    gender: '女',
    calendarType: 'solar',
    birthDate: '1992-05-17',
    birthTime: '09:30',
    birthplace: '上海',
    timezone: 'Asia/Shanghai'
  }, { lifePalace: { name: '命宫', branch: '子' }, bodyPalace: { name: '夫妻宫', branch: '戌' } }],
  ['golden-02-beijing-solar-wealth', '北京阳历男命财帛校勘', '财帛与资源', '资料案例索引/北京男命样例', {
    name: '北京男命校勘',
    gender: '男',
    calendarType: 'solar',
    birthDate: '1988-12-03',
    birthTime: '21:10',
    birthplace: '北京',
    timezone: 'Asia/Shanghai'
  }, { lifePalace: { name: '命宫', branch: '子' }, bodyPalace: { name: '夫妻宫', branch: '戌' } }],
  ['golden-03-guangzhou-zi-hour', '广州子时边界校勘', '子时边界、晚子时', '资料案例索引/广州子时样例', {
    name: '广州女命校勘',
    gender: '女',
    calendarType: 'solar',
    birthDate: '2001-01-28',
    birthTime: '00:20',
    birthplace: '广州',
    timezone: 'Asia/Shanghai'
  }, { lifePalace: { name: '命宫', branch: '巳' }, bodyPalace: { name: '迁移宫', branch: '亥' } }],
  ['golden-04-chengdu-same-life-body', '成都命身同宫校勘', '命身同宫', '资料案例索引/成都男命样例', {
    name: '成都男命校勘',
    gender: '男',
    calendarType: 'solar',
    birthDate: '1976-09-09',
    birthTime: '11:45',
    birthplace: '成都',
    timezone: 'Asia/Shanghai'
  }, { lifePalace: { name: '命宫', branch: '寅' }, bodyPalace: { name: '命宫', branch: '寅' } }],
  ['golden-05-hangzhou-late-zi', '杭州晚子时校勘', '子时边界与时辰复核', '资料案例索引/杭州子时样例', {
    name: '杭州女命校勘',
    gender: '女',
    calendarType: 'solar',
    birthDate: '1999-02-04',
    birthTime: '23:30',
    birthplace: '杭州',
    timezone: 'Asia/Shanghai'
  }, { lifePalace: { name: '命宫', branch: '子' }, bodyPalace: { name: '命宫', branch: '子' } }],
  ['golden-06-nanjing-migration', '南京迁移主题校勘', '迁移宫与外出发展', '资料案例索引/南京男命样例', {
    name: '南京男命校勘',
    gender: '男',
    calendarType: 'solar',
    birthDate: '1965-04-22',
    birthTime: '05:40',
    birthplace: '南京',
    timezone: 'Asia/Shanghai'
  }, { lifePalace: { name: '命宫', branch: '卯' }, bodyPalace: { name: '福德宫', branch: '巳' } }],
  ['golden-07-taipei-family', '台北家庭主题校勘', '田宅、父母、家庭', '资料案例索引/台北女命样例', {
    name: '台北女命校勘',
    gender: '女',
    calendarType: 'solar',
    birthDate: '1982-07-14',
    birthTime: '17:05',
    birthplace: '台北',
    timezone: 'Asia/Taipei'
  }, { lifePalace: { name: '命宫', branch: '丑' }, bodyPalace: { name: '夫妻宫', branch: '亥' } }],
  ['golden-08-hongkong-team', '香港团队合作校勘', '仆役宫与团队', '资料案例索引/香港男命样例', {
    name: '香港男命校勘',
    gender: '男',
    calendarType: 'solar',
    birthDate: '1990-11-30',
    birthTime: '01:15',
    birthplace: '香港',
    timezone: 'Asia/Hong_Kong'
  }, { lifePalace: { name: '命宫', branch: '丑' }, bodyPalace: { name: '命宫', branch: '丑' } }],
  ['golden-09-lunar-career', '农历女命事业校勘', '农历输入、事业', '资料案例索引/农历女命样例', {
    name: '农历女命校勘',
    gender: '女',
    calendarType: 'lunar',
    birthDate: '1992-04-15',
    birthTime: '09:30',
    birthplace: '上海',
    timezone: 'Asia/Shanghai'
  }, { lifePalace: { name: '命宫', branch: '子' }, bodyPalace: { name: '财帛宫', branch: '申' } }],
  ['golden-10-true-solar', '真太阳时参数校勘', '真太阳时、经度', '资料案例索引/真太阳时样例', {
    name: '真太阳时校勘',
    gender: '男',
    calendarType: 'solar',
    birthDate: '1994-10-10',
    birthTime: '08:05',
    birthplace: '西安',
    timezone: 'Asia/Shanghai',
    longitude: '108.9398',
    useTrueSolarTime: 'on'
  }, { lifePalace: { name: '命宫' }, engineProvider: '@ziweijs/core' }]
];

export function buildGoldenCases() {
  return GOLDEN_CASES.map(([id, title, auditFocus, sourceReference, input, expectedChartFields]) => ({
    id,
    title,
    auditFocus,
    sourceReference: {
      category: '蒸馏案例索引',
      title: sourceReference,
      calibrationStatus: 'engine-baseline-pending-source-review',
      note: '当前为成熟排盘引擎回归基线，需后续人工对照源资料中的明确命盘案例。'
    },
    input,
    expectedChartFields: {
      engineProvider: '@ziweijs/core',
      palaceCount: 12,
      fourTransformationsMin: 1,
      majorPeriodsMin: 1,
      ...expectedChartFields
    }
  }));
}

export async function runGoldenCases(options = {}) {
  const outputDir = options.outputDir || join(DEFAULT_VERIFICATION_DIR, 'golden_cases');
  await mkdir(outputDir, { recursive: true });
  const cases = buildGoldenCases();
  const results = cases.map((item) => evaluateGoldenCase(item));

  for (const result of results) {
    await writeFile(join(outputDir, `${result.id}.json`), JSON.stringify(result, null, 2), 'utf8');
  }
  await writeFile(join(outputDir, 'golden_results.json'), JSON.stringify(results, null, 2), 'utf8');
  await writeFile(join(outputDir, 'golden_summary.md'), renderGoldenSummary(results, outputDir, options.distilledDir || DEFAULT_DISTILLED_DIR), 'utf8');

  return {
    outputDir,
    total: results.length,
    passed: results.filter((item) => item.differences.length === 0).length,
    needsReview: results.filter((item) => item.differences.length > 0 || item.calibrationStatus !== 'source-verified').length
  };
}

function evaluateGoldenCase(item) {
  const chart = buildZiweiChart(item.input);
  const actualChartFields = extractComparableFields(chart);
  const differences = diffExpectedFields(item.expectedChartFields, actualChartFields);
  return {
    id: item.id,
    title: item.title,
    auditFocus: item.auditFocus,
    sourceReference: item.sourceReference,
    input: item.input,
    expectedChartFields: item.expectedChartFields,
    actualChartFields,
    differences,
    calibrationStatus: differences.length ? 'needs-manual-review' : 'engine-baseline-match-pending-source-review',
    reviewConclusion: differences.length
      ? '成熟库输出与当前基线字段存在差异，需人工对照源资料，不强行覆盖。'
      : '成熟库输出与当前基线字段一致；仍需源资料明确案例做人工校勘。'
  };
}

function extractComparableFields(chart) {
  return {
    engineProvider: chart.engine?.provider,
    engineVersion: chart.engine?.version,
    calendarType: chart.profile.calendarType,
    lifePalace: {
      name: chart.lifePalace?.name,
      branch: chart.lifePalace?.branch,
      stars: chart.lifePalace?.stars || []
    },
    bodyPalace: {
      name: chart.bodyPalace?.name,
      branch: chart.bodyPalace?.branch,
      stars: chart.bodyPalace?.stars || []
    },
    palaceCount: chart.palaces?.length || 0,
    palaceNames: chart.palaces?.map((palace) => palace.name) || [],
    majorStars: [...new Set((chart.palaces || []).flatMap((palace) => palace.starDetails || [])
      .filter((star) => star.category === 'major')
      .map((star) => star.name))],
    supportStars: [...new Set((chart.palaces || []).flatMap((palace) => palace.starDetails || [])
      .filter((star) => star.category === 'minor')
      .map((star) => star.name))],
    fourTransformationsCount: chart.fourTransformations?.length || 0,
    majorPeriodsCount: chart.periods?.major?.length || 0,
    yearlyHoroscopeCount: chart.periods?.horoscope?.length || 0
  };
}

function diffExpectedFields(expected, actual) {
  const diffs = [];
  comparePath(expected, actual, '', diffs);
  if (expected.fourTransformationsMin !== undefined && actual.fourTransformationsCount < expected.fourTransformationsMin) {
    diffs.push({ field: 'fourTransformationsCount', expected: `>=${expected.fourTransformationsMin}`, actual: actual.fourTransformationsCount });
  }
  if (expected.majorPeriodsMin !== undefined && actual.majorPeriodsCount < expected.majorPeriodsMin) {
    diffs.push({ field: 'majorPeriodsCount', expected: `>=${expected.majorPeriodsMin}`, actual: actual.majorPeriodsCount });
  }
  return diffs.filter((diff) => !['fourTransformationsMin', 'majorPeriodsMin'].includes(diff.field));
}

function comparePath(expected, actual, path, diffs) {
  for (const [key, expectedValue] of Object.entries(expected || {})) {
    if (key.endsWith('Min')) continue;
    const field = path ? `${path}.${key}` : key;
    const actualValue = actual?.[key];
    if (expectedValue && typeof expectedValue === 'object' && !Array.isArray(expectedValue)) {
      comparePath(expectedValue, actualValue, field, diffs);
    } else if (actualValue !== expectedValue) {
      diffs.push({ field, expected: expectedValue, actual: actualValue });
    }
  }
}

function renderGoldenSummary(results, outputDir, distilledDir) {
  return `# golden case 排盘校勘摘要

生成时间：${new Date().toISOString()}

- 输出目录：${outputDir}
- 蒸馏目录：${distilledDir}
- golden case 总数：${results.length}
- 当前基线一致：${results.filter((item) => item.differences.length === 0).length}
- 待人工校勘：${results.length}

| ID | 状态 | 主题 | 命宫 | 身宫 | 差异数 |
| --- | --- | --- | --- | --- | ---: |
${results.map((item) => `| ${item.id} | ${item.calibrationStatus} | ${item.auditFocus} | ${item.actualChartFields.lifePalace.name}${item.actualChartFields.lifePalace.branch} | ${item.actualChartFields.bodyPalace.name}${item.actualChartFields.bodyPalace.branch} | ${item.differences.length} |`).join('\n')}

说明：这些 golden cases 先作为 \`@ziweijs/core\` 主路径的回归基线，并保留资料来源索引、预期字段、实际输出和差异说明。若后续从源资料中人工确认出不同口径，应更新 expected 字段并保留流派差异记录，不强行覆盖成熟库输出。

以上内容仅供传统文化与娱乐参考。
`;
}
