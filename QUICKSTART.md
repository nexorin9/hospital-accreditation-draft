# 快速开始指南

## 安装步骤

### 1. 克隆或下载项目

```bash
cd hospital-accreditation-draft
```

### 2. 安装依赖

```bash
npm install
```

### 3. 配置环境

复制 `.env.example` 到 `.env` 并填写配置：

```bash
cp .env.example .env
```

编辑 `.env` 文件：

```env
# OpenAI API 配置
OPENAI_API_KEY=your_api_key_here
OPENAI_API_BASE=https://api.openai.com/v1

# LLM 模型配置
LLM_MODEL=gpt-3.5-turbo
LLM_TEMPERATURE=0.7
LLM_MAX_TOKENS=1000

# 服务配置
PORT=3000
```

## 运行项目

### 启动 Web 服务

```bash
npm start
```

或使用开发模式：

```bash
npm run dev
```

访问 `http://localhost:3000` 查看 Web 界面。

### 使用 CLI 工具

#### 生成单份报告

```bash
# 使用示例数据
npx auto-accreditation-draft generate \
  --template templates/accreditation-2023.json \
  --data data/examples/sample-emr-data.json \
  --output reports/demo-report.html \
  --format html
```

#### 批量处理

```bash
npx auto-accreditation-draft batch \
  --data data/departments/ \
  --output reports/ \
  --template templates/accreditation-2023.json
```

#### 查看帮助

```bash
npx auto-accreditation-draft --help
```

## 配置说明

### 环境变量（.env）

| 变量 | 说明 | 必填 |
|------|------|------|
| OPENAI_API_KEY | OpenAI API 密钥 | 是 |
| OPENAI_API_BASE | OpenAI API 基础URL | 否 |
| LLM_MODEL | 使用的模型名称 | 否 |
| LLM_TEMPERATURE | 模型温度参数 | 否 |
| LLM_MAX_TOKENS | 最大输出token数 | 否 |
| PORT | Web服务端口 | 否 |

### 输出格式

支持以下输出格式：

- **html** - HTML 格式（默认）
- **json** - JSON 格式
- **word** - Word 文档（.docx）
- **pdf** - PDF 文档

## 项目结构

```
hospital-accreditation-draft/
├── src/              # 源代码
│   ├── adapters/     # 数据适配器
│   ├── cache/        # 缓存机制
│   ├── config/       # 配置管理
│   ├── evidence/     # 证据提取
│   ├── export/       # 导出功能
│   ├── generator/    # 报告生成器
│   ├── llm/          # LLM 客户端
│   ├── matcher/      # 条款匹配引擎
│   ├── renderer/     # 报告渲染器
│   ├── scorer/       # 置信度评分
│   ├── server/       # Web 服务器
│   └── validation/   # 规则引擎
├── bin/              # CLI 工具
├── templates/        # 模板文件
├── data/             # 数据文件
├── output/           # 输出目录
└── logs/             # 日志目录
```

## 示例数据

项目内置了示例数据：

- `data/examples/sample-emr-data.json` - 示例电子病历数据
- `data/examples/sample-his-data.json` - 示例 HIS 数据

## 常见问题

### 1. API 调用失败

确保 `.env` 文件中正确配置了 API 密钥：

```env
OPENAI_API_KEY=sk-your_actual_api_key
```

### 2. 端口已被占用

修改 `.env` 中的 `PORT` 配置：

```env
PORT=3001
```

### 3. 跨域问题

在 `.env` 中配置允许的源：

```env
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:8080
```

## 下一步

1. 阅读 [USAGE.md](../USAGE.md) 了解详细使用说明
2. 阅读 [DEVELOPMENT.md](../DEVELOPMENT.md) 了解开发指南
3. 查看 [ARCHITECTURE.md](../ARCHITECTURE.md) 了解系统架构
