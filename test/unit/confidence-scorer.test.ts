// 测试置信度评分模块

import { ConfidenceScorer } from '../../src/scorer/confidence-scorer';

describe('ConfidenceScorer', () => {
  let scorer: ConfidenceScorer;

  beforeEach(() => {
    scorer = new ConfidenceScorer();
  });

  describe('calculateConfidence', () => {
    it('应该返回0-100之间的分数', () => {
      const data = {
        diagnoses: [{ admissionDate: '2025-01-15' }],
        procedures: [{ date: '2025-01-16' }],
        examinations: [],
        bedUsage: { usageRate: 0.85 },
        staffStats: { physicians: 10, nurses: 30 }
      };

      const score = scorer.calculateConfidence(data);
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(100);
    });

    it('应该在数据为空时返回较低的分数', () => {
      const score = scorer.calculateConfidence({});
      // 空数据时 timeliness 得 0.5 (无数据默认), consistency 得 1.0, coverage 和 completeness 为 0
      // 分数 = 0*0.35 + 0.5*0.20 + 1.0*0.20 + 0*0.25 = 0.3, timeout 为 30
      expect(score).toBe(30);
    });
  });

  describe('breakdownConfidence', () => {
    it('应该返回各维度分数', () => {
      const data = {
        diagnoses: [{ admissionDate: '2025-01-15' }],
        procedures: [],
        examinations: [],
        bedUsage: { usageRate: 0.85 },
        staffStats: { physicians: 10, nurses: 30 }
      };

      const breakdown = scorer.breakdownConfidence(data);
      expect(breakdown).toHaveProperty('coverage');
      expect(breakdown).toHaveProperty('timeliness');
      expect(breakdown).toHaveProperty('consistency');
      expect(breakdown).toHaveProperty('completeness');
      expect(breakdown).toHaveProperty('weightedAverage');
    });

    it('应该在数据为空时返回0分数', () => {
      const breakdown = scorer.breakdownConfidence({});
      expect(breakdown.coverage).toBe(0);
    });
  });

  describe('calculateCoverageScore', () => {
    it('应该根据存在的数据类型计算覆盖率', () => {
      // 只提供 diagnoses 和 procedures（有数据），coverage 应该是 2/5
      const data: any = {
        diagnoses: [{ id: 1 }],
        procedures: [{ id: 2 }]
      };

      const score = scorer['calculateCoverageScore'](data);
      expect(score).toBe(2 / 5);
    });

    it('应该在数据为空时返回0', () => {
      const score = scorer['calculateCoverageScore']({});
      expect(score).toBe(0);
    });
  });

  describe('calculateTimelinessScore', () => {
    it('应该计算数据时效性', () => {
      const today = new Date().toISOString().split('T')[0];
      const data: any = {
        diagnoses: [{ admissionDate: today }],
        procedures: [{ date: today }]
      };

      const score = scorer['calculateTimelinessScore'](data);
      expect(score).toBe(1); // 最新数据应该得满分
    });

    it('应该在无数据时返回0.5', () => {
      const data: any = { diagnoses: [], procedures: [] };
      const score = scorer['calculateTimelinessScore'](data);
      expect(score).toBe(0.5);
    });
  });

  describe('calculateConsistencyScore', () => {
    it('应该检查床位使用率合理性', () => {
      const data: any = { bedUsage: { usageRate: 0.85 } };
      const score = scorer['calculateConsistencyScore'](data);
      expect(score).toBe(1); // 0.85在合理范围内
    });

    it('应该检查医师护士比例', () => {
      const data: any = {
        bedUsage: { usageRate: 0.85 },
        staffStats: { physicians: 10, nurses: 25 } // 比例为2.5，在合理范围内
      };
      const score = scorer['calculateConsistencyScore'](data);
      expect(score).toBe(1);
    });
  });

  describe('calculateCompletenessScore', () => {
    it('应该计算字段完整性', () => {
      const data: any = {
        diagnoses: [],
        procedures: [],
        examinations: [],
        bedUsage: { totalBeds: 100, usedBeds: 87 },
        staffStats: { physicians: 10, nurses: 30 }
        // revenue 和 outpatientStats 缺失
      };

      const score = scorer['calculateCompletenessScore'](data);
      expect(score).toBeGreaterThan(0);
      expect(score).toBeLessThan(1);
    });

    it('应该在数据为空时返回0', () => {
      const score = scorer['calculateCompletenessScore']({});
      expect(score).toBe(0);
    });
  });

  describe('getConfidenceLevel', () => {
    it('应该返回high当分数>=80', () => {
      expect(scorer.getConfidenceLevel(80)).toBe('high');
      expect(scorer.getConfidenceLevel(95)).toBe('high');
    });

    it('应该返回medium当分数在60-79之间', () => {
      expect(scorer.getConfidenceLevel(60)).toBe('medium');
      expect(scorer.getConfidenceLevel(75)).toBe('medium');
      expect(scorer.getConfidenceLevel(79.9)).toBe('medium');
    });

    it('应该返回low当分数<60', () => {
      expect(scorer.getConfidenceLevel(59)).toBe('low');
      expect(scorer.getConfidenceLevel(0)).toBe('low');
    });
  });
});
