// LLM 客户端和提示词模板

import { TemplateLoader, Clause, ScoringPoint } from '../template-loader';
import { EvidenceItem } from '../evidence/extractor';
import { LLMProvider } from './providers/types';
import { createProviderFromEnv } from './providers/provider-factory';
import { TimeoutController, TimeoutError } from '../generator/enhancer/times-out-control';

export type { TimeoutError };

export interface LLMConfig {
  /**
   * LLM 提供商名称: 'openai', 'dashscope', 'zhipu'
   */
  provider?: 'openai' | 'dashscope' | 'zhipu';
  /**
   * API 密钥，支持多个（主密钥优先）
   */
  apiKey?: string;
  /**
   * 备用 API 密钥列表（故障转移时使用）
   */
  backupApiKeys?: string[];
  /**
   * API 基础 URL（仅 OpenAI 兼容接口需要）
   */
  baseURL?: string;
  /**
   * 模型名称
   */
  model: string;
  /**
   * 温度参数
   */
  temperature?: number;
  /**
   * 最大 token 数
   */
  maxTokens?: number;
}

export interface LLMGenerationOptions {
  /**
   * 超时时间（毫秒）
   */
  timeoutMs?: number;
  /**
   * 中断信号
   */
  signal?: AbortSignal;
}

export class LLMClient {
  private provider: LLMProvider;
  private templateLoader: TemplateLoader; // eslint-disable-next-line @typescript-eslint/no-unused-vars
  private timeoutController: TimeoutController;

  constructor(provider: LLMProvider, templateLoader: TemplateLoader) {
    this.provider = provider;
    this.templateLoader = templateLoader;
    this.timeoutController = new TimeoutController();
  }

  /**
   * 从环境变量创建 LLMClient 实例
   */
  static fromEnv(templateLoader: TemplateLoader): LLMClient {
    const provider = createProviderFromEnv();
    return new LLMClient(provider, templateLoader);
  }

  /**
   * 生成提示词
   */
  generatePrompt(template: Clause, evidence: EvidenceItem[], confidence: number = 0): string {
    const evidenceText = this.formatEvidence(evidence);
    const scoringPoints = this.formatScoringPoints(template.scoringPoints);

    return `你是一位医院等级评审专家，需要根据提供的数据生成符合评审要求的自评报告段落。

【任务要求】
- 根据以下の条款和证据，生成一段符合等级评审要求的文字材料
- 内容必须基于提供的数据，不得虚构
- 语言正式、专业，符合医院公文风格
- 段落结构：标题 + 数据陈述 + 分析 + 结论

【评审条款】
条款ID: ${template.id}
标题: ${template.title}
描述: ${template.description}

【评分要点】
${scoringPoints}

【支撑数据】
${evidenceText}

【置信度说明】
根据数据完整性，本次生成的置信度为：${(confidence * 100).toFixed(0)}%

请生成符合要求的自评报告段落：`;
  }

  /**
   * 调用 LLM API（带超时控制）
   */
  async callLLM(prompt: string, options?: LLMGenerationOptions): Promise<string> {
    const messages = [
      {
        role: 'system' as const,
        content: '你是一位医院等级评审专家，负责生成符合三级医院评审标准的自评报告。'
      },
      {
        role: 'user' as const,
        content: prompt
      }
    ];

    try {
      const timeout = options?.timeoutMs ?? 60000;
      const operation = async () => {
        // 根据提供商使用默认模型
        const defaultModel = this.getDefaultModelForProvider();
        return await this.provider.callLLM(messages, { model: defaultModel });
      };

      const result = await this.timeoutController.withTimeout(operation, {
        llmCallTimeout: timeout,
        signal: options?.signal
      });
      return result;
    } catch (error) {
      console.error(`Error calling LLM (${this.provider.getProviderName()}):`, error);
      if (error instanceof TimeoutError) {
        throw error;
      }
      throw error;
    }
  }

  /**
   * 调用 LLM 原始 API（带超时控制）
   */
  async callLLMRaw(prompt: string, options?: LLMGenerationOptions): Promise<string> {
    const messages = [
      {
        role: 'system' as const,
        content: '你是一位医院等级评审专家，负责生成符合三级医院评审标准的自评报告。'
      },
      {
        role: 'user' as const,
        content: prompt
      }
    ];

    try {
      const timeout = options?.timeoutMs ?? 60000;
      const operation = async () => {
        // 根据提供商使用默认模型
        const defaultModel = this.getDefaultModelForProvider();
        return await this.provider.callLLM(messages, { model: defaultModel });
      };

      const result = await this.timeoutController.withTimeout(operation, {
        llmCallTimeout: timeout,
        signal: options?.signal
      });
      return result;
    } catch (error) {
      console.error(`Error calling LLM raw (${this.provider.getProviderName()}):`, error);
      if (error instanceof TimeoutError) {
        throw error;
      }
      throw error;
    }
  }

  /**
   * 估算 token 消耗
   */
  countTokens(text: string): number {
    return this.provider.countTokens(text);
  }

  /**
   * 批量调用 LLM（带并发控制）
   */
  async batchCallLLM(prompts: string[], options?: { concurrency?: number; timeoutMs?: number }): Promise<string[]> {
    const concurrency = options?.concurrency ?? 3;
    const timeoutMs = options?.timeoutMs ?? 60000;

    // 按批次并行处理
    const results: string[] = [];
    for (let i = 0; i < prompts.length; i += concurrency) {
      const batch = prompts.slice(i, i + concurrency);

      const batchResults = await Promise.allSettled(
        batch.map(prompt => this.callLLM(prompt, { timeoutMs }))
      );

      for (const result of batchResults) {
        if (result.status === 'fulfilled') {
          results.push(result.value);
        } else {
          results.push(`[生成失败: ${result.reason}]`);
        }
      }
    }

    return results;
  }

  /**
   * 获取当前提供商名称
   */
  getProviderName(): string {
    return this.provider.getProviderName();
  }

  /**
   * 根据提供商获取默认模型
   */
  private getDefaultModelForProvider(): string {
    const provider = this.provider.getProviderName();
    switch (provider) {
      case 'openai':
        return 'gpt-3.5-turbo';
      case 'dashscope':
        return 'qwen-plus';
      case 'zhipu':
        return 'glm-4';
      default:
        return 'gpt-3.5-turbo';
    }
  }

  private formatEvidence(evidence: EvidenceItem[]): string {
    if (evidence.length === 0) {
      return '无相关数据';
    }

    return evidence.map(e => `- ${e.content}`).join('\n');
  }

  private formatScoringPoints(points: ScoringPoint[]): string {
    return points.map((p, index) => `${index + 1}. ${p.description}`).join('\n');
  }
}
