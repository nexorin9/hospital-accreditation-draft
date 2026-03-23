// 并发优化工具

import { TimeoutController, TimeoutError } from './times-out-control';
import { ProgressListener, ProgressTracker, BatchProgressAggregator } from './progress-tracker';

export interface ConcurrentOptions {
  /**
   * 最大并发数
   */
  maxConcurrency?: number;
  /**
   * 每个操作的超时时间（毫秒）
   */
  timeoutMs?: number;
  /**
   * 重试次数
   */
  maxRetries?: number;
  /**
   * 重试间隔（毫秒）
   */
  retryDelay?: number;
  /**
   * 进度监听器
   */
  onProgress?: ProgressListener;
}

export interface ConcurrentResult<T> {
  success: boolean;
  data?: T;
  error?: Error;
  retryCount: number;
}

/**
 * 并发执行控制器
 */
export class ConcurrentExecutor {
  private timeoutController: TimeoutController;
  private maxConcurrency: number;
  private maxRetries: number;
  private retryDelay: number;

  constructor(options: ConcurrentOptions = {}) {
    this.timeoutController = new TimeoutController();
    this.maxConcurrency = options.maxConcurrency ?? 3;
    this.maxRetries = options.maxRetries ?? 1;
    this.retryDelay = options.retryDelay ?? 1000;
  }

  /**
   * 并行执行操作（受限并发）
   */
  async parallel<T>(
    operations: (() => Promise<T>)[],
    options?: ConcurrentOptions
  ): Promise<ConcurrentResult<T>[]> {
    const maxConcurrency = options?.maxConcurrency ?? this.maxConcurrency;
    const timeoutMs = options?.timeoutMs ?? this.timeoutController.llmCallTimeout;
    const maxRetries = options?.maxRetries ?? this.maxRetries;
    const retryDelay = options?.retryDelay ?? this.retryDelay;

    const results: ConcurrentResult<T>[] = [];
    const progressAggregator = new BatchProgressAggregator(operations.length);

    const listener = options?.onProgress;
    if (listener) {
      progressAggregator.subscribe(listener);
    }

    for (let i = 0; i < operations.length; i += maxConcurrency) {
      const batch = operations.slice(i, i + maxConcurrency);

      const batchResults = await Promise.allSettled(
        batch.map(op => this.retryOperation(op, maxRetries, retryDelay, timeoutMs))
      );

      for (const result of batchResults) {
        if (result.status === 'fulfilled') {
          results.push({ success: true, data: result.value, retryCount: 0 });
        } else {
          results.push({ success: false, error: result.reason, retryCount: maxRetries });
        }
        progressAggregator.markCompleted();
      }
    }

    return results;
  }

  /**
   * 带重试的操作执行
   */
  private async retryOperation<T>(
    operation: () => Promise<T>,
    maxRetries: number,
    retryDelay: number,
    timeoutMs: number
  ): Promise<T> {
    let lastError: Error | undefined;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await this.timeoutController.withTimeout(operation, {
          llmCallTimeout: timeoutMs
        });
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));

        // 如果是最后尝试，抛出错误
        if (attempt === maxRetries) {
          throw lastError;
        }

        // 等待后重试（使用指数退避）
        const delay = retryDelay * Math.pow(2, attempt);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }

    throw lastError || new Error('Unknown error');
  }

  /**
   * 串行执行操作（确保顺序）
   */
  async serial<T>(
    operations: (() => Promise<T>)[],
    options?: ConcurrentOptions
  ): Promise<ConcurrentResult<T>[]> {
    const results: ConcurrentResult<T>[] = [];
    const timeoutMs = options?.timeoutMs ?? this.timeoutController.llmCallTimeout;
    const maxRetries = options?.maxRetries ?? this.maxRetries;
    const retryDelay = options?.retryDelay ?? this.retryDelay;

    const progressAggregator = new BatchProgressAggregator(operations.length);
    const listener = options?.onProgress;
    if (listener) {
      progressAggregator.subscribe(listener);
    }

    for (const operation of operations) {
      try {
        const result = await this.retryOperation(operation, maxRetries, retryDelay, timeoutMs);
        results.push({ success: true, data: result, retryCount: 0 });
      } catch (error) {
        results.push({ success: false, error: error instanceof Error ? error : new Error(String(error)), retryCount: maxRetries });
      }
      progressAggregator.markCompleted();
    }

    return results;
  }

  /**
   * 创建分批处理器
   */
  createBatchProcessor<T, R>(
    processor: (item: T, index: number, signal?: AbortSignal) => Promise<R>,
    options?: ConcurrentOptions
  ): (items: T[]) => Promise<ConcurrentResult<R>[]> {
    return async (items: T[]): Promise<ConcurrentResult<R>[]> => {
      const operations = items.map((item, index) => () =>
        processor(item, index, this.timeoutController.createContext({}).signal)
      );

      return this.parallel(operations, options);
    };
  }
}

