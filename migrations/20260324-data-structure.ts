/**
 * 数据目录结构迁移
 * 迁移 v1.1.0 -> v1.2.0
 * 功能：将扁平的数据目录组织为模块化结构
 */

import type { Migration } from '../types.js';

const migration: Migration = {
  version: '1.2.0',
  description: '数据目录结构重组',

  async up(context) {
    const { dataDir, logger } = context;

    const { readFile, writeFile, rename, mkdir, exists, readdir, unlink } = await import('fs/promises');

    try {
      // 检查是否已经迁移
      if (await exists(`${dataDir}/.directory-migration-marker`)) {
        logger.info('  数据目录已迁移，跳过');
        return;
      }

      logger.info('  开始数据目录重组...');

      // 创建新目录结构
      await mkdir(`${dataDir}/reports`, { recursive: true });
      await mkdir(`${dataDir}/tmp`, { recursive: true });

      // 迁移报告文件
      const reportsDir = `${dataDir}/reports`;
      const tmpDir = `${dataDir}/tmp`;

      // 查找旧的 report_*.json 文件
      const files = await readdir(dataDir);
      const reportFiles = files.filter(f => f.startsWith('report_') && f.endsWith('.json'));

      if (reportFiles.length > 0) {
        logger.info(`  发现 ${reportFiles.length} 个报告文件`);

        for (const file of reportFiles) {
          const oldPath = `${dataDir}/${file}`;
          const newPath = `${reportsDir}/${file}`;

          await rename(oldPath, newPath);
          logger.debug(`  迁移: ${file}`);
        }

        logger.info(`  已迁移 ${reportFiles.length} 个报告文件到 reports/`);
      }

      // 迁移临时文件
      const tmpFiles = files.filter(f => f.startsWith('tmp_') || f.endsWith('.tmp'));
      if (tmpFiles.length > 0) {
        logger.info(`  发现 ${tmpFiles.length} 个临时文件`);

        for (const file of tmpFiles) {
          try {
            const oldPath = `${dataDir}/${file}`;
            const newPath = `${tmpDir}/${file}`;

            await rename(oldPath, newPath);
          } catch (error) {
            logger.warn(`  跳过无法迁移的文件: ${file}`);
          }
        }

        logger.info(`  已迁移 ${tmpFiles.length} 个临时文件到 tmp/`);
      }

      // 标记已完成
      await writeFile(`${dataDir}/.directory-migration-marker`, JSON.stringify({
        migratedAt: new Date().toISOString(),
        fromVersion: '1.1.0',
        toVersion: '1.2.0'
      }));

      logger.info('  数据目录重组完成');

    } catch (error) {
      throw new Error(` 数据目录迁移失败: ${error instanceof Error ? error.message : String(error)}`);
    }
  },

  async down(context) {
    const { dataDir, logger } = context;

    const { readFile, rename, readdir } = await import('fs/promises');

    try {
      logger.info('  开始回退数据目录结构...');

      // 迁移报告文件回旧位置
      const reportsDir = `${dataDir}/reports`;
      const tmpDir = `${dataDir}/tmp`;

      // 检查目录是否存在
      const { exists } = await import('fs/promises');
      if (!await exists(reportsDir)) {
        logger.info('  reports/ 目录不存在，跳过');
        return;
      }

      const files = await readdir(reportsDir);
      let count = 0;

      for (const file of files) {
        if (file === '.gitkeep') continue;

        const oldPath = `${reportsDir}/${file}`;
        const newPath = `${dataDir}/report_${file.replace('report_', '')}`;

        await rename(oldPath, newPath);
        count++;
      }

      logger.info(`  已回退 ${count} 个报告文件`);

    } catch (error) {
      throw new Error(` 数据目录回退失败: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
};

export default migration;
