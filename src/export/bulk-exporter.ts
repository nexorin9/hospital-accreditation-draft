// 批量导出器 - 支持批量导出多个报告

import { GeneratedReport } from '../generator/draft-generator';
import { MarkdownExporter, MarkdownExportOptions } from './markdown-exporter';
import { HTMLRenderer, RenderOptions as HTMLOptions } from '../renderer/html-renderer';
import * as fs from 'fs';
import * as path from 'path';

export type ExportFormat = 'markdown' | 'html' | 'word' | 'pdf';

export interface BulkExportOptions {
  /**
   * 输出目录
   */
  outputDir: string;
  /**
   * 导出格式
   */
  format?: ExportFormat;
  /**
   * Markdown 选项
   */
  markdownOptions?: MarkdownExportOptions;
  /**
   * HTML 选项
   */
  htmlOptions?: HTMLOptions;
  /**
   * 是否覆盖已存在的文件
   */
  overwrite?: boolean;
  /**
   * 文件名前缀
   */
  prefix?: string;
}

export interface ExportResult {
  /**
   * 报告索引
   */
  index: number;
  /**
   * 文件路径
   */
  filepath: string;
  /**
   * 文件大小（字节）
   */
  size: number;
  /**
   * 是否成功
   */
  success: boolean;
  /**
   * 错误信息（如果有）
   */
  error?: string;
}

/**
 * 批量导出器
 * 支持批量导出多个报告为不同格式
 */
export class BulkExporter {
  private markdownExporter: MarkdownExporter;
  private htmlRenderer: HTMLRenderer;

  constructor() {
    this.markdownExporter = new MarkdownExporter();
    this.htmlRenderer = new HTMLRenderer();
  }

  /**
   * 批量导出报告
   * @param reports 报告数组
   * @param options 导出选项
   * @returns 导出结果数组
   */
  async export(reports: GeneratedReport[], options: BulkExportOptions): Promise<ExportResult[]> {
    const mergedOptions = this.mergeOptions(options);
    const results: ExportResult[] = [];

    // 确保输出目录存在
    if (!fs.existsSync(mergedOptions.outputDir)) {
      fs.mkdirSync(mergedOptions.outputDir, { recursive: true });
    }

    for (let i = 0; i < reports.length; i++) {
      const result = await this.exportSingle(reports[i], i, mergedOptions);
      results.push(result);
    }

    return results;
  }

  /**
   * 导出单个报告
   */
  private async exportSingle(report: GeneratedReport, index: number, options: BulkExportOptions): Promise<ExportResult> {
    const { outputDir, format = 'markdown', markdownOptions, htmlOptions, overwrite = false, prefix = 'report' } = options;

    // 生成文件名
    const filename = this.generateFilename(report, index, format, prefix);
    const filepath = path.join(outputDir, filename);

    // 检查文件是否已存在
    if (fs.existsSync(filepath) && !overwrite) {
      return {
        index,
        filepath,
        size: 0,
        success: false,
        error: '文件已存在'
      };
    }

    try {
      let content: string;
      let size: number;

      // 根据格式导出
      switch (format) {
        case 'markdown':
          content = this.markdownExporter.exportReport(report, markdownOptions);
          break;
        case 'html':
          content = this.htmlRenderer.renderReport(report, htmlOptions);
          break;
        case 'word':
        case 'pdf':
          // 这些格式需要额外实现，暂使用 placeholder
          content = this.generatePlaceholder(report, format);
          break;
        default:
          content = this.markdownExporter.exportReport(report, markdownOptions);
      }

      // 写入文件
      fs.writeFileSync(filepath, content, 'utf-8');
      size = Buffer.byteLength(content, 'utf-8');

      return {
        index,
        filepath,
        size,
        success: true
      };
    } catch (error) {
      return {
        index,
        filepath,
        size: 0,
        success: false,
        error: error instanceof Error ? error.message : '未知错误'
      };
    }
  }

  /**
   * 生成文件名
   */
  private generateFilename(report: GeneratedReport, index: number, format: ExportFormat, prefix: string): string {
    const date = new Date(report.generationTime).toISOString().split('T')[0];
    const chapterTitle = report.chapter?.title || 'report';
    const safeTitle = chapterTitle.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '_');
    const extension = this.getExtension(format);
    return `${prefix}_${date}_${safeTitle}_${index + 1}.${extension}`;
  }

  /**
   * 获取文件扩展名
   */
  private getExtension(format: ExportFormat): string {
    const extensions: Record<ExportFormat, string> = {
      markdown: 'md',
      html: 'html',
      word: 'docx',
      pdf: 'pdf'
    };
    return extensions[format];
  }

  /**
   * 生成占位内容（用于未实现的格式）
   */
  private generatePlaceholder(report: GeneratedReport, format: ExportFormat): string {
    return `# 占位内容\n\n此文件为 ${format.toUpperCase()} 格式的占位内容。\n\n报告详情:\n- 标题: ${report.chapter.title}\n- 生成时间: ${report.generationTime}\n- 置信度: ${report.confidenceScore}\n\n注: 请实现对应的导出器以生成完整的文档。`;
  }

  /**
   * 合并默认选项
   */
  private mergeOptions(options: BulkExportOptions): BulkExportOptions {
    return {
      format: 'markdown',
      overwrite: false,
      prefix: 'report',
      markdownOptions: {
        includeEvidence: true,
        showConfidence: true
      },
      htmlOptions: {
        includeEvidence: true,
        collapsibleSections: true,
        showConfidence: true,
        theme: 'default'
      },
      ...options
    };
  }

  /**
   * 汇总导出结果
   */
  summarizeResults(results: ExportResult[]): {
    total: number;
    success: number;
    failed: number;
    totalSize: number;
  } {
    let success = 0;
    let failed = 0;
    let totalSize = 0;

    for (const result of results) {
      if (result.success) {
        success++;
        totalSize += result.size;
      } else {
        failed++;
      }
    }

    return {
      total: results.length,
      success,
      failed,
      totalSize
    };
  }

  /**
   * 保存导出摘要
   */
  saveSummary(results: ExportResult[], outputDir: string, filename: string = 'export-summary.json'): void {
    const summary = {
      exportedAt: new Date().toISOString(),
      results: results,
      summary: this.summarizeResults(results)
    };
    const filepath = path.join(outputDir, filename);
    fs.writeFileSync(filepath, JSON.stringify(summary, null, 2), 'utf-8');
  }
}