/**
 * 请求节流器（防止 LLM API 限流）
 */
export class RateLimiter {
  private tokens: number;
  private maxTokens: number;
  private refillRate: number; // tokens per ms
  private lastRefill: number;
  private lock: Promise<void>;

  constructor(options?: {
    maxTokens?: number;
    refillRate?: number;
  }) {
    this.maxTokens = options?.maxTokens ?? 10;
    this.tokens = this.maxTokens;
    this.refillRate = options?.refillRate ?? 0.1; // 默认 1 token per 10ms
    this.lastRefill = Date.now();
    this.lock = Promise.resolve();
  }

  /**
   * 获取令牌（等待直到有可用令牌）
   */
  async acquire(): Promise<void> {
    await this.lock;

    const acquirePromise = new Promise<void>(resolve => {
      const checkTokens = () => {
        this.refill();
        if (this.tokens > 0) {
          this.tokens--;
          resolve();
        } else {
          setTimeout(checkTokens, 100);
        }
      };
      checkTokens();
    });

    this.lock = acquirePromise.then(() => {});
    await this.lock;
  }

  /**
   * 补充令牌
   */
  private refill(): void {
    const now = Date.now();
    const elapsed = now - this.lastRefill;
    const tokensToAdd = elapsed * this.refillRate;

    this.tokens = Math.min(this.maxTokens, this.tokens + tokensToAdd);
    this.lastRefill = now;
  }

  /**
   * 尝试获取令牌（不等待）
   */
  tryAcquire(): boolean {
    this.refill();
    if (this.tokens > 0) {
      this.tokens--;
      return true;
    }
    return false;
  }

  /**
   * 获取当前可用令牌数
   */
  getTokens(): number {
    this.refill();
    return this.tokens;
  }
}

/**
 * 响应缓存预热器
 */
export class CacheWarmer {
  private cache: Map<string, any>;
  private maxSize: number;

  constructor(options?: { maxSize?: number }) {
    this.cache = new Map();
    this.maxSize = options?.maxSize ?? 1000;
  }

  /**
   * 预热缓存
   */
  async warmUp<T>(
    keys: string[],
    fetcher: (key: string) => Promise<T>
  ): Promise<Map<string, T>> {
    const results = new Map<string, T>();

    // 并行预热（受限并发）
    const BATCH_SIZE = 5;
    for (let i = 0; i < keys.length; i += BATCH_SIZE) {
      const batch = keys.slice(i, i + BATCH_SIZE);

      await Promise.all(
        batch.map(async key => {
          if (!this.cache.has(key)) {
            try {
              const data = await fetcher(key);
              this.cache.set(key, data);
              results.set(key, data);
            } catch (error) {
              console.error(`Failed to warm up cache for key ${key}:`, error);
            }
          } else {
            results.set(key, this.cache.get(key)!);
          }
        })
      );
    }

    return results;
  }

  /**
   * 获取缓存项
   */
  get<T>(key: string): T | undefined {
    return this.cache.get(key);
  }

  /**
   * 设置缓存项
   */
  set<T>(key: string, value: T): void {
    if (this.cache.size >= this.maxSize) {
      // 移除最旧的项
      const firstKey = this.cache.keys().next().value as string;
      this.cache.delete(firstKey);
    }
    this.cache.set(key, value);
  }

  /**
   * 清空缓存
   */
  clear(): void {
    this.cache.clear();
  }
}

// 智能批处理聚合器
export class SmartBatchAggregator<T, R> {
  private items: T[] = [];
  private batchSize: number;
  private maxWaitMs: number;
  private callback: (items: T[]) => Promise<R[]>;
  private timer: NodeJS.Timeout | null = null;

  constructor(
    batchSize: number,
    maxWaitMs: number,
    callback: (items: T[]) => Promise<R[]>
  ) {
    this.batchSize = batchSize;
    this.maxWaitMs = maxWaitMs;
    this.callback = callback;
  }

  /**
   * 添加项目
   */
  async add(item: T): Promise<R[]> {
    this.items.push(item);

    // 达到批处理大小，立即处理
    if (this.items.length >= this.batchSize) {
      return await this.flush();
    }

    // 启动定时器
    if (!this.timer) {
      this.timer = setTimeout(() => this.flush(), this.maxWaitMs);
    }

    return [];
  }

  /**
   * 立即刷新批次
   */
  async flush(): Promise<R[]> {
    if (this.items.length === 0) return [];

    const batch = this.items;
    this.items = [];

    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }

    return await this.callback(batch);
  }

  /**
   * 关闭聚合器
   */
  async close(): Promise<R[]> {
    return await this.flush();
  }
}
