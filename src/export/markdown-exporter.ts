// Markdown 导出器 - 将报告导出为 Markdown 格式

import { GeneratedReport, GeneratedParagraph, GeneratedSection } from '../generator/draft-generator';

export interface MarkdownExportOptions {
  /**
   * 是否包含证据链
   */
  includeEvidence?: boolean;
  /**
   * 是否显示置信度评分
   */
  showConfidence?: boolean;
  /**
   * 代码块语言高亮
   */
  codeBlockLanguage?: string;
}

/**
 * Markdown 导出器
 * 将生成的报告转换为可读性强的 Markdown 格式
 */
export class MarkdownExporter {
  /**
   * 导出报告为 Markdown
   * @param report 生成的报告
   * @param options 导出选项
   * @returns Markdown 格式的字符串
   */
  exportReport(report: GeneratedReport, options: MarkdownExportOptions = {}): string {
    const mergedOptions = this.mergeOptions(options);
    const parts: string[] = [];

    // 添加标题
    parts.push(this.renderTitle(report, mergedOptions));

    // 添加元数据
    parts.push(this.renderMetadata(report, mergedOptions));

    // 添加目录
    parts.push(this.renderTableOfContents(report, mergedOptions));

    // 添加内容
    parts.push(this.renderContent(report, mergedOptions));

    // 添加置信度摘要
    parts.push(this.renderConfidenceSummary(report, mergedOptions));

    return parts.join('\n\n');
  }

  /**
   * 导出单个段落为 Markdown
   * @param paragraph 段落
   * @param options 选项
   * @returns Markdown 字符串
   */
  exportParagraph(paragraph: GeneratedParagraph, options: MarkdownExportOptions = {}): string {
    const mergedOptions = this.mergeOptions(options);
    const lines: string[] = [];

    // 段落标题
    lines.push(`### ${paragraph.title}`);
    lines.push('');

    // 段落内容
    lines.push(paragraph.content);
    lines.push('');

    // 证据链
    if (mergedOptions.includeEvidence && paragraph.evidence && paragraph.evidence.length > 0) {
      lines.push('###### 支撑证据');
      lines.push('');
      lines.push(...paragraph.evidence.map(this.renderEvidenceItem));
      lines.push('');
    }

    return lines.join('\n');
  }

  /**
   * 导出整个章节为 Markdown
   * @param section 章节
   * @param options 选项
   * @returns Markdown 字符串
   */
  exportSection(section: GeneratedSection, options: MarkdownExportOptions = {}): string {
    const mergedOptions = this.mergeOptions(options);
    const lines: string[] = [];

    // 章节标题
    lines.push(`## ${section.title}`);
    lines.push('');

    // 章节中的段落
    for (const paragraph of section.paragraphs) {
      lines.push(this.exportParagraph(paragraph, mergedOptions));
      lines.push('');
    }

    return lines.join('\n');
  }

  /**
   * 批量导出多个报告为 Markdown 文件
   * @param reports 报告数组
   * @param outputDir 输出目录
   * @param options 选项
   * @returns 导出的文件路径数组
   */
  exportBatch(reports: GeneratedReport[], outputDir: string, options: MarkdownExportOptions = {}): string[] {
    const paths: string[] = [];

    reports.forEach((report, index) => {
      const markdown = this.exportReport(report, options);
      const filename = this.generateFilename(report, index);
      paths.push(`${outputDir}/${filename}`);
    });

    return paths;
  }

  /**
   * 生成 Markdown 文件名
   */
  private generateFilename(report: GeneratedReport, index: number): string {
    const date = new Date(report.generationTime).toISOString().split('T')[0];
    const chapterTitle = report.chapter?.title || 'report';
    const safeTitle = chapterTitle.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '_');
    return `${date}_${safeTitle}_${index + 1}.md`;
  }

  /**
   * 渲染标题
   */
  private renderTitle(report: GeneratedReport, options: MarkdownExportOptions): string {
    return `# ${report.chapter.title}\n\n`;
  }

  /**
   * 渲染元数据
   */
  private renderMetadata(report: GeneratedReport, options: MarkdownExportOptions): string {
    const metadata = [
      `**生成时间**: ${report.generationTime}`,
      `**模板版本**: ${report.templateId}`
    ];
    return metadata.join(' | ') + '\n\n';
  }

  /**
   * 渲染目录
   */
  private renderTableOfContents(report: GeneratedReport, options: MarkdownExportOptions): string {
    if (report.sections.length <= 1) {
      return '';
    }

    const lines = ['---', '## 目录', ''];

    for (let i = 0; i < report.sections.length; i++) {
      const section = report.sections[i];
      lines.push(`${i + 1}. [${section.title}](#${this.toAnchor(section.title)})`);
    }

    return lines.join('\n');
  }

  /**
   * 渲染内容
   */
  private renderContent(report: GeneratedReport, options: MarkdownExportOptions): string {
    return report.sections.map((section, index) => {
      const lines: string[] = [`## ${section.title}`, ''];
      lines.push(...section.paragraphs.map(p => this.exportParagraph(p, options)));
      return lines.join('\n');
    }).join('\n\n');
  }

  /**
   * 渲染置信度摘要
   */
  private renderConfidenceSummary(report: GeneratedReport, options: MarkdownExportOptions): string {
    if (!options.showConfidence) {
      return '';
    }

    const score = Math.round(report.confidenceScore);
    let level = '较低';
    if (score >= 70) level = '较高';
    else if (score >= 40) level = '中等';

    return `---\n\n## 置信度摘要\n\n- **综合评分**: ${score}/100\n- **置信度等级**: ${level}\n- **章节数量**: ${report.sections.length}\n- **段落总数**: ${report.sections.reduce((sum, s) => sum + s.paragraphs.length, 0)}`;
  }

  /**
   * 渲染证据项
   */
  private renderEvidenceItem(evidence: any, index: number = 0): string {
    const typeIcon = this.getTypeIcon(evidence.type);
    return `${index + 1}. **[${evidence.type}]** ${evidence.content} (来源: ${evidence.source})`;
  }

  /**
   * 获取证据类型图标
   */
  private getTypeIcon(type: string): string {
    const icons: Record<string, string> = {
      'diagnosis': '-diagnosis-',
      'procedure': 'procedure-',
      'examination': 'examination-',
      'statistic': 'statistics-'
    };
    return icons[type] || '-item-';
  }

  /**
   * 转换为锚点链接
   */
  private toAnchor(text: string): string {
    return text.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]/g, '-');
  }

  /**
   * 合并默认选项
   */
  private mergeOptions(options: MarkdownExportOptions): MarkdownExportOptions {
    return {
      includeEvidence: true,
      showConfidence: true,
      codeBlockLanguage: 'markdown',
      ...options
    };
  }
}
