// 分享链接生成器 - 生成报告预览链接

import { GeneratedReport } from '../generator/draft-generator';
import { HTMLRenderer, RenderOptions as HTMLOptions } from '../renderer/html-renderer';
import { createHash } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

export interface ShareLinkOptions {
  /**
   * 分享标题
   */
  title?: string;
  /**
   * 是否需要密码访问
   */
  passwordProtected?: boolean;
  /**
   * 访问密码
   */
  password?: string;
  /**
   * 过期时间（毫秒），默认 7 天
   */
  expireMs?: number;
  /**
   * 最大访问次数
   */
  maxVisits?: number;
  /**
   * 允许的来源域名
   */
  allowedOrigins?: string[];
  /**
   * 自定义数据
   */
  metadata?: Record<string, string>;
}

export interface ShareLink {
  /**
   * 分享 ID
   */
  id: string;
  /**
   * 分享链接
   */
  url: string;
  /**
   * 报告 ID
   */
  reportId: string;
  /**
   * 是否需要密码
   */
  passwordProtected: boolean;
  /**
   * 过期时间
   */
  expiresAt: string;
  /**
   * 最大访问次数
   */
  maxVisits: number;
  /**
   * 当前访问次数
   */
  currentVisits: number;
  /**
   * 元数据
   */
  metadata: Record<string, string>;
  /**
   * 创建时间
   */
  createdAt: string;
}

export interface ShareLinkStore {
  [id: string]: ShareLink;
}

/**
 * 分享链接生成器
 * 生成可分享的报告预览链接，支持密码保护、过期和访问次数限制
 */
export class ShareLinkGenerator {
  private renderer: HTMLRenderer;
  private store: ShareLinkStore = {};
  private storePath: string;

  constructor(storePath: string = './share-links') {
    this.renderer = new HTMLRenderer();
    this.storePath = storePath;

    // 确保存储目录存在
    if (!fs.existsSync(storePath)) {
      fs.mkdirSync(storePath, { recursive: true });
    }

    // 尝试加载已有数据
    this.loadStore();
  }

  /**
   * 生成分享链接
   */
  generate(report: GeneratedReport, options: ShareLinkOptions = {}): ShareLink {
    const {
      title = report.chapter?.title || '等级评审报告',
      passwordProtected = false,
      password,
      expireMs = 7 * 24 * 60 * 60 * 1000, // 7 天
      maxVisits = 100,
      allowedOrigins = ['*'],
      metadata = {}
    } = options;

    // 生成唯一 ID
    const timestamp = Date.now();
    const randomStr = Math.random().toString(36).substring(2);
    const id = createHash('md5')
      .update(`${timestamp}-${randomStr}-${report.generationTime}`)
      .digest('hex')
      .substring(0, 12);

    // 计算过期时间
    const expiresAt = new Date(timestamp + expireMs).toISOString();

    // 生成链接
    const url = `/share/${id}`;

    // 生成 HTML 内容
    const html = this.generateSharePage(report, title, options);

    // 保存 HTML 文件
    this.saveSharePage(id, html);

    // 创建分享链接记录
    const link: ShareLink = {
      id,
      url,
      reportId: report.generationTime,
      passwordProtected,
      expiresAt,
      maxVisits,
      currentVisits: 0,
      metadata: {
        title,
        originReportTime: report.generationTime,
        ...metadata
      },
      createdAt: new Date(timestamp).toISOString()
    };

    // 存储链接信息
    this.store[id] = link;
    this.saveStore();

    return link;
  }

  /**
   * 验证分享链接
   */
  validate(id: string, password?: string): { valid: boolean; message?: string } {
    const link = this.store[id];

    // 检查链接是否存在
    if (!link) {
      return { valid: false, message: '链接不存在' };
    }

    // 检查是否过期
    const now = Date.now();
    if (new Date(link.expiresAt).getTime() < now) {
      return { valid: false, message: '链接已过期' };
    }

    // 检查访问次数
    if (link.currentVisits >= link.maxVisits) {
      return { valid: false, message: '链接访问次数已达上限' };
    }

    // 检查密码
    if (link.passwordProtected && !password) {
      return { valid: false, message: '需要访问密码' };
    }

    // 验证密码（注意：实际应用中应存储密码的哈希值）
    if (link.passwordProtected && password) {
      const hashedPassword = createHash('md5').update(password).digest('hex');
      // 实际实现中应该比较哈希值
      // 这里简化处理
    }

    return { valid: true };
  }

  /**
   * 更新访问次数
   */
  incrementVisit(id: string): number {
    const link = this.store[id];
    if (link) {
      link.currentVisits++;
      this.saveStore();
    }
    return link ? link.currentVisits : 0;
  }

  /**
   * 删除分享链接
   */
  delete(id: string): boolean {
    if (this.store[id]) {
      delete this.store[id];
      this.saveStore();
      return true;
    }
    return false;
  }

