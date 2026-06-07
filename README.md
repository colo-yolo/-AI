# 天纪紫微斗数 AI Agent

本项目从 `E:\BaiduNetdiskDownload\天纪训练记录` 只读扫描资料，在当前工作区生成可追踪的蒸馏文件，并提供一个本地中文紫微斗数 Agent 与 Electron Windows 客户端原型。

## 项目简介

这是一个面向 Windows 本地使用的中文紫微斗数分析产品原型。项目把本地资料蒸馏为结构化知识库，使用 `@ziweijs/core` 作为主排盘引擎，并结合本地 RAG 证据链生成命盘解读。客户端支持填写出生信息、生成命盘、查看十二宫/三方四正/四化/大限、保存历史、导出报告，以及在用户主动配置 API Key 后调用 OpenAI-compatible 模型做针对性解盘。

项目强调三点：

- **可追踪**：解读内容尽量关联到本地蒸馏规则、来源索引和结构化证据链。
- **可校勘**：提供 golden cases、50 案例回测和排盘审计文档，保留成熟库输出与资料口径差异。
- **本地优先**：默认不调用外部模型，不上传整批原始资料；真实 API Key 只通过 `.env` 或客户端配置读取。

## 核心功能

- 资料扫描与蒸馏：生成知识体系、术语表、规则库、案例模式和来源索引。
- 紫微斗数排盘：优先使用 `@ziweijs/core`，失败时保留本地原型降级路径。
- 中文 Agent 解读：输出命盘基础信息、命宫/身宫、十二宫、主星/辅星、三方四正、四化、大限、重点格局和分项解读。
- 证据链：本地检索结构化规则，展示蒸馏依据、流派差异、不确定性和复核建议。
- AI 解盘：支持 baseUrl、model、reasoningEffort、timeout 和 API Key 配置，请求预览自动脱敏。
- Windows 客户端：Electron 中文界面，支持历史搜索、Markdown/HTML 导出和客户端冒烟验证。
- 回测与审计：`npm run eval` 运行 50 案例回测，`npm run golden` 运行排盘校勘，`npm run verify` 串联完整检查。

## 目录结构

```text
.
├─ src/
│  ├─ core/              # 扫描、蒸馏、排盘、Agent、RAG、AI 解盘、回测
│  └─ client/            # Electron 主进程、预加载脚本、中文 UI
├─ scripts/              # scan/distill/eval/golden/samples/audit/pack 脚本
├─ tests/                # Node test 测试
├─ distilled/            # 蒸馏产物与结构化规则库
├─ verification/         # 样例、50 案例回测、golden cases、完成度审计
├─ docs/                 # 排盘引擎审计等文档
├─ .env.example          # 本地模型/API 配置示例，不含真实密钥
└─ package.json
```

## 使用边界

输出定位为传统术数、文化研究与娱乐参考。报告不会提供医疗、法律、投资、婚姻等高风险确定性建议，也不应替代专业意见。出生时间接近子时、节气、闰月、跨时区或真太阳时边界时，需要人工复核。

## 安装

```powershell
npm install
```

如果 Electron 二进制下载慢，可使用镜像后重试：

```powershell
$env:ELECTRON_MIRROR='https://npmmirror.com/mirrors/electron/'
npm install
```

## 资料扫描与蒸馏

默认源目录为 `E:\BaiduNetdiskDownload\天纪训练记录`。脚本只读源目录，不移动、不删除、不改写原始资料。

```powershell
npm run scan
npm run distill
```

主要产物写入 `distilled/`：

- `scan_report.md`：文件清单、类型统计、成功解析数量、失败文件及原因。
- `source_index.json`：机器可读来源索引。
- `knowledge_system.md`：知识体系。
- `original_summaries.md`：原文摘要。
- `extracted_rules.md`：规则抽取。
- `glossary.md`：术语表。
- `chart_rules.md`：排盘规则与算法边界。
- `interpretation_rules.md`：解读规则。
- `reasoning_flow.md`：可执行推理流程。
- `case_patterns.md`：案例模式。
- `source_index.md`：引用来源索引。
- `extracted_text/`：成功抽取的文本。
- `structured/`：机器可读规则库，包括 `stars.json`、`palaces.json`、`combinations.json`、`cases.json` 和 `source_map.json`。

结构化蒸馏用于本地检索和 AI 解盘依据链。`stars.json`、`palaces.json`、`combinations.json`、`cases.json` 和 `source_map.json` 均保留 `ruleId`、`sourceId`、`sourceExcerpt`、`confidence`、`calibrationStatus`、`schoolNotes` 等校勘字段；无法人工确认的条目标记为待校勘或自动抽取。

## Agent 示例

```powershell
npm run samples
```

脚本会使用 3 组示例出生信息生成报告，并保存到 `verification/samples/`。

## 本地评测

```powershell
npm run eval
```

评测脚本会生成至少 50 组本地回测样例，覆盖男女、阳历/农历、子时边界、港台时区、真太阳时/经度、事业、财帛、感情、家庭、健康、流年等问题，结果写入 `verification/eval/`。评测会检查报告是否包含关键章节、结构化证据链和输出边界，并记录绝对化表述检测结果；它不代表传统流派已完成权威校勘。

## 排盘校勘 golden cases

```powershell
npm run golden
```

脚本会在 `verification/golden_cases/` 生成至少 10 个可复核案例。每个案例保存输入、生辰信息、资料来源、期望命盘字段、实际输出、差异说明、校勘状态和复核结论，用于对照 `@ziweijs/core` 的命宫、身宫、十二宫、十四主星、辅星、四化、大限和流年摘要字段。若成熟库输出与资料口径不一致，应保留差异记录，不强行覆盖。

## 本地客户端

启动中文 Electron 客户端：

