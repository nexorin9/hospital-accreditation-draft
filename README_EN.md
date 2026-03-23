# Hospital Accreditation Self-Assessment Report Auto-Generation System

Automated generation of self-assessment reports for Level-3 Hospital Accreditation. Directly extracts data from Electronic Medical Records (EMR) and Hospital Information Systems (HIS) to generate draft reports in compliance with accreditation standards. Supports CLI batch processing and Web single-report polishing using LLM.

## Features

- **Accreditation Clause Templates**: Based on the 2023 Level-3 Hospital Accreditation Standards, covering four major modules: Medical Quality and Safety, Nursing, Medical Technology, and Emergency Care
- **Data Adapters**: Supports extraction of core data from EMR and HIS systems
- **LLM Report Generation**: Uses Large Language Models to generate text materials compliant with accreditation requirements, with evidence chain support
- **CLI Batch Processing**: Supports command-line batch generation of reports for multiple departments
- **Web Service**: Provides Web API and HTML interface for online single-report editing and polishing
- **Multi-Format Export**: Supports export in HTML, Word, PDF, and other formats
- **Confidence Scoring**: Evaluates data completeness and credibility for each report
- **Caching Mechanism**: Accelerates repeated report generation
- **Error Validation**: Rule engine validates the reasonableness of LLM-generated content

## Installation

```bash
cd hospital-accreditation-draft
npm install
```

## Configuration

Copy `.env.example` to `.env` and fill in the configuration:

```env
# OpenAI API Configuration
OPENAI_API_KEY=your_api_key
OPENAI_API_BASE=https://api.openai.com/v1

# Other LLM Provider Configuration (optional)
DASHSCOPE_API_KEY=your_dashscope_key
ZHIPU_API_KEY=your_zhipu_key

# Database Connection (optional, for connecting to real HIS/EMR systems)
DATABASE_URL=

# Service Configuration
PORT=3000
```

## Running

### Start Web Service

```bash
npm start
```

Visit `http://localhost:3000` to view the web interface.

### Use CLI

```bash
# Generate a single report
npx auto-accreditation-draft generate --template templates/accreditation-2023.json --data data/sample-emr-data.json --output report.html

# Batch processing
npx auto-accreditation-draft batch --data data/departments/ --output reports/

# Show help
npx auto-accreditation-draft --help
```

## Project Structure

```
hospital-accreditation-draft/
├── src/
│   ├── adapters/       # Data adapters (EMR, HIS)
│   ├── cache/          # Caching mechanism
│   ├── config/         # Configuration management
│   ├── data-validation/ # Data validation
│   ├── evidence/       # Evidence extraction
│   ├── export/         # Export modules (Word, PDF)
│   ├── generator/      # Report generator
│   ├── llm/            # LLM client and provider integrations
│   ├── matcher/        # Clause-evidence matching engine
│   ├── renderer/       # Report renderer
│   ├── scorer/         # Confidence scoring
│   ├── server/         # Web server
│   ├── template-loader.ts
│   ├── logger/
│   └── validation/     # Rule engine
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

## Documentation

This project provides complete documentation:

- **[USAGE.md](./USAGE_EN.md)** - User Guide: Quick Start, Installation, Configuration, Usage Guide
- **[DEVELOPMENT.md](./DEVELOPMENT_EN.md)** - Developer Guide: Development Environment, Code Standards, Building and Running, Testing
- **[ARCHITECTURE.md](./ARCHITECTURE_EN.md)** - System Architecture Documentation: Architecture Design, Module Descriptions, Data Flow
- **[API.md](./API_EN.md)** - API Documentation: HTTP API, CLI, TypeScript SDK Usage Guide

## Examples

### Quick Example

```bash
# Install dependencies
npm install

# Configure API key
cp .env.example .env
# Edit .env to fill in your API key

# Generate a single report
npx auto-accreditation-draft generate \
  --template templates/accreditation-2023.json \
  --data data/examples/sample-emr-data.json \
  --output report.html \
  --format html

# Batch process multiple departments
npx auto-accreditation-draft batch \
  --data data/departments/ \
  --output reports/ \
  --format markdown
```

### Web Service Example

```bash
# Start Web Service
npm start

# Visit http://localhost:3000 to view the Web interface
```

### API Call Example (cURL)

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

## Usage Scenarios

| Scenario | Command |
|----------|---------|
| Single report generation | `npx auto-accreditation-draft generate --data data.json` |
| Batch report generation | `npx auto-accreditation-draft batch --data departments/` |
| Data validation | `npx auto-accreditation-draft data-validation --data data.json` |
| Web service | `npm start` |

## Technology Stack

- Node.js 16+ with TypeScript
- Express.js Web Server
- LLM Integration (OpenAI / DashScope / Zhipu)
- docxtemplater (Word) / pdfmake (PDF)

---

## 支持作者

如果您觉得这个项目对您有帮助，欢迎打赏支持！
Wechat:gdgdmp
![Buy Me a Coffee](buymeacoffee.png)

**Buy me a coffee (crypto)**

| 币种 | 地址 |
|------|------|
| BTC | `bc1qc0f5tv577z7yt59tw8sqaq3tey98xehy32frzd` |
| ETH / USDT | `0x3b7b6c47491e4778157f0756102f134d05070704` |
| SOL | `6Xuk373zc6x6XWcAAuqvbWW92zabJdCmN3CSwpsVM6sd` |