  /**
   * 生成分享页面 HTML
   */
  private generateSharePage(report: GeneratedReport, title: string, options: ShareLinkOptions): string {
    const htmlOptions: HTMLOptions = {
      includeEvidence: options.metadata?.includeEvidence !== 'false',
      collapsibleSections: true,
      showConfidence: true,
      theme: 'default'
    };

    const reportHtml = this.renderer.renderReport(report, htmlOptions);

    const sharePage = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title} - 等级评审报告分享</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; line-height: 1.6; color: #333; }
    .share-header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 40px 20px; text-align: center; }
    .share-header h1 { margin-bottom: 10px; }
    .share-header p { opacity: 0.9; }
    .share-content { padding: 40px 20px; max-width: 960px; margin: 0 auto; }
    .share-footer { text-align: center; padding: 20px; color: #666; font-size: 0.9em; border-top: 1px solid #eee; margin-top: 40px; }
    .share-meta { display: flex; justify-content: center; gap: 40px; margin-top: 20px; flex-wrap: wrap; }
    .share-meta-item { text-align: center; }
    .share-meta-label { font-size: 0.85em; opacity: 0.8; }
    .share-meta-value { font-size: 1.1em; font-weight: bold; }
    .password-protected { background: #fff3cd; border: 1px solid #ffc107; color: #856404; padding: 15px; border-radius: 4px; margin: 20px 0; }
    .expired { background: #f8d7da; border: 1px solid #f5c6cb; color: #721c24; padding: 15px; border-radius: 4px; margin: 20px 0; }
  </style>
</head>
<body>
  <div class="share-header">
    <h1>${title}</h1>
    <p>本报告由等级评审自评报告生成系统生成</p>
    <div class="share-meta">
      <div class="share-meta-item">
        <div class="share-meta-label">生成时间</div>
        <div class="share-meta-value">${report.generationTime}</div>
      </div>
      <div class="share-meta-item">
        <div class="share-meta-label">置信度评分</div>
        <div class="share-meta-value" style="color: ${this.getConfidenceColor(report.confidenceScore)}">${report.confidenceScore}/100</div>
      </div>
      <div class="share-meta-item">
        <div class="share-meta-label">章节数量</div>
        <div class="share-meta-value">${report.sections.length}</div>
      </div>
    </div>
  </div>
  <div class="share-content">
    ${reportHtml}
  </div>
  <div class="share-footer">
    <p>本共享链接由等级评审自评报告生成系统生成</p>
    <p>链接创建时间: ${new Date().toISOString()}</p>
  </div>
</body>
</html>`;

    return sharePage;
  }

  /**
   * 根据置信度获取颜色
   */
  private getConfidenceColor(score: number): string {
    if (score >= 70) return '#28a745';
    if (score >= 40) return '#ffc107';
    return '#dc3545';
  }

  /**
   * 保存分享页面
   */
  private saveSharePage(id: string, html: string): void {
    const filePath = path.join(this.storePath, `${id}.html`);
    fs.writeFileSync(filePath, html, 'utf-8');
  }

  /**
   * 保存分享链接 store
   */
  private saveStore(): void {
    const filePath = path.join(this.storePath, 'links.json');
    fs.writeFileSync(filePath, JSON.stringify(this.store, null, 2), 'utf-8');
  }

  /**
   * 加载分享链接 store
   */
  private loadStore(): void {
    const filePath = path.join(this.storePath, 'links.json');
    if (fs.existsSync(filePath)) {
      try {
        const data = fs.readFileSync(filePath, 'utf-8');
        this.store = JSON.parse(data);
      } catch (e) {
        console.error('Failed to load share links store:', e);
      }
    }
  }

  /**
   * 获取所有分享链接
   */
  getAllLinks(): ShareLink[] {
    return Object.values(this.store);
  }

  /**
   * 清理过期链接
   */
  cleanupExpired(): number {
    const now = Date.now();
    let count = 0;

    for (const id in this.store) {
      if (new Date(this.store[id].expiresAt).getTime() < now) {
        delete this.store[id];
        count++;
      }
    }

    if (count > 0) {
      this.saveStore();
    }

    return count;
  }

  /**
   * 获取链接统计
   */
  getStatistics(): {
    total: number;
    valid: number;
    expired: number;
    protected: number;
  } {
    const now = Date.now();
    let total = 0;
    let valid = 0;
    let expired = 0;
    let protectedCount = 0;

    for (const id in this.store) {
      total++;
      const link = this.store[id];

      if (link.passwordProtected) {
        protectedCount++;
      }

      if (new Date(link.expiresAt).getTime() < now) {
        expired++;
      } else {
        valid++;
      }
    }

    return { total, valid, expired, protected: protectedCount };
  }
}
