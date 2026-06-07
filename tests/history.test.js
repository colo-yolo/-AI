import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { saveHistoryRecord, listHistoryRecords, exportMarkdown, exportHtml } from '../src/core/history.js';

test('history module saves records and exports markdown', async () => {
  const dataDir = join(tmpdir(), `tianji-history-${Date.now()}`);
  await mkdir(dataDir, { recursive: true });
  const record = await saveHistoryRecord(dataDir, {
    input: { name: '历史样例', birthDate: '2000-01-01' },
    markdown: '# 历史样例\n\n仅供传统文化与娱乐参考。'
  });

  const records = await listHistoryRecords(dataDir);
  assert.equal(records.length, 1);
  assert.equal(records[0].id, record.id);

  const exported = await exportMarkdown(dataDir, record.id);
  const text = await readFile(exported.path, 'utf8');
  assert.match(text, /历史样例/);
  assert.match(text, /仅供传统文化与娱乐参考/);

  const htmlExported = await exportHtml(dataDir, record.id);
  const html = await readFile(htmlExported.path, 'utf8');
  assert.match(html, /<!doctype html>/);
  assert.match(html, /历史样例/);
  assert.match(html, /仅供传统文化与娱乐参考/);
});
