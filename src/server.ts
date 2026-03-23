// Web 服务器入口

import express, { Express } from 'express';
import { TemplateLoader } from './template-loader';
import { DraftGenerator } from './generator/draft-generator';
import { EvidenceExtractor } from './evidence/extractor';
import { ClauseMatcher } from './matcher/clause-matcher';
import { LLMClient } from './llm/client';
import { HTMLRenderer } from './renderer/html-renderer';
import { MarkdownExporter } from './export/markdown-exporter';
import { BulkExporter, ExportFormat } from './export/bulk-exporter';
import { ShareLinkGenerator, ShareLinkOptions } from './export/share-link-generator';
import { AccessControl, AccessLevel } from './export/access-control';
import { ConfigManager, Config } from './config';
import { ConfidenceScorer } from './scorer/confidence-scorer';
import { Cache } from './cache';
import { createProvider } from './llm/providers/provider-factory';
import { ConcurrentExecutor } from './generator/enhancer/concurrent-optimizer';
import { ProgressTracker } from './generator/enhancer/progress-tracker';
import path from 'path';
import { Request, Response, NextFunction } from 'express';

export class Server {
  private app: Express;
  private config: Config;
  private llmClient: LLMClient | null = null;
  private draftGenerator: DraftGenerator | null = null;
  private shareLinkGenerator: ShareLinkGenerator;
  private accessControl: AccessControl;

  constructor(configManager: ConfigManager) {
    this.config = configManager.loadConfig();
    this.shareLinkGenerator = new ShareLinkGenerator('./share-links');
    this.accessControl = new AccessControl('./permissions');

    this.app = express();
    this.app.set('port', this.config.server.port);

    this.configureMiddleware();
    this.configureRoutes();
  }

  /**
   * 配置中间件
   */
  private configureMiddleware(): void {
    // CORS
    this.app.use((req, res, next) => {
      res.setHeader('Access-Control-Allow-Origin', this.config.security.allowedOrigins.join(','));
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
      }
      next();
    });

    // 解析 JSON 请求体
    this.app.use(express.json({ limit: '10mb' }));

    // 静态文件
    this.app.use(express.static(path.join(__dirname, '../../public')));

