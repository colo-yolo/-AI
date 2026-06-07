import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { retrieveEvidence } from '../src/core/retriever.js';
import { buildZiweiChart } from '../src/core/ziwei.js';

test('retrieveEvidence selects structured snippets by question and chart without leaking raw paths', async () => {
  const root = await mkdtemp(join(tmpdir(), 'tianji-retriever-'));
  const structuredDir = join(root, 'structured');
  await mkdir(structuredDir, { recursive: true });
  await writeFile(join(structuredDir, 'stars.json'), JSON.stringify([
    {
      id: 'star-ziwei',
      type: 'star',
      name: '紫微',
      keywords: ['紫微', '主导', '官禄', '事业'],
      summary: '紫微重主导、统筹与责任，落官禄宫时可作为事业观察线索。',
      sourceRefs: [{ title: '天纪笔记', category: '原文摘要', excerpt: '紫微入官禄主责任格局。' }]
    }
  ], null, 2), 'utf8');
  await writeFile(join(structuredDir, 'palaces.json'), JSON.stringify([
    {
      id: 'palace-career',
      type: 'palace',
      name: '官禄宫',
      keywords: ['事业', '职责', '成就', '官禄'],
      topic: '事业路径、职责角色和成就方式',
      summary: '事业主题合看官禄、财帛、迁移与仆役。',
      sourceRefs: [{ title: 'interpretation_rules.md', category: '解读规则', excerpt: '事业与财帛合看官禄、财帛和迁移。' }]
    }
  ], null, 2), 'utf8');
  await writeFile(join(structuredDir, 'combinations.json'), JSON.stringify([]), 'utf8');
  await writeFile(join(structuredDir, 'cases.json'), JSON.stringify([]), 'utf8');
  await writeFile(join(structuredDir, 'source_map.json'), JSON.stringify([
    {
      relativePath: '01 天机道笔记.doc',
      category: 'Word',
      status: 'extracted',
      reason: '测试',
      extractedTextPath: 'E:\\BaiduNetdiskDownload\\天纪训练记录\\distilled\\extracted_text\\secret.txt'
    }
  ], null, 2), 'utf8');

  const chart = buildZiweiChart({
    name: '检索样例',
    gender: '女',
    calendarType: 'solar',
    birthDate: '1992-05-17',
    birthTime: '09:30',
    birthplace: '上海',
    timezone: 'Asia/Shanghai'
  });
  const evidence = await retrieveEvidence({
    distilledDir: root,
    chart,
    question: '我想看事业和财帛怎么取舍。',
    limit: 4
  });
  const serialized = JSON.stringify(evidence);

  assert.ok(evidence.length >= 2);
  assert.equal(evidence[0].score >= evidence[evidence.length - 1].score, true);
  assert.match(serialized, /官禄宫|紫微|事业/);
  assert.doesNotMatch(serialized, /E:\\\\BaiduNetdiskDownload/);
  assert.doesNotMatch(serialized, /extracted_text/);
});
