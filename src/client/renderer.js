const form = document.querySelector('#birthForm');
const result = document.querySelector('#result');
const resultTitle = document.querySelector('#resultTitle');
const resultStatus = document.querySelector('#resultStatus');
const saveBtn = document.querySelector('#saveBtn');
const exportBtn = document.querySelector('#exportBtn');
const exportHtmlBtn = document.querySelector('#exportHtmlBtn');
const refreshHistoryBtn = document.querySelector('#refreshHistoryBtn');
const historySearch = document.querySelector('#historySearch');
const historyList = document.querySelector('#historyList');
const aiQuestion = document.querySelector('#aiQuestion');
const aiAskBtn = document.querySelector('#aiAskBtn');
const aiPreviewBtn = document.querySelector('#aiPreviewBtn');
const aiStatus = document.querySelector('#aiStatus');
const aiResult = document.querySelector('#aiResult');
const chartBoard = document.querySelector('#chartBoard');
const relationBoard = document.querySelector('#relationBoard');
const fourTransformationsView = document.querySelector('#fourTransformationsView');
const majorPeriodsView = document.querySelector('#majorPeriodsView');
const evidenceSources = document.querySelector('#evidenceSources');
const topicShortcuts = document.querySelectorAll('.topic-shortcut');

let lastAnalysis = null;
let lastInput = null;
let historyRecords = [];

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  await generate();
});

saveBtn.addEventListener('click', async () => {
  if (!lastAnalysis) {
    setStatus('请先生成分析');
    return;
  }
  const record = await window.tianji.saveHistory({ input: lastInput, markdown: lastAnalysis.markdown });
  setStatus(`已保存：${record.id}`);
  await loadHistory();
});

exportBtn.addEventListener('click', async () => {
  if (!lastAnalysis) {
    setStatus('请先生成分析');
    return;
  }
  const exported = await window.tianji.exportMarkdown({
    name: lastInput.name,
    markdown: lastAnalysis.markdown
  });
  setStatus(exported.canceled ? '已取消导出' : `已导出：${exported.path}`);
});

exportHtmlBtn.addEventListener('click', async () => {
  if (!lastAnalysis) {
    setStatus('请先生成分析');
    return;
  }
  const exported = await window.tianji.exportHtml({
    name: lastInput.name,
    markdown: lastAnalysis.markdown
  });
  setStatus(exported.canceled ? '已取消导出' : `已导出 HTML：${exported.path}`);
});

refreshHistoryBtn.addEventListener('click', loadHistory);
historySearch.addEventListener('input', () => {
  renderHistoryList(filterHistoryRecords(historyRecords, historySearch.value));
});
aiAskBtn.addEventListener('click', askAIInterpretation);
aiPreviewBtn.addEventListener('click', previewAIRequest);
for (const shortcut of topicShortcuts) {
  shortcut.addEventListener('click', () => {
    aiQuestion.value = shortcut.dataset.question || '';
    aiQuestion.focus();
  });
}

async function generate() {
  lastInput = Object.fromEntries(new FormData(form).entries());
  setStatus('生成中...');
  result.innerHTML = '<p>正在根据本地规则生成命盘与解读。</p>';
  resetAIState('生成命盘中');
  try {
    lastAnalysis = await window.tianji.generateAnalysis(lastInput);
    resultTitle.textContent = `${lastInput.name || '用户'} 的命盘分析`;
    renderChartBoard(lastAnalysis.chart);
    renderAdvancedViews(lastAnalysis.chart);
    renderEvidenceSources(lastAnalysis.evidence || []);
    result.innerHTML = renderMarkdown(lastAnalysis.markdown);
    setStatus('已生成');
    resetAIState('可提问');
  } catch (error) {
    lastAnalysis = null;
    renderChartBoard(null);
    renderAdvancedViews(null);
    renderEvidenceSources([]);
    result.innerHTML = `<p class="error">${escapeHtml(error.message || String(error))}</p>`;
    setStatus('生成失败');
    resetAIState('需先生成命盘');
  }
}

async function askAIInterpretation() {
  if (!lastAnalysis || !lastInput) {
    setAIStatus('需先生成命盘');
    aiResult.innerHTML = '<p class="error">请先生成命盘解读。</p>';
    return;
  }
  const question = aiQuestion.value.trim();
  if (!question) {
    setAIStatus('请输入问题');
    aiResult.innerHTML = '<p class="error">请输入一个具体问题。</p>';
    return;
  }

  aiAskBtn.disabled = true;
  setAIStatus('AI 解盘中...');
  aiResult.innerHTML = '<p>正在调用已配置的大模型进行针对性解盘。</p>';
  try {
    const answer = await window.tianji.askAIInterpretation({ input: lastInput, question, aiConfig: collectAIConfig() });
    const section = buildAISectionMarkdown(question, answer);
    lastAnalysis.markdown = `${lastAnalysis.markdown.trim()}\n\n${section}`;
    result.innerHTML = renderMarkdown(lastAnalysis.markdown);
    aiResult.innerHTML = renderMarkdown(section);
    setStatus('AI 解盘已生成');
    setAIStatus(`模型：${answer.provider.model}，推理强度：${answer.provider.reasoningEffort}`);
  } catch (error) {
    aiResult.innerHTML = `<p class="error">${escapeHtml(error.message || String(error))}</p>`;
    setAIStatus('AI 解盘失败');
  } finally {
    aiAskBtn.disabled = false;
  }
}

