// 超时控制模块

export interface TimeoutOptions {
  /**
   * 全局超时时间（毫秒），默认 5 分钟
   */
  globalTimeout?: number;
  /**
   * 单个 LLM 调用超时时间（毫秒），默认 60 秒
   */
  llmCallTimeout?: number;
  /**
   * 中断信号（用于可中断生成）
   */
  signal?: AbortSignal;
}

export interface TimeoutResult<T> {
  data?: T;
  error?: TimeoutError;
}

export class TimeoutError extends Error {
  constructor(message: string = '操作超时') {
    super(message);
    this.name = 'TimeoutError';
  }
}

export class TimeoutController {
  public globalTimeout: number;
  public llmCallTimeout: number;

  constructor(options: TimeoutOptions = {}) {
    this.globalTimeout = options.globalTimeout ?? 5 * 60 * 1000; // 默认 5 分钟
    this.llmCallTimeout = options.llmCallTimeout ?? 60 * 1000; // 默认 60 秒
  }

  /**
   * 执行带超时控制的操作
   */
  async withTimeout<T>(operation: () => Promise<T>, options?: TimeoutOptions): Promise<T> {
    const timeout = options?.llmCallTimeout ?? this.llmCallTimeout;
    const signal = options?.signal;

    // 如果已有中断信号，直接执行
    if (signal && signal.aborted) {
      throw new TimeoutError('操作已被中断');
    }

    return await Promise.race<T>([
      operation(),
      this.createTimeoutPromise(timeout, signal)
    ]);
  }

  /**
   * 创建超时 Promise
   */
  private createTimeoutPromise<T>(timeout: number, signal?: AbortSignal): Promise<T> {
    return new Promise<T>((_, reject) => {
      const timer = setTimeout(() => {
        reject(new TimeoutError(`操作超时（超过 ${timeout}ms）`));
      }, timeout);

      // 监听中断信号
      if (signal) {
        signal.addEventListener('abort', () => {
          clearTimeout(timer);
          reject(new TimeoutError('操作已被中断'));
        });
      }
    });
  }

  /**
   * 批量操作的超时控制（并行执行）
   */
  async batchWithTimeout<T>(
    operations: (() => Promise<T>)[],
    options?: TimeoutOptions & { concurrency?: number }
  ): Promise<T[]> {
    const concurrency = options?.concurrency ?? 3; // 默认并发数 3
    const results: T[] = [];
    const errors: Error[] = [];

    for (let i = 0; i < operations.length; i += concurrency) {
      const batch = operations.slice(i, i + concurrency);

      const batchResults = await Promise.allSettled(
        batch.map(op => this.withTimeout(op, options))
      );

      for (const result of batchResults) {
        if (result.status === 'fulfilled') {
          results.push(result.value);
        } else {
          errors.push(result.reason);
          results.push(undefined!); // 保留位置
        }
      }
    }

    if (errors.length > 0 && errors.length === operations.length) {
      throw errors[0];
    }

    return results;
  }

  /**
   * 创建全局超时控制器
   */
  createContext(options?: TimeoutOptions): { signal: AbortSignal; abort: () => void; clearTimeout: () => void } {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), options?.globalTimeout ?? this.globalTimeout);

    return {
      signal: controller.signal,
      abort: controller.abort.bind(controller),
      clearTimeout: () => clearTimeout(timeoutId)
    };
  }
}

// 简单超时包装器
export async function withTimeout<T>(
  fn: () => Promise<T>,
  timeoutMs: number = 60000
): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fn();
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new TimeoutError(`操作超时（超过 ${timeoutMs}ms）`);
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}
