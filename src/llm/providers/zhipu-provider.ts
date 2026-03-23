// 智谱 AI (ZhipuAI) 提供商

import fetch from 'node-fetch';
import { LLMProvider, LLMMessage, LLMResponse } from './types';

export class ZhipuProvider implements LLMProvider {
  private apiKey: string;
  private baseURL: string;
  private model: string;
  private temperature: number;
  private maxTokens: number;

  constructor(options: {
    apiKey: string;
    baseURL?: string;
    model?: string;
    temperature?: number;
    maxTokens?: number;
  }) {
    this.apiKey = options.apiKey;
    this.baseURL = options.baseURL || 'https://openai.zhipuai.com/v1';
    this.model = options.model || 'glm-4';
    this.temperature = options.temperature ?? 0.7;
    this.maxTokens = options.maxTokens ?? 1000;
  }

  getProviderName(): 'zhipu' {
    return 'zhipu';
  }

  /**
   * 估算 token 消耗
   */
  countTokens(text: string): number {
    // 简单估算：每 4 个字符约等于 1 个 token
    return Math.ceil(text.length / 4);
  }

  /**
   * 调用智谱 AI API
   */
  async callLLM(messages: LLMMessage[], options?: { model?: string; temperature?: number; maxTokens?: number }): Promise<string> {
    const response = await this.callLLMRaw(messages, options);
    return this.extractContent(response);
  }

  /**
   * 原始 API 调用
   */
  async callLLMRaw(messages: LLMMessage[], options?: { model?: string; temperature?: number; maxTokens?: number }): Promise<LLMResponse> {
    const zhipuMessages = messages.map(msg => ({
      role: msg.role,
      content: msg.content
    }));

    const response = await fetch(`${this.baseURL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`
      },
      body: JSON.stringify({
        model: options?.model || this.model,
        messages: zhipuMessages,
        temperature: options?.temperature ?? this.temperature,
        max_tokens: options?.maxTokens ?? this.maxTokens
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(`Zhipu API error: ${response.status} ${response.statusText} ${JSON.stringify(errorData)}`);
    }

    const data = await response.json();
    return data as LLMResponse;
  }

  /**
   * 从智谱 AI 响应中提取内容
   */
  private extractContent(response: LLMResponse): string {
    if (response.choices && response.choices.length > 0) {
      return response.choices[0]?.message?.content?.trim() || '';
    }
    return '';
  }

  /**
   * 批量调用 LLM
   */
  async batchCallLLM(messagesList: LLMMessage[][], options?: { model?: string; temperature?: number; maxTokens?: number }): Promise<string[]> {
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
}
