// 测试证据提取器

import { EvidenceExtractor } from '../../src/evidence/extractor';

describe('EvidenceExtractor', () => {
  let extractor: EvidenceExtractor;

  beforeEach(() => {
    extractor = new EvidenceExtractor();
  });

  describe('extractFromDiagnoses', () => {
    it('应该从诊断数据中提取证据', () => {
      const diagnoses = [
        { id: 'd1', code: 'I10', name: '高血压', admissionDate: '2025-01-15', department: '心血管内科' },
        { id: 'd2', code: 'E11.9', name: '糖尿病', admissionDate: '2025-01-10', department: '内分泌科' }
      ];

      const evidence = extractor.extractFromDiagnoses(diagnoses);
      expect(evidence.length).toBe(2);
      expect(evidence[0].type).toBe('diagnosis');
      expect(evidence[0].source).toBe('EMR');
    });

    it('应该为每个诊断生成证据项', () => {
      const diagnoses = [{ id: 'd1', code: 'I10', name: '高血压', admissionDate: '2025-01-15', department: '心血管内科' }];
      const evidence = extractor.extractFromDiagnoses(diagnoses);

      evidence.forEach(item => {
        expect(item).toHaveProperty('id');
        expect(item).toHaveProperty('type');
        expect(item).toHaveProperty('source');
        expect(item).toHaveProperty('content');
        expect(item).toHaveProperty('timestamp');
        expect(item).toHaveProperty('metadata');
      });
    });
  });

  describe('extractFromProcedures', () => {
    it('应该从手术数据中提取证据', () => {
      const procedures = [
        { id: 'p1', code: '34.01', name: '手术', date: '2025-01-16', department: '心血管内科', surgeon: '张医生' }
      ];

      const evidence = extractor.extractFromProcedures(procedures);
      expect(evidence.length).toBe(1);
      expect(evidence[0].type).toBe('procedure');
      expect(evidence[0].source).toBe('EMR');
    });
  });

  describe('extractFromExaminations', () => {
    it('应该从检查数据中提取证据', () => {
      const examinations = [
        { id: 'e1', type: '影像检查', name: 'X光', date: '2025-01-15', result: '正常', department: '放射科' }
      ];

      const evidence = extractor.extractFromExaminations(examinations);
      expect(evidence.length).toBe(1);
      expect(evidence[0].type).toBe('examination');
    });
  });

  describe('extractFromStatistics', () => {
    it('应该从统计数据中提取证据', () => {
      const stats = {
        bedUsage: { totalBeds: 100, usedBeds: 87, usageRate: 0.87 },
        staffStats: { physicians: 45, nurses: 120 }
      };

      const evidence = extractor.extractFromStatistics(stats);
      expect(evidence.length).toBeGreaterThan(0);
      expect(evidence.some(e => e.type === 'statistic')).toBe(true);
    });
  });

  describe('formatEvidence', () => {
    it('应该格式化单个证据项', () => {
      const evidenceItem: any = {
        id: 'e1',
        type: 'diagnosis',
        source: 'EMR',
        content: '测试内容',
        timestamp: '2025-01-15',
        metadata: { code: 'I10', name: '高血压' }
      };

      const formatted = extractor.formatEvidence(evidenceItem);
      expect(formatted).toContain('测试内容');
      expect(formatted).toContain('I10');
    });

    it('应该格式化证据数组', () => {
      const items: any[] = [
        { id: 'e1', type: 'diagnosis', source: 'EMR', content: '内容1', timestamp: '2025-01-15', metadata: {} },
        { id: 'e2', type: 'procedure', source: 'EMR', content: '内容2', timestamp: '2025-01-16', metadata: {} }
      ];

      const formatted = extractor.formatEvidence(items);
      expect(formatted).toContain('内容1');
      expect(formatted).toContain('内容2');
      expect(formatted.split('\n\n').length).toBe(2);
    });
  });
});
