// 版本管理模块
// 提供版本信息和升级检查功能

import * as fs from 'fs';
import * as path from 'path';

// 版本信息
export const VERSION = '1.0.0';

// 版本信息类型
export interface VersionInfo {
  version: string;
  name: string;
  description: string;
  releaseDate?: string;
}

// 获取 package.json 中的版本信息
export function getVersionInfo(): VersionInfo {
  // 尝试从多个可能的位置读取 package.json
  const possiblePaths = [
    path.resolve(__dirname, '../package.json'),      // src/.. -> hospital-accreditation-draft/
    path.resolve(__dirname, '../../package.json'),   // src/../../ -> round_006_20260324_001354/
    path.resolve(__dirname, '../../../package.json') // src/../../../ -> round_006_20260324_001354/
  ];

  for (const pkgPath of possiblePaths) {
    try {
      if (fs.existsSync(pkgPath)) {
        const pkgContent = fs.readFileSync(pkgPath, 'utf-8');
        const pkg = JSON.parse(pkgContent);

        // 确保是正确的 package.json
        if (pkg.name === 'hospital-accreditation-draft') {
          return {
            version: pkg.version || VERSION,
            name: pkg.name || 'hospital-accreditation-draft',
            description: pkg.description || '',
            releaseDate: pkg.releaseDate
          };
        }
      }
    } catch (e) {
      continue;
    }
  }

  // fallback
  return {
    version: VERSION,
    name: 'hospital-accreditation-draft',
    description: '等级评审自评报告自动生成系统',
    releaseDate: '2026-03-24'
  };
}

// 获取语义化版本号
export function getSemverVersion(): string {
  return getVersionInfo().version;
}

// 解析版本号为数字数组
export function parseVersion(version: string): number[] {
  return version.split('.').map((n) => parseInt(n, 10));
}

// 比较两个版本号
export function compareVersions(v1: string, v2: string): number {
  const parts1 = parseVersion(v1);
  const parts2 = parseVersion(v2);

  for (let i = 0; i < Math.max(parts1.length, parts2.length); i++) {
    const n1 = parts1[i] || 0;
    const n2 = parts2[i] || 0;

    if (n1 > n2) return 1;
    if (n1 < n2) return -1;
  }

  return 0;
}

// 检查是否有新版本可用
export interface UpdateCheckResult {
  hasUpdate: boolean;
  currentVersion: string;
  latestVersion?: string;
  releaseUrl?: string;
  message: string;
}

// 可选：检查 GitHub 仓库更新（需要网络连接）
export async function checkForUpdates(
  _owner: string = 'auto-xunhuan-med3',
  _repo: string = 'hospital-accreditation-draft'
): Promise<UpdateCheckResult> {
  try {
    const currentVersion = getSemverVersion();

    // 尝试从 GitHub API 获取最新版本
    // 使用 mock 数据，因为这需要真实的网络访问
    // 实际部署时可以取消注释下面的代码
    /*
    const response = await fetch(`https://api.github.com/repos/${owner}/${repo}/releases/latest`, {
      headers: { 'User-Agent': 'hospital-accreditation-draft' }
    });

    if (response.ok) {
      const data = await response.json();
      const latestVersion = data.tag_name?.replace(/^v/, '');

      if (latestVersion && compareVersions(latestVersion, currentVersion) > 0) {
        return {
          hasUpdate: true,
          currentVersion,
          latestVersion,
          releaseUrl: data.html_url,
          message: `发现新版本 v${latestVersion}！请访问 ${data.html_url} 下载更新。`
        };
      }
    }
    */

    // Mock 数据 - 模拟检查更新的行为
    // 在实际使用时，可将此配置为可选功能
    console.warn('[版本检查] GitHub API 检查更新功能已禁用（需要配置 GitHub Token 或允许匿名访问）');
    console.warn('[版本检查] 如需启用，请配置 GITHUB_TOKEN 环境变量或使用代理访问 GitHub API');

    return {
      hasUpdate: false,
      currentVersion,
      message: `当前版本 v${currentVersion}，版本检查功能需要配置 GitHub API 访问权限`
    };
  } catch (error) {
    console.warn(`[版本检查] 检查更新失败: ${error instanceof Error ? error.message : String(error)}`);
    return {
      hasUpdate: false,
      currentVersion: getSemverVersion(),
      message: '版本检查失败，请检查网络连接'
    };
  }
}

// 生成 CHANGELOG 内容
export interface ChangelogEntry {
  version: string;
  date: string;
  changes: string[];
}

// 获取基础 changelog
export function getChangelog(): ChangelogEntry[] {
  return [
    {
      version: '1.0.0',
      date: '2026-03-24',
      changes: [
        '初始版本发布',
        '实现等级评审报告自动生成核心功能',
        '支持 CLI 和 Web 两种使用方式',
        '支持 HTML/Word/PDF 格式导出',
        '实现多数据源适配器（EMR/HIS）',
        '支持置信度评分和证据链展示',
        '实现 LLM 幻觉仲裁机制',
        '支持多种大模型提供商（OpenAI、DashScope、Zhipu）'
      ]
    }
  ];
}

// 格式化 changelog 为文本
export function formatChangelog(changelog?: ChangelogEntry[]): string {
  const entries = changelog || getChangelog();

  return entries
    .map((entry) => {
      let output = `## v${entry.version} (${entry.date})\n\n`;
      output += entry.changes.map((change) => `- ${change}`).join('\n');
      return output;
    })
    .join('\n\n');
}

// 输出版本信息
export function printVersion(): void {
  const info = getVersionInfo();
  console.log(`${info.name} v${info.version}`);
  console.log(info.description);
}

// 输出详细版本信息
export function printVerboseVersion(): void {
  const info = getVersionInfo();
  console.log(`名称: ${info.name}`);
  console.log(`版本: v${info.version}`);
  console.log(`描述: ${info.description}`);
  console.log(`类型: Node.js 应用`);
  console.log(`语言: TypeScript`);
}