    // 进度跟踪中间件
    this.app.use((req, res, next) => {
      res.locals.progress = 0;
      next();
    });
  }

  /**
   * 配置路由
   */
  private configureRoutes(): void {
    // 状态检查
    this.app.get('/api/status', (_req, res) => {
      res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        llmConfigured: !!this.config.llm.apiKey
      });
    });

    // 进度查询
    this.app.get('/api/progress/:id', (req, res) => {
      const progressId = req.params.id;
      const progressTracker = (req.app as any).get(progressId) as ProgressTracker | undefined;

      if (!progressTracker) {
        res.json({
          success: false,
          error: 'Progress tracker not found'
        });
        return;
      }

      // 获取当前进度状态
      res.json({
        success: true,
        progress: 100, // 简化实现
        messages: []
      });
    });

    // 取消生成
    this.app.post('/api/cancel/:id', (req, res) => {
      const progressId = req.params.id;
      const progressTracker = (req.app as any).get(progressId) as ProgressTracker | undefined;

      if (!progressTracker) {
        res.json({
          success: false,
          error: 'Progress tracker not found'
        });
        return;
      }

      res.json({
        success: true,
        message: 'Cancellation request received'
      });
    });

    // 生成报告
    this.app.post('/api/generate', async (req, res) => {
      try {
        const { templateId, data, format = 'html' } = req.body;

        // 验证必要字段
        if (!templateId) {
          res.status(500).json({
            success: false,
            error: 'templateId 是必需的'
          });
          return;
        }

        // 验证数据
        if (!data || Object.keys(data).length === 0) {
          res.status(500).json({
            success: false,
            error: '数据 is必需的'
          });
          return;
        }

        // 初始化组件
        const templateLoader = new TemplateLoader();
        const evidenceExtractor = new EvidenceExtractor();
        const clauseMatcher = new ClauseMatcher();
        const htmlRenderer = new HTMLRenderer();
        const confidenceScorer = new ConfidenceScorer();
        const cache = new Cache();
        const concurrentExecutor = new ConcurrentExecutor();

        // 初始化进度跟踪器
        const progressTracker = new ProgressTracker({ totalStages: 5, verbose: false });
        const progressId = `report-${Date.now()}-${Math.random().toString(36).substring(7)}`;
        req.app.set(progressId, progressTracker);

        // 初始化 LLM 客户端
        if (!this.llmClient) {
          const provider = createProvider({
            apiKey: this.config.llm.apiKey || '',
            provider: this.config.llm.provider,
            model: this.config.llm.model,
            baseURL: this.config.llm.baseURL,
            temperature: this.config.llm.temperature,
            maxTokens: this.config.llm.maxTokens
          });
          this.llmClient = new LLMClient(provider, templateLoader);
        }

        // 初始化生成器
        if (!this.draftGenerator) {
          this.draftGenerator = new DraftGenerator(
            this.llmClient,
            templateLoader,
            evidenceExtractor,
            clauseMatcher,
            concurrentExecutor
          );
        }

        // 计算置信度（如果数据为空则返回默认值）
        let confidenceScore = 0;
        try {
          confidenceScore = confidenceScorer.calculateConfidence(data) || 0;
        } catch (e) {
          confidenceScore = 0;
        }

        // 检查缓存
        const cacheKey = Cache.computeKey(templateId, JSON.stringify(data));
        const cachedResult = cache.get(cacheKey);
        if (cachedResult) {
          const parsed = JSON.parse(cachedResult);
          res.json({
            success: true,
            data: {
              report: parsed,
              html: htmlRenderer.renderReport(parsed, {
                includeEvidence: true,
                collapsibleSections: true,
                showConfidence: true,
                theme: 'default' as const
              }),
              confidenceScore,
              confidenceLevel: confidenceScorer.getConfidenceLevel(confidenceScore)
            },
            cached: true,
            format
          });
          return;
        }

        // 生成报告（带进度跟踪）
        const report = await this.draftGenerator.generateFullReport(templateId, data, {
          progressTracker,
          concurrency: 3,
          timeoutMs: 60000,
          signal: (req as any).abortController?.signal
        });

        // 缓存结果
        cache.set(cacheKey, JSON.stringify(report));

        // HTML 渲染
        const html = htmlRenderer.renderReport(report, {
          includeEvidence: true,
          collapsibleSections: true,
          showConfidence: true,
          theme: 'default' as const
        });

        const result = {
          report,
          html,
          confidenceScore,
          confidenceLevel: confidenceScorer.getConfidenceLevel(confidenceScore)
        };

        res.json({
          success: true,
          data: result
        });
      } catch (error) {
        console.error('Error generating report:', error);
        res.status(500).json({
          success: false,
          error: error instanceof Error ? error.message : '未知错误'
        });
      }
    });

    // 批量生成
    this.app.post('/api/batch', async (req, res) => {
      try {
        const { templateId, dataByDepartment } = req.body;

        if (!this.draftGenerator) {
          const templateLoader = new TemplateLoader();
          const evidenceExtractor = new EvidenceExtractor();
          const clauseMatcher = new ClauseMatcher();
          const provider = createProvider({
            apiKey: this.config.llm.apiKey || '',
            provider: this.config.llm.provider,
            model: this.config.llm.model,
            baseURL: this.config.llm.baseURL,
            temperature: this.config.llm.temperature,
            maxTokens: this.config.llm.maxTokens
          });
          const llmClient = new LLMClient(provider, templateLoader);
          this.draftGenerator = new DraftGenerator(llmClient, templateLoader, evidenceExtractor, clauseMatcher);
        }

        const reports = await this.draftGenerator.generateBatchReports(templateId, dataByDepartment);

        res.json({
          success: true,
          data: reports,
          count: reports.length
        });
      } catch (error) {
        res.status(500).json({
          success: false,
          error: error instanceof Error ? error.message : '未知错误'
        });
      }
    });

    // 生成分享链接
    this.app.post('/api/share', async (req: Request, res: Response) => {
      try {
        const { report, options } = req.body;

        if (!report) {
          res.status(400).json({
            success: false,
            error: 'report 是必需的'
          });
          return;
        }

        const shareOptions: ShareLinkOptions = {
          title: options?.title,
          passwordProtected: options?.passwordProtected || false,
          password: options?.password,
          expireMs: options?.expireMs,
          maxVisits: options?.maxVisits || 100,
          allowedOrigins: options?.allowedOrigins,
          metadata: options?.metadata
        };

        const shareLink = this.shareLinkGenerator.generate(report, shareOptions);

        res.json({
          success: true,
          data: shareLink
        });
      } catch (error) {
        res.status(500).json({
          success: false,
          error: error instanceof Error ? error.message : '未知错误'
        });
      }
    });

    // 验证分享链接
    this.app.post('/api/share/validate', async (req: Request, res: Response) => {
      try {
        const { id, password } = req.body;

        if (!id) {
          res.status(400).json({
            success: false,
            error: '分享 ID 是必需的'
          });
          return;
        }

        const result = this.shareLinkGenerator.validate(id, password);

        res.json({
          success: result.valid,
          ...result
        });
      } catch (error) {
        res.status(500).json({
          success: false,
          error: error instanceof Error ? error.message : '未知错误'
        });
      }
    });

    // 更新访问次数
    this.app.post('/api/share/visit', async (req: Request, res: Response) => {
      try {
        const { id } = req.body;

        if (!id) {
          res.status(400).json({
            success: false,
            error: '分享 ID 是必需的'
          });
          return;
        }

        const visits = this.shareLinkGenerator.incrementVisit(id);

        res.json({
          success: true,
          visits
        });
      } catch (error) {
        res.status(500).json({
          success: false,
          error: error instanceof Error ? error.message : '未知错误'
        });
      }
    });

    // 获取分享统计
    this.app.get('/api/share/stats', async (_req: Request, res: Response) => {
      try {
        const stats = this.shareLinkGenerator.getStatistics();
        res.json({
          success: true,
          data: stats
        });
      } catch (error) {
        res.status(500).json({
          success: false,
          error: error instanceof Error ? error.message : '未知错误'
        });
      }
    });

    // 检查导出权限
    this.app.post('/api/access/check', async (req: Request, res: Response) => {
      try {
        const { userId, reportId, format } = req.body;

        if (!userId) {
          res.status(400).json({
            success: false,
            error: 'userId 是必需的'
          });
          return;
        }

        const request = {
          userId,
          reportId: reportId || '',
          format: format || 'html'
        };

        const result = this.accessControl.checkPermission(request);

        res.json({
          success: true,
          allowed: result.allowed,
          reason: result.reason,
          accessLevel: result.accessLevel
        });
      } catch (error) {
        res.status(500).json({
          success: false,
          error: error instanceof Error ? error.message : '未知错误'
        });
      }
    });

    // 健康检查
    this.app.get('/health', (_req, res) => {
      res.json({ status: 'healthy' });
    });
  }

  /**
   * 启动服务器
   */
  public start(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.app.listen(this.config.server.port, this.config.server.host, () => {
        console.log(`Server running at http://${this.config.server.host}:${this.config.server.port}`);
        resolve();
      }).on('error', (error) => {
        console.error('Failed to start server:', error);
        reject(error);
      });
    });
  }

  /**
   * 获取 Express 应用实例
   */
  public getApp(): express.Express {
    return this.app;
  }
}

// 创建服务器实例
export function createServer(configManager?: ConfigManager): Server {
  const manager = configManager || new ConfigManager();
  return new Server(manager);
}
