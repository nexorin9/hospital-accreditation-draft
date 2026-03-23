// 导出权限控制器 - 控制报告导出和分享的访问权限

import { generateHash, verifyPermission, generateToken } from './permissions';
import * as fs from 'fs';
import * as path from 'path';

export type AccessLevel = 'none' | 'view' | 'edit' | 'admin';

export interface PermissionRule {
  /**
   * 规则 ID
   */
  id: string;
  /**
   * 用户/角色 ID
   */
  subject: string;
  /**
   * 访问级别
   */
  level: AccessLevel;
  /**
   * 允许的导出格式
   */
  allowedFormats?: string[];
  /**
   * 最大导出数量
   */
  maxExportCount?: number;
  /**
   * 过期时间
   */
  expiresAt?: string;
  /**
   * 创建时间
   */
  createdAt?: string;
}

export interface PermissionResult {
  /**
   * 是否允许
   */
  allowed: boolean;
  /**
   * 拒绝原因
   */
  reason?: string;
  /**
   * 访问级别
   */
  accessLevel?: AccessLevel;
}

export interface ExportRequest {
  /**
   * 用户 ID
   */
  userId: string;
  /**
   * 报告 ID
   */
  reportId: string;
  /**
   * 导出格式
   */
  format: string;
  /**
   * 目标路径
   */
  targetPath?: string;
}

export interface PermissionStore {
  [userId: string]: PermissionRule[];
}

/**
 * 导出权限控制器
 * 管理用户对报告导出和分享的访问权限
 */
export class AccessControl {
  private store: PermissionStore = {};
  private storePath: string;

  constructor(storePath: string = './permissions') {
    this.storePath = storePath;

    // 确保存储目录存在
    if (!fs.existsSync(storePath)) {
      fs.mkdirSync(storePath, { recursive: true });
    }

    // 尝试加载已有权限数据
    this.loadStore();
  }

  /**
   * 检查用户是否有权限执行导出操作
   */
  checkPermission(request: ExportRequest): PermissionResult {
    const rules = this.store[request.userId] || [];

    // 检查是否存在拒绝规则
    for (const rule of rules) {
      // 检查规则是否过期
      if (rule.expiresAt && new Date(rule.expiresAt) < new Date()) {
        continue;
      }

      // 检查格式是否在允许列表中
      if (rule.allowedFormats && rule.allowedFormats.length > 0) {
        if (!rule.allowedFormats.includes(request.format)) {
          return {
            allowed: false,
            reason: `格式 '${request.format}' 不在允许的导出格式列表中`,
            accessLevel: rule.level
          };
        }
      }

      // 检查导出次数限制
      if (rule.maxExportCount !== undefined) {
        const exportedCount = this.getExportCount(request.userId, request.reportId);
        if (exportedCount >= rule.maxExportCount) {
          return {
            allowed: false,
            reason: `已达到最大导出次数限制 (${rule.maxExportCount})`,
            accessLevel: rule.level
          };
        }
      }

      // 如果有规则匹配且不是 none 级别，则允许
      if (rule.level !== 'none') {
        return {
          allowed: true,
          accessLevel: rule.level
        };
      }
    }

    // 默认拒绝
    return {
      allowed: false,
      reason: '未找到允许的权限规则',
      accessLevel: 'none'
    };
  }

  /**
   * 设置用户权限
   */
  setUserPermission(userId: string, level: AccessLevel, options: {
    formats?: string[];
    maxCount?: number;
    expiresAt?: string;
  } = {}): void {
    if (!this.store[userId]) {
      this.store[userId] = [];
    }

    const rule: PermissionRule = {
      id: generateHash(`${userId}-${Date.now()}`).substring(0, 8),
      subject: userId,
      level,
      allowedFormats: options.formats,
      maxExportCount: options.maxCount,
      expiresAt: options.expiresAt,
      createdAt: new Date().toISOString()
    };

    this.store[userId].push(rule);
    this.saveStore();
  }

