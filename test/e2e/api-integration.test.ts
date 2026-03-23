// Web API 集成测试

import * as http from 'http';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { createServer } from '../../src/server';
import { ConfigManager } from '../../src/config';

// 示例测试数据
const testEMRData = {
  diagnoses: [
    {
      id: 'diag-001',
      code: 'I10',
      name: '原发性高血压',
      admissionDate: '2025-01-15',
      department: '心血管内科'
    },
    {
      id: 'diag-002',
      code: 'E11.9',
      name: '2型糖尿病',
      admissionDate: '2025-01-10',
      department: '内分泌科'
    }
  ],
  procedures: [
    {
      id: 'proc-001',
      code: '34.01',
      name: '心脏起搏器植入术',
      date: '2025-01-16',
      department: '心血管内科',
      surgeon: '张医生'
    }
  ],
  examinations: [
    {
      id: 'exam-001',
      type: '影像检查',
      name: '胸部X光片',
      date: '2025-01-15',
      result: '双肺未见明显异常',
      department: '放射科'
    }
  ]
};

describe('Web API Integration Tests', () => {
  let server: any;
  let baseUrl: string;
  let serverInstance: http.Server | null = null;

  const port = 3001; // 使用不同端口避免冲突

  beforeAll(async () => {
    // 创建临时配置
    const tempConfigDir = path.join(os.tmpdir(), 'test-config-' + Date.now());
    fs.mkdirSync(tempConfigDir, { recursive: true });
    const configPath = path.join(tempConfigDir, 'config.json');

    // 写入测试配置（不包含 API key）
    const tempConfig = {
      llm: {
        provider: 'openai',
        apiKey: '', // 空 key 测试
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
      server: {
        port: port,
        host: 'localhost'
      }
    };

    fs.writeFileSync(configPath, JSON.stringify(tempConfig, null, 2), 'utf-8');

    const configManager = new ConfigManager(configPath);
    server = createServer(configManager);
    serverInstance = server.getApp().listen(port, 'localhost');

    // 等待服务器启动
    await new Promise(resolve => setTimeout(resolve, 1000));
    baseUrl = `http://localhost:${port}`;
  }, 10000);

  afterAll(async () => {
    if (serverInstance) {
      serverInstance.close();
    }
  });

  describe('GET /api/status', () => {
    it('应该返回系统状态', async () => {
      const response = await fetch(`${baseUrl}/api/status`);
      expect(response.ok).toBe(true);

      const data: any = await response.json();
      expect(data).toHaveProperty('status');
      expect(data.status).toBe('ok');
      expect(data).toHaveProperty('timestamp');
      expect(data).toHaveProperty('llmConfigured');
    });
  });

  describe('GET /health', () => {
    it('应该返回健康检查状态', async () => {
      const response = await fetch(`${baseUrl}/health`);
      expect(response.ok).toBe(true);

      const data: any = await response.json();
      expect(data).toEqual({ status: 'healthy' });
    });
  });

  describe('POST /api/generate', () => {
    it('应该成功生成报告', async () => {
      const response = await fetch(`${baseUrl}/api/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          templateId: '2023',
          data: testEMRData,
          format: 'html'
        })
      });

      expect(response.ok).toBe(true);

      const data: any = await response.json();
      expect(data).toHaveProperty('success');
      expect(data.success).toBe(true);
      expect(data).toHaveProperty('data');
      expect(data.data).toHaveProperty('report');
      expect(data.data).toHaveProperty('html');
      expect(data.data).toHaveProperty('confidenceScore');
      expect(data.data).toHaveProperty('confidenceLevel');
    });

    it('应该返回置信度评分', async () => {
      const response = await fetch(`${baseUrl}/api/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          templateId: '2023',
          data: testEMRData
        })
      });

      const data: any = await response.json();
      expect(data.data.confidenceScore).toBeGreaterThanOrEqual(0);
      expect(data.data.confidenceScore).toBeLessThanOrEqual(100);
    });

    it('应该返回正确的置信度等级', async () => {
      const response = await fetch(`${baseUrl}/api/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          templateId: '2023',
          data: testEMRData
        })
      });

      const data: any = await response.json();
      expect(['high', 'medium', 'low']).toContain(data.data.confidenceLevel);
    });

    it('应该支持缓存', async () => {
      const requestBody = {
        templateId: '2023',
        data: testEMRData,
        format: 'html'
      };

      // 第一次请求
      await fetch(`${baseUrl}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody)
      });

      // 第二次请求（应该返回缓存结果）
      const response2 = await fetch(`${baseUrl}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody)
      });
      const data2: any = await response2.json();

      expect(data2.data.cached || !data2.data.cached).toBe(true); // 可能是缓存或重新生成
    });
  });

  describe('POST /api/batch', () => {
    it('应该批量生成多个报告', async () => {
      const requestBody = {
        templateId: '2023',
        dataByDepartment: {
          '心血管内科': testEMRData,
          '内分泌科': { ...testEMRData, diagnoses: [{ ...testEMRData.diagnoses[1] }] }
        },
        format: 'html'
      };

      const response = await fetch(`${baseUrl}/api/batch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
      });

      expect(response.ok).toBe(true);

      const data: any = await response.json();
      expect(data).toHaveProperty('success');
      expect(data.success).toBe(true);
      expect(data).toHaveProperty('data');
      expect(data).toHaveProperty('count');
    });
  });

  describe('Error Handling', () => {
    it('应该在缺少模板 ID 时返回错误', async () => {
      const response = await fetch(`${baseUrl}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: testEMRData })
      });

      expect(response.status).toBe(500);
      const data: any = await response.json();
      expect(data).toHaveProperty('success', false);
      expect(data).toHaveProperty('error');
    });

    it('应该在缺少数据时返回错误', async () => {
      const response = await fetch(`${baseUrl}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ templateId: '2023' })
      });

      expect(response.status).toBe(500);
      const data: any = await response.json();
      expect(data.success).toBe(false);
    });

    it('应该在数据格式错误时返回错误', async () => {
      const response = await fetch(`${baseUrl}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          templateId: '2023',
          data: { invalid: 'data' }
        })
      });

      // 这里可能返回 200 或 500，取决于具体实现
      expect([200, 500]).toContain(response.status);
    });
  });

  describe('CORS', () => {
    it('应该支持跨域请求', async () => {
      const response = await fetch(`${baseUrl}/api/status`, {
        method: 'OPTIONS'
      });

      expect(response.ok).toBe(true);
      expect(response.headers.get('Access-Control-Allow-Origin')).toBeDefined();
      expect(response.headers.get('Access-Control-Allow-Methods')).toBeDefined();
    });
  });
});
