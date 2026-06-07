import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { scanSourceDirectory } from '../src/core/scanner.js';

test('scanSourceDirectory returns inventory, parse status, and summary counts', async () => {
  const root = join(tmpdir(), `tianji-scan-${Date.now()}`);
  await mkdir(join(root, 'nested'), { recursive: true });
  await writeFile(join(root, 'note.txt'), '紫微斗数 命宫');
  await writeFile(join(root, 'nested', 'image.png'), Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  await writeFile(join(root, 'nested', 'archive.rar'), 'binary');

  const report = await scanSourceDirectory(root, { extractText: false });

  assert.equal(report.root, root);
  assert.equal(report.summary.totalFiles, 3);
  assert.equal(report.summary.byExtension['.txt'], 1);
  assert.equal(report.summary.byExtension['.png'], 1);
  assert.equal(report.summary.parseableFiles, 1);
  assert.equal(report.summary.indexOnlyFiles, 2);
  assert.equal(report.files.find((file) => file.name === 'note.txt').status, 'parseable');
  assert.match(report.files.find((file) => file.name === 'archive.rar').reason, /压缩包/);
});

test('scanSourceDirectory does not use the pdf-parse debug entrypoint for pdf extraction', async () => {
  const root = join(tmpdir(), `tianji-pdf-scan-${Date.now()}`);
  await mkdir(root, { recursive: true });
  await writeFile(join(root, 'broken.pdf'), '%PDF-1.4\nnot a complete pdf');

  const report = await scanSourceDirectory(root, { extractText: true });
  const pdf = report.files.find((file) => file.name === 'broken.pdf');

  assert.equal(pdf.status, 'failed');
  assert.doesNotMatch(pdf.reason, /test[\\/]data[\\/]05-versions-space\.pdf/);
});
