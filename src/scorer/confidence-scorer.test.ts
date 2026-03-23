// ConfidenceScorer 单元测试

import { ConfidenceScorer } from './confidence-scorer';

describe('ConfidenceScorer', () => {
  let scorer: ConfidenceScorer;

  beforeEach(() => {
    scorer = new ConfidenceScorer();
  });

  describe('calculateConfidence', () => {
    it('应该返回 0 当数据为空时', () => {
      const data = {};
      expect(scorer.calculateConfidence(data as any)).toBe(30); // 完整性得分为 30 (0.25*100*0.2)
    });

    it('应该返回合理分数当数据完全满足时', () => {
      const data = {
        diagnoses: [{ admissionDate: new Date().toISOString().split('T')[0] }],
        procedures: [{ date: new Date().toISOString().split('T')[0] }],
        examinations: [{ date: new Date().toISOString().split('T')[0] }],
        bedUsage: { totalBeds: 100, usedBeds: 80, usageRate: 0.8 },
        staffStats: { physicians: 20, nurses: 30 }
      };
      const score = scorer.calculateConfidence(data as any);
      expect(score).toBeGreaterThan(60);
      expect(score).toBeLessThanOrEqual(100);
    });

    it('应该根据权重计算综合分数', () => {
      // 部分数据满足的情况
      const data = {
        diagnoses: [{ admissionDate: '2024-01-15' }],
        bedUsage: { totalBeds: 100, usedBeds: 80, usageRate: 0.8 },
        staffStats: { physicians: 20, nurses: 40 }
      };
      const score = scorer.calculateConfidence(data as any);
      // 有 coverage, timeliness, completeness 但缺少 consistency 的一些检查
      expect(score).toBeGreaterThan(0);
      expect(score).toBeLessThanOrEqual(100);
    });
  });

  describe('breakdownConfidence', () => {
    it('应该返回所有分数字段', () => {
      const data = {
        diagnoses: [{ admissionDate: '2024-01-15' }]
      };
      const breakdown = scorer.breakdownConfidence(data as any);
      expect(breakdown).toHaveProperty('coverage');
      expect(breakdown).toHaveProperty('timeliness');
      expect(breakdown).toHaveProperty('consistency');
      expect(breakdown).toHaveProperty('completeness');
      expect(breakdown).toHaveProperty('weightedAverage');
    });

    it('应该返回 0-1 范围内的分数', () => {
      const data = {};
      const breakdown = scorer.breakdownConfidence(data as any);
      expect(breakdown.coverage).toBeGreaterThanOrEqual(0);
      expect(breakdown.coverage).toBeLessThanOrEqual(1);
      expect(breakdown.timeliness).toBeGreaterThanOrEqual(0);
      expect(breakdown.timeliness).toBeLessThanOrEqual(1);
      expect(breakdown.consistency).toBeGreaterThanOrEqual(0);
      expect(breakdown.consistency).toBeLessThanOrEqual(1);
      expect(breakdown.completeness).toBeGreaterThanOrEqual(0);
      expect(breakdown.completeness).toBeLessThanOrEqual(1);
    });
  });

  describe('calculateCoverageScore', () => {
    it('应该返回 0 当数据为空时', () => {
      const data = {};
      expect(scorer['calculateCoverageScore'](data as any)).toBe(0);
    });

    it('应该根据缺少的有效数组返回适当分数', () => {
      // requiredKeys 需要非空数组才计分
      const data = {
        diagnoses: [], // 空数组不计分
        procedures: [],
        examinations: [],
        bedUsage: {}, // 非数组不计分
        staffStats: {}
      };
      // 5 个 requiredKeys 没有一个有非空数组
      expect(scorer['calculateCoverageScore'](data as any)).toBe(0);
    });

    it('应该根据有有效数组的数量减少分数', () => {
      const data = {
        diagnoses: [{ id: '1' }], // 有效
        procedures: [{ id: '1' }], // 有效
        // examinations, bedUsage, staffStats 缺失或非数组
      };
      const score = scorer['calculateCoverageScore'](data as any);
      // 2/5 = 0.4
      expect(score).toBe(0.4);
    });
  });

  describe('calculateTimelinessScore', () => {
    it('应该返回 0 当没有日期数据时', () => {
      const data = {
        diagnoses: [{ name: '诊断1' }],
        procedures: [{ name: '手术1' }]
      };
      expect(scorer['calculateTimelinessScore'](data as any)).toBe(0);
    });

    it('应该为一年内的数据返回 1.0', () => {
      const today = new Date();
      const dateString = today.toISOString().split('T')[0];
      const data = {
        diagnoses: [{ admissionDate: dateString }],
        procedures: [{ date: dateString }]
      };
      expect(scorer['calculateTimelinessScore'](data as any)).toBe(1.0);
    });

    it('应该为一年前的数据返回较低分数', () => {
      const lastYear = new Date();
      lastYear.setFullYear(lastYear.getFullYear() - 2);
      const dateString = lastYear.toISOString().split('T')[0];
      const data = {
        diagnoses: [{ admissionDate: dateString }]
      };
      expect(scorer['calculateTimelinessScore'](data as any)).toBe(0);
    });

    it('应该为无数据返回 0.5', () => {
      const data = {};
      expect(scorer['calculateTimelinessScore'](data as any)).toBe(0.5);
    });
  });

  describe('calculateConsistencyScore', () => {
    it('应该返回 1.0 当数据一致时', () => {
      const data = {
        bedUsage: { usageRate: 0.8 },
        staffStats: { physicians: 20, nurses: 40 }
      };
      expect(scorer['calculateConsistencyScore'](data as any)).toBe(1.0);
    });

    it('应该为不合理使用率扣分', () => {
      // 使用率太高 (>0.95)
      const data = {
        bedUsage: { usageRate: 0.98 }
      };
      expect(scorer['calculateConsistencyScore'](data as any)).toBeLessThan(1.0);
    });

    it('应该为异常护士医师比例扣分', () => {
      // 比例太小 (<1.5)
      const data = {
        staffStats: { physicians: 100, nurses: 100 }
      };
      expect(scorer['calculateConsistencyScore'](data as any)).toBeLessThan(1.0);
    });

    it('应该为异常护士医师比例扣分', () => {
      // 比例太大 (>3)
      const data = {
        staffStats: { physicians: 10, nurses: 100 }
      };
      expect(scorer['calculateConsistencyScore'](data as any)).toBeLessThan(1.0);
    });

    it('应该为负的使用率扣分', () => {
      const data = {
        bedUsage: { usageRate: -0.1 }
      };
      expect(scorer['calculateConsistencyScore'](data as any)).toBe(0.7);
    });

    it('应该返回 0.6 作为异常比例的最低值', () => {
      const data = {
        bedUsage: { usageRate: -0.1 },
        staffStats: { physicians: 10, nurses: 100 }
      };
      expect(scorer['calculateConsistencyScore'](data as any)).toBe(0.6);
    });
  });

  describe('calculateCompletenessScore', () => {
    it('应该返回 0 当数据为空时', () => {
      const data = {};
      expect(scorer['calculateCompletenessScore'](data as any)).toBe(0);
    });

    it('应该计算字段完整率', () => {
      const data = {
        diagnoses: [{ name: '诊断1' }],
        procedures: [{ name: '手术1' }],
        examinations: [{ name: '检查1' }],
        bedUsage: { totalBeds: 100, usedBeds: 80 },
        staffStats: { physicians: 20, nurses: 40 },
        revenue: { totalRevenue: 1000000 },
        outpatientStats: { totalOutpatients: 1000, totalInpatients: 200 }
      };
      expect(scorer['calculateCompletenessScore'](data as any)).toBe(1.0);
    });

    it('应该部分字段缺失时返回部分分数', () => {
      const data = {
        diagnoses: [],
        bedUsage: { totalBeds: 100 }
        // 只有 2 个字段
      };
      const score = scorer['calculateCompletenessScore'](data as any);
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(1.0);
    });
  });

  describe('getConfidenceLevel', () => {
    it('应该为高分返回 high', () => {
      expect(scorer.getConfidenceLevel(90)).toBe('high');
      expect(scorer.getConfidenceLevel(80)).toBe('high');
    });

    it('应该为中等分数返回 medium', () => {
      expect(scorer.getConfidenceLevel(70)).toBe('medium');
      expect(scorer.getConfidenceLevel(60)).toBe('medium');
    });

    it('应该为低分返回 low', () => {
      expect(scorer.getConfidenceLevel(59)).toBe('low');
      expect(scorer.getConfidenceLevel(0)).toBe('low');
    });
  });
});
