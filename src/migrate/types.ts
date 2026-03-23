/**
 * 迁移脚本类型定义
 */

// 迁移版本号
export type Version = string;

// 迁移接口
export interface Migration {
  version: Version;
  description: string;
  up: (context: MigrationContext) => Promise<void>;
  down?: (context: MigrationContext) => Promise<void>;
}

// 迁移上下文
export interface MigrationContext {
  dataDir: string;
  databasePath: string;
  config: MigrationConfig;
  logger: MigrationLogger;
}

// 迁移配置
export interface MigrationConfig {
  dataDir: string;
  backup: boolean;
  dryRun: boolean;
  force: boolean;
}

// 迁移日志器
export interface MigrationLogger {
  info(message: string, ...args: any[]): void;
  warn(message: string, ...args: any[]): void;
  error(message: string, ...args: any[]): void;
  debug(message: string, ...args: any[]): void;
}

// 迁移状态
export interface MigrationStatus {
  currentVersion: Version;
  availableMigrations: Version[];
  pendingMigrations: Version[];
  lastRun?: string;
  success: boolean;
  error?: string;
}

// 迁移元数据
export interface MigrationMetadata {
  version: Version;
  appliedAt: string;
  appliedBy: string;
  description: string;
  checksum: string;
}
