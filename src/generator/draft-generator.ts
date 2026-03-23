// 报告段落生成器

import { LLMClient } from '../llm/client';
import { TemplateLoader, Clause, Chapter } from '../template-loader';
import { EvidenceExtractor, EvidenceItem } from '../evidence/extractor';
import { ClauseMatcher } from '../matcher/clause-matcher';
import { ProgressTracker, ProgressUpdate, StageContext } from './enhancer/progress-tracker';
import { ConcurrentExecutor, ConcurrentResult } from './enhancer/concurrent-optimizer';
import { TimeoutError } from './enhancer/times-out-control';

export interface GeneratedParagraph {
  clauseId: string;
  title: string;
  content: string;
  evidence: EvidenceItem[];
  confidence: number;
}

export interface GeneratedSection {
  sectionId: string;
  title: string;
  paragraphs: GeneratedParagraph[];
}

export interface GeneratedReport {
  templateId: string;
  chapter: Chapter;
  sections: GeneratedSection[];
  generationTime: string;
  confidenceScore: number;
}

export interface GenerationOptions {
  /**
   * 进度跟踪器
   */
  progressTracker?: ProgressTracker;
  /**
   * 并发数
   */
  concurrency?: number;
  /**
   * 超时时间（毫秒）
   */
  timeoutMs?: number;
  /**
   * 中断信号
   */
  signal?: AbortSignal;
}

export class DraftGenerator {
  private llmClient: LLMClient;
  private templateLoader: TemplateLoader;
  private evidenceExtractor: EvidenceExtractor;
  private clauseMatcher: ClauseMatcher;
  private concurrentExecutor: ConcurrentExecutor;

  constructor(
    llmClient: LLMClient,
    templateLoader: TemplateLoader,
    evidenceExtractor: EvidenceExtractor,
    clauseMatcher: ClauseMatcher,
    concurrentExecutor?: ConcurrentExecutor
  ) {
    this.llmClient = llmClient;
    this.templateLoader = templateLoader;
    this.evidenceExtractor = evidenceExtractor;
    this.clauseMatcher = clauseMatcher;
    this.concurrentExecutor = concurrentExecutor || new ConcurrentExecutor();
  }

  /**
   * 生成单个段落（带超时控制）
   */
  async generateParagraph(
    clause: Clause,
    evidence: EvidenceItem[],
    confidence: number = 0,
    options?: GenerationOptions
  ): Promise<GeneratedParagraph> {
    const prompt = this.llmClient.generatePrompt(clause, evidence, confidence);
    const content = await this.llmClient.callLLM(prompt, {
      timeoutMs: options?.timeoutMs,
      signal: options?.signal
    });

    return {
      clauseId: clause.id,
      title: clause.title,
      content: content.trim(),
      evidence,
      confidence
    };
  }

