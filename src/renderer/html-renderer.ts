// 报告 HTML 渲染器

import { GeneratedReport, GeneratedParagraph, GeneratedSection } from '../generator/draft-generator';

export interface RenderOptions {
  includeEvidence?: boolean;
  collapsibleSections?: boolean;
  showConfidence?: boolean;
  theme?: 'default' | 'compact' | 'detailed';
}

export class HTMLRenderer {
  renderReport(report: GeneratedReport, options: RenderOptions = {}): string {
    const mergedOptions = this.mergeOptions(options);
    const title = report.chapter?.title || '等级评审自评报告';

    const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title} - 等级评审自评报告</title>
  <style>
    ${this.getThemeStyles(mergedOptions.theme || 'default')}
  </style>
</head>
<body>
  ${this.renderHeader(report, mergedOptions)}
  ${this.renderTableOfContents(report, mergedOptions)}
  ${this.renderContent(report, mergedOptions)}
  ${this.renderFooter(report, mergedOptions)}
</body>
</html>`;

    return html;
  }

  private renderHeader(report: GeneratedReport, options: RenderOptions): string {
    return `<header class="report-header">
  <h1>${report.chapter.title}</h1>
  <p class="report-meta">生成时间: ${report.generationTime}</p>
  ${options.showConfidence ? `<p class="confidence-score">置信度评分: ${report.confidenceScore}/100</p>` : ''}
</header>`;
  }

  private renderTableOfContents(report: GeneratedReport, options: RenderOptions): string {
    if (report.sections.length <= 1) {
      return '';
    }

    return `<nav class="toc">
  <h2>目录</h2>
  <ul>
    ${report.sections.map((section, index) => `
      <li>
        <a href="#section-${index}">${section.title}</a>
        (${section.paragraphs.length} 段)
      </li>
    `).join('')}
  </ul>
</nav>`;
  }

  private renderContent(report: GeneratedReport, options: RenderOptions): string {
    return `<main class="report-content">
  ${report.sections.map((section, index) => this.renderSection(section, index, options)).join('')}
</main>`;
  }

  private renderSection(section: GeneratedSection, index: number, options: RenderOptions): string {
    return `<section id="section-${index}" class="report-section">
  <h2>${section.title}</h2>
  ${section.paragraphs.map((paragraph, pIndex) => this.renderParagraph(paragraph, index, pIndex, options)).join('')}
</section>`;
  }

  private renderParagraph(paragraph: GeneratedParagraph, sectionIndex: number, pIndex: number, options: RenderOptions): string {
    const evidenceHtml = options.includeEvidence ? `
    <details class="evidence-collapse">
      <summary>查看支撑证据</summary>
      <div class="evidence-list">
        ${paragraph.evidence.map(e => this.renderEvidenceItem(e)).join('')}
      </div>
    </details>
  ` : '';

    return `<article class="report-paragraph" id="p-${sectionIndex}-${pIndex}">
  <h3>${paragraph.title}</h3>
  <div class="paragraph-content">
    ${paragraph.content}
  </div>
  ${evidenceHtml}
</article>`;
  }

  private renderEvidenceItem(evidence: any): string {
    return `<div class="evidence-item">
  <span class="evidence-type">${evidence.type}</span>
  <span class="evidence-source">${evidence.source}</span>
  <p class="evidence-content">${evidence.content}</p>
  <span class="evidence-time">${evidence.timestamp}</span>
</div>`;
  }

  private renderFooter(report: GeneratedReport, options: RenderOptions): string {
    return `<footer class="report-footer">
  <p>本报告由等级评审自评报告生成系统自动生成</p>
  <p>生成时间: ${report.generationTime} | 置信度: ${report.confidenceScore}/100</p>
</footer>`;
  }

  private getThemeStyles(theme: string): string {
    const baseStyles = `
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; line-height: 1.6; color: #333; max-width: 960px; margin: 0 auto; padding: 20px; background: #f5f7fa; }
      .report-header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 8px; margin-bottom: 20px; }
      .report-header h1 { margin-bottom: 10px; }
      .report-meta, .confidence-score { opacity: 0.9; font-size: 0.9em; }
      .confidence-score { color: #ffd700; font-weight: bold; }
      .toc { background: white; padding: 20px; border-radius: 8px; margin-bottom: 20px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
      .toc h2 { margin-bottom: 10px; color: #667eea; }
      .toc ul { list-style: none; }
      .toc li { padding: 8px 0; border-bottom: 1px solid #eee; }
      .toc a { text-decoration: none; color: #333; }
      .toc a:hover { color: #667eea; }
      .report-section { background: white; padding: 25px; border-radius: 8px; margin-bottom: 20px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
      .report-section h2 { color: #667eea; margin-bottom: 15px; border-bottom: 2px solid #667eea; padding-bottom: 10px; }
      .report-paragraph { margin-bottom: 20px; }
      .report-paragraph h3 { color: #333; margin-bottom: 10px; }
      .paragraph-content { background: #f8f9fa; padding: 15px; border-radius: 4px; white-space: pre-wrap; }
      .evidence-collapse { margin-top: 15px; }
      .evidence-collapse summary { cursor: pointer; color: #667eea; font-weight: bold; }
      .evidence-list { margin-top: 10px; }
      .evidence-item { background: #f0f4ff; padding: 10px; border-radius: 4px; margin-bottom: 8px; border-left: 4px solid #667eea; }
      .evidence-type { display: inline-block; padding: 2px 8px; background: #667eea; color: white; border-radius: 3px; font-size: 0.8em; margin-right: 10px; }
      .evidence-source { display: inline-block; color: #666; font-size: 0.85em; }
      .evidence-content { display: block; margin: 8px 0; color: #444; }
      .evidence-time { display: block; font-size: 0.8em; color: #999; text-align: right; }
      .report-footer { text-align: center; padding: 20px; color: #666; font-size: 0.9em; border-top: 1px solid #ddd; margin-top: 20px; }
    `;

    const themes: Record<string, string> = {
      compact: `
        body { padding: 10px; }
        .report-header { padding: 20px; }
        .report-section { padding: 15px; }
        .evidence-collapse summary { font-size: 0.9em; }
      `,
      detailed: `
        body { padding: 30px; font-size: 16px; }
        .report-header { padding: 40px; }
        .report-section { padding: 30px; }
        .paragraph-content { padding: 20px; font-size: 16px; }
        .evidence-item { padding: 15px; }
      `
    };

    return baseStyles + (themes[theme] || '');
  }

  private mergeOptions(options: RenderOptions): RenderOptions {
    return {
      includeEvidence: true,
      collapsibleSections: true,
      showConfidence: true,
      theme: 'default',
      ...options
    };
  }
}
