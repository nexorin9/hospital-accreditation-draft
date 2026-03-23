/**
 * 配置结构迁移
 * 迁移 v1.0.0 -> v1.2.0
 * 功能：将分散的配置文件整合到统一的配置结构中
 */

import type { Migration } from '../types.js';

const migration: Migration = {
  version: '1.2.0',
  description: '配置结构整合迁移',

  async up(context) {
    const { dataDir, logger } = context;

    const { readFile, writeFile, exists, mkdir } = await import('fs/promises');

    // 整合后的配置文件路径
    const configPath = `${dataDir}/config/merged-config.json`;

    try {
      // 检查是否已经迁移
      if (await exists(`${configPath}.migration-marker`)) {
        logger.info('  配置已迁移，跳过');
        return;
      }

      // 尝试读取可能存在的旧配置
      const oldApiConfigPath = `${dataDir}/config/apiconfig.json`;
      const oldLlmConfigPath = `${dataDir}/config/llm-config.json`;
      const oldOutputConfigPath = `${dataDir}/config/output-settings.json`;

      const mergedConfig = {
        version: '1.2.0',
        migratedAt: new Date().toISOString(),
        database: {
          path: `${dataDir}/database.json`,
          type: 'json'
        },
        llm: {
          provider: 'openai',
          apiKey: '',
          baseUrl: 'https://api.openai.com/v1',
          model: 'gpt-4',
          timeout: 30000,
          maxRetries: 3
        },
        output: {
          defaultFormat: 'html',
          wordTemplate: 'templates/report-template.docx',
          pdfPageSize: 'A4',
          includeConfidence: true,
          includeEvidence: true
        },
        security: {
          enableShareLinks: false,
          shareLinkExpiry: 7, // days
          enablePasswordProtection: false
        }
      };

      // 读取并合并旧配置
      let merged = false;

      // 合并 API 配置
      if (await exists(oldApiConfigPath)) {
        const oldApiConfig = JSON.parse(await readFile(oldApiConfigPath, 'utf-8'));
        mergedConfig.llm.apiKey = oldApiConfig.apiKey || mergedConfig.llm.apiKey;
        mergedConfig.llm.baseUrl = oldApiConfig.baseUrl || mergedConfig.llm.baseUrl;
        merged = true;
      }

      // 合并 LLM 配置
      if (await exists(oldLlmConfigPath)) {
        const oldLlmConfig = JSON.parse(await readFile(oldLlmConfigPath, 'utf-8'));
        mergedConfig.llm.provider = oldLlmConfig.provider || mergedConfig.llm.provider;
        mergedConfig.llm.model = oldLlmConfig.model || mergedConfig.llm.model;
        mergedConfig.llm.timeout = oldLlmConfig.timeout || mergedConfig.llm.timeout;
        merged = true;
      }

      // 合并输出配置
      if (await exists(oldOutputConfigPath)) {
        const oldOutputConfig = JSON.parse(await readFile(oldOutputConfigPath, 'utf-8'));
        mergedConfig.output.defaultFormat = oldOutputConfig.defaultFormat || mergedConfig.output.defaultFormat;
        mergedConfig.output.includeConfidence = oldOutputConfig.includeConfidence !== false;
        merged = true;
      }

      if (merged) {
        logger.info('  发现旧配置文件，已合并到新格式');
      } else {
        logger.info('  未发现旧配置文件，创建默认配置');
      }

      // 创建 config 目录
      await mkdir(`${dataDir}/config`, { recursive: true });

      // 保存新配置
      await writeFile(configPath, JSON.stringify(mergedConfig, null, 2));

      // 标记已迁移
      await writeFile(`${configPath}.migration-marker`, JSON.stringify({
        migratedAt: new Date().toISOString(),
        fromVersion: '1.0.0',
        toVersion: '1.2.0'
      }));

      logger.info('  配置迁移完成');

    } catch (error) {
      throw new Error(` 配置迁移失败: ${error instanceof Error ? error.message : String(error)}`);
    }
  },

  async down(_context) {
    // 禁用回退功能
    throw new Error('配置结构回退不支持，请手动恢复旧配置文件');
  }
};

export default migration;
