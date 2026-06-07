import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { distillKnowledge } from '../src/core/distiller.js';

test('distillKnowledge writes separated summaries, extracted rules, and reasoning flow artifacts', async () => {
  const root = await mkdtemp(join(tmpdir(), 'tianji-distill-'));
  const textPath = join(root, 'source.txt');
  await writeFile(textPath, '紫微斗数以命宫身宫为核心，结合财帛宫、官禄宫、夫妻宫、疾厄宫解读。案例强调不可绝对化。', 'utf8');
  const scanReport = {
    summary: {
      totalFiles: 1,
      extractedFiles: 1,
      failedFiles: 0,
      indexOnlyFiles: 0,
      parseableFiles: 1
    },
    files: [
      {
        relativePath: 'source.txt',
        category: '文本',
        status: 'extracted',
        reason: '测试来源',
        size: 42,
        extractedTextPath: textPath
      }
    ]
  };

  const written = await distillKnowledge(scanReport, root);
  const names = written.map((item) => item.fileName);

  assert.ok(names.includes('original_summaries.md'));
  assert.ok(names.includes('extracted_rules.md'));
  assert.ok(names.includes('reasoning_flow.md'));
  assert.ok(names.includes('structured/stars.json'));
  assert.ok(names.includes('structured/palaces.json'));
  assert.ok(names.includes('structured/combinations.json'));
  assert.ok(names.includes('structured/cases.json'));
  assert.ok(names.includes('structured/source_map.json'));

  const summaries = await readFile(join(root, 'original_summaries.md'), 'utf8');
  const rules = await readFile(join(root, 'extracted_rules.md'), 'utf8');
  const chartRules = await readFile(join(root, 'chart_rules.md'), 'utf8');
  const flow = await readFile(join(root, 'reasoning_flow.md'), 'utf8');
  const stars = JSON.parse(await readFile(join(root, 'structured', 'stars.json'), 'utf8'));
  const palaces = JSON.parse(await readFile(join(root, 'structured', 'palaces.json'), 'utf8'));
  const combinations = JSON.parse(await readFile(join(root, 'structured', 'combinations.json'), 'utf8'));
  const cases = JSON.parse(await readFile(join(root, 'structured', 'cases.json'), 'utf8'));
  const sourceMap = JSON.parse(await readFile(join(root, 'structured', 'source_map.json'), 'utf8'));

  assert.match(summaries, /原文摘要/);
  assert.match(rules, /规则抽取/);
  assert.match(chartRules, /@ziweijs\/core/);
  assert.match(chartRules, /降级/);
  assert.match(flow, /可执行推理流程/);
  assert.match(flow, /成熟排盘引擎/);
  assert.match(flow, /仅供传统文化与娱乐参考/);
  assert.ok(stars.some((item) => item.name === '紫微' && item.sourceRefs.length > 0));
  assert.ok(stars.every((item) => item.ruleId && item.sourceId && item.sourceExcerpt && item.confidence && item.calibrationStatus && Array.isArray(item.schoolNotes)));
  assert.ok(palaces.some((item) => item.name === '官禄宫' && /事业/.test(item.topic)));
  assert.ok(palaces.every((item) => item.ruleId && item.sourceId && item.sourceExcerpt && item.confidence && item.calibrationStatus && Array.isArray(item.schoolNotes)));
  assert.ok(combinations.some((item) => item.name === '事业财帛三方四正'));
  assert.ok(combinations.every((item) => item.ruleId && item.sourceId && item.sourceExcerpt && item.confidence && item.calibrationStatus && Array.isArray(item.schoolNotes)));
  assert.ok(cases.length >= 1);
  assert.ok(cases.every((item) => item.ruleId && item.sourceId && item.sourceExcerpt && item.confidence && item.calibrationStatus && Array.isArray(item.schoolNotes)));
  assert.ok(sourceMap.some((item) => item.relativePath === 'source.txt'));
  assert.ok(sourceMap.every((item) => item.ruleId && item.sourceId && item.sourceExcerpt && item.confidence && item.calibrationStatus && Array.isArray(item.schoolNotes)));
  assert.ok(sourceMap.every((item) => !String(item.extractedTextPath || '').includes('extracted_text')));
});
