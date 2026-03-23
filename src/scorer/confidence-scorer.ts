// 置信度评分模块

// EvidenceItem 类型从 extractor 导入但当前未使用
// import { EvidenceItem } from '../evidence/extractor';

export interface ConfidenceBreakdown {
  coverage: number;
  timeliness: number;
  consistency: number;
  completeness: number;
  weightedAverage: number;
}

export class ConfidenceScorer {
  /**
   * 计算综合置信度（0-100 分）
   */
  calculateConfidence(data: any): number {
    const breakdown = this.breakdownConfidence(data);

    // 权重分配
    const weights = {
      coverage: 0.35,
      timeliness: 0.20,
      consistency: 0.20,
      completeness: 0.25
    };

    const score = breakdown.coverage * weights.coverage +
      breakdown.timeliness * weights.timeliness +
      breakdown.consistency * weights.consistency +
      breakdown.completeness * weights.completeness;

    return Math.round(score * 100);
  }

  /**
   * 分项打分详情
   */
  breakdownConfidence(data: any): ConfidenceBreakdown {
    const coverage = this.calculateCoverageScore(data);
    const timeliness = this.calculateTimelinessScore(data);
    const consistency = this.calculateConsistencyScore(data);
    const completeness = this.calculateCompletenessScore(data);

    const weightedAverage = (coverage + timeliness + consistency + completeness) / 4;

    return {
      coverage,
      timeliness,
      consistency,
      completeness,
      weightedAverage
    };
  }

  /**
   * 计算数据覆盖率分数
   */
  private calculateCoverageScore(data: any): number {
    if (!data || Object.keys(data).length === 0) {
      return 0;
    }

    const requiredKeys = ['diagnoses', 'procedures', 'examinations', 'bedUsage', 'staffStats'];
    const presentKeys = requiredKeys.filter(key => data[key] && Array.isArray(data[key]) && data[key].length > 0);

    return presentKeys.length / requiredKeys.length;
  }

  /**
   * 计算数据时效性分数
   */
  private calculateTimelinessScore(data: any): number {
    const today = new Date();
    let validCount = 0;
    let totalCount = 0;

    // 检查诊断数据日期
    if (data.diagnoses) {
      for (const diag of data.diagnoses) {
        totalCount++;
        if (diag.admissionDate) {
          const admissionDate = new Date(diag.admissionDate);
          const daysDiff = (today.getTime() - admissionDate.getTime()) / (1000 * 60 * 60 * 24);
          if (daysDiff <= 365) { // 一年内的数据
            validCount++;
          }
        }
      }
    }

    // 检查手术数据日期
    if (data.procedures) {
      for (const proc of data.procedures) {
        totalCount++;
        if (proc.date) {
          const procedureDate = new Date(proc.date);
          const daysDiff = (today.getTime() - procedureDate.getTime()) / (1000 * 60 * 60 * 24);
          if (daysDiff <= 365) {
            validCount++;
          }
        }
      }
    }

    if (totalCount === 0) {
      return 0.5; // 无数据时给中等分数
    }

    return validCount / totalCount;
  }

  /**
   * 计算数据一致性分数
   */
  private calculateConsistencyScore(data: any): number {
    let score = 1.0;

    // 检查床位使用率是否合理
    if (data.bedUsage) {
      const usageRate = data.bedUsage.usageRate;
      if (usageRate < 0 || usageRate > 1) {
        score -= 0.3;
      } else if (usageRate < 0.6 || usageRate > 0.95) {
        score -= 0.1;
      }
    }

    // 检查医师护士比例是否合理
    if (data.staffStats) {
      const { physicians, nurses } = data.staffStats;
      if (physicians > 0 && nurses > 0) {
        const ratio = nurses / physicians;
        if (ratio < 1.5 || ratio > 3) {
          score -= 0.1;
        }
      }
    }

    return Math.max(0, score);
  }

  /**
   * 计算数据完整性分数
   */
  private calculateCompletenessScore(data: any): number {
    if (!data || Object.keys(data).length === 0) {
      return 0;
    }

    let totalFields = 0;
    let filledFields = 0;

    // 统计字段完整性
    const fieldsToCheck = [
      { key: 'diagnoses', count: (d: any) => d.length },
      { key: 'procedures', count: (d: any) => d.length },
      { key: 'examinations', count: (d: any) => d.length },
      { key: 'bedUsage.totalBeds', type: 'number' },
      { key: 'bedUsage.usedBeds', type: 'number' },
      { key: 'staffStats.physicians', type: 'number' },
      { key: 'staffStats.nurses', type: 'number' },
      { key: 'revenue.totalRevenue', type: 'number' },
      { key: 'outpatientStats.totalOutpatients', type: 'number' },
      { key: 'outpatientStats.totalInpatients', type: 'number' }
    ];

    for (const field of fieldsToCheck) {
      totalFields++;
      const parts = field.key.split('.');
      let value: any = data;

      for (const part of parts) {
        if (value && value[part] !== undefined) {
          value = value[part];
        } else {
          value = undefined;
          break;
        }
      }

      if (value !== undefined) {
        filledFields++;
      }
    }

    return filledFields / totalFields;
  }

  /**
   * 获取置信度等级
   */
  getConfidenceLevel(score: number): 'high' | 'medium' | 'low' {
    if (score >= 80) {
      return 'high';
    } else if (score >= 60) {
      return 'medium';
    } else {
      return 'low';
    }
  }
}
