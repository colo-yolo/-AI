# Tianji Ziwei Agent Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a local Chinese Zi Wei Dou Shu research and entertainment Agent from `E:\BaiduNetdiskDownload\天纪训练记录`, plus a Windows-friendly Electron client.

**Architecture:** Use Node.js for scanning, text extraction, distillation, chart calculation, report generation, storage, and Electron IPC. Keep the original source folder read-only; write all derived files under the workspace. The first version uses a deterministic local rules engine, with optional `.env` model configuration documented but disabled by default.

**Tech Stack:** Node.js ES modules, built-in `node:test`, `lunar-typescript`, `pdf-parse`, `mammoth`, LibreOffice when available, Electron, electron-builder.

---

### Task 1: Project Skeleton and Tests

**Files:**
- Create: `package.json`
- Create: `tests/scanner.test.js`
- Create: `tests/chart.test.js`
- Create: `tests/agent.test.js`
- Create: `tests/history.test.js`

- [x] **Step 1: Write failing behavior tests**

Define the expected APIs before implementation: `scanSourceDirectory`, `buildZiweiChart`, `generateAnalysis`, and `saveHistoryRecord`.

- [ ] **Step 2: Run tests and confirm they fail because modules are missing**

Run: `npm test`
Expected: FAIL with module-not-found errors for `src/core/*`.

### Task 2: Core Modules

**Files:**
- Create: `src/core/paths.js`
- Create: `src/core/scanner.js`
- Create: `src/core/extractors.js`
- Create: `src/core/distiller.js`
- Create: `src/core/ziwei.js`
- Create: `src/core/agent.js`
- Create: `src/core/history.js`

- [ ] **Step 1: Implement minimal code to pass tests**

Keep functions focused and deterministic. Use source indexes and distilled knowledge files as explicit evidence in generated reports.

- [ ] **Step 2: Run tests**

Run: `npm test`
Expected: PASS.

### Task 3: CLI Scripts and Distilled Artifacts

**Files:**
- Create: `scripts/scan-sources.js`
- Create: `scripts/distill-sources.js`
- Create: `scripts/run-samples.js`
- Generate: `distilled/*`
- Generate: `verification/*`

- [ ] **Step 1: Run the scanner**

Run: `npm run scan`
Expected: write `distilled/source_index.json`, `distilled/scan_report.md`, `distilled/extracted_text/*`, and failure reasons for unsupported files.

- [ ] **Step 2: Run the distiller**

Run: `npm run distill`
Expected: write `knowledge_system.md`, `glossary.md`, `chart_rules.md`, `interpretation_rules.md`, `case_patterns.md`, and `source_index.md`.

- [ ] **Step 3: Run sample Agent cases**

Run: `npm run samples`
Expected: write at least three Markdown reports under `verification/samples`.

### Task 4: Electron Client

**Files:**
- Create: `src/client/main.js`
- Create: `src/client/preload.js`
- Create: `src/client/index.html`
- Create: `src/client/renderer.js`
- Create: `src/client/styles.css`

- [ ] **Step 1: Build the Chinese UI**

Form fields: name, gender, birth date, birth time, birthplace, timezone, calendar type. Actions: generate analysis, save history, export Markdown.

- [ ] **Step 2: Wire IPC to Agent and history modules**

Renderer calls main process APIs; main process returns chart and analysis without exposing Node primitives to the page.

### Task 5: Documentation, Packaging, and Audit

**Files:**
- Create: `README.md`
- Create: `.env.example`
- Generate: `verification/completion_audit.md`

- [ ] **Step 1: Document install, run, model config, source update, boundaries, and packaging**

Include `npm install`, `npm run verify`, `npm start`, `npm run pack:dir`, and `npm run pack:win`.

- [ ] **Step 2: Run verification**

Run: `npm run verify`
Expected: tests pass and scan/distill/sample artifacts generated.

- [ ] **Step 3: Build or package**

Run: `npm run pack:dir`
Expected: Electron directory build, or record environment limitation.
