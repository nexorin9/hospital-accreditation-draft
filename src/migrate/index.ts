/**
 * 迁移入口文件
 * 提供统一的迁移执行接口
 */

import { createMigrationManager } from './manager.js';
import { VERSION } from '../version.js';

// 迁移脚本入口
export async function runMigrations(
  migrationsDir: string = 'migrations',
  dataDir: string = 'data',
  options: {
    dryRun?: boolean;
    backup?: boolean;
    force?: boolean;
  } = {}
): Promise<void> {
  console.log(`\n========================================`);
  console.log(`  等级评审报告系统 - 迁移工具`);
  console.log(`  版本: ${VERSION}`);
  console.log(`========================================\n`);

  // 创建迁移管理器
  const manager = createMigrationManager({
    dataDir,
    dryRun: options.dryRun || false,
    backup: options.backup !== false,
    force: options.force || false
  });

  // 加载迁移脚本
  console.log(`加载迁移脚本...`);
  await manager.loadMigrations(migrationsDir);
  const migrationCount = (manager as any).migrations.length;
  console.log(`已加载 ${migrationCount} 个迁移脚本\n`);

  // 执行迁移
  console.log(`开始执行迁移...\n`);
  await manager.upgrade();

  console.log(`\n迁移执行完成！`);
}

// 检查是否直接运行 (CommonJS 兼容)
const isMainModule = require.main === module;

if (isMainModule) {
  const migrationsDir = process.argv[2] || 'migrations';
  const dataDir = process.argv[3] || 'data';
  const dryRun = process.argv.includes('--dry-run');
  const noBackup = process.argv.includes('--no-backup');
  const force = process.argv.includes('--force');

  runMigrations(migrationsDir, dataDir, {
    dryRun,
    backup: !noBackup,
    force
  }).catch((error) => {
    console.error('\n迁移失败:', error);
    process.exit(1);
  });
}
