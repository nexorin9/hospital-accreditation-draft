// TemplateLoader 单元测试

import { TemplateLoader } from '../src/template-loader';

describe('TemplateLoader', () => {
  let loader: TemplateLoader;
  const testTemplatePath = 'templates/accreditation-2023.json';

  beforeEach(() => {
    loader = new TemplateLoader(testTemplatePath);
  });

  describe('loadTemplate', () => {
    it('应该加载并解析 JSON 模板', () => {
      const template = loader.loadTemplate();
      expect(template).toBeDefined();
      expect(template.version).toBe('2023');
      expect(template.title).toBe('三级医院评审标准（2023年版）');
      expect(template.chapters).toHaveLength(4); // 4 个大模块
    });

    it('应该缓存模板结果', () => {
      const template1 = loader.loadTemplate();
      const template2 = loader.loadTemplate();
      expect(template1).toBe(template2); // 应该是同一对象
    });

    it('应该抛出错误当模板文件不存在时', () => {
      const invalidLoader = new TemplateLoader('nonexistent.json');
      expect(() => invalidLoader.loadTemplate()).toThrow('Template file not found');
    });
  });

  describe('getTemplate', () => {
    it('应该返回缓存的模板', () => {
      const template = loader.loadTemplate();
      expect(loader.getTemplate()).toBe(template);
    });

    it('应该在未加载时返回 null', () => {
      const newLoader = new TemplateLoader(testTemplatePath);
      expect(newLoader.getTemplate()).toBeNull();
    });
  });

  describe('getClauseById', () => {
    it('应该返回匹配 ID 的条款', () => {
      const clause = loader.getClauseById('clause-1-1-1');
      expect(clause).toBeDefined();
      expect(clause!.id).toBe('clause-1-1-1');
      expect(clause!.title).toBe('质量管理体系与持续改进');
    });

    it('应该返回 null 当条款不存在时', () => {
      const clause = loader.getClauseById('nonexistent-clause');
      expect(clause).toBeNull();
    });

    it('应该正确查找 nested 条款', () => {
      const clause = loader.getClauseById('clause-3-2-1');
      expect(clause).toBeDefined();
      expect(clause!.id).toBe('clause-3-2-1');
    });
  });

  describe('getAllClauses', () => {
    it('应该返回所有条款', () => {
      const clauses = loader.getAllClauses();
      // 根据模板，应该有多个条款
      expect(clauses).toHaveLength(16); // 所有章节的条款总数
      expect(clauses[0].id).toBe('clause-1-1-1');
    });
  });

  describe('getScoringPoints', () => {
    it('应该返回条款的评分要点', () => {
      const points = loader.getScoringPoints('clause-1-1-1');
      expect(points).toHaveLength(3);
      expect(points[0].id).toBe('point-1-1-1-1');
      expect(points[0].description).toBe('设立质量管理组织，明确职责分工');
    });

    it('应该返回空数组当条款不存在时', () => {
      const points = loader.getScoringPoints('nonexistent-clause');
      expect(points).toHaveLength(0);
    });
  });

  describe('getChapters', () => {
    it('应该返回所有章节', () => {
      const chapters = loader.getChapters();
      expect(chapters).toHaveLength(4);
      expect(chapters[0].id).toBe('chapter-1');
      expect(chapters[0].title).toBe('医疗质量与安全');
    });
  });

  describe('Clause structure', () => {
    it('应该有正确的章节结构', () => {
      const template = loader.loadTemplate();
      const chapter = template.chapters[0];
      expect(chapter).toHaveProperty('id');
      expect(chapter).toHaveProperty('title');
      expect(chapter).toHaveProperty('description');
      expect(chapter.sections).toBeInstanceOf(Array);
    });

    it('应该有正确的section结构', () => {
      const chapter = loader.loadTemplate().chapters[0];
      const section = chapter.sections[0];
      expect(section).toHaveProperty('id');
      expect(section).toHaveProperty('title');
      expect(section.clauses).toBeInstanceOf(Array);
    });

    it('应该有正确的条款结构', () => {
      const clause = loader.getClauseById('clause-1-1-1')!;
      expect(clause).toHaveProperty('id');
      expect(clause).toHaveProperty('title');
      expect(clause).toHaveProperty('description');
      expect(clause.scoringPoints).toBeInstanceOf(Array);
      expect(clause.requiredData).toBeInstanceOf(Array);
      expect(clause.chapterId).toBe('chapter-1');
    });

    it('应该有正确的评分要点结构', () => {
      const points = loader.getScoringPoints('clause-1-1-1');
      const point = points[0];
      expect(point).toHaveProperty('id');
      expect(point).toHaveProperty('description');
      expect(point.evidenceRequired).toBeInstanceOf(Array);
    });
  });

  describe('Chapter structure verification', () => {
    it('第一章应该包含医疗质量与安全相关章节', () => {
      const chapter = loader.loadTemplate().chapters[0];
      expect(chapter.title).toBe('医疗质量与安全');
      expect(chapter.sections).toHaveLength(2); // 质量管理体系, 医疗安全与患者安全
    });

    it('第二章应该包含护理相关章节', () => {
      const chapter = loader.loadTemplate().chapters[1];
      expect(chapter.title).toBe('护理');
    });

    it('第三章应该包含医技相关章节', () => {
      const chapter = loader.loadTemplate().chapters[2];
      expect(chapter.title).toBe('医技');
    });

    it('第四章应该包含急诊相关章节', () => {
      const chapter = loader.loadTemplate().chapters[3];
      expect(chapter.title).toBe('急诊');
    });
  });
});
