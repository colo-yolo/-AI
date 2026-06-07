import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { DEFAULT_DISTILLED_DIR, DEFAULT_VERIFICATION_DIR } from '../src/core/paths.js';
import { generateAnalysis } from '../src/core/agent.js';

const sampleDir = join(DEFAULT_VERIFICATION_DIR, 'samples');
await mkdir(sampleDir, { recursive: true });

const samples = [
  {
    name: '样例一-上海女命',
    gender: '女',
    calendarType: 'solar',
    birthDate: '1992-05-17',
    birthTime: '09:30',
    birthplace: '上海',
    timezone: 'Asia/Shanghai'
  },
  {
    name: '样例二-北京男命',
    gender: '男',
    calendarType: 'solar',
    birthDate: '1988-12-03',
    birthTime: '21:10',
    birthplace: '北京',
    timezone: 'Asia/Shanghai'
  },
  {
    name: '样例三-广州女命',
    gender: '女',
    calendarType: 'solar',
    birthDate: '2001-01-28',
    birthTime: '00:20',
    birthplace: '广州',
    timezone: 'Asia/Shanghai'
  }
];

const results = [];
for (const input of samples) {
  try {
    const result = await generateAnalysis(input, { distilledDir: DEFAULT_DISTILLED_DIR });
    const fileName = `${input.name}.md`.replace(/[\\/:*?"<>|]+/g, '_');
    const path = join(sampleDir, fileName);
    await writeFile(path, result.markdown, 'utf8');
    results.push({ input, ok: true, path });
    console.log(`样例完成: ${path}`);
  } catch (error) {
    results.push({ input, ok: false, error: error.message });
    console.error(`样例失败: ${input.name}: ${error.message}`);
  }
}

await writeFile(join(sampleDir, 'sample_results.json'), JSON.stringify(results, null, 2), 'utf8');

if (results.some((item) => !item.ok)) {
  process.exitCode = 1;
}
