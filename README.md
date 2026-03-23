# 等级评审自评报告自动生成系统

医院三级评审自评报告自动生成系统，从电子病历/HIS 数据自动生成符合等级评审格式要求的文字材料初稿，用 LLM 生成证据链支撑的报告段落，支持 CLI 批量处理和 Web 单份润色。

## 功能特性

- **等级评审条款模板**：基于 2023 年版三级医院评审标准，包含医疗质量与安全、护理、医技、急诊四大模块
- **数据适配器**：支持从电子病历（EMR）和医院信息系统（HIS）提取核心数据
- **LLM 生成报告**：使用大语言模型生成符合评审要求的文字材料，包含证据链支撑
- **CLI 批量处理**：支持命令行批量生成多个科室的报告
- **Web 服务**：提供 Web API 和 HTML 界面，支持单份报告在线编辑和润色
- **多格式导出**：支持 HTML、Word、PDF 等格式导出
- **置信度评分**：评估每份报告的数据完整性和可信度
- **缓存机制**：加速重复报告生成
- **错误校验**：规则引擎校验 LLM 生成内容的合理性

## 安装

```bash
cd hospital-accreditation-draft
npm install
```

## 配置

复制 `.env.example` 到 `.env` 并填写配置：

```env
# OpenAI API 配置
OPENAI_API_KEY=your_api_key
OPENAI_API_BASE=https://api.openai.com/v1

# 其他 LLM 提供商配置（可选）
DASHSCOPE_API_KEY=your_dashscope_key
ZHIPU_API_KEY=your_zhipu_key

# 数据库连接（可选，用于连接真实 HIS/EMR 系统）
DATABASE_URL=

# 服务配置
PORT=3000
```

## 运行

### 启动 Web 服务

```bash
npm start
```

访问 `http://localhost:3000` 查看 Web 界面。

### 使用 CLI

```bash
# 生成单份报告
npx auto-accreditation-draft generate --template templates/accreditation-2023.json --data data/sample-emr-data.json --output report.html

# 批量处理
npx auto-accreditation-draft batch --data data/departments/ --output reports/

# 查看帮助
npx auto-accreditation-draft --help
```

## 项目结构

```
hospital-accreditation-draft/
├── src/
│   ├── adapters/       # 数据适配器（EMR、HIS）
│   ├── cache/          # 缓存机制
│   ├── config/         # 配置管理
│   ├── data-validation/ # 数据验证
│   ├── evidence/       # 证据提取
│   ├── export/         # 导出模块（Word、PDF）
│   ├── generator/      # 报告生成器
│   ├── llm/            # LLM 客户端和提供商会
│   ├── matcher/        # 条款-证据匹配引擎
│   ├── renderer/       # 报告渲染器
│   ├── scorer/         # 置信度评分
│   ├── server/         # Web 服务器
│   ├── template-loader.ts
│   ├── logger/
│   └── validation/     # 规则引擎
├── bin/
│   └── auto-accreditation-draft.ts
├── templates/
│   └── accreditation-2023.json
├── data/
│   └── examples/
├── test/
│   ├── e2e/
│   └── unit/
├── dist/
├── package.json
└── README.md
```

## 文档

本项目提供完整的文档：

- **[USAGE.md](./USAGE.md)** - 用户手册：快速开始、安装、配置、使用指南
- **[DEVELOPMENT.md](./DEVELOPMENT.md)** - 开发者指南：开发环境、代码规范、构建运行、测试
- **[ARCHITECTURE.md](./ARCHITECTURE.md)** - 系统架构文档：架构设计、模块说明、数据流
- **[API.md](./API.md)** - API 文档：HTTP API、CLI、TypeScript SDK 使用说明

## 示例

### 快速示例

```bash
# 安装依赖
npm install

# 配置 API 密钥
cp .env.example .env
# 编辑 .env 填写您的 API 密钥

# 生成单份报告
npx auto-accreditation-draft generate \
  --template templates/accreditation-2023.json \
  --data data/examples/sample-emr-data.json \
  --output report.html \
  --format html

# 批量处理多个科室
npx auto-accreditation-draft batch \
  --data data/departments/ \
  --output reports/ \
  --format markdown
```

### Web 服务示例

```bash
# 启动 Web 服务
npm start

# 访问 http://localhost:3000 查看 Web 界面
```

### API 调用示例 (cURL)

```bash
curl -X POST http://localhost:3000/api/generate \
  -H "Content-Type: application/json" \
  -d '{
    "templateId": "accreditation-2023",
    "data": {
      "diagnoses": [...],
      "statistics": {...}
    },
    "format": "html"
  }'
```

## 使用场景

| 场景 | 命令 |
|------|------|
| 单份报告生成 | `npx auto-accreditation-draft generate --data data.json` |
| 批量报告生成 | `npx auto-accreditation-draft batch --data departments/` |
| 数据验证 | `npx auto-accreditation-draft data-validation --data data.json` |
| Web 服务 | `npm start` |

## 技术栈

- Node.js 16+ with TypeScript
- Express.js Web Server
- LLM 集成（OpenAI / DashScope / Zhipu）
- docxtemplater (Word) / pdfmake (PDF)

## 支持作者

---

## 支持作者

如果您觉得这个项目对您有帮助，欢迎打赏支持！

![Buy Me a Coffee](buymeacoffee.png)

**Buy me a coffee (crypto)**

| 币种 | 地址 |
|------|------|
| BTC | `bc1qc0f5tv577z7yt59tw8sqaq3tey98xehy32frzd` |
| ETH / USDT | `0x3b7b6c47491e4778157f0756102f134d05070704` |
| SOL | `6Xuk373zc6x6XWcAAuqvbWW92zabJdCmN3CSwpsVM6sd` |
