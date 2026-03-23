/**
 * 迁移 CLI 命令
 * 提供命令行接口用于管理数据库迁移
 */

import { Command } from 'commander';
import { createMigrationManager } from './manager.js';
import { VERSION } from '../version.js';

const program = new Command();

program
  .name('auto-accreditation-draft')
  .description('等级评审报告自动生成系统 - 迁移管理工具')
  .version(VERSION);

// migrate:status - 查看迁移状态
const statusCmd = program.command('migrate:status')
  .description('查看当前数据库迁移状态')
  .option('--data-dir <path>', '数据目录路径', 'data')
  .action(async (options) => {
    try {
      const manager = createMigrationManager({
        dataDir: options.dataDir,
        backup: false
      });

      const status = await manager.getStatus();

      console.log('\n迁移状态:');
      console.log(`  当前版本: v${status.currentVersion}`);
      console.log(`  可用迁移: ${status.availableMigrations.length} 个`);
      console.log(`  待执行迁移: ${status.pendingMigrations.length} 个`);

      if (status.pendingMigrations.length > 0) {
        console.log('\n待执行迁移列表:');
        for (const v of status.pendingMigrations) {
          console.log(`  - v${v}`);
        }
      }

      if (status.success) {
        console.log('\n数据库已是最新版本 ✓');
      } else {
        console.log('\n数据库需要升级 ✗');
      }
      console.log();
    } catch (error) {
      console.error('\n错误:', error instanceof Error ? error.message : String(error));
      process.exit(1);
    }
  });

// migrate:upgrade - 执行迁移升级
const upgradeCmd = program.command('migrate:upgrade')
  .description('执行数据库迁移升级')
  .option('--data-dir <path>', '数据目录路径', 'data')
  .option('--dry-run', '模拟运行，不实际修改数据')
  .option('--no-backup', '不创建备份')
  .option('--force', '强制执行，忽略警告')
  .action(async (options) => {
    try {
      const manager = createMigrationManager({
        dataDir: options.dataDir,
        backup: options.backup,
        dryRun: options.dryRun,
        force: options.force
      });

      // 检查是否有待执行迁移
      const status = await manager.getStatus();

      if (status.pendingMigrations.length === 0) {
        console.log('\n数据库已是最新版本，无需升级。');
        process.exit(0);
      }

      console.log(`\n准备从 v${status.currentVersion} 升级到最新版本`);
      console.log(`将应用 ${status.pendingMigrations.length} 个迁移:`);
      for (const v of status.pendingMigrations) {
        console.log(`  - v${v}`);
      }

      if (options.dryRun) {
        console.log('\n[模拟模式] 不会实际修改数据');
      } else if (!options.backup) {
        console.log('\n[警告] 备份已禁用');
      }

      // 确认操作
      if (!options.dryRun && !options.force) {
        const readline = await import('readline');
        const rl = readline.createInterface({
          input: process.stdin,
          output: process.stdout
        });

        const answer = await new Promise<string>((resolve) => {
          rl.question('\n确认继续？[y/N]: ', (ans) => resolve(ans.toLowerCase()));
        });

        rl.close();

        if (answer !== 'y') {
          console.log('\n操作已取消。');
          process.exit(0);
        }
      }

      await manager.upgrade();
      console.log('\n升级完成！');

    } catch (error) {
      console.error('\n错误:', error instanceof Error ? error.message : String(error));
      process.exit(1);
    }
  });

// migrate:downgrade - 回退迁移
program.command('migrate:downgrade')
  .description('回退数据库迁移')
  .requiredOption('--version <version>', '目标版本号')
  .option('--data-dir <path>', '数据目录路径', 'data')
  .option('--force', '强制执行，忽略警告')
  .action(async (options) => {
    try {
      const manager = createMigrationManager({
        dataDir: options.dataDir,
        backup: false,
        force: options.force
      });

      await manager.downgrade(options.version);
      console.log('\n回退完成！');

    } catch (error) {
      console.error('\n错误:', error instanceof Error ? error.message : String(error));
      process.exit(1);
    }
  });

// migrate:version - 设置版本
program.command('migrate:version')
  .description('手动设置当前版本（调试用）')
  .requiredOption('--version <version>', '目标版本号')
  .option('--data-dir <path>', '数据目录路径', 'data')
  .action(async (options) => {
    try {
      const manager = createMigrationManager({
        dataDir: options.dataDir,
        backup: false,
        force: true
      });

      await manager.setVersion(options.version);
      console.log('\n版本设置完成！');

    } catch (error) {
      console.error('\n错误:', error instanceof Error ? error.message : String(error));
      process.exit(1);
    }
  });

// migrate:run - 运行所有待执行迁移
program.command('migrate:run')
  .description('运行所有待执行的迁移脚本')
  .option('--data-dir <path>', '数据目录路径', 'data')
  .option('--dir <path>', '迁移脚本目录', 'migrations')
  .option('--dry-run', '模拟运行')
  .option('--no-backup', '不创建备份')
  .action(async (options) => {
    try {
      const manager = createMigrationManager({
        dataDir: options.dataDir,
        backup: options.backup,
        dryRun: options.dryRun,
        force: true
      });

      await manager.loadMigrations(options.dir);
      await manager.upgrade();
      console.log('\n迁移执行完成！');

    } catch (error) {
      console.error('\n错误:', error instanceof Error ? error.message : String(error));
      process.exit(1);
    }
  });

// 导出命令
export { program as migrationProgram };
