import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { buildGoldenCases, runGoldenCases } from '../src/core/goldenCases.js';

test('buildGoldenCases creates at least 10 auditable chart calibration cases', () => {
  const cases = buildGoldenCases();

  assert.ok(cases.length >= 10);
  assert.ok(cases.every((item) => item.id && item.input && item.sourceReference));
  assert.ok(cases.every((item) => item.expectedChartFields));
  assert.ok(cases.some((item) => item.input.calendarType === 'lunar'));
  assert.ok(cases.some((item) => /子时|边界|真太阳时|闰月/.test(item.auditFocus)));
});

test('runGoldenCases writes inputs, expected fields, actual output, diffs, and audit summary', async () => {
  const outputDir = await mkdtemp(join(tmpdir(), 'tianji-golden-'));
  const summary = await runGoldenCases({ outputDir, distilledDir: 'distilled' });
  const files = await readdir(outputDir);
  const results = JSON.parse(await readFile(join(outputDir, 'golden_results.json'), 'utf8'));
  const report = await readFile(join(outputDir, 'golden_summary.md'), 'utf8');

  assert.equal(summary.total, buildGoldenCases().length);
  assert.ok(summary.total >= 10);
  assert.equal(results.length, summary.total);
  assert.ok(results.every((item) => item.input && item.expectedChartFields && item.actualChartFields));
  assert.ok(results.every((item) => Array.isArray(item.differences)));
  assert.ok(results.every((item) => item.calibrationStatus));
  assert.ok(files.filter((name) => name.endsWith('.json')).length >= summary.total + 1);
  assert.match(report, /golden case/);
  assert.match(report, /流派差异|待人工校勘/);
  assert.match(report, /仅供传统文化与娱乐参考/);
});
