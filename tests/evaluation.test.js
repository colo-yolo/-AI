import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { buildEvaluationCases, runEvaluation } from '../src/core/evaluation.js';

test('buildEvaluationCases covers at least 50 varied local chart scenarios', () => {
  const cases = buildEvaluationCases();
  const ids = new Set(cases.map((item) => item.id));
  const genders = new Set(cases.map((item) => item.input.gender));
  const calendars = new Set(cases.map((item) => item.input.calendarType));
  const timezones = new Set(cases.map((item) => item.input.timezone));
  const times = cases.map((item) => item.input.birthTime);

  assert.ok(cases.length >= 50);
  assert.equal(ids.size, cases.length);
  assert.ok(genders.has('男'));
  assert.ok(genders.has('女'));
  assert.ok(calendars.has('solar'));
  assert.ok(calendars.has('lunar'));
  assert.ok(timezones.has('Asia/Shanghai'));
  assert.ok(timezones.has('Asia/Hong_Kong'));
  assert.ok(timezones.has('Asia/Taipei'));
  assert.ok(times.includes('23:30'));
  assert.ok(times.includes('00:30'));
  assert.ok(cases.some((item) => /事业|官禄/.test(item.question)));
  assert.ok(cases.some((item) => /感情|夫妻/.test(item.question)));
});

test('runEvaluation writes 50-case results, markdown reports, and evidence counts', async () => {
  const outputDir = await mkdtemp(join(tmpdir(), 'tianji-eval-'));
  const summary = await runEvaluation({
    outputDir,
    distilledDir: 'distilled'
  });
  const files = await readdir(outputDir);
  const results = JSON.parse(await readFile(join(outputDir, 'eval_results.json'), 'utf8'));
  const report = await readFile(join(outputDir, 'eval_summary.md'), 'utf8');

  assert.equal(summary.total, buildEvaluationCases().length);
  assert.equal(summary.failed, 0);
  assert.ok(summary.total >= 50);
  assert.equal(results.length, summary.total);
  assert.ok(results.every((item) => item.ok && item.evidenceCount >= 1));
  assert.ok(results.every((item) => item.requiredSections.every((section) => section.present)));
  assert.ok(results.every((item) => item.outputQuality.absoluteClaims.length === 0));
  assert.ok(files.filter((name) => name.endsWith('.md')).length >= summary.total);
  assert.match(report, /评测总数/);
  assert.match(report, /仅供传统文化与娱乐参考/);
});
