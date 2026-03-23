/**
 * 迁移管理器
 * 负责加载、执行和跟踪迁移脚本
 */

import * as fs from 'fs/promises';
import * as path from 'path';
import { createHash } from 'crypto';
import type {
  Migration,
  MigrationContext,
  MigrationConfig,
  MigrationLogger,
  MigrationMetadata,
  MigrationStatus
} from './types.js';

// Node.js CommonJS 全局变量
// 在编译后的 JS 中，Node.js 会自动提供这些变量
// 在 TypeScript 中需要声明（但不赋值，由运行时提供）
// Reference: https://nodejs.org/api/modules.html#__filename
declare const __filename: string;
declare const __dirname: string;

// 默认配置
const DEFAULT_CONFIG: MigrationConfig = {
  dataDir: 'data',
  backup: true,
  dryRun: false,
  force: false
};

// 标准日志实现
class StdLogger implements MigrationLogger {
  private prefix = '[Migration]';

  info(message: string, ...args: any[]): void {
    console.log(`${this.prefix} [INFO] ${message}`, ...args);
  }

  warn(message: string, ...args: any[]): void {
    console.warn(`${this.prefix} [WARN] ${message}`, ...args);
  }

  error(message: string, ...args: any[]): void {
    console.error(`${this.prefix} [ERROR] ${message}`, ...args);
  }

  debug(message: string, ...args: any[]): void {
    if (process.env.MIGRATION_DEBUG === 'true') {
      console.debug(`${this.prefix} [DEBUG] ${message}`, ...args);
    }
  }
}

// 计算文件内容的 SHA256
function computeChecksum(content: string): string {
  return createHash('sha256').update(content).digest('hex');
}

// 迁移管理器类
export class MigrationManager {
  private migrations: Migration[] = [];
  private metadataPath: string;
  private context: MigrationContext;

  constructor(config: Partial<MigrationConfig> = {}, logger?: MigrationLogger) {
    // 合并配置
    this.context = {
      dataDir: config.dataDir || DEFAULT_CONFIG.dataDir,
      databasePath: path.join(config.dataDir || DEFAULT_CONFIG.dataDir, 'database.json'),
      config: { ...DEFAULT_CONFIG, ...config },
      logger: logger || new StdLogger()
    };

    this.metadataPath = path.join(this.context.dataDir, '.migrations.json');
  }

