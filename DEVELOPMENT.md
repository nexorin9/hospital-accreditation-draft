# 等级评审自评报告生成系统 - 开发者指南

## 目录
- [项目概述](#项目概述)
- [开发环境](#开发环境)
- [项目结构](#项目结构)
- [代码规范](#代码规范)
- [构建和运行](#构建和运行)
- [测试](#测试)
- [模块说明](#模块说明)
- [扩展开发](#扩展开发)
- [版本管理](#版本管理)

---

## 项目概述

### 技术栈

| 类别 | 技术 |
|------|------|
| 运行时 | Node.js 16+ |
| 语言 | TypeScript 5+ |
| 框架 | Express.js |
| 模板 | docxtemplater (Word), pdfmake (PDF) |
| 日志 | pino |

### 核心依赖

**生产依赖**：
- `commander`: CLI 参数解析
- `express`: Web 服务器
- `openai`: OpenAI API 客户端
- `docxtemplater`: Word 文档生成
- `pdfmake`: PDF 文档生成
- `pino`: 日志记录

**开发依赖**：
- `typescript`: TypeScript 编译
- `tsx`: TypeScript 运行器
- `jest`: 单元测试
- `@types/*`: TypeScript 类型定义

### 项目目标

生成符合国家三级医院评审标准（2023 年版）的自动化自评报告工具，具备以下特性：
- 从 EMR/HIS 系统提取数据
- 使用 LLM 生成专业报告段落
- 支持 CLI 和 Web 两种使用方式
- 提供置信度评分和证据链溯源
- 多格式导出

---

## 开发环境

### 环境要求

```bash
# Node.js 版本
node --version  # 推荐 v18.x
npm --version   # 推荐 v9.x

# Git
git --version
```

### 本地开发设置

```bash
# 1. 克隆项目
git clone https://github.com/your-org/hospital-accreditation-draft.git
cd hospital-accreditation-draft

# 2. 安装依赖
npm install

# 3. 配置环境变量
cp .env.example .env
# 编辑 .env 填写开发环境配置

# 4. 验证安装
npm run build
```

### 推荐 VS Code 设置

```json
{
  "typescript.tsdk": "node_modules/typescript/lib",
  "editor.formatOnSave": true,
  "editor.codeActionsOnSave": {
    "source.organizeImports": "explicit"
  },
  "eslint.validate": ["typescript", "typescriptreact"],
  "javascript.preferences.quoteStyle": "double"
}
```

---

## 项目结构

```
hospital-accreditation-draft/
├── src/                      # 源代码目录
│   ├── adapters/            # 数据适配器
│   │   ├── index.ts         # 适配器导出
│   │   ├── base-adapter.ts  # 基础适配器类
│   │   ├── emr-adapter.ts   # 电子病历适配器
│   │   └── his-adapter.ts   # HIS 系统适配器
│   ├── cache/               # 缓存机制
│   │   └── index.ts
│   ├── config/              # 配置管理
│   │   └── index.ts
│   ├── data-validation/     # 数据验证和清理
│   │   ├── index.ts
│   │   ├── types.ts
│   │   ├── emr-validator.ts
│   │   ├── his-validator.ts
│   │   └── data-cleaner.ts
│   ├── evidence/            # 证据提取
│   │   ├── extractor.ts
│   │   └── extractor.test.ts
│   ├── export/              # 导出模块
│   │   ├── index.ts
│   │   ├── markdown-exporter.ts
│   │   ├── bulk-exporter.ts
│   │   ├── share-link-generator.ts
│   │   ├── access-control.ts
│   │   └── permissions.ts
│   ├── generator/           # 报告生成器
│   │   ├── draft-generator.ts
│   │   └── enhancer/        # 增强器
│   │       ├── progress-tracker.ts
│   │       ├── concurrent-optimizer.ts
│   │       └── times-out-control.ts
│   ├── llm/                 # LLM 客户端
│   │   ├── index.ts
│   │   ├── client.ts
│   │   └── providers/       # LLM 提供商
│   │       ├── index.ts
│   │       ├── types.ts
│   │       ├── provider-factory.ts
│   │       ├── openai-provider.ts
│   │       ├── dashscope-provider.ts
│   │       ├── zhipu-provider.ts
│   │       └── fallback-provider.ts
│   ├── matcher/             # 条款-证据匹配
│   │   ├── clause-matcher.ts
│   │   ├── clause-matcher.test.ts
│   │   └── types.ts
│   ├── renderer/            # 报告渲染器
│   │   └── html-renderer.ts
│   ├── scorer/              # 置信度评分
│   │   ├── confidence-scorer.ts
│   │   └── confidence-scorer.test.ts
│   ├── server/              # Web 服务器
│   │   ├── server.ts
│   │   └── middleware.ts
│   ├── template-loader.ts   # 模板加载器
│   ├── template-loader.test.ts
│   ├── version.ts           # 版本管理
│   └── logger/              # 日志模块（可选）
│
├── bin/                     # CLI 入口
│   └── auto-accreditation-draft.ts
│
├── templates/               # 模板文件
│   └── accreditation-2023.json
│
├── data/                    # 示例和临时数据
│   └── examples/
│
├── test/                    # 测试文件
│   ├── unit/               # 单元测试
│   └── e2e/                # 端到端测试
│
├── dist/                    # 编译输出（git 忽略）
├── logs/                    # 日志文件（git 忽略）
│
├── .env.example            # 环境变量示例
├── .gitignore
├── package.json
├── tsconfig.json
├── README.md
└── USAGE.md                # 用户手册
```

---

## 代码规范

### TypeScript 规范

**命名约定**：

```typescript
// 类名 - 大驼峰
class DraftGenerator {}

// 接口/类型 - 前缀 I 或使用大驼峰
interface IConfig { }
type ReportData = {}

// 变量/函数 - 小驼峰
const config = {};
function generateReport() {}

// 常量 - 大写下划线
const MAX_TOKENS = 2000;
```

**类型定义**：

```typescript
// 使用严格类型，禁用 any
export interface LLMConfig {
  provider: 'openai' | 'dashscope' | 'zhipu';
  apiKey: string;
  baseURL: string;
  model: string;
}

// 使用类型守卫
function isEMRData(data: any): data is EMRData {
  return 'diagnoses' in data && Array.isArray(data.diagnoses);
}
```

### 代码风格

**ESLint 配置**（在 `package.json` 中）：

```json
{
  "scripts": {
    "lint": "tsc --noEmit"
  }
}
```

**格式化**：

```bash
# 使用 prettier
npm run format

# 或使用 tsc 检查
npm run lint
```

---

## 构建和运行

### 开发模式

```bash
# 使用 tsx 监视模式
npm run dev

# 或使用 ts-node
npx ts-node src/server.ts
```

### 生产构建

```bash
# 编译 TypeScript
npm run build

# 运行生产版本
npm start
```

### Docker 构建

```bash
# 构建镜像
docker build -t accreditation-draft .

# 运行容器
docker run -p 3000:3000 --env-file .env accreditation-draft
```

### 环境变量参考

```bash
# 开发环境
export NODE_ENV=development
export PORT=3000

# LLM 配置
export OPENAI_API_KEY=sk-xxx
export OPENAI_API_BASE=https://api.openai.com/v1

# 数据库连接（连接真实系统时）
export DATABASE_URL=postgresql://user:pass@localhost/hospital
```

---

## 测试

### 单元测试

```bash
# 运行所有单元测试
npm test

# 运行单个测试文件
npx jest test/unit/test-file.test.ts

# 运行并生成覆盖率报告
npm run test:coverage
```

### 测试文件结构

```
test/
├── unit/
│   ├── matcher/
│   │   └── clause-matcher.test.ts
│   ├── evidence/
│   │   └── extractor.test.ts
│   ├── scorer/
│   │   └── confidence-scorer.test.ts
│   └── template-loader.test.ts
└── e2e/
    └── report-generation.test.ts
```

### 编写单元测试

```typescript
// example.test.ts
import { describe, it, expect, beforeEach, mock } from 'jest';

describe('DraftGenerator', () => {
  let generator: DraftGenerator;
  let mockProvider: LLMProvider;

  beforeEach(() => {
    mockProvider = {
      callLLM: mock.fn(() => Promise.resolve('测试响应')),
      getProviderName: mock.fn(() => 'openai'),
      countTokens: mock.fn(() => 10),
    } as unknown as LLMProvider;
  });

  it('should generate paragraph with evidence', async () => {
    // Arrange
    const template = createMockTemplate();
    const evidence: EvidenceItem[] = [
      { id: '1', type: 'statistic', source: 'HIS', content: 'test' }
    ];

    // Act
    const result = await generator.generateParagraph(template, evidence);

    // Assert
    expect(result.content).toContain('根据数据');
    expect(result.confidence).toBeGreaterThan(0);
  });
});
```

### 端到端测试

```bash
# 运行 E2E 测试
npm run test:e2e

# CI 环境测试
npm run test:ci
```

### Mock 测试数据

```typescript
// __mocks__/emr-data.ts
export const mockEMRData: EMRData = {
  diagnoses: [
    { id: 'D001', icd10: 'I10', name: '高血压', date: '2025-01-01' }
  ],
  procedures: [],
  examinations: []
};
```

---

## 模块说明

### 1.TemplateLoader - 模板加载器

**功能**：加载和解析评审标准模板 JSON 文件

**主要方法**：

```typescript
class TemplateLoader {
  // 加载模板文件
  loadTemplate(): Template;

  // 按 ID 查询条款
  getClauseById(id: string): Clause | null;

  // 获取所有条款
  getAllClauses(): Clause[];

  // 获取评分要点
  getScoringPoints(clauseId: string): ScoringPoint[];
}
```

**使用示例**：

```typescript
import { TemplateLoader } from '../template-loader';

const loader = new TemplateLoader('templates/accreditation-2023.json');
const template = loader.loadTemplate();
const clauses = loader.getAllClauses();
```

### 2.EMRAdapter/HISAdapter - 数据适配器

**功能**：从 EMR/HIS 系统提取数据

**接口定义**：

```typescript
interface EMRAdapter extends BaseAdapter {
  fetchDiagnoses(): Promise<Diagnosis[]>;
  fetchProcedures(): Promise<Procedure[]>;
  fetchExaminations(): Promise<Examination[]>;
}

interface HISAdapter extends BaseAdapter {
  fetchBedUsage(): Promise<BedUsageStats>;
  fetchStaffStats(): Promise<StaffStats>;
  fetchRevenue(): Promise<RevenueStats>;
}
```

**使用示例**：

```typescript
import { EMRDataAdapter } from './adapters/emr-adapter';

const adapter = new EMRDataAdapter(sampleData);
await adapter.connect();
const diagnoses = await adapter.fetchDiagnoses();
await adapter.disconnect();
```

### 3.ClauseMatcher - 条款-证据匹配引擎

**功能**：判断条款是否有对应数据，计算覆盖率

**主要方法**：

```typescript
class ClauseMatcher {
  // 判断条款是否满足数据要求
  matches(clause: Clause, data: any): boolean;

  // 获取匹配的数据项
  getMatchedItems(clause: Clause, data: any): MatchedItem[];

  // 计算数据覆盖率（0-1）
  calculateCoverage(clause: Clause, data: any): number;
}
```

### 4.LLMClient - LLM 客户端

**功能**：封装大模型调用，提供提示词生成

**主要方法**：

```typescript
class LLMClient {
  // 生成提示词
  generatePrompt(template: Clause, evidence: EvidenceItem[], confidence: number): string;

  // 调用 LLM API
  callLLM(prompt: string, options?: LLMGenerationOptions): Promise<string>;

  // 批量调用
  batchCallLLM(prompts: string[], options?: { concurrency: number }): Promise<string[]>;

  // 估算 token
  countTokens(text: string): number;
}
```

**添加新 LLM 提供商**：

```typescript
// src/llm/providers/custom-provider.ts
export class CustomProvider implements LLMProvider {
  private model: string;

  constructor(config: LLMConfig) {
    this.model = config.model;
  }

  async callLLM(messages: Message[], options: LLMGenerationOptions): Promise<string> {
    // 实现调用逻辑
    return '响应内容';
  }

  getProviderName(): string {
    return 'custom';
  }

  countTokens(text: string): number {
    return Math.ceil(text.length / 4);
  }
}
```

### 5.DraftGenerator - 报告生成器

**功能**：主报告生成逻辑

**主要方法**：

```typescript
class DraftGenerator {
  // 生成单个段落
  generateParagraph(
    clause: Clause,
    evidence: EvidenceItem[],
    confidence: number,
    options?: GenerationOptions
  ): Promise<GeneratedParagraph>;

  // 生成完整报告
  generateFullReport(
    templateId: string,
    allData: any,
    options?: GenerationOptions
  ): Promise<GeneratedReport>;

  // 批量生成
  generateBatchReports(
    templateId: string,
    dataByDepartment: Record<string, any>,
    options?: GenerationOptions
  ): Promise<GeneratedReport[]>;
}
```

### 6.ConfidenceScorer - 置信度评分器

**功能**：评估报告可信度

**评分因子**：

```typescript
class ConfidenceScorer {
  // 计算综合置信度（0-100）
  calculateConfidence(data: any): number | null;

  // 分项打分详情
  breakdownConfidence(data: any): ConfidenceBreakdown;

  // 获取置信度等级
  getConfidenceLevel(score: number): 'excellent' | 'good' | 'fair' | 'poor' | 'critical';
}
```

---

## 扩展开发

### 添加新的数据源适配器

1. **创建适配器类**

```typescript
// src/adapters/new-system-adapter.ts
export class NewSystemAdapter extends BaseAdapter {
  async connect(): Promise<void> { /* ... */ }
  async disconnect(): Promise<void> { /* ... */ }

  // 实现数据提取方法
  async fetchData(): Promise<NewSystemData> { /* ... */ }
}
```

2. **注册导出**

```typescript
// src/adapters/index.ts
export { NewSystemAdapter } from './new-system-adapter';
```

### 添加新的报告渲染器

```typescript
// src/renderer/latex-renderer.ts
export class LaTeXRenderer {
  renderReport(report: GeneratedReport): string {
    // 返回 LaTeX 格式的报告
    return '...';
  }
}

// 添加到 renderers/index.ts
export { LaTeXRenderer } from './latex-renderer';
```

### 添加新的导出格式

```typescript
// src/export/asciidoc-exporter.ts
export class AsciiDocExporter {
  exportReport(report: GeneratedReport, options: ExportOptions): string {
    // 实现 AsciiDoc 格式导出
    return '...';
  }
}
```

### 自定义 LLM 提示词

修改 `src/llm/client.ts` 中的 `generatePrompt` 方法：

```typescript
generatePrompt(template: Clause, evidence: EvidenceItem[], confidence: number): string {
  return `你是一位专业的医疗质量管理专家...

【评审条款】
${template.title}

【数据支撑】
${this.formatEvidence(evidence)}

【置信度】
${confidence * 100}%

请生成符合三级医院评审标准的自评报告段落：`;
}
```

### 添加新的数据验证规则

```typescript
// src/data-validation/custom-validator.ts
export function validateCustomData(data: any): ValidationResult {
  const errors: ValidationError[] = [];

  if (!data.requiredField) {
    errors.push({
      field: 'requiredField',
      severity: 'error',
      message: '缺少必填字段'
    });
  }

  return { valid: errors.length === 0, errors };
}
```

---

## 版本管理

### 版本号格式

```
MAJOR.MINOR.PATCH
```

- **MAJOR**：不兼容的 API 更改
- **MINOR**：向后兼容的功能添加
- **PATCH**：向后兼容的问题修复

### 发布新版本

```bash
# 1. 更新版本号
npm version patch    # 修复
npm version minor    # 功能
npm version major    # 破坏性变更

# 2. 推送更改
git push && git push --tags

# 3. 发布到 npm（可选）
npm publish
```

### CHANGELOG 格式

```markdown
## v1.0.0 (2026-03-24)
- 初始版本发布
- 实现核心报告生成功能

## v1.1.0 (2026-03-25)
- 新增批量处理功能
- 优化 LLM 调用性能
```

---

## CI/CD 配置

### GitHub Actions 示例

```yaml
# .github/workflows/ci.yml
name: CI
on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run lint
      - run: npm test
        env:
          OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}
```

### Docker 部署

```yaml
# docker-compose.yml
version: '3.8'
services:
  app:
    build: .
    ports:
      - "3000:3000"
    env_file: .env
```

---

## 故障排除

### 常见问题

**Q: TypeScript 编译错误**
A: 运行 `npm run lint` 检查类型错误，修复 `tsconfig.json` 配置

**Q: 包安装失败**
A: 运行 `npm ci` 替代 `npm install`，确保 `package-lock.json` 存在

**Q: API 调用超时**
A: 增加 `timeoutMs` 参数或优化并发设置

### 调试技巧

```bash
# 启用详细日志
DEBUG=* node dist/src/server.js

# 调试测试
npx jest --watch test/unit

# 性能分析
node --inspect dist/src/server.js
```

---

## 贡献指南

1. Fork 项目
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 提交 Pull Request

---

## 许可证

MIT License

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
