// 进度跟踪模块

export interface ProgressUpdate {
  type: 'stage-start' | 'stage-progress' | 'stage-complete' | 'batch-progress' | 'llm-call';
  stage: string;
  message: string;
  percentage: number;
  detail?: string;
  timestamps: {
    start: number;
    lastUpdate: number;
    elapsed: number;
  };
}

export interface ProgressListener {
  (update: ProgressUpdate): void;
}

export interface ProgressOptions {
  /**
   * 总阶段数（用于计算总进度）
   */
  totalStages?: number;
  /**
   * 进度更新回调
   */
  onProgress?: ProgressListener;
  /**
   * 是否输出到控制台
   */
  verbose?: boolean;
}

export class ProgressTracker {
  private stageStartTimes: Map<string, number> = new Map();
  private currentStage: string = '';
  private currentPercentage: number = 0;
  private totalStages: number;
  private onProgress?: ProgressListener;
  private verbose: boolean;

  constructor(options: ProgressOptions = {}) {
    this.totalStages = options.totalStages ?? 1;
    this.onProgress = options.onProgress;
    this.verbose = options.verbose ?? false;
  }

  /**
   * 开始新阶段
   */
  startStage(stage: string, message: string = ''): void {
    this.stageStartTimes.set(stage, Date.now());
    this.currentStage = stage;

    const update: ProgressUpdate = {
      type: 'stage-start',
      stage,
      message,
      percentage: this.calculateCurrentPercentage(),
      timestamps: {
        start: Date.now(),
        lastUpdate: Date.now(),
        elapsed: 0
      }
    };

    this.notify(update);
    this.log(update);
  }

  /**
   * 更新当前阶段进度
   */
  updateProgress(stage: string, message: string, percentage: number): void {
    if (!this.stageStartTimes.has(stage)) {
      this.startStage(stage);
    }

    const startTime = this.stageStartTimes.get(stage) || Date.now();
    const elapsed = Date.now() - startTime;

    const update: ProgressUpdate = {
      type: 'stage-progress',
      stage,
      message,
      percentage,
      timestamps: {
        start: startTime,
        lastUpdate: Date.now(),
        elapsed
      }
    };

    this.currentPercentage = percentage;
    this.notify(update);
    this.log(update);
  }

  /**
   * 完成阶段
   */
  completeStage(stage: string, message: string = ''): void {
    if (!this.stageStartTimes.has(stage)) {
      return;
    }

    const startTime = this.stageStartTimes.get(stage)!;
    const elapsed = Date.now() - startTime;

    const update: ProgressUpdate = {
      type: 'stage-complete',
      stage,
      message,
      percentage: this.calculateCurrentPercentage(100),
      timestamps: {
        start: startTime,
        lastUpdate: Date.now(),
        elapsed
      }
    };

    this.stageStartTimes.delete(stage);
    this.notify(update);
    this.log(update);
  }

  /**
   * 批量处理进度更新
   */
  batchProgress(current: number, total: number, message: string): void {
    const percentage = (current / total) * 100;

    const update: ProgressUpdate = {
      type: 'batch-progress',
      stage: 'batch',
      message,
      percentage,
      detail: `${current}/${total}`,
      timestamps: {
        start: Date.now(),
        lastUpdate: Date.now(),
        elapsed: 0
      }
    };

    this.notify(update);
    this.log(update);
  }

  /**
   * LLM 调用进度
   */
  llmProgress(current: number, total: number, message: string = '调用 LLM'): void {
    this.batchProgress(current, total, `${message} (${current}/${total})`);
  }

  /**
   * 计算当前总进度
   */
  private calculateCurrentPercentage(stageProgress: number = 100): number {
    const completedStages = this.totalStages - this.stageStartTimes.size;
    const currentStageWeight = stageProgress / 100;
    return ((completedStages + currentStageWeight) / this.totalStages) * 100;
  }

  /**
   * 通知进度监听器
   */
  public notify(update: ProgressUpdate): void {
    this.onProgress?.(update);
  }

  /**
   * 输出到控制台
   */
  private log(update: ProgressUpdate): void {
    if (!this.verbose) return;

    const elapsed = update.timestamps.elapsed;
    const elapsedStr = `${(elapsed / 1000).toFixed(1)}s`;

    switch (update.type) {
      case 'stage-start':
        console.log(`[START] ${update.stage}: ${update.message} [${elapsedStr}]`);
        break;
      case 'stage-progress':
        console.log(`[PROGRESS] ${update.stage}: ${update.message} (${update.percentage.toFixed(1)}%) [${elapsedStr}]`);
        break;
      case 'stage-complete':
        console.log(`[COMPLETE] ${update.stage}: ${update.message} [${elapsedStr}]`);
        break;
      case 'batch-progress':
        console.log(`[BATCH] ${update.message} [${elapsedStr}]`);
        break;
      case 'llm-call':
        console.log(`[LLM] ${update.message} [${elapsedStr}]`);
        break;
    }
  }

  /**
   * 创建阶段上下文管理器
   */
 withStage(stage: string, message: string = ''): StageContext {
    return new StageContext(this, stage, message);
  }
}

/**
 * 阶段上下文管理器（用于 try-finally 自动完成阶段）
 */
export class StageContext {
  private completed: boolean = false;

  constructor(
    private tracker: ProgressTracker,
    private stage: string,
    private message: string
  ) {
    this.tracker.startStage(stage, this.message);
  }

  /**
   * 手动完成阶段
   */
  complete(message?: string): void {
    if (!this.completed) {
      this.completed = true;
      this.tracker.completeStage(this.stage, message || this.message);
    }
  }

  /**
   * 更新阶段进度
   */
  progress(message: string, percentage: number): void {
    this.tracker.updateProgress(this.stage, message, percentage);
  }

  /**
   * 中止阶段（标记为未完成）
   */
  abort(): void {
    this.completed = true;
    // 不调用 complete，阶段会被标记为中止
  }

  /**
   * 用于 try-finally
   */
  [Symbol.dispose](): void {
    this.complete();
  }
}

// 批量进度聚合器
export class BatchProgressAggregator {
  private totalItems: number;
  private completedItems: number = 0;
  private listeners: ProgressListener[] = [];
  private lastUpdate: number = 0;
  private updateInterval: number;

  constructor(totalItems: number, options?: { updateInterval?: number }) {
    this.totalItems = totalItems;
    this.updateInterval = options?.updateInterval ?? 500; // 默认 500ms 最小更新间隔
  }

  subscribe(listener: ProgressListener): void {
    this.listeners.push(listener);
  }

  unsubscribe(listener: ProgressListener): void {
    this.listeners = this.listeners.filter(l => l !== listener);
  }

  markCompleted(): void {
    const now = Date.now();
    if (now - this.lastUpdate < this.updateInterval) return;

    this.completedItems++;
    this.lastUpdate = now;

    const percentage = (this.completedItems / this.totalItems) * 100;

    const update: ProgressUpdate = {
      type: 'batch-progress',
      stage: 'batch',
      message: `处理中: ${this.completedItems}/${this.totalItems}`,
      percentage,
      detail: `${this.completedItems}/${this.totalItems}`,
      timestamps: {
        start: Date.now(),
        lastUpdate: now,
        elapsed: 0
      }
    };

    this.listeners.forEach(listener => listener(update));
  }

  isCompleted(): boolean {
    return this.completedItems >= this.totalItems;
  }

  getProgress(): number {
    return (this.completedItems / this.totalItems) * 100;
  }
}