  // 加载迁移脚本
  async loadMigrations(migrationsDir: string): Promise<void> {
    this.context.logger.info(` Loading migrations from ${migrationsDir}`);

    try {
      const files = await fs.readdir(migrationsDir);

      for (const file of files) {
        if (!file.endsWith('.ts') && !file.endsWith('.js')) continue;
        if (file.startsWith('types.') || file.endsWith('.test.ts')) continue;

        const filePath = path.join(migrationsDir, file);
        this.context.logger.debug(` Loading migration file: ${file}`);

        // 动态导入（ESM 兼容）
        const module = await import(filePath);

        // 查找迁移导出
        if (module.default && this.isMigration(module.default)) {
          this.migrations.push(module.default);
          this.context.logger.info(`  Loaded migration: ${module.default.description}`);
        } else if (Array.isArray(module)) {
          for (const m of module) {
            if (this.isMigration(m)) {
              this.migrations.push(m);
              this.context.logger.info(`  Loaded migration: ${m.description}`);
            }
          }
        }
      }

      // 按版本号排序
      this.migrations.sort((a, b) => {
        const v1 = a.version.split('.').map(Number);
        const v2 = b.version.split('.').map(Number);

        for (let i = 0; i < Math.max(v1.length, v2.length); i++) {
          const n1 = v1[i] || 0;
          const n2 = v2[i] || 0;
          if (n1 !== n2) return n1 - n2;
        }
        return 0;
      });

    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        this.context.logger.warn(` Migrations directory not found: ${migrationsDir}`);
      } else {
        throw new Error(` Failed to load migrations: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  }

  // 检查是否为有效的迁移对象
  private isMigration(obj: any): obj is Migration {
    return (
      obj &&
      typeof obj === 'object' &&
      typeof obj.version === 'string' &&
      typeof obj.description === 'string' &&
      typeof obj.up === 'function'
    );
  }

  // 加载迁移元数据
  private async loadMetadata(): Promise<MigrationMetadata[]> {
    try {
      const content = await fs.readFile(this.metadataPath, 'utf-8');
      return JSON.parse(content);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return [];
      }
      throw error;
    }
  }

  // 保存迁移元数据
  private async saveMetadata(metadata: MigrationMetadata[]): Promise<void> {
    if (this.context.config.dryRun) {
      this.context.logger.debug(` [DRY RUN] Would save metadata to ${this.metadataPath}`);
      return;
    }
    await fs.writeFile(this.metadataPath, JSON.stringify(metadata, null, 2));
  }

  // 获取当前版本和待执行迁移
  async getStatus(): Promise<MigrationStatus> {
    const metadata = await this.loadMetadata();
    const currentVersion = metadata.length > 0
      ? metadata[metadata.length - 1].version
      : '0.0.0';

    const pending = this.migrations
      .filter(m => this.compareVersion(m.version, currentVersion) > 0)
      .map(m => m.version);

    return {
      currentVersion,
      availableMigrations: this.migrations.map(m => m.version),
      pendingMigrations: pending,
      lastRun: metadata.length > 0 ? metadata[metadata.length - 1].appliedAt : undefined,
      success: pending.length === 0
    };
  }

  // 比较版本号
  private compareVersion(v1: string, v2: string): number {
    const parts1 = v1.split('.').map(Number);
    const parts2 = v2.split('.').map(Number);

    for (let i = 0; i < Math.max(parts1.length, parts2.length); i++) {
      const n1 = parts1[i] || 0;
      const n2 = parts2[i] || 0;
      if (n1 !== n2) return n1 - n2;
    }
    return 0;
  }

  // 执行单次迁移
  private async executeMigration(migration: Migration): Promise<void> {
    this.context.logger.info(` Applying migration v${migration.version}: ${migration.description}`);

    // 备份数据
    if (this.context.config.backup && !this.context.config.dryRun) {
      await this.backupData();
    }

    try {
      // 执行 up 迁移
      await migration.up(this.context);

      // 记录元数据
      const metadata: MigrationMetadata = {
        version: migration.version,
        appliedAt: new Date().toISOString(),
        appliedBy: 'system',
        description: migration.description,
        checksum: computeChecksum(migration.description)
      };

      const existingMetadata = await this.loadMetadata();
      existingMetadata.push(metadata);
      await this.saveMetadata(existingMetadata);

      this.context.logger.info(`  Migration v${migration.version} applied successfully`);

    } catch (error) {
      this.context.logger.error(`  Migration v${migration.version} failed: ${error instanceof Error ? error.message : String(error)}`);

      // 回滚（如果有）
      if (migration.down && !this.context.config.dryRun) {
        this.context.logger.warn(`  Attempting rollback of v${migration.version}`);
        try {
          await migration.down(this.context);
        } catch (rollbackError) {
          this.context.logger.error(`  Rollback failed: ${rollbackError instanceof Error ? rollbackError.message : String(rollbackError)}`);
        }
      }

      throw error;
    }
  }

  // 备份数据
  private async backupData(): Promise<void> {
    const backupDir = path.join(this.context.dataDir, '.backup');
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupPath = path.join(backupDir, `backup-${timestamp}`);

    try {
      await fs.mkdir(backupDir, { recursive: true });
      this.context.logger.info(`  Creating backup at ${backupPath}`);

      // 这里可以添加实际的备份逻辑
      // 例如：复制 database.json、reports 目录等

    } catch (error) {
      this.context.logger.warn(`  Backup failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  // 升级到最新版本
  async upgrade(): Promise<void> {
    const status = await this.getStatus();

    if (status.pendingMigrations.length === 0) {
      this.context.logger.info(` Already at latest version (v${status.currentVersion})`);
      return;
    }

    this.context.logger.info(` Upgrading from v${status.currentVersion} to latest...`);
    this.context.logger.info(` Pending migrations: ${status.pendingMigrations.length}`);

    for (const migration of this.migrations) {
      if (this.compareVersion(migration.version, status.currentVersion) > 0) {
        if (this.context.config.dryRun) {
          this.context.logger.info(` [DRY RUN] Would apply migration v${migration.version}`);
        } else {
          await this.executeMigration(migration);
        }
      }
    }

    this.context.logger.info(` Upgrade completed successfully`);
  }

  // 版本回退
  async downgrade(targetVersion: string): Promise<void> {
    const status = await this.getStatus();

    if (this.compareVersion(targetVersion, status.currentVersion) >= 0) {
      throw new Error(` Target version v${targetVersion} is not older than current v${status.currentVersion}`);
    }

    // 反向查找需要回退的迁移
    const migrationsToRevert = this.migrations
      .filter(m =>
        this.compareVersion(m.version, targetVersion) > 0 &&
        this.compareVersion(m.version, status.currentVersion) <= 0
      )
      .reverse();

    if (migrationsToRevert.length === 0) {
      this.context.logger.info(` Already at or below v${targetVersion}`);
      return;
    }

    this.context.logger.info(` Downgrading from v${status.currentVersion} to v${targetVersion}`);
    this.context.logger.info(` Reverting ${migrationsToRevert.length} migrations`);

    for (const migration of migrationsToRevert) {
      if (!migration.down) {
        throw new Error(` Cannot downgrade migration v${migration.version}: no downgrade script available`);
      }

      if (this.context.config.dryRun) {
        this.context.logger.info(` [DRY RUN] Would rollback migration v${migration.version}`);
      } else {
        await migration.down(this.context);
      }
    }

    this.context.logger.info(` Downgrade completed successfully`);
  }

  // 强制设置版本（高级用法）
  async setVersion(version: string): Promise<void> {
    if (!this.migrations.some(m => m.version === version)) {
      throw new Error(` Unknown version: ${version}`);
    }

    const metadata: MigrationMetadata[] = [{
      version,
      appliedAt: new Date().toISOString(),
      appliedBy: 'admin',
      description: 'Manual version set',
      checksum: 'manual'
    }];

    await this.saveMetadata(metadata);
    this.context.logger.info(` Set current version to v${version}`);
  }
}

// 创建迁移管理器的便捷函数
export function createMigrationManager(
  config: Partial<MigrationConfig> = {},
  logger?: MigrationLogger
): MigrationManager {
  return new MigrationManager(config, logger);
}