```powershell
npm start
```

界面流程为：填写出生信息 -> 生成命盘/解读 -> 查看十二宫盘面、三方四正、四化、大限和依据来源 -> 可选 AI 针对性解盘 -> 保存历史 -> 搜索历史 -> 导出 Markdown 或 HTML。历史记录存储在 Electron 的用户数据目录。

客户端包含：

- 出生信息表单：支持姓名/称呼、性别、阳历/农历、出生日期时间、出生地、时区、可选经度和真太阳时开关。
- 十二宫命盘可视化：显示宫位、地支、主星/辅星，并高亮命宫和身宫。
- 高级视图：展示三方四正、四化线索和大限区间摘要，均按倾向性口径解读。
- 设置页：支持 baseUrl、model、reasoningEffort、timeout、API Key 配置，并展示本地隐私、真太阳时和经度说明。
- AI 快捷问题：事业、财帛、感情、家庭、健康、流年。
- AI 请求预览：在调用外部模型前可查看脱敏后的请求摘要，密钥、原始路径和大段原文不会出现在预览中。
- 历史与导出：支持历史搜索、Markdown 导出和 HTML 导出。
- 依据来源：展示本次本地检索命中的主要蒸馏资料。

客户端冒烟验证：

```powershell
npm run client:smoke
```

## AI 解盘配置

AI 解盘使用 OpenAI 兼容的 `chat/completions` 接口。默认配置为：

```dotenv
OPENAI_BASE_URL=https://starcasktapi.qzz.io/v1
OPENAI_MODEL=gpt5.5
OPENAI_REASONING_EFFORT=xhigh
OPENAI_TIMEOUT_MS=60000
```

使用前复制 `.env.example` 为 `.env`，然后在本机 `.env` 填写 `OPENAI_API_KEY`。不要把真实密钥写入源码、README、测试或打包产物。

```powershell
Copy-Item .env.example .env
notepad .env
```

AI 解盘只发送以下必要上下文：规范化后的出生信息、已生成的命盘摘要、本地规则报告摘要、检索到的结构化蒸馏证据、蒸馏资料标题/类别/短摘和你的针对性问题。程序不会把 `E:\BaiduNetdiskDownload\天纪训练记录` 原始资料目录或 `distilled/extracted_text/` 整批文本上传到外部接口。请求预览和调试信息会对 API Key、认证头、原始路径和长文本做脱敏。

在打包后的客户端中，可将 `.env` 放在 `release/win-unpacked/天纪紫微斗数AI.exe` 同级目录；程序也会尝试读取 Electron 用户数据目录下的 `.env`。

## 打包

目录式打包：

```powershell
npm run pack:dir
```

Windows portable zip 打包：

```powershell
npm run pack:win
```

目录式产物为 `release/win-unpacked/天纪紫微斗数AI.exe`，portable zip 为 `release/天纪紫微斗数AI-0.1.0-win-portable.zip`。如果 Electron 下载受限，先按安装章节配置 `ELECTRON_MIRROR`。

## 模型/API 配置

基础命盘报告默认使用本地规则库和蒸馏文件，不调用外部 API。只有点击客户端中的“AI 解盘”并已配置 `OPENAI_API_KEY` 时，才会调用外部 OpenAI 兼容接口。

## 资料更新流程

1. 将新增资料放入源目录或设置 `TIANJI_SOURCE_ROOT` 指向新目录。
2. 运行 `npm run scan` 生成新的扫描报告。
3. 运行 `npm run distill` 重建知识体系、规则文件和 `distilled/structured/` 结构化规则库。
4. 运行 `npm run eval` 检查 50 组本地回测。
5. 运行 `npm run golden` 更新排盘校勘案例。
6. 运行 `npm run samples` 检查 Agent 输出。
7. 运行 `npm run audit` 更新完成度审计。

## 验证

```powershell
npm test
npm run verify
```

`npm run verify` 会依次运行测试、扫描、蒸馏、50 组回测、golden cases、3 组样例、客户端冒烟和完成度审计。打包需额外执行 `npm run pack:dir` 或 `npm run pack:win`。

## 排盘算法说明

- 默认排盘主路径使用 `@ziweijs/core@0.3.0`：阳历输入调用 `ziwei.bySolar`，农历输入调用 `ziwei.byLunisolar`。
- 本地原型排盘仍保留为降级路径；如果成熟库调用失败，报告会在“排盘引擎”和“不确定性说明”中标明 fallback 原因。
- 阳历输入同时使用 `lunar-typescript` 提供农历年月日数值，便于项目报告、身宫估算和边界提示保持稳定。
- 时辰按十二地支映射：23:00-00:59 为子时，其后每两小时一支。
- 成熟库输出会被标准化为项目字段：命宫、身宫、十二宫、主星/辅星、四化摘要、大限摘要和 horoscope 摘要。
- 真太阳时仅在输入包含经度并启用 `useTrueSolarTime` 时参与计算；当前客户端主要填写出生地文本，常见城市会做经度推断，精确场景仍建议人工复核。
- 闰月、节气分界、子初换日、飞星四化和流年细推存在流派差异；报告只作为倾向观察，不作确定性推断。
- 排盘审计见 `docs/ziwei_chart_engine_audit.md`，后续建议用资料中的明确案例建立人工对照表。

## 本地 RAG 与证据链

- `src/core/retriever.js` 会读取 `distilled/structured/`，按用户问题、命盘宫位、星曜和主题检索相关规则。
- Agent 报告新增“证据链解读”，尽量包含命盘观察点、对应宫位/星曜/组合、蒸馏资料依据、解释和不确定性。
- AI 解盘复用同一证据链，并在结构化命盘摘要中加入排盘引擎、四化摘要和大限摘要，避免只凭模型泛化输出。
