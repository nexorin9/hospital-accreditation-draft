# 等级评审自评报告生成系统 - API 文档

## 目录
- [概述](#概述)
- [认证](#认证)
- [错误处理](#错误处理)
- [HTTP API](#http-api)
- [CLI 接口](#cli-接口)
- [TypeScript SDK](#typescript-sdk)
- [Webhook](#webhook)

---

## 概述

本系统提供多种方式与系统交互：

1. **HTTP API** - RESTful JSON API，适合 Web 应用和微服务集成
2. **CLI** - 命令行工具，适合脚本和自动化
3. **TypeScript SDK** - 直接使用 TypeScript/JavaScript 调用

所有 API 的版本为 `v1`，预计保持向后兼容。

---

## 认证

### API Key 认证

系统通过 `OPENAI_API_KEY` 环境变量配置 LLM 访问。对于 HTTP API，可以通过以下方式认证：

```http
Authorization: Bearer your-api-key
```

### 配置示例

```bash
# 环境变量
export OPENAI_API_KEY=sk-xxx
export AUTH_SECRET=my-secret

# 或在 .env 文件中
OPENAI_API_KEY=sk-xxx
AUTH_SECRET=my-secret
```

---

## 错误处理

### 统一错误格式

```json
{
  "success": false,
  "error": {
    "code": "INVALID_REQUEST",
    "message": "Invalid request parameters",
    "details": {
      "field": "data",
      "reason": "Missing required field: diagnoses"
    }
  }
}
```

### 错误码列表

| 错误码 | HTTP 状态 | 描述 |
|--------|-----------|------|
| `INVALID_REQUEST` | 400 | 请求参数无效 |
| `AUTHENTICATION_FAILED` | 401 | 认证失败 |
| `FORBIDDEN` | 403 | 权限不足 |
| `NOT_FOUND` | 404 | 资源不存在 |
| `LLM_ERROR` | 500 | LLM API 调用失败 |
| `INTERNAL_ERROR` | 500 | 服务器内部错误 |
| `TIMEOUT` | 504 | 请求超时 |

---

## HTTP API

### 基础信息

- **Base URL**: `http://localhost:3000`
- **Content-Type**: `application/json`
- **Accept**: `application/json`

### 1. 健康检查

检查服务状态。

**Endpoint**: `GET /health`

**Response** (200 OK):
```json
{
  "status": "healthy",
  "timestamp": "2026-03-24T10:00:00.000Z",
  "version": "1.0.0"
}
```

---

### 2. 状态查询

查询服务配置状态。

**Endpoint**: `GET /api/status`

**Response** (200 OK):
```json
{
  "status": "ok",
  "timestamp": "2026-03-24T10:00:00.000Z",
  "llmConfigured": true,
  "provider": "openai",
  "models": ["gpt-3.5-turbo", "gpt-4"]
}
```

---

### 3. 生成报告

生成单份等级评审报告。

**Endpoint**: `POST /api/generate`

**Headers**:
```
Content-Type: application/json
```

**Request Body**:
```json
{
  "templateId": "accreditation-2023",
  "data": {
    "diagnoses": [
      {
        "id": "D001",
        "icd10": "I10",
        "name": "原发性高血压",
        "date": "2025-01-15",
        "type": "main",
        "department": "心内科"
      }
    ],
    "procedures": [
      {
        "id": "P001",
        "name": "冠状动脉造影",
        "date": "2025-01-16",
        "doctor": "张三",
        "result": "正常"
      }
    ],
    "examinations": [
      {
        "id": "E001",
        "name": "血常规",
        "date": "2025-01-15",
        "results": {
          "WBC": "7.5",
          "HGB": "130"
        }
      }
    ],
    "statistics": {
      "bedCount": 50,
      "outpatientCount": 1200,
      "admissionCount": 300
    }
  },
  "format": "html",
  "includeEvidence": true,
  "confidenceThreshold": 0.7
}
```

**Request Parameters**:

| 参数 | 类型 | 必需 | 描述 |
|------|------|------|------|
| templateId | string | 是 | 模板 ID |
| data | object | 是 | 评审数据 |
| format | string | 否 | 输出格式: html, json, word, pdf, markdown (默认: html) |
| includeEvidence | boolean | 否 | 是否包含证据链 (默认: true) |
| confidenceThreshold | number | 否 | 置信度阈值 (0-1, 默认: 0.7) |

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "report": {
      "templateId": "accreditation-2023",
      "chapter": {
        "id": "chapter-1",
        "title": "医疗质量与安全"
      },
      "sections": [
        {
          "sectionId": "section-1-1",
          "title": "质量管理体系",
          "paragraphs": [
            {
              "clauseId": "clause-1.1.1",
              "title": "质量管理部门设置",
              "content": "根据系统数据，我院设立了独立的质量管理部门...",
              "evidence": [...],
              "confidence": 0.85
            }
          ]
        }
      ],
      "generationTime": "2026-03-24T10:30:00.000Z",
      "confidenceScore": 85
    },
    "html": "<!DOCTYPE html>...",
    "confidenceScore": 85,
    "confidenceLevel": "good"
  },
  "cached": false
}
```

**Response Fields**:

| 字段 | 类型 | 描述 |
|------|------|------|
| report | object | 生成的报告数据 |
| html | string | HTML 格式的报告 |
| confidenceScore | number | 置信度分数 (0-100) |
| confidenceLevel | string | 置信度等级 |
| cached | boolean | 是否来自缓存 |

**Error Response** (400 Bad Request):
```json
{
  "success": false,
  "error": {
    "code": "INVALID_REQUEST",
    "message": "Missing required field: diagnoses",
    "details": {
      "field": "data.diagnoses"
    }
  }
}
```

---

### 4. 批量生成

批量生成多个科室的报告。

**Endpoint**: `POST /api/batch`

**Request Body**:
```json
{
  "templateId": "accreditation-2023",
  "dataByDepartment": {
    "儿科": {
      "diagnoses": [...],
      "statistics": {...}
    },
    "心内科": {
      "diagnoses": [...],
      "statistics": {...}
    },
    "外科": {
      "diagnoses": [...],
      "statistics": {...}
    }
  },
  "format": "markdown",
  "includeConfidence": true
}
```

**Request Parameters**:

| 参数 | 类型 | 必需 | 描述 |
|------|------|------|------|
| templateId | string | 是 | 模板 ID |
| dataByDepartment | object | 是 | 各科室数据，key为科室名 |
| format | string | 否 | 输出格式 (默认: markdown) |
| includeConfidence | boolean | 否 | 是否包含置信度 (默认: true) |

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "儿科": {
      "report": {...},
      "html": "...",
      "confidenceScore": 80,
      "confidenceLevel": "good"
    },
    "心内科": {
      "report": {...},
      "html": "...",
      "confidenceScore": 85,
      "confidenceLevel": "good"
    },
    "外科": {
      "report": {...},
      "html": "...",
      "confidenceScore": 75,
      "confidenceLevel": "fair"
    }
  },
  "count": 3,
  "successful": 3,
  "failed": 0
}
```

---

### 5. 生成分享链接

为报告生成可分享的链接。

**Endpoint**: `POST /api/share`

**Request Body**:
```json
{
  "report": {
    "templateId": "accreditation-2023",
    "chapter": {...},
    "sections": [...],
    "confidenceScore": 85
  },
  "options": {
    "title": "2025年季度评审报告",
    "passwordProtected": true,
    "password": "secret123",
    "expireMs": 2592000000,
    "maxVisits": 100,
    "allowedOrigins": ["https://example.com"]
  }
}
```

**Request Parameters**:

| 参数 | 类型 | 必需 | 描述 |
|------|------|------|------|
| report | object | 是 | 报告数据 |
| options.title | string | 否 | 分享标题 |
| options.passwordProtected | boolean | 否 | 是否密码保护 |
| options.password | string | 否 | 密码 |
| options.expireMs | number | 否 | 过期时间 (毫秒，默认: 30天) |
| options.maxVisits | number | 否 | 最大访问次数 |

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "id": "report_abc123def456",
    "url": "/share/report_abc123def456",
    "title": "2025年季度评审报告",
    "passwordProtected": true,
    "expireAt": "2026-04-24T10:00:00.000Z",
    "maxVisits": 100,
    "currentVisits": 0
  }
}
```

---

### 6. 验证分享链接

验证分享链接的有效性。

**Endpoint**: `POST /api/share/validate`

**Request Body**:
```json
{
  "id": "report_abc123def456",
  "password": "secret123"
}
```

**Response** (200 OK):
```json
{
  "success": true,
  "valid": true,
  "expired": false,
  "maxVisitsExceeded": false,
  "requiresPassword": true
}
```

---

### 7. 访问分享链接

访问分享链接。

**Endpoint**: `POST /api/share/visit`

**Request Body**:
```json
{
  "id": "report_abc123def456"
}
```

**Response** (200 OK):
```json
{
  "success": true,
  "visits": 1
}
```

---

### 8. 获取分享统计

获取分享链接的统计数据。

**Endpoint**: `GET /api/share/stats`

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "totalLinks": 10,
    "totalVisits": 250,
    "links": [
      {
        "id": "report_abc123",
        "title": "季度评审报告",
        "visits": 25,
        "createdAt": "2026-03-01T00:00:00.000Z"
      }
    ]
  }
}
```

---

### 9. 检查导出权限

检查用户是否有导出权限。

**Endpoint**: `POST /api/access/check`

**Request Body**:
```json
{
  "userId": "user123",
  "reportId": "report_abc123",
  "format": "word"
}
```

**Response** (200 OK):
```json
{
  "success": true,
  "allowed": true,
  "reason": "User has access level: read",
  "accessLevel": "read"
}
```

---

### 10. 导出报告

直接导出报告到文件（Word/PDF）。

**Endpoint**: `POST /api/export`

**Request Body**:
```json
{
  "report": {...},
  "format": "word",
  "filename": "report.docx"
}
```

**Response** (200 OK with file):
```
Content-Type: application/vnd.openxmlformats-officedocument.wordprocessingml.document
Content-Disposition: attachment; filename="report.docx"
```

---

## CLI 接口

### 命令概览

```bash
npx auto-accreditation-draft [command] [options]
```

### 可用命令

| 命令 | 描述 |
|------|------|
| `generate` | 生成单份报告 |
| `batch` | 批量处理多个科室 |
| `data-validation` | 数据验证和清理 |
| `share` | 生成分享链接 |
| `version` | 查看版本信息 |
| `help` | 显示帮助 |

### generate 命令

生成单份报告。

```bash
npx auto-accreditation-draft generate \
  --template templates/accreditation-2023.json \
  --data data/department.json \
  --output report.html \
  --format html \
  --share
```

**选项**:

| 选项 | 描述 | 默认值 |
|------|------|--------|
| `--template <path>` | 模板文件路径 | `templates/accreditation-2023.json` |
| `--data <path>` | 数据文件路径 | (必需) |
| `--output <path>` | 输出文件路径 | `./output/report.html` |
| `--format <format>` | 输出格式 | `html` |
| `--share` | 生成分享链接 | `false` |
| `--password <pwd>` | 分享链接密码 | (无) |
| `--verbose` | 显示详细日志 | `false` |
| `--config <path>` | 配置文件路径 | `./config.json` |

**输出格式**:
- `html` - HTML 格式
- `json` - JSON 格式
- `word` - Word 文档 (.docx)
- `pdf` - PDF 文档
- `markdown` - Markdown 文档

### batch 命令

批量处理多个科室。

```bash
npx auto-accreditation-draft batch \
  --data data/departments/ \
  --output reports/ \
  --format markdown \
  --template templates/accreditation-2023.json
```

**选项**:

| 选项 | 描述 | 默认值 |
|------|------|--------|
| `--data <dir>` | 数据目录路径 | (必需) |
| `--output <dir>` | 输出目录 | `./output/reports` |
| `--template <path>` | 模板文件路径 | `templates/accreditation-2023.json` |
| `--format <format>` | 输出格式 | `markdown` |
| `--verbose` | 显示详细日志 | `false` |
| `--config <path>` | 配置文件路径 | `./config.json` |

**数据目录格式**:
```
data/departments/
├── pediatrics.json
├── cardiology.json
└── surgery.json
```

### data-validation 命令

验证和清理数据。

```bash
npx auto-accreditation-draft data-validation \
  --data data/department.json \
  --clean \
  --output data/cleaned.json
```

**选项**:

| 选项 | 描述 |
|------|------|
| `--data <path>` | 数据文件路径 (必需) |
| `--clean` | 自动清理数据 |
| `--output <path>` | 清理后数据输出路径 |

### share 命令

生成分享链接。

```bash
npx auto-accreditation-draft share \
  --data data/department.json \
  --password secret123
```

**选项**:

| 选项 | 描述 |
|------|------|
| `--data <path>` | 数据文件路径 (必需) |
| `--template <path>` | 模板路径 |
| `--password <pwd>` | 密码 (可选) |

---

## TypeScript SDK

### 安装

```bash
npm install hospital-accreditation-draft
```

### 使用示例

```typescript
import { DraftGenerator, LLMClient, TemplateLoader } from 'hospital-accreditation-draft';
import { createProvider } from 'hospital-accreditation-draft/llm/providers';

// 1. 配置 LLM
const provider = createProvider({
  provider: 'openai',
  apiKey: process.env.OPENAI_API_KEY,
  model: 'gpt-3.5-turbo'
});

const llmClient = new LLMClient(provider);
const templateLoader = new TemplateLoader();

// 2. 创建生成器
const generator = new DraftGenerator(llmClient, templateLoader);

// 3. 准备数据
const data = {
  diagnoses: [
    { id: 'D001', icd10: 'I10', name: '高血压', date: '2025-01-15' }
  ],
  statistics: { bedCount: 50, outpatientCount: 1200 }
};

// 4. 生成报告
const report = await generator.generateFullReport('accreditation-2023', data);

console.log('报告生成完成！');
console.log(`置信度: ${report.confidenceScore}`);
console.log(`段落数: ${report.sections.reduce((sum, s) => sum + s.paragraphs.length, 0)}`);
```

### SDK 模块

#### TemplateLoader

```typescript
import { TemplateLoader } from 'hospital-accreditation-draft';

const loader = new TemplateLoader('templates/accreditation-2023.json');

// 加载模板
const template = loader.loadTemplate();

// 按 ID 查询条款
const clause = loader.getClauseById('clause-1.1.1');

// 获取所有条款
const clauses = loader.getAllClauses();

// 获取评分要点
const scoringPoints = loader.getScoringPoints('clause-1.1.1');
```

#### DraftGenerator

```typescript
import { DraftGenerator } from 'hospital-accreditation-draft';

const generator = new DraftGenerator(llmClient, templateLoader);

// 生成单份报告
const report = await generator.generateFullReport('accreditation-2023', data, {
  progressTracker: myTracker,
  concurrency: 3,
  timeoutMs: 60000
});

// 批量生成
const reports = await generator.generateBatchReports('accreditation-2023', {
  '儿科': pediatricsData,
  '心内科': cardiologyData
});
```

#### LLMClient

```typescript
import { LLMClient } from 'hospital-accreditation-draft';

const client = new LLMClient(provider, templateLoader);

// 生成提示词
const prompt = client.generatePrompt(clause, evidence, 0.85);

// 调用 LLM
const response = await client.callLLM(prompt, { timeoutMs: 60000 });

// 批量调用
const responses = await client.batchCallLLM(prompts, { concurrency: 3 });

// 计算 token
const tokens = client.countTokens(text);
```

#### 其他模块

```typescript
import {
  EvidenceExtractor,
  ClauseMatcher,
  ConfidenceScorer,
  HTMLRenderer,
  MarkdownExporter,
  BulkExporter
} from 'hospital-accreditation-draft';

// 证据提取
const extractor = new EvidenceExtractor();
const evidence = extractor.extractFromDiagnoses(diagnoses);

// 条款匹配
const matcher = new ClauseMatcher();
const matched = matcher.getMatchedItems(clause, data);
const coverage = matcher.calculateCoverage(clause, data);

// 置信度评分
const scorer = new ConfidenceScorer();
const score = scorer.calculateConfidence(data);

// HTML 渲染
const renderer = new HTMLRenderer();
const html = renderer.renderReport(report, {
  includeEvidence: true,
  showConfidence: true
));

// Markdown 导出
const exporter = new MarkdownExporter();
const markdown = exporter.exportReport(report);
```

---

## Webhook

### 生成完成通知

当报告生成完成时，可以配置 Webhook 通知。

**配置**:
```json
{
  "webhook": {
    "url": "https://example.com/webhook/report-generated",
    "events": ["report_generated"],
    "method": "POST"
  }
}
```

**Webhook Payload**:
```json
{
  "event": "report_generated",
  "timestamp": "2026-03-24T10:30:00.000Z",
  "report": {
    "id": "report_abc123",
    "templateId": "accreditation-2023",
    "confidenceScore": 85,
    "outputUrl": "/api/report/report_abc123/download"
  },
  "metadata": {
    "generatedBy": "auto-accreditation-draft",
    "version": "1.0.0"
  }
}
```

---

## SDK 示例代码

### Node.js 示例

```javascript
const { DraftGenerator, LLMClient, TemplateLoader } = require('hospital-accreditation-draft');
const fs = require('fs');

async function main() {
  // 配置
  const llmClient = LLMClient.fromEnv(new TemplateLoader());
  const generator = new DraftGenerator(llmClient, new TemplateLoader());

  // 读取数据
  const data = JSON.parse(fs.readFileSync('data.json', 'utf-8'));

  // 生成报告
  const report = await generator.generateFullReport('accreditation-2023', data);

  // 保存报告
  fs.writeFileSync('report.json', JSON.stringify(report, null, 2));

  console.log(`报告生成完成！置信度: ${report.confidenceScore}`);
}

main().catch(console.error);
```

### Python 示例 (通过 HTTP API)

```python
import requests
import json

# 配置
API_URL = "http://localhost:3000"
API_KEY = "your-api-key"

def generate_report(data):
    headers = {
        "Authorization": f"Bearer {API_KEY}",
        "Content-Type": "application/json"
    }

    payload = {
        "templateId": "accreditation-2023",
        "data": data,
        "format": "html"
    }

    response = requests.post(f"{API_URL}/api/generate", json=payload, headers=headers)
    return response.json()

# 使用
data = {
    "diagnoses": [...],
    "statistics": {...}
}

result = generate_report(data)
print(f"报告生成完成！置信度: {result['data']['confidenceScore']}")
```

---

## 版本管理

### 当前版本

v1.0.0

### 向后兼容性

- 所有 API 都有版本前缀 `/api/v1/`
- 推荐使用 `Accept: application/vnd.hospital-accreditation-draft.v1+json` 头

---

## 更新日志

### v1.0.0 (2026-03-24)

- 初始版本发布
- 支持 HTML/Word/PDF/Markdown 导出
- 支持单份和批量报告生成
- 支持分享链接功能
- 支持置信度评分

---

## 技术支持

- **文档**: https://github.com/your-org/hospital-accreditation-draft
- **Issue**: https://github.com/your-org/hospital-accreditation-draft/issues
- **Email**: support@example.com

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
