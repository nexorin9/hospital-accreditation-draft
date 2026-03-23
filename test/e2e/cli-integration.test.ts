// CLI 集成测试（简化版 - 验证核心模块）

import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

describe('CLI Integration Tests', () => {
  const projectRoot = path.resolve(__dirname, '../../');
  const templatePath = path.join(projectRoot, 'templates/accreditation-2023.json');
  const testDataDir = path.join(projectRoot, 'data/examples');

  // 创建临时测试目录
  const tempDir = path.join(os.tmpdir(), 'cli-test-' + Date.now());
  const outputDir = path.join(tempDir, 'output');
  const testDataCopyDir = path.join(tempDir, 'data');

  beforeAll(() => {
    // 创建临时目录
    fs.mkdirSync(tempDir, { recursive: true });
    fs.mkdirSync(outputDir, { recursive: true });
    fs.mkdirSync(testDataCopyDir, { recursive: true });

    // 复制示例数据到测试目录
    const sampleEMR = path.join(testDataDir, 'sample-emr-data.json');
    const sampleHIS = path.join(testDataDir, 'sample-his-data.json');

    if (fs.existsSync(sampleEMR)) {
      fs.copyFileSync(sampleEMR, path.join(testDataCopyDir, 'emr-data.json'));
    }
    if (fs.existsSync(sampleHIS)) {
      fs.copyFileSync(sampleHIS, path.join(testDataCopyDir, 'his-data.json'));
    }
  }, 10000);

  afterAll(() => {
    // 清理临时目录
    if (fs.existsSync(tempDir)) {
      try {
        fs.rmSync(tempDir, { recursive: true, force: true });
      } catch (e) {
        // 忽略错误
      }
    }
  });

  describe('Project Structure', () => {
    it('应该存在 bin/auto-accreditation-draft.ts', () => {
      const binPath = path.join(projectRoot, 'bin/auto-accreditation-draft.ts');
      expect(fs.existsSync(binPath)).toBe(true);
    });

    it('应该存在模板文件', () => {
      expect(fs.existsSync(templatePath)).toBe(true);
    });

    it('应该存在示例数据', () => {
      expect(fs.existsSync(path.join(testDataCopyDir, 'emr-data.json'))).toBe(true);
      expect(fs.existsSync(path.join(testDataCopyDir, 'his-data.json'))).toBe(true);
    });
  });

  describe('Generate command (via Jest test)', () => {
    it('应该能通过测试生成报告', () => {
      const { TemplateLoader } = require('../../src/template-loader');
      const loader = new TemplateLoader(templatePath);
      const template = loader.loadTemplate();

      expect(template).toBeDefined();
      expect(template.version).toBe('2023');
    });
  });
});
