// 测试缓存机制

import { Cache } from '../../src/cache/index';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

describe('Cache', () => {
  let cache: Cache;
  const tempCacheDir = path.join(os.tmpdir(), 'test-cache-' + Date.now());

  beforeEach(() => {
    cache = new Cache(tempCacheDir, 3600000); // 1小时过期
  });

  afterAll(() => {
    // 清理测试缓存目录
    if (fs.existsSync(tempCacheDir)) {
      try {
        fs.rmSync(tempCacheDir, { recursive: true, force: true });
      } catch (e) {
        // 如果删除失败，忽略错误（可能Windows上文件锁）
      }
    }
  });

  describe('get/set', () => {
    it('应该设置并获取缓存项', () => {
      const key = 'test-key-1';
      const value = 'test-value-1';

      cache.set(key, value);
      const result = cache.get(key);

      expect(result).toBe(value);
    });

    it('应该在键不存在时返回null', () => {
      const result = cache.get('non-existent-key');
      expect(result).toBeNull();
    });

    it('应该存储带有时间戳的条目', () => {
      const key = 'test-key-2';
      const value = 'test-value-2';

      cache.set(key, value);
      cache.get(key);

      // 检查缓存文件是否存在
      const cacheFiles = fs.readdirSync(tempCacheDir, { recursive: true });
      expect(cacheFiles.length).toBeGreaterThan(0);
    });
  });

  describe('has', () => {
    it('应该检查缓存项是否存在', () => {
      const key = 'test-key-3';
      expect(cache.has(key)).toBe(false);

      cache.set(key, 'value');
      expect(cache.has(key)).toBe(true);
    });
  });

  describe('delete', () => {
    it('应该删除缓存项', () => {
      const key = 'test-key-4';
      cache.set(key, 'value');
      expect(cache.has(key)).toBe(true);

      cache.delete(key);
      expect(cache.has(key)).toBe(false);
    });

    it('应该在键不存在时返回false', () => {
      const result = cache.delete('non-existent-key');
      expect(result).toBe(false);
    });
  });

  describe('computeKey', () => {
    it('应该基于输入生成MD5哈希', () => {
      const key1 = Cache.computeKey('part1', 'part2', 'part3');
      const key2 = Cache.computeKey('part1', 'part2', 'part3');
      const key3 = Cache.computeKey('different', 'parts');

      expect(key1).toBe(key2);
      expect(key1).not.toBe(key3);
      expect(key1.length).toBe(32); // MD5哈希长度
    });

    it('应该处理空输入', () => {
      const key = Cache.computeKey();
      expect(typeof key).toBe('string');
      expect(key.length).toBe(32);
    });
  });

  describe('nested directory structure', () => {
    it('应该创建子目录存储缓存文件', () => {
      const key = 'abcdefghijklmnopqrstuvwxyz'; // 以 'ab' 开头
      cache.set(key, 'value');

      // 检查是否创建了子目录
      const subDir = path.join(tempCacheDir, 'ab');
      expect(fs.existsSync(subDir)).toBe(true);

      // 检查文件是否在子目录中
      const cacheFile = path.join(subDir, `${key}.json`);
      expect(fs.existsSync(cacheFile)).toBe(true);
    });
  });
});
