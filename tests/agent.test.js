import test from 'node:test';
import assert from 'node:assert/strict';
import { generateAnalysis } from '../src/core/agent.js';

test('generateAnalysis returns Chinese report sections, source basis, and boundary notice', async () => {
  const result = await generateAnalysis({
    name: '示例乙',
    gender: '男',
    calendarType: 'solar',
    birthDate: '1988-12-03',
    birthTime: '21:10',
    birthplace: '北京',
    timezone: 'Asia/Shanghai'
  }, {
    distilledDir: 'distilled',
    sourceBasis: [
      { title: 'chart_rules.md', category: '排盘规则' },
      { title: 'interpretation_rules.md', category: '解读规则' }
    ]
  });

  assert.equal(result.chart.profile.name, '示例乙');
  assert.match(result.markdown, /命盘基础信息/);
  assert.match(result.markdown, /核心结论/);
  assert.match(result.markdown, /排盘引擎/);
  assert.match(result.markdown, /@ziweijs\/core/);
  assert.match(result.markdown, /十二宫分析/);
  assert.match(result.markdown, /三方四正摘要/);
  assert.match(result.markdown, /四化摘要/);
  assert.match(result.markdown, /大限摘要/);
  assert.match(result.markdown, /事业与财帛/);
  assert.match(result.markdown, /感情与家庭/);
  assert.match(result.markdown, /健康与身心/);
  assert.match(result.markdown, /证据链解读/);
  assert.match(result.markdown, /结构化证据链/);
  assert.match(result.markdown, /命盘观察点/);
  assert.match(result.markdown, /蒸馏资料依据/);
  assert.match(result.markdown, /流派差异/);
  assert.match(result.markdown, /复核建议/);
  assert.match(result.markdown, /主要依据/);
  assert.match(result.markdown, /仅供传统文化与娱乐参考/);
  assert.doesNotMatch(result.markdown, /undefined/);
  assert.deepEqual(result.outputQuality.absoluteClaims, []);
  assert.ok(Array.isArray(result.evidence));
  assert.ok(result.evidence.length > 0);
});

test('generateAnalysis loads expanded distilled source basis by default', async () => {
  const result = await generateAnalysis({
    name: '示例丙',
    gender: '女',
    calendarType: 'solar',
    birthDate: '1995-08-09',
    birthTime: '06:20',
    birthplace: '杭州',
    timezone: 'Asia/Shanghai'
  }, {
    distilledDir: 'distilled'
  });

  const titles = result.sourceBasis.map((source) => source.title);
  assert.ok(titles.includes('original_summaries.md'));
  assert.ok(titles.includes('extracted_rules.md'));
  assert.ok(titles.includes('reasoning_flow.md'));
});
