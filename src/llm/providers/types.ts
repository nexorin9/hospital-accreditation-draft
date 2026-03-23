// LLM 提供商类型定义

export type ProviderType = 'openai' | 'dashscope' | 'zhipu' | 'fallback';

export interface LLMMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LLMOptions {
  model?: string;
  temperature?: number;
  maxTokens?: number;
}

export interface LLMProviderOptions {
  apiKey: string;
  baseURL?: string;
  model: string;
  temperature?: number;
  maxTokens?: number;
  provider?: ProviderType;
}

export interface LLMChoice {
  index: number;
  message: LLMMessage;
  finish_reason: string;
}

export interface LLMResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: LLMChoice[];
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export interface LLMError {
  message: string;
  type: string;
  code?: string;
}

export interface LLMProvider {
  /**
   * 调用 LLM API
   */
  callLLM(messages: LLMMessage[], options?: LLMOptions): Promise<string>;

  /**
   * 调用 LLM API，返回原始响应
   */
  callLLMRaw?(messages: LLMMessage[], options?: LLMOptions): Promise<LLMResponse>;

  /**
   * 批量调用 LLM API
   */
  batchCallLLM(messagesList: LLMMessage[][], options?: LLMOptions): Promise<string[]>;

  /**
   * 估算 token 消耗
   */
  countTokens(text: string): number;

  /**
   * 获取提供商名称
   */
  getProviderName(): ProviderType;
}
