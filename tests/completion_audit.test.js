import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { buildCompletionAudit } from '../scripts/write-completion-audit.js';

test('buildCompletionAudit reports golden cases, structured schema, AI preview, and HTML export evidence', async () => {
  const root = await mkdtemp(join(tmpdir(), 'tianji-audit-'));
  const distilledDir = join(root, 'distilled');
  const structuredDir = join(distilledDir, 'structured');
  const verificationDir = join(root, 'verification');
  const goldenDir = join(verificationDir, 'golden_cases');
  const evalDir = join(verificationDir, 'eval');
  const samplesDir = join(verificationDir, 'samples');

  await mkdir(structuredDir, { recursive: true });
  await mkdir(goldenDir, { recursive: true });
  await mkdir(evalDir, { recursive: true });
  await mkdir(samplesDir, { recursive: true });
  await mkdir(join(root, 'src', 'core'), { recursive: true });
  await mkdir(join(root, 'src', 'client'), { recursive: true });

  const enrichedRule = {
    ruleId: 'star-ziwei',
    sourceId: 'source-001',
    sourceExcerpt: '紫微星为斗数主星之一。',
    confidence: 0.82,
    calibrationStatus: 'auto-extracted',
    schoolNotes: '待人工校勘'
  };
  for (const name of ['stars', 'palaces', 'combinations', 'cases']) {
    await writeFile(join(structuredDir, `${name}.json`), JSON.stringify([enrichedRule]), 'utf8');
  }
  await writeFile(join(structuredDir, 'source_map.json'), JSON.stringify([{ ...enrichedRule, relativePath: 'source.docx' }]), 'utf8');
  await writeFile(join(distilledDir, 'source_index.json'), JSON.stringify({
    summary: { totalFiles: 3, extractedFiles: 2, failedFiles: 1, indexOnlyFiles: 0 }
  }), 'utf8');

  await writeFile(join(goldenDir, 'golden_results.json'), JSON.stringify([
    {
      id: 'golden-01',
      input: { birthDate: '1992-05-17' },
      expectedChartFields: { palaceCount: 12 },
      actualChartFields: { palaceCount: 12 },
      differences: [],
      calibrationStatus: 'engine-baseline-match-pending-source-review',
      reviewConclusion: '待人工校勘'
    }
  ]), 'utf8');
  await writeFile(join(goldenDir, 'golden_summary.md'), '# golden summary', 'utf8');
  await writeFile(join(evalDir, 'eval_results.json'), JSON.stringify([{ ok: true, evidenceCount: 2 }]), 'utf8');
  await writeFile(join(samplesDir, 'sample_results.json'), JSON.stringify([{ ok: true }]), 'utf8');
  await writeFile(join(verificationDir, 'client_smoke.json'), JSON.stringify({
    ok: true,
    historyCount: 1,
    exportedPath: join(verificationDir, 'sample.md'),
    exportedHtmlPath: join(verificationDir, 'sample.html'),
    requiredSections: []
  }), 'utf8');
  await writeFile(join(root, 'src', 'core', 'aiInterpreter.js'), 'export function buildAIRequestPreview() {}', 'utf8');
  await writeFile(join(root, 'src', 'core', 'history.js'), 'export function exportHtml() {}', 'utf8');
  await writeFile(join(root, 'src', 'client', 'index.html'), '<section id="settingsPanel"></section><div id="relationBoard"></div><div id="fourTransformationsView"></div><div id="majorPeriodsView"></div><input id="historySearch" /><button id="exportHtmlBtn"></button>', 'utf8');

  const { content, summaries } = await buildCompletionAudit({ rootDir: root, distilledDir, verificationDir });

  assert.match(content, /golden cases/);
  assert.match(content, /结构化 schema/);
  assert.match(content, /AI 请求预览/);
  assert.match(content, /HTML 导出/);
  assert.equal(summaries.golden.total, 1);
  assert.equal(summaries.schema.ok, true);
  assert.equal(summaries.client.htmlExport, true);
  assert.equal(summaries.ai.hasPreview, true);
});