  /**
   * 生成整个章节（带并发优化）
   */
  async generateSection(
    _chapter: Chapter,
    clauses: Clause[],
    allData: any,
    options?: GenerationOptions
  ): Promise<GeneratedSection[]> {
    const sections: GeneratedSection[] = [];
    const evidenceItems: EvidenceItem[] = this.evidenceExtractor.extractFromStatistics(allData);
    const clauseList = clauses.filter(clause => this.clauseMatcher.matches(clause, allData));

    // 更新进度：开始生成阶段
    options?.progressTracker?.startStage('generation', `开始生成 ${clauseList.length} 个段落`);

    // 并发生成段落
    const operations = clauseList.map((clause, index) => async (): Promise<{ paragraph: GeneratedParagraph; sectionId: string }> => {
      const matchedItems = this.clauseMatcher.getMatchedItems(clause, allData);
      const coverage = this.clauseMatcher.calculateCoverage(clause, allData);

      // 生成段落
      const evidenceForGeneration: EvidenceItem[] = [
        ...evidenceItems,
        ...matchedItems.map((item): EvidenceItem => ({
          id: item.id,
          type: item.type as EvidenceItem['type'],
          source: item.source,
          content: item.content,
          timestamp: new Date().toISOString(),
          metadata: { relevanceScore: item.relevanceScore }
        }))
      ];

      const paragraph = await this.generateParagraph(
        clause,
        evidenceForGeneration,
        coverage,
        options
      );

      const sectionId = clause.sectionId || 'default';

      // 更新进度
      const progress = ((index + 1) / clauseList.length) * 80; // 占总进度的 80%
      options?.progressTracker?.updateProgress('generation', `生成段落 ${index + 1}/${clauseList.length}`, progress);

      return { paragraph, sectionId };
    });

    const results = await this.concurrentExecutor.parallel(operations, {
      maxConcurrency: options?.concurrency ?? 3,
      timeoutMs: options?.timeoutMs,
      onProgress: (update) => {
        options?.progressTracker?.notify(update);
      }
    });

    // 整理结果
    for (const result of results) {
      if (result.success && result.data) {
        const { paragraph, sectionId } = result.data;
        let section = sections.find(s => s.sectionId === sectionId);
        if (!section) {
          section = { sectionId, title: '', paragraphs: [] };
          sections.push(section);
        }
        section.paragraphs.push(paragraph);
      }
    }

    // 更新进度：完成生成阶段
    options?.progressTracker?.updateProgress('generation', '段落生成完成', 80);
    options?.progressTracker?.startStage('scoring', '计算置信度分数');
    options?.progressTracker?.updateProgress('scoring', '置信度计算完成', 100);

    return sections;
  }

  /**
   * 生成完整报告（带进度跟踪）
   */
  async generateFullReport(
    templateId: string,
    allData: any,
    options?: GenerationOptions
  ): Promise<GeneratedReport> {
    // 初始化进度跟踪
    const tracker = options?.progressTracker || new ProgressTracker({ totalStages: 5 });
    const finalOptions = { ...options, progressTracker: tracker };

    tracker.startStage('loading', '加载评审模板');
    const template = this.templateLoader.loadTemplate();
    const chapter = template.chapters[0]; // 默认生成第一个章节

    tracker.updateProgress('loading', '模板加载完成', 20);

    const allClauses = this.templateLoader.getAllClauses();
    tracker.updateProgress('matching', '匹配数据与条款', 40);

    const sections = await this.generateSection(chapter, allClauses, allData, finalOptions);

    // 计算总置信度
    tracker.startStage('scoring', '计算置信度分数');
    const totalConfidence = sections.reduce((sum, s) => {
      return sum + s.paragraphs.reduce((pSum, p) => pSum + p.confidence, 0);
    }, 0) / Math.max(1, allClauses.length);

    tracker.completeStage('scoring', '置信度计算完成');

    return {
      templateId,
      chapter,
      sections,
      generationTime: new Date().toISOString(),
      confidenceScore: totalConfidence
    };
  }

  /**
   * 批量生成多个报告（带并发优化）
   */
  async generateBatchReports(
    templateId: string,
    dataByDepartment: Record<string, any>,
    options?: GenerationOptions
  ) {
    const departmentNames = Object.keys(dataByDepartment);
    const reports: (GeneratedReport | null)[] = new Array(departmentNames.length).fill(null);

    const operations = departmentNames.map((department, index) => async (): Promise<{ index: number; report: GeneratedReport }> => {
      try {
        const report = await this.generateFullReport(templateId, dataByDepartment[department], options);
        return { index, report };
      } catch (error) {
        console.error(`Failed to generate report for ${department}:`, error);
        throw error;
      }
    });

    const results = await this.concurrentExecutor.parallel(operations, {
      maxConcurrency: options?.concurrency ?? 3,
      timeoutMs: options?.timeoutMs,
      onProgress: (update) => {
        options?.progressTracker?.notify(update);
      }
    });

    for (const result of results) {
      if (result.success && result.data) {
        reports[result.data.index] = result.data.report;
      }
    }

    // 确保所有位置都有值（失败的用 null 占位）
    return reports.filter((r): r is GeneratedReport => r !== null);
  }
}