async function previewAIRequest() {
  if (!lastAnalysis || !lastInput) {
    setAIStatus('需先生成命盘');
    aiResult.innerHTML = '<p class="error">请先生成命盘解读。</p>';
    return;
  }
  const question = aiQuestion.value.trim();
  if (!question) {
    setAIStatus('请输入问题');
    aiResult.innerHTML = '<p class="error">请输入一个具体问题。</p>';
    return;
  }
  setAIStatus('生成请求预览...');
  try {
    const preview = await window.tianji.previewAIRequest({
      input: lastInput,
      analysis: lastAnalysis,
      question,
      aiConfig: collectAIConfig()
    });
    aiResult.innerHTML = `<pre>${escapeHtml(JSON.stringify(preview, null, 2))}</pre>`;
    setAIStatus('已生成脱敏预览');
  } catch (error) {
    aiResult.innerHTML = `<p class="error">${escapeHtml(error.message || String(error))}</p>`;
    setAIStatus('预览失败');
  }
}

async function loadHistory() {
  historyRecords = await window.tianji.listHistory();
  renderHistoryList(filterHistoryRecords(historyRecords, historySearch.value));
}

function filterHistoryRecords(records, keyword) {
  const query = String(keyword || '').trim().toLowerCase();
  if (!query) {
    return records;
  }
  return records.filter((record) => JSON.stringify({
    input: record.input,
    createdAt: record.createdAt,
    markdown: record.markdown?.slice(0, 1000)
  }).toLowerCase().includes(query));
}

function renderHistoryList(records) {
  if (!records.length) {
    historyList.innerHTML = '<p class="muted">暂无历史记录</p>';
    return;
  }
  historyList.innerHTML = records.map((record) => `
    <button class="history-item" data-id="${escapeHtml(record.id)}">
      <span>${escapeHtml(record.input?.name || '未命名')}</span>
      <small>${escapeHtml(record.createdAt.slice(0, 19).replace('T', ' '))}</small>
    </button>
  `).join('');
  for (const item of historyList.querySelectorAll('.history-item')) {
    item.addEventListener('click', () => {
      const record = records.find((entry) => entry.id === item.dataset.id);
      if (!record) return;
      lastInput = record.input;
      lastAnalysis = { markdown: record.markdown };
      resultTitle.textContent = `${record.input?.name || '历史记录'} 的命盘分析`;
      renderChartBoard(null);
      renderAdvancedViews(null);
      renderEvidenceSources([]);
      result.innerHTML = renderMarkdown(record.markdown);
      setStatus('已载入历史');
      resetAIState('可继续提问');
    });
  }
}

function renderChartBoard(chart) {
  if (!chart?.palaces?.length) {
    chartBoard.innerHTML = '<p class="muted">历史记录仅保存报告文本；重新生成后可查看十二宫盘面。</p>';
    return;
  }
  chartBoard.innerHTML = chart.palaces.map((palace) => {
    const classes = ['palace-tile', palace.isLifePalace ? 'life' : '', palace.isBodyPalace ? 'body' : ''].filter(Boolean).join(' ');
    const stars = palace.stars.length ? palace.stars.join('、') : '无主星';
    const markers = [
      palace.isLifePalace ? '<strong>命</strong>' : '',
      palace.isBodyPalace ? '<strong>身</strong>' : ''
    ].join('');
    return `
      <article class="${classes}">
        <div class="palace-head">
          <span>${escapeHtml(palace.branch)}</span>
          <span>${markers}</span>
        </div>
        <h3>${escapeHtml(palace.name)}</h3>
        <p>${escapeHtml(stars)}</p>
      </article>
    `;
  }).join('');
}

