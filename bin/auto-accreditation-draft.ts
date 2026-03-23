#!/usr/bin/env node

// CLI 入口 - 等级评审报告生成工具
import { Command } from 'commander';
import { TemplateLoader } from '../../src/template-loader';
import { EMRDataAdapter } from '../../src/adapters/emr-adapter';
import { HISDataAdapter } from '../../src/adapters/his-adapter';
import { DraftGenerator } from '../../src/generator/draft-generator';
import { EvidenceExtractor } from '../../src/evidence/extractor';
import { ClauseMatcher } from '../../src/matcher/clause-matcher';
import { LLMClient } from '../../src/llm/client';
import { HTMLRenderer } from '../../src/renderer/html-renderer';
import { ConfigManager } from '../../src/config';
import { ConfidenceScorer } from '../../src/scorer/confidence-scorer';
import { Cache } from '../../src/cache';
import { validateEMRData, validateHISData, cleanData, generateCleanupReport } from '../../src/data-validation';
import { getVersionInfo, printVersion, printVerboseVersion, VERSION } from '../../src/version';
import { MarkdownExporter, BulkExporter, ShareLinkGenerator, AccessControl, ExportFormat } from '../../src/export';
import * as fs from 'fs';
import * as path from 'path';

const program = new Command();

program
  .name('auto-accreditation-draft')
  .description('等级评审自评报告自动生成工具')
  .version(getVersionInfo().version);

// 全局选项
program
  .option('--template <path>', '模板文件路径', 'templates/accreditation-2023.json')
  .option('--data <path>', '数据文件路径')
  .option('--output <path>', '输出文件路径', './output/report.html')
  .option('--format <format>', '输出格式: html, json, word, pdf, markdown', 'html')
  .option('--verbose', '显示详细日志')
  .option('--config <path>', '配置文件路径', './config.json');

// generate 命令 - 生成单份报告
program
  .command('generate')
  .description('生成单份等级评审报告')
  .option('--share', '生成分享链接')
  .option('--password <password>', '分享链接密码（可选）')
  .action(async (options) => {
    try {
      console.log('正在加载配置...');
      const configManager = new ConfigManager(options.config);
      const config = configManager.loadConfig();

      if (configManager.validateConfig()) {
        console.log('配置验证通过');
      }

      console.log('正在加载模板...');
      const templateLoader = new TemplateLoader(options.template);
      const template = templateLoader.loadTemplate();

      console.log('正在加载数据...');
      if (!options.data) {
        throw new Error('需要指定 --data 参数');
      }

      const dataContent = fs.readFileSync(options.data, 'utf-8');
      const data = JSON.parse(dataContent);

      console.log('正在初始化组件...');
      const evidenceExtractor = new EvidenceExtractor();
      const clauseMatcher = new ClauseMatcher();
      const htmlRenderer = new HTMLRenderer();
      const confidenceScorer = new ConfidenceScorer();
      const cache = new Cache();
      const markdownExporter = new MarkdownExporter();
      const shareLinkGenerator = new ShareLinkGenerator('./share-links');

      console.log('正在连接 LLM...');
      const llmClient = new LLMClient(config.llm, templateLoader);

      console.log('正在生成报告...');
      const draftGenerator = new DraftGenerator(llmClient, templateLoader, evidenceExtractor, clauseMatcher);

      const report = await draftGenerator.generateFullReport(template.version, data);

      const confidenceScore = confidenceScorer.calculateConfidence(data);

      // 获取输出格式
      const format = (options.format as ExportFormat) || 'html';
      const outputPath = path.resolve(options.output);
      const outputDir = path.dirname(outputPath);

      console.log('正在保存结果...');

      // 根据格式导出
      if (format === 'markdown') {
        const markdown = markdownExporter.exportReport(report, {
          includeEvidence: true,
          showConfidence: true
        });
        fs.writeFileSync(outputPath, markdown, 'utf-8');
        console.log(`报告已生成 (Markdown): ${outputPath}`);
      } else {
        // 默认 HTML 格式
        const html = htmlRenderer.renderReport(report, { includeEvidence: true, showConfidence: true });
        fs.writeFileSync(outputPath, html, 'utf-8');
        console.log(`报告已生成: ${outputPath}`);
      }

      console.log(`置信度评分: ${confidenceScore}/100`);
      console.log(`置信度等级: ${confidenceScorer.getConfidenceLevel(confidenceScore)}`);

      // 生成分享链接（如果启用）
      if (options.share) {
        console.log('正在生成分享链接...');
        const shareOptions: any = {
          title: report.chapter?.title || '等级评审报告'
        };
        if (options.password) {
          shareOptions.passwordProtected = true;
          shareOptions.password = options.password;
        }
        const shareLink = shareLinkGenerator.generate(report, shareOptions);
        console.log(`分享链接已生成: http://localhost:3000${shareLink.url}`);
        console.log(`分享链接 ID: ${shareLink.id}`);
        if (shareLink.passwordProtected) {
          console.log('提示: 此分享链接需要密码访问');
        }
      }

    } catch (error) {
      console.error('错误:', error instanceof Error ? error.message : String(error));
      process.exit(1);
    }
  });

