# 等级评审自评报告生成系统 - 用户手册

## 目录
- [简介](#简介)
- [快速开始](#快速开始)
- [安装](#安装)
- [配置](#配置)
- [使用方式](#使用方式)
- [CLI 使用指南](#cli-使用指南)
- [Web 使用指南](#web-使用指南)
- [数据格式](#数据格式)
- [输出格式](#输出格式)
- [常见问题](#常见问题)

---

## 简介

等级评审自评报告生成系统是一个专为医院设计的智能化工具，用于自动生成符合国家三级医院评审标准的文字材料初稿。

### 核心功能

- **智能报告生成**：基于电子病历（EMR）和医院信息系统（HIS）数据，自动生成符合等级评审要求的自评报告
- **证据链支撑**：系统自动提取诊断、手术、检查等数据作为报告内容的支撑证据
- **置信度评分**：评估每份报告的数据完整性和可信度
- **多格式导出**：支持 HTML、Word、PDF、Markdown 等多种格式
- **批量处理**：CLI 模式支持批量处理多个科室的数据
- **Web 服务**：提供 Web API 和交互式 HTML 界面，支持在线编辑和润色

---

## 快速开始

### 3 分钟快速体验

```bash
# 1. 克隆或进入项目目录
cd hospital-accreditation-draft

# 2. 安装依赖
npm install

# 3. 配置 API 密钥（使用 OpenAI 兼容接口）
cp .env.example .env
# 编辑 .env 文件，填写你的 API 密钥

# 4. 运行示例数据生成报告
npx auto-accreditation-draft generate \
  --template templates/accreditation-2023.json \
  --data data/examples/sample-emr-data.json \
  --output report.html \
  --format html

# 5. 查看生成的报告
# 在浏览器中打开 report.html
```

---

## 安装

### 系统要求

- Node.js 16+（推荐 18+）
- npm 8+
- 约 500MB 可用磁盘空间

### 步骤

```bash
# 克隆项目
git clone https://github.com/your-org/hospital-accreditation-draft.git
cd hospital-accreditation-draft

# 安装依赖
npm install

# 构建项目（可选，用于生产环境）
npm run build
```

### 验证安装

```bash
# 查看版本信息
npx auto-accreditation-draft --version

# 查看帮助
npx auto-accreditation-draft --help
```

---

## 配置

### 环境变量配置

复制 `.env.example` 文件并重命名为 `.env`：

```bash
cp .env.example .env
```

编辑 `.env` 文件：

```env
# ==========================================
# LLM 提供商配置（必需）
# ==========================================

# OpenAI 配置（推荐）
OPENAI_API_KEY=sk-your-api-key-here
OPENAI_API_BASE=https://api.openai.com/v1

# 或使用国内大模型（可选）
# DASHSCOPE_API_KEY=your-dashscope-key
# ZHIPU_API_KEY=your-zhipu-key

# LLM 模型配置
LLM_MODEL=gpt-3.5-turbo

# ==========================================
# 服务配置（可选）
# ==========================================

# Web 服务端口
PORT=3000

# 数据库连接（连接真实 HIS/EMR 系统时需要）
# DATABASE_URL=postgresql://user:password@localhost:5432/hospital

# ==========================================
# 输出配置（可选）
# ==========================================

# 默认输出格式
DEFAULT_FORMAT=html

# 置信度阈值（0-1）
CONFIDENCE_THRESHOLD=0.7
```

### 配置项说明

| 变量 | 必需 | 说明 | 示例 |
|------|------|------|------|
| OPENAI_API_KEY | 是 | OpenAI API 密钥 | sk-xxx... |
| OPENAI_API_BASE | 否 | API 基础 URL（兼容 OpenAI 接口） | https://api.openai.com/v1 |
| LLM_MODEL | 否 | 使用的模型名称 | gpt-3.5-turbo |
| PORT | 否 | Web 服务端口 | 3000 |
| DATABASE_URL | 否 | 数据库连接字符串 | postgresql://... |

---

## 使用方式

系统提供两种主要使用方式：

1. **CLI 命令行模式**：适合批量处理、自动化脚本、CI/CD 集成
2. **Web 服务模式**：适合交互式报告生成、在线编辑和润色

### 选择建议

| 场景 | 推荐方式 |
|------|----------|
| 批量生成多个科室报告 | CLI |
| 单份报告精细编辑 | Web |
| 集成到自动化流程 | CLI |
| 首次体验和测试 | Web |
| 定时任务生成 | CLI |

---

## CLI 使用指南

### 基础命令格式

```bash
npx auto-accreditation-draft [command] [options]
```

### 命令列表

#### 1. generate - 生成单份报告

```bash
npx auto-accreditation-draft generate \
  --template templates/accreditation-2023.json \
  --data data/examples/sample-emr-data.json \
  --output report.html \
  --format html \
  --share
```

**选项说明**

| 选项 | 必需 | 说明 |
|------|------|------|
| --template | 否 | 模板文件路径（默认：templates/accreditation-2023.json） |
| --data | 是 | 数据文件路径 |
| --output | 否 | 输出文件路径（默认：./output/report.html） |
| --format | 否 | 输出格式：html, json, word, pdf, markdown（默认：html） |
| --share | 否 | 生成分享链接 |
| --password | 否 | 分享链接密码（与 --share 配合使用） |
| --verbose | 否 | 显示详细日志 |

**示例**

```bash
# 生成 HTML 报告
npx auto-accreditation-draft generate \
  --data data/pedeiatrics-department.json \
  --output reports/pedeiatrics-report.html

# 生成 Word 文档
npx auto-accreditation-draft generate \
  --data data/cardiology-department.json \
  --output reports/cardiology-report.docx \
  --format word

# 生成带密码保护的分享链接
npx auto-accreditation-draft generate \
  --data data/data.json \
  --output report.html \
  --share \
  --password secret123
```

#### 2. batch - 批量处理多个科室

```bash
npx auto-accreditation-draft batch \
  --data data/departments/ \
  --output reports/ \
  --format markdown \
  --template templates/accreditation-2023.json
```

**选项说明**

| 选项 | 必需 | 说明 |
|------|------|------|
| --data | 是 | 数据目录路径（包含多个 .json 文件） |
| --output | 否 | 输出目录（默认：./output/reports） |
| --template | 否 | 模板文件路径 |
| --format | 否 | 输出格式：markdown, html, word, pdf（默认：markdown） |

**数据目录格式**

```
data/departments/
├── pediatrics-department.json
├── cardiology-department.json
├── surgery-department.json
└── ...
```

**示例**

```bash
# 批量生成所有科室报告为 Markdown
npx auto-accreditation-draft batch \
  --data data/departments/ \
  --output reports/
```

#### 3. data-validation - 数据验证和清理

```bash
# 验证数据
npx auto-accreditation-draft data-validation \
  --data data/sample.json

# 验证并自动清理
npx auto-accreditation-draft data-validation \
  --data data/sample.json \
  --clean \
  --output data/cleaned.json
```

#### 4. share - 生成分享链接

```bash
npx auto-accreditation-draft share \
  --data data/sample.json \
  --password secret123
```

#### 5. version - 查看版本信息

```bash
# 简短版本
npx auto-accreditation-draft version

# 详细版本
npx auto-accreditation-draft version --verbose
```

#### 6. help - 查看帮助

```bash
npx auto-accreditation-draft --help

# 查看特定命令的帮助
npx auto-accreditation-draft generate --help
```

### 完整示例：自动化工作流

```bash
#!/bin/bash
# auto-report.sh - 自动化生成季度评审报告

# 1. 从 HIS 系统导出数据（模拟）
# node scripts/export-his-data.js > data/quarterly.json

# 2. 验证数据
npx auto-accreditation-draft data-validation \
  --data data/quarterly.json \
  --clean \
  --output data/quarterly-cleaned.json

# 3. 生成报告
npx auto-accreditation-draft generate \
  --data data/quarterly-cleaned.json \
  --output reports/quarterly-report.html \
  --format html

# 4. 批量导出给所有科室
npx auto-accreditation-draft batch \
  --data data/departments/ \
  --output reports/quarterly/ \
  --format markdown

# 5. 发送通知（集成到企业微信/钉钉）
# node scripts/send-notification.js
```

---

## Web 使用指南

### 启动 Web 服务

```bash
# 方式 1：使用 start 脚本
npm start

# 方式 2：直接运行编译后的文件
node dist/src/server.js

# 方式 3：开发模式（带热重载）
npm run dev
```

服务启动后，访问：`http://localhost:3000`

### Web API 端点

#### 1. 健康检查

```bash
GET /health
GET /api/status
```

```json
{
  "status": "ok",
  "timestamp": "2026-03-24T10:00:00.000Z",
  "llmConfigured": true
}
```

#### 2. 生成报告

```bash
POST /api/generate
Content-Type: application/json
```

**请求体**

```json
{
  "templateId": "accreditation-2023",
  "data": {
    "diagnoses": [...],
    "procedures": [...],
    "examinations": [...]
  },
  "format": "html"
}
```

**响应**

```json
{
  "success": true,
  "data": {
    "report": {
      "templateId": "...",
      "chapter": {...},
      "sections": [...],
      "generationTime": "...",
      "confidenceScore": 0.85
    },
    "html": "<!DOCTYPE html>...",
    "confidenceScore": 85,
    "confidenceLevel": "good"
  },
  "cached": false
}
```

#### 3. 批量生成

```bash
POST /api/batch
Content-Type: application/json
```

**请求体**

```json
{
  "templateId": "accreditation-2023",
  "dataByDepartment": {
    "儿科": {...},
    "心内科": {...},
    "外科": {...}
  }
}
```

#### 4. 生成分享链接

```bash
POST /api/share
Content-Type: application/json
```

**请求体**

```json
{
  "report": {...},
  "options": {
    "title": "季度评审报告",
    "passwordProtected": true,
    "password": "secret123",
    "expireMs": 2592000000,
    "maxVisits": 100
  }
}
```

**响应**

```json
{
  "success": true,
  "data": {
    "id": "report_abc123",
    "url": "/share/abc123",
    "passwordProtected": true,
    "expiresAt": "2026-04-24T10:00:00.000Z",
    "maxVisits": 100
  }
}
```

### Web 前端集成

```html
<!DOCTYPE html>
<html>
<head>
    <title>等级评审报告生成</title>
    <style>
        body { font-family: Arial, sans-serif; max-width: 1200px; margin: 0 auto; padding: 20px; }
        .form-group { margin-bottom: 15px; }
        label { display: block; margin-bottom: 5px; font-weight: bold; }
        textarea { width: 100%; height: 200px; font-family: monospace; }
        button { background: #667eea; color: white; padding: 10px 20px; border: none; cursor: pointer; }
        #result { margin-top: 20px; }
    </style>
</head>
<body>
    <h1>等级评审报告生成</h1>

    <div class="form-group">
        <label>数据 (JSON 格式)</label>
        <textarea id="dataInput" placeholder='{"diagnoses": [...], "procedures": [...]}'></textarea>
    </div>

    <button onclick="generateReport()">生成报告</button>

    <div id="result"></div>

    <script>
        async function generateReport() {
            const data = JSON.parse(document.getElementById('dataInput').value);

            const response = await fetch('/api/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ data })
            });

            const result = await response.json();
            document.getElementById('result').innerHTML = result.data.html;
        }
    </script>
</body>
</html>
```

---

## 数据格式

### 报告数据结构

```json
{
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
        "HGB": "130",
        "PLT": "250"
      }
    }
  ],
  "statistics": {
    "bedCount": 50,
    "outpatientCount": 1200,
    "admissionCount": 300,
    "averageStayDays": 7.5,
    "readmissionRate": 0.05
  }
}
```

### EMR 数据字段说明

| 字段 | 类型 | 必需 | 说明 |
|------|------|------|------|
| id | string | 是 | 记录唯一标识 |
| icd10 | string | 否 | ICD-10 编码 |
| name | string | 是 | 名称/诊断名称 |
| date | string | 否 | 日期（ISO 8601 格式） |
| type | string | 否 | 类型：'main'/'secondary'/'complication' |
| department | string | 否 | 科室名称 |

### HIS 数据字段说明

| 字段 | 类型 | 必需 | 说明 |
|------|------|------|------|
| bedCount | number | 否 | 床位数量 |
| outpatientCount | number | 否 | 门诊量 |
| admissionCount | number | 否 | 入院人数 |
| averageStayDays | number | 否 | 平均住院日 |
| readmissionRate | number | 否 | 再入院率 |

### 模板文件结构

```json
{
  "version": "2023",
  "title": "三级医院评审标准（2023 年版）",
  "chapters": [
    {
      "id": "chapter-1",
      "title": "医疗质量与安全",
      "sections": [
        {
          "id": "section-1-1",
          "title": "质量管理体系",
          "clauses": [
            {
              "id": "clause-1.1.1",
              "title": "质量管理部门设置",
              "description": "医院应设立专门的质量管理部门...",
              "scoringPoints": [
                {
                  "id": "score-1",
                  "description": "有独立的质量管理部门"
                }
              ],
              "requiredData": ["statistics"]
            }
          ]
        }
      ]
    }
  ]
}
```

---

## 输出格式

### HTML 格式

**特点**：适合在线展示、打印、存档

**包含内容**：
- 封面页
- 目录（可折叠展开）
- 各章节内容
- 证据链（可折叠查看）
- 置信度评分
- 页脚信息

### Word (.docx) 格式

**特点**：适合正式提交、编辑

**生成方式**：

```bash
npx auto-accreditation-draft generate \
  --data data.json \
  --output report.docx \
  --format word
```

**包含内容**：
- 标题、作者、日期
- 目录
- 正文（段落样式）
- 表格
- 页眉页脚

### PDF 格式

**特点**：适合归档、分享（格式固定）

**生成方式**：

```bash
npx auto-accreditation-draft generate \
  --data data.json \
  --output report.pdf \
  --format pdf
```

### Markdown 格式

**特点**：适合版本控制、.md 编辑器预览

**包含内容**：

```markdown
# 等级评审自评报告

## 医疗质量与安全

### 质量管理体系

根据系统数据，我院设立了独立的质量管理部门...

**支撑证据**：
- [统计数据] 床位数：50
- [统计数据] 门诊量：1200

**置信度**：85%
```

### JSON 格式

**特点**：适合程序处理、二次开发

---

## 置信度评分

### 评分标准

| 置信度分数 | 置信度等级 | 说明 |
|------------|------------|------|
| 90-100 | excellent | 数据完整，报告可信度极高 |
| 80-89 | good | 数据较完整，报告可信度高 |
| 70-79 | fair | 数据基本完整，报告可信度中等 |
| 60-69 | poor | 数据有一定缺失，报告需补充 |
| <60 | critical | 数据严重缺失，报告不可用 |

### 置信度计算因子

1. **数据覆盖率**（40%）：可用数据占所需数据的比例
2. **数据时效性**（30%）：数据是否为最近时间段
3. **数据一致性**（30%）：数据之间是否矛盾

### 改善置信度建议

- 补充缺少的统计数据
- 使用最新时间段的数据
- 检查数据逻辑一致性

---

## 常见问题

### Q1: LLM 调用失败怎么办？

**问题**：`Failed to call LLM: NETWORK_ERROR`

**解决方案**：

1. 检查 API 密钥是否正确
2. 检查网络连接
3. 检查 API 额度是否充足
4. 尝试更换 API 基础 URL

```bash
# 设置超时参数（如果支持）
export OPENAI_TIMEOUT_MS=120000
```

### Q2: 数据验证失败怎么办？

**问题**：数据格式不正确，验证未通过

**解决方案**：

```bash
# 使用数据清理功能
npx auto-accreditation-draft data-validation \
  --data data.json \
  --clean \
  --output data-cleaned.json
```

### Q3: 生成的报告质量不高怎么办？

**优化建议**：

1. **补充数据**：确保提供完整的统计数据
2. **调整参数**：
   - 增加 maxTokens
   - 调整 temperature（推荐 0.3-0.7）
3. **选择更高级的模型**：如 gpt-4、qwen-max

### Q4: 批量生成速度慢怎么办？

**优化方法**：

1. 增加并发数（代码层面配置）
2. 启用缓存机制
3. 使用更快的 LLM 提供商

### Q5: 如何自定义报告模板？

**方法**：编辑 `templates/accreditation-2023.json`

```json
{
  "id": "custom-clause",
  "title": "自定义条款",
  "description": "你的描述",
  "scoringPoints": [...],
  "requiredData": ["statistics", "diagnoses"]
}
```

### Q6: Docker 部署

**Dockerfile 示例**：

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

**运行**：

```bash
docker build -t accreditation .
docker run -p 3000:3000 --env-file .env accreditation
```

### Q7: 性能优化建议

| 优化项 | 建议值 |
|--------|--------|
| LLM maxTokens | 1000-2000 |
| 并发数 | 3-5 |
| 超时时间 | 60000-120000 ms |
| 缓存 | 启用 |
| 批量大小 | <50 |

---

## 技术支持

- **Email**: auto-xunhuan-med3@example.com
- **GitHub**: https://github.com/your-org/hospital-accreditation-draft
- **文档**: https://github.com/your-org/hospital-accreditation-draft/blob/main/README.md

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