function renderAdvancedViews(chart) {
  if (!chart?.palaces?.length) {
    relationBoard.innerHTML = '<h3>三方四正</h3><p class="muted">重新生成后显示联动宫位。</p>';
    fourTransformationsView.innerHTML = '<h3>四化</h3><p class="muted">重新生成后显示四化线索。</p>';
    majorPeriodsView.innerHTML = '<h3>大限</h3><p class="muted">重新生成后显示阶段区间。</p>';
    return;
  }
  const relationItems = [chart.lifePalace, chart.bodyPalace, chart.palaces.find((palace) => palace.name === '官禄宫')]
    .filter(Boolean)
    .map((palace) => {
      const related = getTriadPalaces(chart, palace).map((item) => `${item.name}${item.branch}`).join('、');
      return `<li>${escapeHtml(palace.name)}：${escapeHtml(related)}</li>`;
    }).join('');
  relationBoard.innerHTML = `<h3>三方四正</h3><ul>${relationItems}</ul>`;

  const transformations = (chart.fourTransformations || []).slice(0, 8).map((item) => (
    `<li>${escapeHtml(item.star)}在${escapeHtml(item.palaceName)}化${escapeHtml(item.transformation)}</li>`
  )).join('');
  fourTransformationsView.innerHTML = `<h3>四化</h3>${transformations ? `<ul>${transformations}</ul>` : '<p class="muted">暂无四化结构。</p>'}`;

  const periods = (chart.periods?.major || []).slice(0, 8).map((item) => (
    `<li>${escapeHtml(item.palaceName)}${escapeHtml(item.branch)}：${escapeHtml((item.range || []).join('-'))} 岁</li>`
  )).join('');
  majorPeriodsView.innerHTML = `<h3>大限</h3>${periods ? `<ul>${periods}</ul>` : '<p class="muted">暂无大限结构。</p>'}`;
}

function getTriadPalaces(chart, palace) {
  const index = palace.branchIndex;
  if (!Number.isInteger(index)) return [palace];
  return [index, index + 4, index + 8, index + 6]
    .map((value) => ((value % 12) + 12) % 12)
    .map((branchIndex) => chart.palaces.find((item) => item.branchIndex === branchIndex))
    .filter(Boolean);
}

function renderEvidenceSources(evidence) {
  if (!evidence.length) {
    evidenceSources.innerHTML = '<p class="muted">暂无结构化证据；请先生成命盘或运行资料蒸馏。</p>';
    return;
  }
  evidenceSources.innerHTML = `
    <h3>主要依据来源</h3>
    <ul>
      ${evidence.slice(0, 5).map((item) => {
        const source = item.sourceRefs?.[0];
        const label = source ? `${source.category}：${source.title}` : item.name;
        return `<li><span>${escapeHtml(item.name)}</span><small>${escapeHtml(label)}</small></li>`;
      }).join('')}
    </ul>
  `;
}

function setStatus(text) {
  resultStatus.textContent = text;
}

function setAIStatus(text) {
  aiStatus.textContent = text;
}

function resetAIState(statusText) {
  setAIStatus(statusText);
  if (statusText === '生成命盘中') {
    aiResult.innerHTML = '<p class="muted">请等待本地命盘生成完成。</p>';
    return;
  }
  aiResult.innerHTML = lastAnalysis
    ? '<p class="muted">可输入一个具体问题调用 AI 解盘。</p>'
    : '<p class="muted">生成命盘后，可在这里输入针对性问题。</p>';
}

function buildAISectionMarkdown(question, answer) {
  return [
    '## AI 针对性解盘',
    `- 提问：${question}`,
    `- 模型：${answer.provider.model}`,
    `- 推理强度：${answer.provider.reasoningEffort}`,
    '',
    answer.markdown.trim()
  ].join('\n');
}

function collectAIConfig() {
  return {
    aiApiKey: document.querySelector('[name="aiApiKey"]')?.value.trim(),
    aiBaseUrl: document.querySelector('[name="aiBaseUrl"]')?.value.trim(),
    aiModel: document.querySelector('[name="aiModel"]')?.value.trim(),
    aiReasoningEffort: document.querySelector('[name="aiReasoningEffort"]')?.value.trim(),
    aiTimeoutMs: document.querySelector('[name="aiTimeoutMs"]')?.value.trim()
  };
}

function renderMarkdown(markdown) {
  return markdown
    .split('\n')
    .map((line) => {
      if (line.startsWith('# ')) return `<h1>${escapeHtml(line.slice(2))}</h1>`;
      if (line.startsWith('## ')) return `<h2>${escapeHtml(line.slice(3))}</h2>`;
      if (line.startsWith('### ')) return `<h3>${escapeHtml(line.slice(4))}</h3>`;
      if (line.startsWith('> ')) return `<blockquote>${escapeHtml(line.slice(2))}</blockquote>`;
      if (line.startsWith('- ')) return `<li>${escapeHtml(line.slice(2))}</li>`;
      if (!line.trim()) return '';
      return `<p>${escapeHtml(line)}</p>`;
    })
    .join('')
    .replace(/(<li>.*?<\/li>)+/gs, (match) => `<ul>${match}</ul>`);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

loadHistory();