// batch 命令 - 批量处理
program
  .command('batch')
  .description('批量处理多个科室的数据')
  .option('--data <directory>', '数据目录路径')
  .option('--output <directory>', '输出目录', './output/reports')
  .option('--template <path>', '模板文件路径', 'templates/accreditation-2023.json')
  .option('--config <path>', '配置文件路径', './config.json')
  .option('--format <format>', '输出格式: markdown, html, word, pdf', 'markdown')
  .action(async (options) => {
    try {
      const configManager = new ConfigManager(options.config);
      const config = configManager.loadConfig();

      console.log('正在加载模板...');
      const templateLoader = new TemplateLoader(options.template);
      const template = templateLoader.loadTemplate();

      console.log('正在扫描数据目录...');
      if (!options.data) {
        throw new Error('需要指定 --data 参数');
      }

      const dataDir = path.resolve(options.data);
      const files = fs.readdirSync(dataDir).filter(f => f.endsWith('.json'));

      console.log(`找到 ${files.length} 个数据文件`);

      const llmClient = new LLMClient(config.llm, templateLoader);
      const evidenceExtractor = new EvidenceExtractor();
      const clauseMatcher = new ClauseMatcher();
      const draftGenerator = new DraftGenerator(llmClient, templateLoader, evidenceExtractor, clauseMatcher);
      const bulkExporter = new BulkExporter();

      const reports: any[] = [];

      // 生成报告
      for (const file of files) {
        const filePath = path.join(dataDir, file);
        console.log(`处理: ${file}...`);

        const dataContent = fs.readFileSync(filePath, 'utf-8');
        const data = JSON.parse(dataContent);

        const report = await draftGenerator.generateFullReport(template.version, data);
        reports.push({
          file,
          report,
          confidence: 0
        });
      }

      // 批量导出
      const format = (options.format as ExportFormat) || 'markdown';
      const outputDir = path.resolve(options.output);

      console.log(`正在批量导出为 ${format} 格式到 ${outputDir}...`);

      const exportResults = await bulkExporter.export(
        reports.map(r => r.report),
        {
          outputDir,
          format,
          prefix: 'batch'
        }
      );

      // 汇总导出结果
      const summary = bulkExporter.summarizeResults(exportResults);
      console.log(`\n批量导出完成:`);
      console.log(`  总计: ${summary.total} 份报告`);
      console.log(`  成功: ${summary.success} 份`);
      console.log(`  失败: ${summary.failed} 份`);
      console.log(`  总大小: ${summary.totalSize} 字节`);

      bulkExporter.saveSummary(exportResults, outputDir);
      console.log(`\n导出摘要已保存: ${path.join(outputDir, 'export-summary.json')}`);

    } catch (error) {
      console.error('错误:', error instanceof Error ? error.message : String(error));
      process.exit(1);
    }
  });

// version 命令
program
  .command('version')
  .description('显示版本信息')
  .option('-v, --verbose', '显示详细版本信息')
  .action((options) => {
    if (options.verbose) {
      printVerboseVersion();
    } else {
      printVersion();
    }
  });

// data-validation 命令 - 数据验证和清理
program
  .command('data-validation')
  .description('验证和清理数据文件')
  .option('--data <path>', '数据文件路径')
  .option('--clean', '自动清理数据并输出清理后的版本')
  .option('--output <path>', '清理后数据输出路径')
  .action(async (options) => {
    try {
      if (!options.data) {
        throw new Error('需要指定 --data 参数');
      }

      const dataContent = fs.readFileSync(options.data, 'utf-8');
      const data = JSON.parse(dataContent);

      console.log('正在验证数据...');

      // 验证 EMR 数据
      const emrResult = validateEMRData(data);
      if (!emrResult.valid) {
        console.log('\n[EMR 数据验证错误]:');
        emrResult.errors.forEach((err: any) => {
          console.log(`  - [${err.severity.toUpperCase()}] ${err.field}: ${err.message}`);
        });
      } else {
        console.log('\n[EMR 数据验证通过] 没有发现错误');
      }

      if (emrResult.warnings.length > 0) {
        console.log('\n[EMR 数据警告]:');
        emrResult.warnings.forEach((warn: any) => {
          console.log(`  - [${warn.severity.toUpperCase()}] ${warn.field}: ${warn.message}`);
        });
      }

      // 验证 HIS 数据
      const hisResult = validateHISData(data);
      if (!hisResult.valid) {
        console.log('\n[HIS 数据验证错误]:');
        hisResult.errors.forEach((err: any) => {
          console.log(`  - [${err.severity.toUpperCase()}] ${err.field}: ${err.message}`);
        });
      } else {
        console.log('\n[HIS 数据验证通过] 没有发现错误');
      }

      if (hisResult.warnings.length > 0) {
        console.log('\n[HIS 数据警告]:');
        hisResult.warnings.forEach((warn: any) => {
          console.log(`  - [${warn.severity.toUpperCase()}] ${warn.field}: ${warn.message}`);
        });
      }

      // 清理数据（如果启用）
      if (options.clean) {
        console.log('\n正在清理数据...');
        const cleaned = cleanData(data);
        const report = generateCleanupReport(data, cleaned);

        console.log('\n[清理报告]:');
        console.log(`  删除的记录数: ${report.removedRecords}`);
        console.log(`  修复的值: ${report.fixedValues}`);

        if (report.issues.length > 0) {
          console.log('\n[清理详情]:');
          report.issues.forEach((issue: string) => {
            console.log(`  - ${issue}`);
          });
        }

        if (options.output) {
          const outputPath = path.resolve(options.output);
          fs.writeFileSync(outputPath, JSON.stringify(cleaned, null, 2), 'utf-8');
          console.log(`\n清理后的数据已保存: ${outputPath}`);
        } else {
          console.log('\n[清理后的数据]:');
          console.log(JSON.stringify(cleaned, null, 2));
        }
      }

      // 总体结果
      const hasErrors = !emrResult.valid || !hisResult.valid;
      console.log(`\n验证完成: ${hasErrors ? '发现错误' : '全部通过'}`);

    } catch (error: any) {
      console.error('错误:', error.message);
      process.exit(1);
    }
  });

