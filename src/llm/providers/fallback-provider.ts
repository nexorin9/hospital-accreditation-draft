// LLM 提供商故障转移机制

import { LLMProvider, LLMMessage, LLMOptions, LLMResponse } from './types';

/**
 * 故障转移 LLM 提供商
 * 按顺序尝试多个提供商，当前一个失败时自动切换到下一个
 */
export class FallbackProvider implements LLMProvider {
  private providers: LLMProvider[];

  constructor(providers: LLMProvider[]) {
    this.providers = providers;
    if (providers.length === 0) {
      throw new Error('At least one provider is required');
    }
  }

  getProviderName(): 'fallback' {
    return 'fallback';
  }

  /**
   * 估算 token 消耗（使用第一个提供商）
   */
  countTokens(text: string): number {
    return this.providers[0].countTokens(text);
  }

  /**
   * 调用 LLM，支持故障转移
   */
  async callLLM(messages: LLMMessage[], options?: LLMOptions): Promise<string> {
    let lastError: Error = new Error('All providers failed');

    for (const provider of this.providers) {
      try {
        const result = await provider.callLLM(messages, options);
        return result;
      } catch (error: any) {
        lastError = error;
        console.warn(`Provider ${provider.getProviderName()} failed: ${error.message}`);
        // 继续尝试下一个 provider
      }
    }

    throw lastError;
  }

  /**
   * 原始 API 调用，支持故障转移
   */
  async callLLMRaw?(messages: LLMMessage[], options?: LLMOptions): Promise<LLMResponse> {
    let lastError: Error = new Error('All providers failed');

    for (const provider of this.providers) {
      if (!provider.callLLMRaw) {
        continue; // 跳过不支持 callLLMRaw 的 provider
      }
      try {
        const result = await provider.callLLMRaw(messages, options);
        return result;
      } catch (error: any) {
        lastError = error;
        console.warn(`Provider ${provider.getProviderName()} failed: ${error.message}`);
      }
    }

    throw lastError;
  }

  /**
   * 批量调用 LLM，支持故障转移
   */
  async batchCallLLM(messagesList: LLMMessage[][], options?: LLMOptions): Promise<string[]> {
    const results: string[] = [];

    for (const messages of messagesList) {
      try {
        const result = await this.callLLM(messages, options);
        results.push(result);
      } catch (error) {
        results.push(`[生成失败: ${error}]`);
      }
    }

    return results;
  }

  /**
   * 重置到主 provider
   */
  resetToPrimary(): void {
    // 重置逻辑（可选，用于恢复到首选 provider）
  }
}
