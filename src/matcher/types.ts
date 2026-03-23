// 条款-证据匹配引擎类型定义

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
