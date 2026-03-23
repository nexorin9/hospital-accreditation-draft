// OpenAI 提供商（兼容 OpenAI API 格式）

import fetch from 'node-fetch';
import { LLMProvider, LLMMessage, LLMResponse } from './types';

export class OpenAIProvider implements LLMProvider {
  private apiKey: string;
  private baseURL: string;
  private model: string;
  private temperature: number;
  private maxTokens: number;

  constructor(options: {
    apiKey: string;
    baseURL?: string;
    model: string;
    temperature?: number;
    maxTokens?: number;
  }) {
    this.apiKey = options.apiKey;
    this.baseURL = options.baseURL || 'https://api.openai.com/v1';
    this.model = options.model;
    this.temperature = options.temperature ?? 0.7;
    this.maxTokens = options.maxTokens ?? 1000;
  }

  getProviderName(): 'openai' {
    return 'openai';
  }

  /**
   * 估算 token 消耗
   */
  countTokens(text: string): number {
    // 简单估算：每 4 个字符约等于 1 个 token
    return Math.ceil(text.length / 4);
  }

  /**
   * 调用 OpenAI 兼容 API
   */
  async callLLM(messages: LLMMessage[], options?: { model?: string; temperature?: number; maxTokens?: number }): Promise<string> {
    const response = await this.callLLMRaw(messages, options);
    return response.choices[0]?.message?.content?.trim() || '';
  }

  /**
   * 原始 API 调用，返回完整响应
   */
  async callLLMRaw(messages: LLMMessage[], options?: { model?: string; temperature?: number; maxTokens?: number }): Promise<LLMResponse> {
    const response = await fetch(`${this.baseURL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`
      },
      body: JSON.stringify({
        model: options?.model || this.model,
        messages: messages,
        temperature: options?.temperature ?? this.temperature,
        max_tokens: options?.maxTokens ?? this.maxTokens
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(`OpenAI API error: ${response.status} ${response.statusText} ${JSON.stringify(errorData)}`);
    }

    const data = await response.json();
    return data as LLMResponse;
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
