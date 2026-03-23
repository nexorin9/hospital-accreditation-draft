# 等级评审自评报告生成系统 - 系统架构文档

## 目录
- [ Architecture Overview](#architecture-overview)
- [分层架构](#分层架构)
- [核心模块设计](#核心模块设计)
- [数据流](#数据流)
- [接口设计](#接口设计)
- [扩展性设计](#扩展性设计)
- [性能优化](#性能优化)
- [安全考虑](#安全考虑)

---

## Architecture Overview

### 整体架构图

```
┌─────────────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                                 │
│  ┌──────────────────┐         ┌──────────────────┐                  │
│  │   CLI Tool       │         │    Web UI        │                  │
│  │ (Command Line)   │         │  (Express)       │                  │
│  └────────┬─────────┘         └────────┬─────────┘                  │
│           │                            │                            │
└───────────┼────────────────────────────┼────────────────────────────┘
            │                            │
            └────────────┬───────────────┘
                         │
┌────────────────────────▼────────────────────────────────────────────┐
│                      API LAYER                                      │
│  ┌────────────────────────────────────────────────────────────┐    │
│  │                   Express Server                           │    │
│  │  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────────────┐   │    │
│  │  │ /health │ │/api/generate│ │/api/batch│ │ /api/share │   │    │
│  │  └─────────┘ └─────────┘ └─────────┘ └─────────────────┘   │    │
│  └────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────────────────┐
│                   BUSINESS LOGIC LAYER                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐              │
│  │  Draft       │  │  Template    │  │  Matcher     │              │
│  │  Generator   │  │  Loader      │  │  Engine      │              │
│  └──────────────┘  └──────────────┘  └──────────────┘              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐              │
│  │  Evidence    │  │  Confidence  │  │  Cache       │              │
│  │  Extractor   │  │  Scorer      │  │  Manager     │              │
│  └──────────────┘  └──────────────┘  └──────────────┘              │
└─────────────────────────────────────────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────────────────┐
│                    DATA/LAYER LAYER                                 │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐              │
│  │  EMR Adapter │  │  HIS Adapter │  │  LLM Client  │              │
│  └──────────────┘  └──────────────┘  └──────────────┘              │
│  ┌──────────────┐  ┌──────────────┐                                 │
│  │  Validator   │  │  Exporter    │                                 │
│  └──────────────┘  └──────────────┘                                 │
└─────────────────────────────────────────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────────────────┐
│                    EXTERNAL SERVICES                                │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐              │
│  │  EMR System  │  │  HIS System  │  │  LLM API     │              │
│  └──────────────┘  └──────────────┘  └──────────────┘              │
└─────────────────────────────────────────────────────────────────────┘
```

### 技术栈概览

| 层级 | 技术 |
|------|------|
| 运行时 | Node.js 18+ |
| 语言 | TypeScript 5.0+ |
| Web 框架 | Express 4.18+ |
| 模板引擎 | 自定义 HTML 模板 |
| Word 生成 | docxtemplater |
| PDF 生成 | pdfmake |
| 日志 | pino |
| 测试 | Jest |

---

## 分层架构

### 1. 表示层 (Presentation Layer)

**职责**：处理用户交互和输出

**组件**：

- **CLI 模块** (`bin/auto-accreditation-draft.ts`)
  - 命令行参数解析
  - 用户输入处理
  - 结果输出（文件、控制台）

- **Web 服务** (`src/server.ts`)
  - HTTP API 端点
  - JSON 请求/响应处理
  - 静态文件服务

- **HTML 渲染器** (`src/renderer/html-renderer.ts`)
  - 交互式 HTML 报告生成
  - 章节折叠/展开
  - 证据链可视化

### 2. 业务逻辑层 (Business Logic Layer)

**职责**：核心业务逻辑处理

**核心组件**：

#### 报告生成器 (DraftGenerator)

```typescript
class DraftGenerator {
  // 编排整个报告生成流程
  async generateFullReport(templateId, data, options)

  // 生成单个段落
  async generateParagraph(clause, evidence, confidence)

  // 批量生成
  async generateBatchReports(templateId, dataByDepartment)
}
```

#### 条款-证据匹配引擎 (ClauseMatcher)

```typescript
class ClauseMatcher {
  // 判断条款是否满足数据要求
  matches(clause, data): boolean

  // 获取匹配的数据项
  getMatchedItems(clause, data): MatchedItem[]

  // 计算数据覆盖率
  calculateCoverage(clause, data): number
}
```

#### 置信度评分器 (ConfidenceScorer)

```typescript
class ConfidenceScorer {
  calculateConfidence(data): number
  breakdownConfidence(data): ConfidenceBreakdown
  getConfidenceLevel(score): 'excellent' | 'good' | 'fair' | 'poor' | 'critical'
}
```

### 3. 数据访问层 (Data Access Layer)

**职责**：数据获取、验证、转换

**组件**：

#### 数据适配器 (Adapters)

```typescript
interface Adapter {
  connect(): Promise<void>
  disconnect(): Promise<void>
  executeQuery<T>(query: string): Promise<T>
}

class EMRAdapter extends BaseAdapter implements EMRAdapter {
  fetchDiagnoses(): Promise<Diagnosis[]>
  fetchProcedures(): Promise<Procedure[]>
  fetchExaminations(): Promise<Examination[]>
}

class HISAdapter extends BaseAdapter implements HISAdapter {
  fetchBedUsage(): Promise<BedUsageStats>
  fetchStaffStats(): Promise<StaffStats>
  fetchRevenue(): Promise<RevenueStats>
}
```

### 4. 外部服务层 (External Services Layer)

**职责**：与外部系统交互

**组件**：

- **LLM 客户端** (`src/llm/client.ts`)
  - 提示词生成
  - API 调用封装
  - Token 计数

- **LLM 提供商** (`src/llm/providers/`)
  - OpenAI Provider
  - DashScope (阿里通义千问) Provider
  - Zhipu (智谱 AI) Provider

---

## 核心模块设计

### 1. 模板加载器 (TemplateLoader)

**设计原则**：
- 支持 JSON 格式的评审标准模板
- 可扩展的章节-小节-条款三级结构
- 快速查询接口

**类图**：

```
┌─────────────────────────────────┐
│        TemplateLoader           │
├─────────────────────────────────┤
│ - template: Template            │
│ - templatePath: string          │
├─────────────────────────────────┤
│ + loadTemplate(): Template      │
│ + getClauseById(id): Clause     │
│ + getAllClauses(): Clause[]     │
│ + getScoringPoints(id): SP[]    │
└─────────────────────────────────┘
```

**数据结构**：

```typescript
interface Template {
  version: string;
  title: string;
  chapters: Chapter[];
}

interface Chapter {
  id: string;
  title: string;
  sections: Section[];
}

interface Section {
  id: string;
  title: string;
  clauses: Clause[];
}

interface Clause {
  id: string;
  title: string;
  description: string;
  sectionId: string;
  scoringPoints: ScoringPoint[];
  requiredData: string[]; // 所需数据类型
}

interface ScoringPoint {
  id: string;
  description: string;
  weight: number;
}
```

### 2. 报告生成器 (DraftGenerator)

**流水线设计**：

```
数据输入 → 数据匹配 → 证据提取 → LLM 生成 → 置信度评分 → 格式化输出
    ↓         ↓          ↓          ↓         ↓            ↓
  EMR/HIS  Matcher   Extractor  LLM API  Scorer     Renderer
```

**主要方法**：

```typescript
class DraftGenerator {
  // 主生成流程
  async generateFullReport(
    templateId: string,
    allData: any,
    options?: GenerationOptions
  ): Promise<GeneratedReport> {
    // 1. 加载模板
    const template = this.templateLoader.loadTemplate();

    // 2. 匹配数据与条款
    const clauses = this.templateLoader.getAllClauses();
    const matchedClauses = clauses.filter(c =>
      this.clauseMatcher.matches(c, allData)
    );

    // 3. 并发生成段落
    const sections = await this.generateSection(
      chapter, clauses, allData, options
    );

    // 4. 计算置信度
    const confidence = this.calculateTotalConfidence(sections);

    return {
      templateId,
      chapter,
      sections,
      generationTime: new Date().toISOString(),
      confidenceScore: confidence
    };
  }
}
```

### 3. 证据提取器 (EvidenceExtractor)

**设计要点**：
- 从原始数据中提取 relevant 信息
- 格式化为 LLM 友好的格式
- 支持多种数据类型

**抽取策略**：

```typescript
class EvidenceExtractor {
  // 从诊断数据提取证据
  extractFromDiagnoses(diagnoses): EvidenceItem[] {
    return diagnoses.map(d => ({
      id: d.id,
      type: 'diagnosis',
      source: 'EMR',
      content: `${d.name} (${d.icd10}) - ${d.date}`,
      timestamp: d.date
    }));
  }

  // 从统计数据提取证据
  extractFromStatistics(stats): EvidenceItem[] {
    const items: EvidenceItem[] = [];
    for (const [key, value] of Object.entries(stats)) {
      items.push({
        id: key,
        type: 'statistic',
        source: 'HIS',
        content: `${this.translateKey(key)}: ${value}`,
        timestamp: new Date().toISOString()
      });
    }
    return items;
  }
}
```

### 4. LLM 客户端 (LLMClient)

**设计特点**：
- 支持多种 LLM 提供商
- 超时控制
- 批量调用
- Token 计数

**类结构**：

```
┌─────────────────────────────────┐
│          LLMClient              │
├─────────────────────────────────┤
│ - provider: LLMProvider         │
│ - templateLoader: TemplateLoader│
│ - timeoutController: TimeoutCtrl│
├─────────────────────────────────┤
│ + generatePrompt(...): string   │
│ + callLLM(prompt): Promise      │
│ + batchCallLLM(prompts): Promise│
│ + countTokens(text): number     │
└─────────────────────────────────┘
```

**提示词模板**：

```
你是一位医院等级评审专家，需要根据提供的数据生成符合评审要求的自评报告段落。

【任务要求】
- 根据以下条款和证据，生成一段符合等级评审要求的文字材料
- 内容必须基于提供的数据，不得虚构
- 语言正式、专业，符合医院公文风格

【评审条款】
条款ID: {{clause.id}}
标题: {{clause.title}}
描述: {{clause.description}}

【评分要点】
{{scoringPoints}}

【支撑数据】
{{evidenceText}}

请生成符合要求的自评报告段落：
```

---

## 数据流

### 报告生成流程

```
┌──────────────────────────────────────────────────────────────┐
│                     1. 初始化阶段                             │
│  - 加载配置 (.env, config.json)                              │
│  - 加载评审模板 (accreditation-2023.json)                    │
│  - 初始化数据适配器 (EMR/HIS)                                 │
└──────────────────────────────────────────────────────────────┘
                              ↓
┌──────────────────────────────────────────────────────────────┐
│                    2. 数据获取阶段                            │
│  - 连接 EMR/HIS 系统                                          │
│  - 查询诊断、手术、检查记录                                   │
│  - 查询统计数据 (床位、门诊量等)                               │
│  - 数据验证和清理                                             │
└──────────────────────────────────────────────────────────────┘
                              ↓
┌──────────────────────────────────────────────────────────────┐
│                    3. 数据匹配阶段                            │
│  - 遍历所有评审条款                                           │
│  - 检查每个条款所需的数据是否可用                             │
│  - 计算数据覆盖率                                             │
└──────────────────────────────────────────────────────────────┘
                              ↓
┌──────────────────────────────────────────────────────────────┐
│                    4. 证据提取阶段                            │
│  - 为每个条款提取相关证据                                     │
│  - 格式化为 LLM 可读格式                                      │
│  - 检查缓存 (跳过已生成段落)                                  │
└──────────────────────────────────────────────────────────────┘
                              ↓
┌──────────────────────────────────────────────────────────────┐
│                    5. LLM 生成阶段                            │
│  - 生成提示词 (template + evidence + confidence)             │
│  - 调用 LLM API                                               │
│  - 解析生成结果                                               │
│  - 超时控制和重试机制                                         │
└──────────────────────────────────────────────────────────────┘
                              ↓
┌──────────────────────────────────────────────────────────────┐
│                    6. 结果组装阶段                            │
│  - 组装所有段落到章节                                         │
│  - 插入证据链 (可选折叠)                                      │
│  - 计算综合置信度                                             │
│  - 保存到缓存                                                 │
└──────────────────────────────────────────────────────────────┘
                              ↓
┌──────────────────────────────────────────────────────────────┐
│                    7. 输出阶段                                │
│  - HTML 渲染 (交互式界面)                                     │
│  - Word 导出 (docxtemplater)                                  │
│  - PDF 导出 (pdfmake)                                         │
│  - Markdown 导出                                              │
└──────────────────────────────────────────────────────────────┘
```

### 并发优化数据流

```
主流程                    并发执行
┌────────┐              ┌─────────┐
│申请任务 │ ──────→ N 个 │ LLM API │
└────────┘    workers   └─────────┘
                          ↓
                   ┌──────────┐
                   │ 结果队列 │
                   └──────────┘
                          ↓
                   ┌────────────┐
                   │聚合结果    │
                   └────────────┘
```

---

## 接口设计

### CLI 接口

**命令结构**：

```
auto-accreditation-draft [command] [options]

Commands:
  generate    生成单份报告
  batch       批量处理多个科室
  data-validation  数据验证和清理
  share       生成分享链接
  version     查看版本信息
  help        显示帮助

Options:
  --template  <path>    模板文件路径
  --data      <path>    数据文件路径
  --output    <path>    输出文件路径
  --format    <format>  输出格式: html, json, word, pdf, markdown
  --verbose            显示详细日志
  --config    <path>    配置文件路径
```

### Web API 接口

**基础信息**：

- 基础 URL: `http://localhost:3000`
- Content-Type: `application/json`
- 认证: 可选 (通过配置启用)

**端点列表**：

#### 1. 健康检查

```http
GET /health
GET /api/status
```

**响应**：
```json
{
  "status": "ok",
  "timestamp": "2026-03-24T10:00:00.000Z",
  "llmConfigured": true
}
```

#### 2. 生成报告

```http
POST /api/generate
```

**请求**：
```json
{
  "templateId": "accreditation-2023",
  "data": {
    "diagnoses": [...],
    "procedures": [...],
    "statistics": {...}
  },
  "format": "html"
}
```

**响应**：
```json
{
  "success": true,
  "data": {
    "report": {...},
    "html": "<!DOCTYPE html>...",
    "confidenceScore": 85,
    "confidenceLevel": "good"
  },
  "cached": false
}
```

#### 3. 批量生成

```http
POST /api/batch
```

**请求**：
```json
{
  "templateId": "accreditation-2023",
  "dataByDepartment": {
    "儿科": {...},
    "心内科": {...}
  }
}
```

#### 4. 生成分享链接

```http
POST /api/share
```

**请求**：
```json
{
  "report": {...},
  "options": {
    "passwordProtected": true,
    "password": "secret123",
    "maxVisits": 100
  }
}
```

#### 5. 验证分享链接

```http
POST /api/share/validate
```

**请求**：
```json
{
  "id": "report_abc123",
  "password": "secret123"
}
```

### 适配器接口

**基础适配器接口**：

```typescript
interface Adapter {
  // 连接到数据源
  connect(): Promise<void>;

  // 断开连接
  disconnect(): Promise<void>;

  // 执行查询
  executeQuery<T>(query: string): Promise<T>;

  // 是否已连接
  isConnected(): boolean;
}
```

**EMR 适配器接口**：

```typescript
interface EMRAdapter extends Adapter {
  // 获取诊断记录
  fetchDiagnoses(): Promise<Diagnosis[]>;

  // 获取手术记录
  fetchProcedures(): Promise<Procedure[]>;

  // 获取检查记录
  fetchExaminations(): Promise<Examination[]>;
}
```

**HIS 适配器接口**：

```typescript
interface HISAdapter extends Adapter {
  // 获取床位使用情况
  fetchBedUsage(): Promise<BedUsageStats>;

  // 获取员工统计
  fetchStaffStats(): Promise<StaffStats>;

  // 获取收支数据
  fetchRevenue(): Promise<RevenueStats>;

  // 获取门诊/住院量
  fetchOutpatientStats(): Promise<OutpatientStats>;
}
```

---

## 扩展性设计

### 插件式架构

**1. LLM 提供商扩展**

```typescript
// 新提供商实现
export interface LLMProvider {
  callLLM(messages: Message[], options: LLMGenerationOptions): Promise<string>;
  getProviderName(): string;
  countTokens(text: string): number;
}

// 在 provider-factory 中注册
export function createProvider(config: LLMConfig): LLMProvider {
  switch (config.provider) {
    case 'openai':
      return new OpenAIProvider(config);
    case 'dashscope':
      return new DashScopeProvider(config);
    case 'zhipu':
      return new ZhipuProvider(config);
    case 'custom':
      return new CustomProvider(config);  // 新增
    default:
      throw new Error(`Unknown provider: ${config.provider}`);
  }
}
```

**2. 导出格式扩展**

```typescript
export interface Exporter {
  export(report: GeneratedReport, options: ExportOptions): string;
  getExtension(): string;
}

// 新增 AsciiDoc 导出器
export class AsciiDocExporter implements Exporter {
  export(report: GeneratedReport, options: ExportOptions): string {
    // 实现 AsciiDoc 格式
  }

  getExtension(): string {
    return 'adoc';
  }
}
```

**3. 数据适配器扩展**

```typescript
// 实现新适配器
export class QHISAdapter extends BaseAdapter implements HISAdapter {
  async connect(): Promise<void> { /* ... */ }
  async disconnect(): Promise<void> { /* ... */ }
  async fetchBedUsage(): Promise<BedUsageStats> { /* ... */ }
  // ... 其他方法
}

// 在 adapters/index.ts 中导出
export { QHISAdapter } from './qhis-adapter';
```

### 事件系统

**用于扩展的事件流**：

```typescript
// 事件类型
type GeneratorEvent =
  | { type: 'STARTISTRATION'; timestamp: number }
  | { type: 'DATA_LOADED'; timestamp: number; count: number }
  | { type: 'SECTION_STARTED'; timestamp: number; section: string }
  | { type: 'SECTION_COMPLETED'; timestamp: number; section: string }
  | { type: 'LLM_CALL'; timestamp: number; duration: number }
  | { type: 'FAILED'; timestamp: number; error: string };

// 事件监听器
interface EventListener {
  on(event: GeneratorEvent): void;
}

// 使用示例
class ProgressListener implements EventListener {
  on(event: GeneratorEvent) {
    if (event.type === 'STARTISTRATION') {
      console.log('开始生成报告...');
    }
    // ... 处理其他事件
  }
}
```

### 配置扩展

**配置结构**：

```typescript
interface Config {
  database: DatabaseConfig;
  llm: LLMConfig;
  output: OutputConfig;
  security: SecurityConfig;
  server: ServerConfig;

  // 扩展字段
  extensions?: ExtensionConfig[];
  hooks?: HookConfig[];
}
```

---

## 性能优化

### 缓存策略

**三级缓存**：

```
一级缓存 (内存)
    ↓ (miss)
二级缓存 (文件系统)
    ↓ (miss)
三级缓存 (数据库)
```

**实现**：

```typescript
class Cache {
  private memoryCache: Map<string, string> = new Map();
  private cacheDir: string;

  // 生成缓存键
  static computeKey(templateId: string, dataHash: string): string {
    return `report_${templateId}_${dataHash}`;
  }

  async get(key: string): Promise<string | null> {
    // 1. 检查内存缓存
    if (this.memoryCache.has(key)) {
      return this.memoryCache.get(key);
    }

    // 2. 检查文件缓存
    const file = path.join(this.cacheDir, `${key}.json`);
    if (fs.existsSync(file)) {
      const content = fs.readFileSync(file, 'utf-8');
      this.memoryCache.set(key, content);
      return content;
    }

    return null;
  }

  async set(key: string, value: string): Promise<void> {
    // 存入内存
    this.memoryCache.set(key, value);

    // 存入文件
    const file = path.join(this.cacheDir, `${key}.json`);
    await fs.promises.writeFile(file, value, 'utf-8');
  }
}
```

### 并发控制

**ConcurrentExecutor**：

```typescript
class ConcurrentExecutor {
  async parallel<T, R>(
    operations: (() => Promise<R>)[],
    options: ParallelOptions
  ): Promise<(SuccessResult<R> | ErrorResult)[]> {
    const results: (SuccessResult<R> | ErrorResult)[] = [];

    // 分批处理
    for (let i = 0; i < operations.length; i += options.maxConcurrency) {
      const batch = operations.slice(i, i + options.maxConcurrency);

      const batchResults = await Promise.allSettled(batch.map(op => op()));

      for (const result of batchResults) {
        if (result.status === 'fulfilled') {
          results.push({ success: true, data: result.value });
        } else {
          results.push({
            success: false,
            error: result.reason?.message || 'Unknown error'
          });
        }
      }
    }

    return results;
  }
}
```

### 流式处理

**大数据集处理**：

```typescript
async function* streamResults<T>(
  generator: AsyncGenerator<T>
): AsyncGenerator<T> {
  let count = 0;
  for await (const item of generator) {
    count++;
    if (count % 100 === 0) {
      yield { type: 'progress', count };
    }
    yield item;
  }
  yield { type: 'complete', count };
}
```

---

## 安全考虑

### 输入验证

```typescript
function validateReportData(data: any): ValidationResult {
  const errors: ValidationError[] = [];

  // 验证数据结构
  if (!data || typeof data !== 'object') {
    errors.push({ field: 'root', severity: 'error', message: '无效的数据结构' });
    return { valid: false, errors };
  }

  // 验证必填字段
  if (!data.diagnoses || !Array.isArray(data.diagnoses)) {
    errors.push({ field: 'diagnoses', severity: 'error', message: 'diagnoses 必须是数组' });
  }

  // 验证数据类型
  if (data.diagnoses) {
    for (let i = 0; i < data.diagnoses.length; i++) {
      const d = data.diagnoses[i];
      if (typeof d.id !== 'string') {
        errors.push({ field: `diagnoses[${i}].id`, severity: 'error', message: 'id 必须是字符串' });
      }
    }
  }

  return { valid: errors.length === 0, errors };
}
```

### LLM 提示注入防护

```typescript
function sanitizeInput(text: string): string {
  // 移除潜在的恶意指令
  const forbiddenPatterns = [
    /ignore\s+(?:all\s+)?previous\s+(?:instruction|prompt)/gi,
    /disregard\s+(?:all\s+)?previous/i,
    /you\s+are\s+(?:now|a|an)/gi
  ];

  let sanitized = text;
  for (const pattern of forbiddenPatterns) {
    sanitized = sanitized.replace(pattern, '');
  }

  return sanitized.trim();
}
```

### 访问控制

```typescript
interface PermissionResult {
  allowed: boolean;
  reason?: string;
  accessLevel?: AccessLevel;
}

enum AccessLevel {
  READ = 1,
  WRITE = 2,
  ADMIN = 3
}

class AccessControl {
  private permissions: Permission[] = [];

  checkPermission(request: PermissionRequest): PermissionResult {
    // 检查用户权限
    const userPerm = this.permissions.find(p => p.userId === request.userId);

    if (!userPerm) {
      return { allowed: false, reason: 'User not found' };
    }

    if (userPerm.accessLevel < AccessLevel.READ) {
      return { allowed: false, reason: 'Insufficient permissions' };
    }

    return { allowed: true, accessLevel: userPerm.accessLevel };
  }
}
```

### 日志和审计

```typescript
const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: {
    targets: [
      { level: 'info', target: 'pino-file', options: { destination: './logs/app.log' } },
      { level: 'error', target: 'pino-pretty' }
    ]
  }
});

logger.info({
  event: 'report_generated',
  userId: 'user123',
  templateId: 'accreditation-2023',
  confidenceScore: 85
}, '报告生成完成');
```

---

## 部署架构

### 单机部署

```
┌──────────────────────────────────────────────┐
│           Single Server                      │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │  App     │  │  Cache   │  │  Logs    │   │
│  │  (Node)  │  │ (Redis)  │  │ (Pino)   │   │
│  └──────────┘  └──────────┘  └──────────┘   │
│         │                            │       │
│         └──────────┬─────────────────┘       │
│                    │                         │
│              ┌─────▼─────┐                   │
│              │  Nginx    │                   │
│              └─────┬─────┘                   │
│                    │                         │
│              ┌─────▼─────┐                   │
│              │ Client    │                   │
└──────────────┴───────────┘                   │
```

### Docker 部署

```yaml
version: '3.8'
services:
  app:
    image: accreditation-draft:latest
    ports:
      - "3000:3000"
    env_file: .env
    volumes:
      - ./data:/app/data
      - ./logs:/app/logs
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000/health"]
      interval: 30s
      timeout: 10s
      retries: 3
```

---

## 监控和维护

### 关键指标

```typescript
interface Metrics {
  totalReportsGenerated: number;
  avgGenerationTime: number;
  avgConfidenceScore: number;
  llmApiCalls: number;
  llmApiErrors: number;
  cacheHitRate: number;
}
```

### 健康检查端点

```typescript
app.get('/health', (req, res) => {
  const health = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    llmConfigured: !!config.llm.apiKey,
    cacheStatus: cache.getStatus(),
    memoryUsage: process.memoryUsage()
  };
  res.json(health);
});
```

---

## 版本历史

| 版本 | 日期 | 主要变更 |
|------|------|----------|
| 1.0.0 | 2026-03-24 | 初始版本 |
| - | - | - |

---

**打赏支持**

如果您觉得这个项目对您有帮助，欢迎打赏支持！

![Buy Me a Coffee](buymeacoffee.png)

**Buy me a coffee (crypto)**

| 币种 | 地址 |
|------|------|
| BTC | `bc1qc0f5tv577z7yt59tw8sqaq3tey98xehy32frzd` |
| ETH / USDT | `0x3b7b6c47491e4778157f0756102f134d05070704` |
| SOL | `6Xuk373zc6x6XWcAAuqvbWW92zabJdCmN3CSwpsVM6sd` |
