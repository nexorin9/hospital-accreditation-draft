// 测试条款-证据匹配引擎

import { ClauseMatcher } from '../../src/matcher/clause-matcher';
import { Clause } from '../../src/template-loader';

describe('ClauseMatcher', () => {
  let matcher: ClauseMatcher;
  let mockClause: Clause;
  let mockData: any;

  beforeEach(() => {
    matcher = new ClauseMatcher();

    mockClause = {
      id: 'test-clause',
      title: '测试条款',
      description: '测试描述',
      scoringPoints: [{ id: 'sp-1', description: '测试评分点', evidenceRequired: [] }],
      requiredData: ['diagnoses', 'procedures'],
      chapterId: 'chapter-1'
    };

    mockData = {
      diagnoses: [{ id: 'd1', code: 'I10', name: '高血压' }],
      procedures: [{ id: 'p1', code: '34.01', name: '手术' }],
      examinations: [{ id: 'e1', type: '影像检查', name: 'X光' }]
    };
  });

  describe('matches', () => {
    it('应该在数据满足条款要求时返回true', () => {
      const result = matcher.matches(mockClause, mockData);
      expect(result).toBe(true);
    });

    it('应该在数据不满足条款要求时返回false', () => {
      const incompleteData = { examinations: [] };
      const result = matcher.matches(mockClause, incompleteData);
      expect(result).toBe(false);
    });

    it('应该在数据为空时返回false', () => {
      const result = matcher.matches(mockClause, {});
      expect(result).toBe(false);
    });

    it('应该在数据为null时返回false', () => {
      const result = matcher.matches(mockClause, null as any);
      expect(result).toBe(false);
    });
  });

  describe('getMatchedItems', () => {
    it('应该返回匹配的数据项', () => {
      const items = matcher.getMatchedItems(mockClause, mockData);
      expect(items.length).toBeGreaterThan(0);
      items.forEach(item => {
        expect(item).toHaveProperty('id');
        expect(item).toHaveProperty('type');
        expect(item).toHaveProperty('source');
        expect(item).toHaveProperty('content');
      });
    });

    it('应该返回空数组当没有匹配数据时', () => {
      const noMatchClause: Clause = {
        ...mockClause,
        requiredData: ['nonExistentType']
      };
      const items = matcher.getMatchedItems(noMatchClause, mockData);
      expect(items).toEqual([]);
    });
  });

  describe('calculateCoverage', () => {
    it('应该计算数据覆盖率', () => {
      const coverage = matcher.calculateCoverage(mockClause, mockData);
      expect(coverage).toBeGreaterThan(0);
      expect(coverage).toBeLessThanOrEqual(1);
    });

    it('当无评分要点时覆盖率应该为1', () => {
      const noScoringClause: Clause = {
        ...mockClause,
        scoringPoints: []
      };
      const coverage = matcher.calculateCoverage(noScoringClause, mockData);
      expect(coverage).toBe(1);
    });
  });

  describe('calculateScore', () => {
    it('应该计算综合匹配分数', () => {
      const score = matcher.calculateScore(mockClause, mockData);
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(100);
    });

    it('当没有数据时分数应该为0', () => {
      const score = matcher.calculateScore(mockClause, {});
      expect(score).toBe(0);
    });
  });
});
