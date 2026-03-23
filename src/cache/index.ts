// 缓存机制

import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';

export interface CacheEntry {
  key: string;
  value: string;
  timestamp: number;
  expiry?: number;
}

export class Cache {
  private cacheDir: string;
  private defaultExpiry: number; // 默认过期时间（毫秒），默认 1 小时

  constructor(cacheDir: string = './.cache', defaultExpiry: number = 3600000) {
    this.cacheDir = path.resolve(cacheDir);
    this.defaultExpiry = defaultExpiry;

    // 确保缓存目录存在
    if (!fs.existsSync(this.cacheDir)) {
      fs.mkdirSync(this.cacheDir, { recursive: true });
    }
  }

  /**
   * 获取缓存项
   */
  get(key: string): string | null {
    const cacheFile = this.getCacheFilePath(key);
    if (!fs.existsSync(cacheFile)) {
      return null;
    }

    try {
      const content = fs.readFileSync(cacheFile, 'utf-8');
      const entry: CacheEntry = JSON.parse(content);

      // 检查是否过期
      if (entry.expiry && Date.now() > entry.expiry) {
        this.delete(key);
        return null;
      }

      return entry.value;
    } catch (error) {
      console.error('Failed to read cache:', error);
      return null;
    }
  }

  /**
   * 设置缓存项
   */
  set(key: string, value: string, expiry?: number): void {
    const cacheFile = this.getCacheFilePath(key);
    const entry: CacheEntry = {
      key,
      value,
      timestamp: Date.now(),
      expiry: expiry || Date.now() + this.defaultExpiry
    };

    fs.writeFileSync(cacheFile, JSON.stringify(entry), 'utf-8');
  }

  /**
   * 检查缓存项是否存在
   */
  has(key: string): boolean {
    return this.get(key) !== null;
  }

  /**
   * 删除缓存项
   */
  delete(key: string): boolean {
    const cacheFile = this.getCacheFilePath(key);
    if (fs.existsSync(cacheFile)) {
      fs.unlinkSync(cacheFile);
      return true;
    }
    return false;
  }

  /**
   * 清空缓存
   */
  clear(): void {
    const files = fs.readdirSync(this.cacheDir);
    for (const file of files) {
      const filePath = path.join(this.cacheDir, file);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }
  }

  /**
   * 计算缓存键
   */
  static computeKey(...parts: string[]): string {
    const combined = parts.join('::');
    return crypto.createHash('md5').update(combined).digest('hex');
  }

  private getCacheFilePath(key: string): string {
    const subDir = key.substring(0, 2);
    const dirPath = path.join(this.cacheDir, subDir);
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
    return path.join(dirPath, `${key}.json`);
  }
}

// 缓存指令类型
export interface CacheDirective {
  enabled: boolean;
  maxEntries?: number;
  defaultExpiry?: number;
}
