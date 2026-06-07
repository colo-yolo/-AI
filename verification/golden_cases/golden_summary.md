# golden case 排盘校勘摘要

生成时间：2026-06-07T15:19:16.211Z

- 输出目录：E:\codex_dailydata_for_codex\天纪AI\verification\golden_cases
- 蒸馏目录：E:\codex_dailydata_for_codex\天纪AI\distilled
- golden case 总数：10
- 当前基线一致：3
- 待人工校勘：10

| ID | 状态 | 主题 | 命宫 | 身宫 | 差异数 |
| --- | --- | --- | --- | --- | ---: |
| golden-01-shanghai-solar-career | engine-baseline-match-pending-source-review | 事业与官禄 | 命宫子 | 夫妻宫戌 | 0 |
| golden-02-beijing-solar-wealth | engine-baseline-match-pending-source-review | 财帛与资源 | 命宫子 | 夫妻宫戌 | 0 |
| golden-03-guangzhou-zi-hour | needs-manual-review | 子时边界、晚子时 | 命宫寅 | 命宫寅 | 3 |
| golden-04-chengdu-same-life-body | needs-manual-review | 命身同宫 | 命宫卯 | 命宫卯 | 2 |
| golden-05-hangzhou-late-zi | needs-manual-review | 子时边界与时辰复核 | 命宫丑 | 命宫丑 | 2 |
| golden-06-nanjing-migration | needs-manual-review | 迁移宫与外出发展 | 命宫丑 | 迁移宫未 | 3 |
| golden-07-taipei-family | needs-manual-review | 田宅、父母、家庭 | 命宫酉 | 迁移宫卯 | 3 |
| golden-08-hongkong-team | needs-manual-review | 仆役宫与团队 | 命宫戌 | 福德宫子 | 3 |
| golden-09-lunar-career | needs-manual-review | 农历输入、事业 | 命宫子 | 夫妻宫戌 | 2 |
| golden-10-true-solar | engine-baseline-match-pending-source-review | 真太阳时、经度 | 命宫午 | 财帛宫寅 | 0 |

说明：这些 golden cases 先作为 `@ziweijs/core` 主路径的回归基线，并保留资料来源索引、预期字段、实际输出和差异说明。若后续从源资料中人工确认出不同口径，应更新 expected 字段并保留流派差异记录，不强行覆盖成熟库输出。

以上内容仅供传统文化与娱乐参考。
