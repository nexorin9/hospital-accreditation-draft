// LLM 提供商接口定义

// LLM 提供商接口定义

// 本地类型定义（避免循环引用）
interface LocalClause {
  id: string;
  title: string;
  description: string;
  scoringPoints: LocalScoringPoint[];
  requiredData: string[];
  chapterId: string;
  sectionId?: string;
}

interface LocalScoringPoint {
  id: string;
  description: string;
  evidenceRequired: string[];
}

interface LocalEvidenceItem {
  id: string;
  type: 'diagnosis' | 'procedure' | 'examination' | 'statistic';
  source: string;
  content: string;
  timestamp: string;
  metadata: {
    [key: string]: any;
  };
}

export interface LLMProvider {
  name: string;
  generatePrompt(template: LocalClause, evidence: LocalEvidenceItem[]): string;
  callLLM(prompt: string): Promise<string>;
  countTokens(text: string): number;
}
