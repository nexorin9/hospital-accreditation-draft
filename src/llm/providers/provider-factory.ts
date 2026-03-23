// LLM 提供商工厂函数

import { LLMProvider, ProviderType, LLMProviderOptions } from './types';
import { OpenAIProvider } from './openai-provider';
import { DashScopeProvider } from './dashscope-provider';
import { ZhipuProvider } from './zhipu-provider';

/**
 * 根据配置创建 LLM 提供商实例
 */
export function createProvider(options: LLMProviderOptions): LLMProvider {
  const { provider = 'openai' } = options;

  switch (provider) {
    case 'dashscope':
      return new DashScopeProvider({
        apiKey: options.apiKey,
        model: options.model,
        temperature: options.temperature,
        maxTokens: options.maxTokens
      });

    case 'zhipu':
      return new ZhipuProvider({
        apiKey: options.apiKey,
        model: options.model,
        temperature: options.temperature,
        maxTokens: options.maxTokens
      });

    case 'openai':
    default:
      return new OpenAIProvider({
        apiKey: options.apiKey,
        baseURL: options.baseURL,
        model: options.model,
        temperature: options.temperature,
        maxTokens: options.maxTokens
      });
  }
}

/**
 * 从环境变量创建 LLM 提供商实例
 */
export function createProviderFromEnv(): LLMProvider {
  const apiKey = process.env.OPENAI_API_KEY || process.env.DASHSCOPE_API_KEY || process.env.ZHIPU_API_KEY;
  if (!apiKey) {
    throw new Error('No API key found in environment variables');
  }

  const provider = (process.env.LLM_PROVIDER as ProviderType) || 'openai';
  const model = process.env.LLM_MODEL || 'gpt-3.5-turbo';
  const baseURL = process.env.OPENAI_API_BASE;
  const temperature = parseFloat(process.env.LLM_TEMPERATURE || '0.7');
  const maxTokens = parseInt(process.env.LLM_MAX_TOKENS || '1000');

  return createProvider({
    apiKey,
    provider,
    model,
    baseURL,
    temperature,
    maxTokens
  });
}
