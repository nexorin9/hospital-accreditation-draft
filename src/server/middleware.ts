// 进度跟踪中间件

import { Request, Response, NextFunction } from 'express';
import { ProgressTracker, ProgressUpdate, StageContext } from '../generator/enhancer/progress-tracker';

export interface RequestWithProgress extends Request {
  progress?: number;
  progressMessages?: ProgressUpdate[];
  progressTracker?: ProgressTracker;
  abortController?: AbortController;
}

export interface ProgressStatus {
  progress: number;
  messages: ProgressUpdate[];
  stage?: string;
  status: 'pending' | 'running' | 'completed' | 'cancelled' | 'error';
  errorMessage?: string;
}

const progressTrackers = new Map<string, ProgressTracker>();

export function progressTracker(req: RequestWithProgress, res: Response, next: NextFunction): void {
  req.progress = 0;
  req.progressMessages = [];
  req.abortController = new AbortController();

  // 添加进度更新方法
  res.updateProgress = (percentage: number, message?: string, stage: string = 'default') => {
    const update: ProgressUpdate = {
      type: 'stage-progress',
      stage,
      message: message || '',
      percentage,
      timestamps: {
        start: Date.now(),
        lastUpdate: Date.now(),
        elapsed: 0
      }
    };
    req.progress = percentage;
    if (req.progressMessages) {
      req.progressMessages.push(update);
    }
  };

  res.getProgress = (): ProgressStatus => {
    const messages = req.progressMessages || [];
    const lastMessage = messages[messages.length - 1];
    return {
      progress: req.progress || 0,
      messages: messages || [],
      stage: lastMessage?.stage,
      status: req.progress === 100 ? 'completed' : 'running'
    };
  };

  res.cancelGeneration = () => {
    req.abortController?.abort('Generation cancelled by user');
    return res.json({ success: true, message: 'Generation cancelled' });
  };

  next();
}

export function createProgressTracker(id: string, options?: { totalStages?: number; verbose?: boolean }): ProgressTracker {
  const tracker = new ProgressTracker({
    totalStages: options?.totalStages ?? 10,
    verbose: options?.verbose ?? false
  });
  progressTrackers.set(id, tracker);
  return tracker;
}

export function getProgressTracker(id: string): ProgressTracker | undefined {
  return progressTrackers.get(id);
}

export function removeProgressTracker(id: string): boolean {
  return progressTrackers.delete(id);
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Response {
      updateProgress: (percentage: number, message?: string, stage?: string) => void;
      getProgress: () => ProgressStatus;
      cancelGeneration: () => Response;
    }
  }
}
