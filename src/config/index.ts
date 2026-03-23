// 配置管理模块

import * as fs from 'fs';
import * as path from 'path';

export interface DatabaseConfig {
  type?: string;
  host?: string;
  port?: number;
  username?: string;
  password?: string;
  database?: string;
  url?: string;
}

export interface LLMConfig {
  provider: 'openai' | 'dashscope' | 'zhipu';
  apiKey: string;
  baseURL: string;
  model: string;
  temperature: number;
  maxTokens: number;
}

export interface OutputConfig {
  format: 'html' | 'word' | 'pdf' | 'json';
  outputDir: string;
  includeEvidence: boolean;
  confidenceThreshold: number;
}

export interface SecurityConfig {
  enableAuth: boolean;
  allowedOrigins: string[];
  rateLimit: {
    enabled: boolean;
    requestsPerMinute: number;
  };
}

export interface Config {
  database: DatabaseConfig;
  llm: LLMConfig;
  output: OutputConfig;
  security: SecurityConfig;
  server: {
    port: number;
    host: string;
  };
}

const DEFAULT_CONFIG: Config = {
  database: {
    type: 'sqlite',
    url: './data/database.db'
  },
  llm: {
    provider: 'openai',
    apiKey: '',
    baseURL: 'https://api.openai.com/v1',
    model: 'gpt-3.5-turbo',
    temperature: 0.7,
    maxTokens: 1000
  },
  output: {
    format: 'html',
    outputDir: './output',
    includeEvidence: true,
    confidenceThreshold: 0.7
  },
  security: {
    enableAuth: false,
    allowedOrigins: ['*'],
    rateLimit: {
      enabled: true,
      requestsPerMinute: 60
    }
  },
  server: {
    port: 3000,
    host: 'localhost'
  }
};

export class ConfigManager {
  private config: Config = DEFAULT_CONFIG;
  private configPath: string;

  constructor(configPath: string = './config.json') {
    this.configPath = path.resolve(configPath);
  }

  loadConfig(): Config {
    if (fs.existsSync(this.configPath)) {
      try {
        const content = fs.readFileSync(this.configPath, 'utf-8');
        const loadedConfig = JSON.parse(content);
        this.config = { ...DEFAULT_CONFIG, ...loadedConfig };
      } catch (error) {
        console.error('Failed to load config.json, using defaults:', error);
      }
    }

    // 加载环境变量
    this.loadEnvironmentVariables();

    return this.config;
  }

  saveConfig(): void {
    fs.writeFileSync(this.configPath, JSON.stringify(this.config, null, 2), 'utf-8');
  }

  validateConfig(): boolean {
    const errors: string[] = [];

    if (!this.config.llm.apiKey) {
      errors.push('LLM API key is required');
    }

    if (errors.length > 0) {
      console.error('Config validation errors:', errors);
      return false;
    }

    return true;
  }

  getConfig(): Config {
    return this.config;
  }

  private loadEnvironmentVariables(): void {
    // 从环境变量加载配置
    if (process.env.OPENAI_API_KEY) {
      this.config.llm.apiKey = process.env.OPENAI_API_KEY;
    }

    if (process.env.OPENAI_API_BASE) {
      this.config.llm.baseURL = process.env.OPENAI_API_BASE;
    }

    if (process.env.LLM_MODEL) {
      this.config.llm.model = process.env.LLM_MODEL;
    }

    if (process.env.PORT) {
      this.config.server.port = parseInt(process.env.PORT, 10);
    }

    if (process.env.DATABASE_URL) {
      this.config.database.url = process.env.DATABASE_URL;
    }
  }
}
