// 测试模板加载器

import { TemplateLoader } from '../../src/template-loader';

describe('TemplateLoader', () => {
  let loader: TemplateLoader;
  const templatePath = require('path').resolve(__dirname, '../../templates/accreditation-2023.json');

  beforeEach(() => {
    loader = new TemplateLoader(templatePath);
  });

  describe('loadTemplate', () => {
    it('应该成功加载模板文件', () => {
      const template = loader.loadTemplate();
      expect(template).toBeDefined();
      expect(template.version).toBe('2023');
      expect(template.title).toBe('三级医院评审标准（2023年版）');
      expect(template.chapters.length).toBe(4);
    });
  });

  describe('getClauseById', () => {
    it('应该根据ID返回正确的条款', () => {
      const clause = loader.getClauseById('clause-1-1-1');
      expect(clause).toBeDefined();
      expect(clause?.id).toBe('clause-1-1-1');
      expect(clause?.title).toBe('质量管理体系与持续改进');
    });

    it('应该返回null当条款不存在时', () => {
      const clause = loader.getClauseById('non-existent-clause');
      expect(clause).toBeNull();
    });
  });

  describe('getAllClauses', () => {
    it('应该返回所有条款', () => {
      const clauses = loader.getAllClauses();
      expect(clauses.length).toBeGreaterThan(0);

      // 验证 clauses 包含 expected fields
      clauses.forEach(clause => {
        expect(clause).toHaveProperty('id');
        expect(clause).toHaveProperty('title');
        expect(clause).toHaveProperty('description');
        expect(clause).toHaveProperty('scoringPoints');
        expect(clause).toHaveProperty('requiredData');
      });
    });
  });

  describe('getScoringPoints', () => {
    it('应该返回条款的评分要点', () => {
      const points = loader.getScoringPoints('clause-1-1-1');
      expect(points.length).toBe(3);
      expect(points[0]).toHaveProperty('id');
      expect(points[0]).toHaveProperty('description');
    });

    it('应该返回空数组当条款不存在时', () => {
      const points = loader.getScoringPoints('non-existent-clause');
      expect(points).toEqual([]);
    });
  });

  describe('getChapters', () => {
    it('应该返回所有章节', () => {
      const chapters = loader.getChapters();
      expect(chapters.length).toBe(4);
      expect(chapters[0].id).toBe('chapter-1');
      expect(chapters[0].title).toBe('医疗质量与安全');
    });
  });
});
