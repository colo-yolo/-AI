import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { decodeTextBuffer, extractTextFromFile } from '../src/core/extractors.js';

test('decodeTextBuffer decodes legacy GB18030 Chinese text from office conversions', () => {
  const gb18030Bytes = Buffer.from([0xcc, 0xec, 0xbc, 0xcd, 0xd7, 0xcf, 0xce, 0xa2]);

  assert.equal(decodeTextBuffer(gb18030Bytes), '天纪紫微');
});

test('decodeTextBuffer falls back when utf8 decoding produces many replacement characters', () => {
  const gbkTextBytes = Buffer.from([
    0xcb, 0xc4, 0xd6, 0xf9, 0xc1, 0xf9, 0xc9, 0xf1, 0xd3, 0xc3, 0xb7, 0xa8
  ]);

  assert.equal(decodeTextBuffer(gbkTextBytes), '四柱六神用法');
});

test('extractTextFromFile decodes legacy encoded txt files', async () => {
  const root = await mkdtemp(join(tmpdir(), 'tianji-text-'));
  const filePath = join(root, 'legacy.txt');
  await writeFile(filePath, Buffer.from([
    0xcb, 0xc4, 0xd6, 0xf9, 0xc1, 0xf9, 0xc9, 0xf1, 0xd3, 0xc3, 0xb7, 0xa8
  ]));

  assert.equal(await extractTextFromFile(filePath), '四柱六神用法');
});
