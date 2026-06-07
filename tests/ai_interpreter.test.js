import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAIRequestPayload,
  buildAIRequestPreview,
  loadAIConfig,
  requestAIInterpretation
} from '../src/core/aiInterpreter.js';
import { generateAnalysis } from '../src/core/agent.js';

const sampleInput = {
  name: 'AI样例',
  gender: '女',
  calendarType: 'solar',
  birthDate: '1992-05-17',
  birthTime: '09:30',
  birthplace: '上海',
  timezone: 'Asia/Shanghai'
};

test('loadAIConfig requires API key and keeps provider settings configurable', () => {
  assert.throws(
    () => loadAIConfig({}),
    /未配置 AI 解盘 API Key|OPENAI_API_KEY/
  );

  const config = loadAIConfig({
    OPENAI_API_KEY: 'sk-test',
    OPENAI_BASE_URL: 'https://starcasktapi.qzz.io/v1/',
    OPENAI_MODEL: 'gpt5.5',
    OPENAI_REASONING_EFFORT: 'xhigh',
    OPENAI_TIMEOUT_MS: '45000'
  });

  assert.equal(config.baseUrl, 'https://starcasktapi.qzz.io/v1');
  assert.equal(config.model, 'gpt5.5');
  assert.equal(config.reasoningEffort, 'xhigh');
  assert.equal(config.timeoutMs, 45000);
  assert.equal(config.apiKey, 'sk-test');
});

test('buildAIRequestPayload includes chart summary and distilled basis without raw source paths', async () => {
  const analysis = await generateAnalysis(sampleInput, {
    sourceBasis: [
      { title: 'interpretation_rules.md', category: '解读规则', excerpt: '用命宫、身宫与十二宫综合判断。' },
      { title: 'source_index.md', category: '引用来源索引', excerpt: '仅保留资料类别和索引。' }
    ]
  });
  const payload = buildAIRequestPayload({
    analysis,
    question: '我想重点看未来一年的事业选择。',
    config: loadAIConfig({ OPENAI_API_KEY: 'sk-test' })
  });
  const serialized = JSON.stringify(payload);

  assert.equal(payload.model, 'gpt5.5');
  assert.equal(payload.reasoning_effort, 'xhigh');
  assert.match(serialized, /我想重点看未来一年的事业选择/);
  assert.match(serialized, /命宫/);
  assert.match(serialized, /@ziweijs\/core/);
  assert.match(serialized, /fourTransformations/);
  assert.match(serialized, /periods/);
  assert.match(serialized, /interpretation_rules\.md/);
  assert.match(serialized, /检索到的证据链/);
  assert.match(serialized, /命盘观察点/);
  assert.doesNotMatch(serialized, /E:\\\\BaiduNetdiskDownload/);
  assert.doesNotMatch(serialized, /distilled[\\/]+extracted_text/);
});

test('buildAIRequestPreview returns redacted request debug summary without API key', async () => {
  const analysis = await generateAnalysis(sampleInput, {
    sourceBasis: [
      { title: 'chart_rules.md', category: '排盘规则', excerpt: '时辰与十二宫规则摘要。' }
    ]
  });
  const config = loadAIConfig({
    OPENAI_API_KEY: 'preview-secret-value',
    OPENAI_BASE_URL: 'https://starcasktapi.qzz.io/v1',
    OPENAI_MODEL: 'gpt5.5',
    OPENAI_REASONING_EFFORT: 'xhigh',
    OPENAI_TIMEOUT_MS: '45000'
  });
  const preview = buildAIRequestPreview({
    analysis,
    question: '请预览发送给 AI 的事业问题上下文。',
    config
  });
  const serialized = JSON.stringify(preview);

  assert.equal(preview.provider.baseUrl, 'https://starcasktapi.qzz.io/v1');
  assert.equal(preview.provider.model, 'gpt5.5');
  assert.equal(preview.provider.reasoningEffort, 'xhigh');
  assert.equal(preview.provider.timeoutMs, 45000);
  assert.ok(preview.contextStats.promptChars > 0);
  assert.match(serialized, /命盘摘要/);
  assert.match(serialized, /检索到的证据链/);
  assert.doesNotMatch(serialized, /preview-secret-value/);
  assert.doesNotMatch(serialized, /Authorization/);
  assert.doesNotMatch(serialized, /E:\\\\BaiduNetdiskDownload/);
});

test('requestAIInterpretation calls OpenAI-compatible endpoint and appends boundary notice', async () => {
  const analysis = await generateAnalysis(sampleInput, {
    sourceBasis: [
      { title: 'chart_rules.md', category: '排盘规则', excerpt: '时辰与十二宫规则摘要。' }
    ]
  });
  let capturedUrl = '';
  let capturedRequest = null;

  const result = await requestAIInterpretation({
    input: sampleInput,
    question: '请结合命盘看事业和财帛的取舍。',
    analysis
  }, {
    env: {
      OPENAI_API_KEY: 'sk-test',
      OPENAI_BASE_URL: 'https://starcasktapi.qzz.io/v1',
      OPENAI_MODEL: 'gpt5.5',
      OPENAI_REASONING_EFFORT: 'xhigh'
    },
    fetch: async (url, request) => {
      capturedUrl = url;
      capturedRequest = {
        ...request,
        body: JSON.parse(request.body)
      };
      return new Response(JSON.stringify({
        choices: [
          { message: { content: '## AI 解盘\n事业与财帛需结合官禄宫、财帛宫和迁移宫观察。' } }
        ]
      }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
  });

  assert.equal(capturedUrl, 'https://starcasktapi.qzz.io/v1/chat/completions');
  assert.equal(capturedRequest.method, 'POST');
  assert.equal(capturedRequest.headers.Authorization, 'Bearer sk-test');
  assert.equal(capturedRequest.body.model, 'gpt5.5');
  assert.equal(capturedRequest.body.reasoning_effort, 'xhigh');
  assert.match(JSON.stringify(capturedRequest.body), /请结合命盘看事业和财帛/);
  assert.match(JSON.stringify(capturedRequest.body), /检索到的证据链/);
  assert.match(result.markdown, /AI 解盘/);
  assert.match(result.markdown, /仅供传统文化与娱乐参考/);
  assert.ok(Array.isArray(result.evidence));
});

test('requestAIInterpretation rejects empty targeted questions before network call', async () => {
  await assert.rejects(
    () => requestAIInterpretation({ input: sampleInput, question: '   ' }, {
      env: { OPENAI_API_KEY: 'sk-test' },
      fetch: async () => {
        throw new Error('fetch should not be called');
      }
    }),
    /请输入需要 AI 解盘的具体问题/
  );
});
