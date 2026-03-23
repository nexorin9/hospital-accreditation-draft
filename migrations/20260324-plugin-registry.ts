/**
 * 插件注册迁移脚本
 * 迁移 v1.0.0 -> v1.1.0
 * 功能：将旧的插件注册数据迁移到新格式
 */

import type { Migration } from '../types.js';

const migration: Migration = {
  version: '1.1.0',
  description: '插件注册数据格式迁移',

  async up(context) {
    const { dataDir, logger } = context;

    const oldPluginPath = `${dataDir}/plugins.json`;
    const newPluginPath = `${dataDir}/plugins/registry.json`;

    try {
      // 检查旧文件是否存在
      const { readFile, writeFile, mkdir, exists } = await import('fs/promises');

      if (!await exists(oldPluginPath)) {
        logger.info('  旧插件注册文件不存在，跳过迁移');
        return;
      }

      // 读取旧数据
      const oldContent = await readFile(oldPluginPath, 'utf-8');
      const oldPlugins = JSON.parse(oldContent);

      logger.info(`  发现 ${oldPlugins.length} 个已注册插件`);

      // 迁移到新格式
      const newRegistry = {
        version: '1.1.0',
        registeredAt: new Date().toISOString(),
        plugins: oldPlugins.map((p: any) => ({
          id: p.id,
          name: p.name,
          version: p.version,
          enabled: p.enabled !== false,
          path: p.path,
          config: p.config || {},
          metadata: {
            registeredAt: p.registeredAt || new Date().toISOString(),
            lastUsedAt: p.lastUsedAt || null,
            usageCount: p.usageCount || 0
          }
        }))
      };

      // 创建 plugins 目录
      await mkdir(`${dataDir}/plugins`, { recursive: true });

      // 保存新格式
      await writeFile(newPluginPath, JSON.stringify(newRegistry, null, 2));

      // 备份旧文件
      await writeFile(`${dataDir}/plugins/.old-plugins-backup.json`, oldContent);

      logger.info(`  插件注册数据已迁移到新格式`);
      logger.info(`  旧文件已备份到 plugins/.old-plugins-backup.json`);

    } catch (error) {
      throw new Error(` 插件迁移失败: ${error instanceof Error ? error.message : String(error)}`);
    }
  },

  async down(context) {
    const { dataDir, logger } = context;

    const oldPluginPath = `${dataDir}/plugins.json`;
    const newPluginPath = `${dataDir}/plugins/registry.json`;

    try {
      const { readFile, writeFile } = await import('fs/promises');

      // 读取新格式
      const newContent = await readFile(newPluginPath, 'utf-8');
      const newRegistry = JSON.parse(newContent);

      // 转换为旧格式
      const oldPlugins = newRegistry.plugins.map((p: any) => ({
        id: p.id,
        name: p.name,
        version: p.version,
        enabled: p.enabled,
        path: p.path,
        config: p.config
      }));

      // 写回旧格式
      await writeFile(oldPluginPath, JSON.stringify(oldPlugins, null, 2));

      logger.info('  插件注册数据已回退到旧格式');

    } catch (error) {
      throw new Error(` 插件迁移回退失败: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
};

export default migration;
