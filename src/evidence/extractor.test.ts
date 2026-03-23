// EvidenceExtractor 单元测试

import { EvidenceExtractor } from './extractor';

describe('EvidenceExtractor', () => {
  let extractor: EvidenceExtractor;

  beforeEach(() => {
    extractor = new EvidenceExtractor();
  });

  describe('extractFromDiagnoses', () => {
    it('应该从诊断数据中提取证据项', () => {
      const diagnoses = [
        {
          id: '1',
          code: 'I10',
          name: '高血压',
          admissionDate: '2024-01-15',
          department: '心内科'
        }
      ];
      const items = extractor.extractFromDiagnoses(diagnoses);
      expect(items).toHaveLength(1);
      expect(items[0]).toEqual({
        id: '1',
        type: 'diagnosis',
        source: 'EMR',
        content: '诊断编码：I10；诊断名称：高血压；入院日期：2024-01-15；科室：心内科',
        timestamp: '2024-01-15',
        metadata: {
          code: 'I10',
          name: '高血压',
          department: '心内科'
        }
      });
    });

    it('应该为没有 ID 的诊断生成默认 ID', () => {
      const diagnoses = [{ name: '测试诊断' }];
      const items = extractor.extractFromDiagnoses(diagnoses);
      expect(items[0].id).toBe('diag-0');
    });

    it('应该使用当前日期作为默认 timestamp', () => {
      const diagnoses = [{ name: '测试诊断' }];
      const items = extractor.extractFromDiagnoses(diagnoses);
      const date = new Date(items[0].timestamp);
      expect(date.getFullYear()).toBe(new Date().getFullYear());
    });

    it('应该处理空数组', () => {
      const items = extractor.extractFromDiagnoses([]);
      expect(items).toHaveLength(0);
    });
  });

  describe('extractFromProcedures', () => {
    it('应该从手术数据中提取证据项', () => {
      const procedures = [
        {
          id: '1',
          code: '00.1',
          name: '阑尾切除术',
          date: '2024-01-20',
          surgeon: '张医生',
          department: '普外科'
        }
      ];
      const items = extractor.extractFromProcedures(procedures);
      expect(items).toHaveLength(1);
      expect(items[0].type).toBe('procedure');
      expect(items[0].content).toContain('阑尾切除术');
    });

    it('应该处理空数组', () => {
      const items = extractor.extractFromProcedures([]);
      expect(items).toHaveLength(0);
    });
  });

  describe('extractFromExaminations', () => {
    it('应该从检查数据中提取证据项', () => {
      const examinations = [
        {
          id: '1',
          type: '影像',
          name: '胸部X光',
          date: '2024-01-18',
          result: '未见明显异常',
          department: '放射科'
        }
      ];
      const items = extractor.extractFromExaminations(examinations);
      expect(items).toHaveLength(1);
      expect(items[0].type).toBe('examination');
      expect(items[0].content).toContain('胸部X光');
    });

    it('应该处理空数组', () => {
      const items = extractor.extractFromExaminations([]);
      expect(items).toHaveLength(0);
    });
  });

  describe('extractFromStatistics', () => {
    it('应该从 bedUsage 提取证据', () => {
      const stats = {
        bedUsage: {
          totalBeds: 100,
          usedBeds: 80,
          usageRate: 0.8
        }
      };
      const items = extractor.extractFromStatistics(stats);
      expect(items).toHaveLength(1);
      expect(items[0].type).toBe('statistic');
      expect(items[0].metadata.statisticType).toBe('bedUsage');
    });

    it('应该从 staffStats 提取证据', () => {
      const stats = {
        staffStats: {
          physicians: 20,
          nurses: 40
        }
      };
      const items = extractor.extractFromStatistics(stats);
      expect(items).toHaveLength(1);
      expect(items[0].type).toBe('statistic');
      expect(items[0].metadata.statisticType).toBe('staffStats');
    });

    it('应该从 revenue 提取证据', () => {
      const stats = {
        revenue: {
          totalRevenue: 1000000
        }
      };
      const items = extractor.extractFromStatistics(stats);
      expect(items).toHaveLength(1);
      expect(items[0].type).toBe('statistic');
      expect(items[0].metadata.statisticType).toBe('revenue');
    });

    it('应该处理只有部分数据的情况', () => {
      const stats = {
        bedUsage: { totalBeds: 100 }
      };
      const items = extractor.extractFromStatistics(stats);
      expect(items).toHaveLength(1);
    });

    it('应该处理空对象', () => {
      const items = extractor.extractFromStatistics({});
      expect(items).toHaveLength(0);
    });
  });

  describe('formatEvidence', () => {
    it('应该格式化单个证据项', () => {
      const item = {
        id: '1',
        type: 'diagnosis' as const,
        source: 'EMR',
        content: '测试内容',
        timestamp: '2024-01-01',
        metadata: { code: 'A01', name: '测试' }
      };
      const result = extractor.formatEvidence(item);
      expect(result).toContain('[DIAGNOSIS]');
      expect(result).toContain('测试内容');
    });

    it('应该格式化证据数组', () => {
      const items = [
        {
          id: '1',
          type: 'diagnosis' as const,
          source: 'EMR',
          content: '诊断1',
          timestamp: '2024-01-01',
          metadata: {}
        },
        {
          id: '2',
          type: 'procedure' as const,
          source: 'EMR',
          content: '手术1',
          timestamp: '2024-01-02',
          metadata: {}
        }
      ];
      const result = extractor.formatEvidence(items);
      // 应该包含两个证据项，用两个换行符分隔
      expect(result).toContain('诊断1');
      expect(result).toContain('手术1');
      const sections = result.split('\n\n');
      expect(sections).toHaveLength(2);
    });
  });

  describe('formatEvidenceItem', () => {
    it('应该格式化证据项为可读文本', () => {
      const item = {
        id: '1',
        type: 'diagnosis' as const,
        source: 'EMR',
        content: '诊断内容',
        timestamp: '2024-01-01',
        metadata: { code: 'A01', name: '测试' }
      };
      const result = extractor['formatEvidenceItem'](item);
      expect(result).toContain('[DIAGNOSIS]');
      expect(result).toContain('EMR');
      expect(result).toContain('2024-01-01');
      expect(result).toContain('诊断内容');
      expect(result).toContain('code: A01');
      expect(result).toContain('name: 测试');
    });
  });
});