  /**
   * 删除用户权限
   */
  deleteUserPermission(userId: string, ruleId?: string): boolean {
    if (!this.store[userId]) {
      return false;
    }

    if (ruleId) {
      const index = this.store[userId].findIndex(r => r.id === ruleId);
      if (index !== -1) {
        this.store[userId].splice(index, 1);
        this.saveStore();
        return true;
      }
      return false;
    } else {
      delete this.store[userId];
      this.saveStore();
      return true;
    }
  }

  /**
   * 获取用户权限
   */
  getUserPermission(userId: string): PermissionRule[] {
    return this.store[userId] || [];
  }

  /**
   * 获取所有用户权限
   */
  getAllPermissions(): PermissionRule[] {
    const rules: PermissionRule[] = [];
    for (const userId in this.store) {
      rules.push(...this.store[userId]);
    }
    return rules;
  }

  /**
   * 生成访问令牌
   */
  generateToken(userId: string, expiresAt?: string): string {
    const payload = {
      userId,
      issuedAt: new Date().toISOString(),
      expiresAt: expiresAt || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
    };
    return generateToken(payload);
  }

  /**
   * 验证访问令牌
   */
  verifyToken(token: string): { valid: boolean; userId?: string; message?: string } {
    try {
      const payload = verifyPermission(token);
      if (!payload) {
        return { valid: false, message: '令牌无效' };
      }

      // 检查是否过期
      if (new Date(payload.expiresAt) < new Date()) {
        return { valid: false, message: '令牌已过期' };
      }

      return { valid: true, userId: payload.userId };
    } catch (e) {
      return { valid: false, message: '令牌验证失败' };
    }
  }

  /**
   * 记录导出操作
   */
  recordExport(userId: string, reportId: string, format: string): void {
    // 这里可以添加导出日志记录
    // 实际实现中可以将数据写入数据库或日志文件
  }

  /**
   * 获取用户的导出次数
   */
  private getExportCount(userId: string, reportId: string): number {
    // 实际实现中应从数据库或日志中查询
    // 这里简化为返回 0
    return 0;
  }

  /**
   * 加载权限 store
   */
  private loadStore(): void {
    const filePath = path.join(this.storePath, 'permissions.json');
    if (fs.existsSync(filePath)) {
      try {
        const data = fs.readFileSync(filePath, 'utf-8');
        this.store = JSON.parse(data);
      } catch (e) {
        console.error('Failed to load permissions store:', e);
      }
    }
  }

  /**
   * 保存权限 store
   */
  private saveStore(): void {
    const filePath = path.join(this.storePath, 'permissions.json');
    fs.writeFileSync(filePath, JSON.stringify(this.store, null, 2), 'utf-8');
  }

  /**
   * 批量导入权限
   */
  importPermissions(rules: PermissionRule[]): number {
    let count = 0;

    for (const rule of rules) {
      if (!this.store[rule.subject]) {
        this.store[rule.subject] = [];
      }

      // 检查是否已存在
      const exists = this.store[rule.subject].find(r => r.id === rule.id);
      if (!exists) {
        this.store[rule.subject].push(rule);
        count++;
      }
    }

    this.saveStore();
    return count;
  }

  /**
   * 导出权限配置
   */
  exportPermissions(formats: string[] = ['json', 'markdown', 'html']): string {
    return JSON.stringify(this.getAllPermissions(), null, 2);
  }

  /**
   * 清理过期权限
   */
  cleanupExpired(): number {
    let count = 0;
    const now = new Date();

    for (const userId in this.store) {
      const validRules = this.store[userId].filter(rule => {
        if (!rule.expiresAt) return true;
        return new Date(rule.expiresAt) >= now;
      });

      if (validRules.length !== this.store[userId].length) {
        this.store[userId] = validRules;
        count++;
      }
    }

    if (count > 0) {
      this.saveStore();
    }

    return count;
  }
}

// 权限辅助函数模块
export namespace PermissionsHelper {
  /**
   * 生成权限哈希
   */
  export function generateHash(data: string): string {
    return generateHash(data);
  }

  /**
   * 验证权限令牌
   */
  export function verifyPermission(token: string): any {
    return verifyPermission(token);
  }

  /**
   * 生成访问令牌
   */
  export function generateToken(payload: any): string {
    return generateToken(payload);
  }
}
