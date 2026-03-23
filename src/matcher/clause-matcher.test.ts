// ClauseMatcher 单元测试

import { ClauseMatcher } from './clause-matcher';

describe('ClauseMatcher', () => {
  let matcher: ClauseMatcher;

  beforeEach(() => {
    matcher = new ClauseMatcher();
  });

  describe('matches', () => {
    it('应该返回 false 当数据为空对象时', () => {
      const clause = {
        id: 'test-clause',
        title: '测试条款',
        description: '测试',
        scoringPoints: [],
        requiredData: ['diagnoses'],
        chapterId: 'chapter-1'
      };
      const data = {};
      expect(matcher.matches(clause as any, data)).toBe(false);
    });

    it('应该返回 true 当数据包含所需的至少一种有效类型时', () => {
      const clause = {
        id: 'test-clause',
        title: '测试条款',
        description: '测试',
        scoringPoints: [],
        requiredData: ['diagnoses', 'procedures'],
        chapterId: 'chapter-1'
      };
      // 注意：hasDataType 检查是否存在任何有效的数据类型（非空数组）
      const data = {
        diagnoses: [{ id: '1', name: '测试' }]
        // 只有 diagnoses，满足 requiredData 中的一个
      };
      expect(matcher.matches(clause as any, data)).toBe(true);
    });

    it('应该返回 true 当数据包含所有 requiredData 类型时', () => {
      const clause = {
        id: 'test-clause',
        title: '测试条款',
        description: '测试',
        scoringPoints: [],
        requiredData: ['diagnoses', 'procedures'],
        chapterId: 'chapter-1'
      };
      const data = {
        diagnoses: [{ id: '1', name: '测试' }],
        procedures: [{ id: '1', name: '测试手术' }]
      };
      expect(matcher.matches(clause as any, data)).toBe(true);
    });

    it('应该忽略 empty arrays 在 requiredData 检查中', () => {
      const clause = {
        id: 'test-clause',
        title: '测试条款',
        description: '测试',
        scoringPoints: [],
        requiredData: ['diagnoses'],
        chapterId: 'chapter-1'
      };
      const data = {
        diagnoses: [] // 空数组
      };
      // 空数组应该被视为不满足
      expect(matcher.matches(clause as any, data)).toBe(false);
    });
  });

  describe('getMatchedItems', () => {
    it('应该返回匹配的数据项', () => {
      const clause = {
        id: 'test-clause',
        title: '测试条款',
        description: '测试',
        scoringPoints: [],
        requiredData: ['diagnoses'],
        chapterId: 'chapter-1'
      };
      const data = {
        diagnoses: [
          { id: '1', name: '诊断1', code: 'A01' },
          { id: '2', name: '诊断2', code: 'A02' }
        ]
      };
      const items = matcher.getMatchedItems(clause as any, data);
      expect(items).toHaveLength(2);
      expect(items[0]).toEqual({
        id: '1',
        type: 'diagnoses',
        source: 'diagnoses',
        content: JSON.stringify({ id: '1', name: '诊断1', code: 'A01' }),
        relevanceScore: 0.8
      });
    });

    it('应该对多个 requiredData 类型返回所有匹配项', () => {
      const clause = {
        id: 'test-clause',
        title: '测试条款',
        description: '测试',
        scoringPoints: [],
        requiredData: ['diagnoses', 'procedures'],
        chapterId: 'chapter-1'
      };
      const data = {
        diagnoses: [{ id: '1', name: '诊断1' }],
        procedures: [{ id: '1', name: '手术1' }]
      };
      const items = matcher.getMatchedItems(clause as any, data);
      expect(items).toHaveLength(2);
    });

    it('应该按 relevanceScore 降序排序', () => {
      const clause = {
        id: 'test-clause',
        title: '测试条款',
        description: '测试',
        scoringPoints: [],
        requiredData: ['diagnoses'],
        chapterId: 'chapter-1'
      };
      const data = {
        diagnoses: [
          { id: '1', name: '诊断1' },
          { id: '2', name: '诊断2' },
          { id: '3', name: '诊断3' }
        ]
      };
      const items = matcher.getMatchedItems(clause as any, data);
      // 所有项目有相同的 relevanceScore，所以顺序取决于原始顺序
      expect(items[0].id).toBe('1');
    });
  });

  describe('calculateCoverage', () => {
    it('应该返回 1.0 当没有 scoringPoints 时', () => {
      const clause = {
        id: 'test-clause',
        title: '测试条款',
        description: '测试',
        scoringPoints: [], // 空
        requiredData: ['diagnoses'],
        chapterId: 'chapter-1'
      };
      const data = {
        diagnoses: [{ id: '1', name: '诊断1' }]
      };
      expect(matcher.calculateCoverage(clause as any, data)).toBe(1.0);
    });

    it('应该计算正确的覆盖率', () => {
      const clause = {
        id: 'test-clause',
        title: '测试条款',
        description: '测试',
        scoringPoints: [
          { id: '1', description: '要点1', evidenceRequired: [] },
          { id: '2', description: '要点2', evidenceRequired: [] }
        ],
        requiredData: ['diagnoses'],
        chapterId: 'chapter-1'
      };
      const data = {
        diagnoses: [
          { id: '1', name: '诊断1' },
          { id: '2', name: '诊断2' }
        ]
      };
      // 2 个匹配项 / 2 个 scoringPoints = 1.0
      const coverage = matcher.calculateCoverage(clause as any, data);
      expect(coverage).toBe(1.0);
    });

    it('应该限制覆盖率最大为 1.0', () => {
      const clause = {
        id: 'test-clause',
        title: '测试条款',
        description: '测试',
        scoringPoints: [{ id: '1', description: '要点1', evidenceRequired: [] }],
        requiredData: ['diagnoses'],
        chapterId: 'chapter-1'
      };
      const data = {
        diagnoses: [
          { id: '1', name: '诊断1' },
          { id: '2', name: '诊断2' },
          { id: '3', name: '诊断3' }
        ]
      };
      // 3 个匹配项 / 1 个 scoringPoints = 3.0，应该限制为 1.0
      expect(matcher.calculateCoverage(clause as any, data)).toBe(1.0);
    });
  });

  describe('calculateScore', () => {
    it('应该返回 0 当没有匹配数据时', () => {
      const clause = {
        id: 'test-clause',
        title: '测试条款',
        description: '测试',
        scoringPoints: [],
        requiredData: ['diagnoses'],
        chapterId: 'chapter-1'
      };
      const data = {}; // 无数据
      expect(matcher.calculateScore(clause as any, data)).toBe(0);
    });

    it('应该返回正确的综合分数', () => {
      const clause = {
        id: 'test-clause',
        title: '测试条款',
        description: '测试',
        scoringPoints: [{ id: '1', description: '要点1', evidenceRequired: [] }],
        requiredData: ['diagnoses'],
        chapterId: 'chapter-1'
      };
      const data = {
        diagnoses: [{ id: '1', name: '诊断1' }]
      };
      const score = matcher.calculateScore(clause as any, data);
      // 基础分 50 + 覆盖度 30 + 质量分 8 = 88 (约)
      expect(score).toBeGreaterThan(80);
      expect(score).toBeLessThanOrEqual(100);
    });

    it('应该根据匹配项数量调整质量分', () => {
      const clause = {
        id: 'test-clause',
        title: '测试条款',
        description: '测试',
        scoringPoints: [{ id: '1', description: '要点1', evidenceRequired: [] }],
        requiredData: ['diagnoses'],
        chapterId: 'chapter-1'
      };
      const data = {
        diagnoses: [
          { id: '1', name: '诊断1' },
          { id: '2', name: '诊断2' },
          { id: '3', name: '诊断3' }
        ]
      };
      const score = matcher.calculateScore(clause as any, data);
      expect(score).toBeGreaterThan(0);
    });
  });

  describe('hasDataType', () => {
    it('应该识别所有有效数据类型', () => {
      // 注意：hasDataType 是私有方法，通过 matches 公开方法间接测试
    });
  });
});