// update 命令 - 检查更新
program
  .command('update')
  .description('检查并安装更新')
  .option('--check-only', '仅检查更新，不自动安装')
  .action(async (options) => {
    try {
      console.log('正在检查更新...');

      const { checkForUpdates } = await import('../version');
      const result = await checkForUpdates();

      console.log(`\n当前版本: v${result.currentVersion}`);

      if (result.hasUpdate && result.latestVersion) {
        console.log(`发现新版本: v${result.latestVersion}`);
        if (result.releaseUrl) {
          console.log(`更新地址: ${result.releaseUrl}`);
        }
        if (!options.checkOnly) {
          console.log('\n提示: 请访问上述地址下载并安装更新');
        }
      } else {
        console.log('当前已是最新版本');
      }

      console.log(`\n${result.message}`);
    } catch (error: any) {
      console.error('错误:', error.message);
      process.exit(1);
    }
  });

// share 命令 - 生成分享链接
program
  .command('share')
  .description('为现有报告生成分享链接')
  .option('--data <path>', '数据文件路径')
  .option('--template <path>', '模板路径', 'templates/accreditation-2023.json')
  .option('--output <path>', '报告输出路径 (用于缓存)')
  .option('--password <password>', '分享链接密码（可选）')
  .action(async (options) => {
    try {
      const configManager = new ConfigManager(options.config);
      const config = configManager.loadConfig();

      console.log('正在加载模板...');
      const templateLoader = new TemplateLoader(options.template);
      const template = templateLoader.loadTemplate();

      console.log('正在加载数据...');
      if (!options.data) {
        throw new Error('需要指定 --data 参数');
      }

      const dataContent = fs.readFileSync(options.data, 'utf-8');
      const data = JSON.parse(dataContent);

      console.log('正在初始化组件...');
      const evidenceExtractor = new EvidenceExtractor();
      const clauseMatcher = new ClauseMatcher();
      const htmlRenderer = new HTMLRenderer();
      const confidenceScorer = new ConfidenceScorer();

      console.log('正在连接 LLM...');
      const llmClient = new LLMClient(config.llm, templateLoader);

      console.log('正在生成报告...');
      const draftGenerator = new DraftGenerator(llmClient, templateLoader, evidenceExtractor, clauseMatcher);
      const shareLinkGenerator = new ShareLinkGenerator('./share-links');

      const report = await draftGenerator.generateFullReport(template.version, data);

      const confidenceScore = confidenceScorer.calculateConfidence(data);

      console.log('正在生成分享链接...');

      const shareOptions: any = {
        title: report.chapter?.title || '等级评审报告'
      };

      if (options.password) {
        shareOptions.passwordProtected = true;
        shareOptions.password = options.password;
      }

      const shareLink = shareLinkGenerator.generate(report, shareOptions);

      console.log(`\n分享链接已生成:`);
      console.log(`  链接: http://localhost:3000${shareLink.url}`);
      console.log(`  ID: ${shareLink.id}`);
      console.log(`  过期时间: ${shareLink.expiresAt}`);
      console.log(`  最大访问次数: ${shareLink.maxVisits}`);

      if (shareLink.passwordProtected) {
        console.log(`  密码保护: 已启用`);
      }

      // 保存报告供分享页面使用
      if (options.output) {
        const outputPath = path.resolve(options.output);
        fs.writeFileSync(outputPath, HTMLRenderer.prototype.renderReport(report, { includeEvidence: true, showConfidence: true }), 'utf-8');
        console.log(`\n报告已保存: ${outputPath}`);
      }

    } catch (error) {
      console.error('错误:', error instanceof Error ? error.message : String(error));
      process.exit(1);
    }
  });

// help 命令
program
  .command('help')
  .description('显示帮助信息')
  .action(() => {
    program.help();
  });

program.parse(process.argv);
