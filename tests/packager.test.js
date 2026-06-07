import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import {
  buildCompressArchiveCommand,
  buildPackagedAppPackage,
  createPackLayout,
  createPortableZipWithRetry
} from '../scripts/pack-local-dir.js';

test('createPackLayout returns expected Windows unpacked paths', async () => {
  const root = await mkdtemp(join(tmpdir(), 'tianji-pack-'));
  const layout = createPackLayout(root, '天纪紫微斗数AI');

  assert.equal(layout.releaseDir, join(root, 'release'));
  assert.equal(layout.outDir, join(root, 'release', 'win-unpacked'));
  assert.equal(layout.appDir, join(root, 'release', 'win-unpacked', 'resources', 'app'));
  assert.equal(layout.sourceExe, join(root, 'node_modules', 'electron', 'dist', 'electron.exe'));
  assert.equal(layout.targetExe, join(root, 'release', 'win-unpacked', '天纪紫微斗数AI.exe'));
  assert.equal(layout.portableZip, join(root, 'release', '天纪紫微斗数AI-0.1.0-win-portable.zip'));
});

test('buildCompressArchiveCommand quotes paths for PowerShell', () => {
  const command = buildCompressArchiveCommand(
    "E:\\path with space\\天纪AI\\release\\win-unpacked",
    "E:\\path with space\\天纪AI\\release\\天纪's.zip"
  );

  assert.match(command, /Compress-Archive/);
  assert.match(command, /\$ErrorActionPreference = 'Stop'/);
  assert.match(command, /-LiteralPath 'E:\\path with space\\天纪AI\\release\\win-unpacked'/);
  assert.match(command, /-DestinationPath 'E:\\path with space\\天纪AI\\release\\天纪''s\.zip'/);
});

test('buildPackagedAppPackage includes runtime Ziwei and parser dependencies', () => {
  const appPackage = buildPackagedAppPackage();

  assert.equal(appPackage.dependencies['@ziweijs/core'], '^0.3.0');
  assert.equal(appPackage.dependencies.mammoth, '1.12.0');
  assert.equal(appPackage.dependencies['lunar-typescript'], '1.7.3');
});

test('createPortableZipWithRetry retries transient compression failures', async () => {
  const root = await mkdtemp(join(tmpdir(), 'tianji-pack-retry-'));
  const layout = createPackLayout(root, '天纪紫微斗数AI');
  let attempts = 0;

  await createPortableZipWithRetry(layout, async () => {
    attempts += 1;
    if (attempts < 3) {
      throw new Error('The process cannot access the file because it is being used by another process.');
    }
  }, { attempts: 4, delayMs: 1 });

  assert.equal(attempts, 3);
});
