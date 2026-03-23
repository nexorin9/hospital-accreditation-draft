// 条款-证据匹配引擎

import { Clause } from '../template-loader';

export interface MatchResult {
  clauseId: string;
  matching: boolean;
  matchedItems: MatchedItem[];
  coverageRatio: number;
  score: number;
}

export interface MatchedItem {
  id: string;
  type: string;
  source: string;
  content: string;
  relevanceScore: number;
}

export class ClauseMatcher {
  /**
   * 判断某条款是否有对应数据
   */
  matches(clause: Clause, data: any): boolean {
    if (!data || Object.keys(data).length === 0) {
      return false;
    }

    // 检查数据中是否包含条款所需的数据类型
    for (const requiredType of clause.requiredData) {
      if (!this.hasDataType(data, requiredType)) {
        return false;
      }
    }

    return true;
  }

  /**
   * 获取匹配的数据项
   */
  getMatchedItems(clause: Clause, data: any): MatchedItem[] {
    const items: MatchedItem[] = [];

    for (const requiredType of clause.requiredData) {
      const matched = this.extractMatchingItems(data, requiredType);
      items.push(...matched);
    }

    // 按相关性分数排序
    items.sort((a, b) => b.relevanceScore - a.relevanceScore);
    return items;
  }

  /**
   * 计算数据覆盖率
   */
  calculateCoverage(clause: Clause, data: any): number {
    const matchingItems = this.getMatchedItems(clause, data);
    const requiredPoints = clause.scoringPoints.length;

    if (requiredPoints === 0) {
      return 1.0;
    }

    // 计算覆盖率
    const coverage = Math.min(1.0, matchingItems.length / requiredPoints);
    return coverage;
  }

  /**
   * 计算综合匹配分数
   */
  calculateScore(clause: Clause, data: any): number {
    const hasData = this.matches(clause, data);
    if (!hasData) {
      return 0;
    }

    const coverage = this.calculateCoverage(clause, data);
    const matchItems = this.getMatchedItems(clause, data);

    // 基础分：是否有数据
    const baseScore = hasData ? 50 : 0;

    // 覆盖度分（0-30）
    const coverageScore = coverage * 30;

    // 匹配项质量分（0-20）
    const qualityScore = matchItems.length > 0
      ? Math.min(20, matchItems.reduce((sum, item) => sum + item.relevanceScore, 0) / matchItems.length * 10)
      : 0;

    return Math.round(baseScore + coverageScore + qualityScore);
  }

  private hasDataType(data: any, _type: string): boolean {
    // 检查数据对象中是否存在指定类型的数据
    const dataTypes = [
      'diagnoses', 'procedures', 'examinations',
      'bedUsage', 'staffStats', 'revenue', 'outpatientStats'
    ];
    return dataTypes.some(dt => data[dt] && Array.isArray(data[dt]) && data[dt].length > 0);
  }

  private extractMatchingItems(data: any, type: string): MatchedItem[] {
    const items: MatchedItem[] = [];

    const typeMap: Record<string, string[]> = {
      diagnoses: ['diagnoses'],
      procedures: ['procedures'],
      examinations: ['examinations'],
      bedUsage: ['bedUsage'],
      staffStats: ['staffStats'],
      revenue: ['revenue'],
      outpatientStats: ['outpatientStats']
    };

    const keys = typeMap[type] || [];
    for (const key of keys) {
      if (data[key] && Array.isArray(data[key])) {
        data[key].forEach((item: any, index: number) => {
          items.push({
            id: item.id || `item-${index}`,
            type,
            source: key,
            content: JSON.stringify(item),
            relevanceScore: 0.8
          });
        });
      }
    }

    return items;
  }
}
