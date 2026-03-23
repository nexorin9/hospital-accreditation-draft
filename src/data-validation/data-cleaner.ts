// 数据清理器

import { EMRData, HISData } from './types';

/**
 * 标准化日期格式为 YYYY-MM-DD
 */
function normalizeDate(date: any): string | null {
  if (!date || typeof date !== 'string') {
    return null;
  }

  // 已经是正确格式
  if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return date;
  }

  // 尝试解析其他格式
  const parsed = new Date(date);
  if (!isNaN(parsed.getTime())) {
    const year = parsed.getFullYear();
    const month = String(parsed.getMonth() + 1).padStart(2, '0');
    const day = String(parsed.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  return null;
}

/**
 * 清理 ICD-10 编码（去除多余空格、标准化格式）
 */
function cleanICD10Code(code: any): string | null {
  if (!code || typeof code !== 'string') {
    return null;
  }

  const trimmed = code.trim().toUpperCase();
  // 确保格式正确：字母 + 2位数字 + 可选的小数点和数字
  if (/^[A-Z]\d{2}(\.\d+)?$/.test(trimmed)) {
    return trimmed;
  }

  // 尝试修复常见格式问题
  const fixed = trimmed.replace(/[^A-Z\d.]/g, ''); // 移除非字母数字字符
  if (/^[A-Z]\d{2}(\.\d+)?$/.test(fixed)) {
    return fixed;
  }

  return trimmed; // 返回清理后的值
}

/**
 * 清理字符串字段（去除首尾空格、null/undefined 转空字符串）
 */
function cleanString(value: any, trim: boolean = true): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value !== 'string') {
    return String(value);
  }
  return trim ? value.trim() : value;
}

/**
 * 清理数字字段（转换为数字、移除无效值）
 */
function cleanNumber(value: any, allowNegative: boolean = false): number | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  if (typeof value === 'number') {
    if (isNaN(value)) return null;
    if (!allowNegative && value < 0) return null;
    return value;
  }
  if (typeof value === 'string') {
    const parsed = parseFloat(value);
    if (isNaN(parsed)) return null;
    if (!allowNegative && parsed < 0) return null;
    return parsed;
  }
  return null;
}

/**
 * 清理 EMR 数据
 */
export function cleanEMRData(data: any): EMRData {
  if (!data || typeof data !== 'object') {
    return {};
  }

  const cleaned: EMRData = {};

  // 清理 diagnoses
  if (Array.isArray(data.diagnoses)) {
    cleaned.diagnoses = data.diagnoses
      .filter((d: any) => d && typeof d === 'object')
      .map((diag: any) => ({
        id: cleanString(diag.id),
        code: cleanICD10Code(diag.code),
        name: cleanString(diag.name),
        admissionDate: normalizeDate(diag.admissionDate) || null,
        dischargeDate: normalizeDate(diag.dischargeDate) || null,
        department: cleanString(diag.department)
      }))
      .filter((d: any) => {
        // 过滤掉关键字段缺失的记录
        return d.code && d.name && d.admissionDate && d.dischargeDate && d.department;
      });
  }

  // 清理 procedures
  if (Array.isArray(data.procedures)) {
    cleaned.procedures = data.procedures
      .filter((p: any) => p && typeof p === 'object')
      .map((proc: any) => ({
        id: cleanString(proc.id),
        code: cleanString(proc.code),
        name: cleanString(proc.name),
        date: normalizeDate(proc.date) || null,
        department: cleanString(proc.department),
        surgeon: cleanString(proc.surgeon)
      }))
      .filter((p: any) => {
        // 过滤掉关键字段缺失的记录
        return p.code && p.name && p.date && p.department;
      });
  }

  // 清理 examinations
  if (Array.isArray(data.examinations)) {
    cleaned.examinations = data.examinations
      .filter((e: any) => e && typeof e === 'object')
      .map((exam: any) => ({
        id: cleanString(exam.id),
        type: cleanString(exam.type),
        name: cleanString(exam.name),
        date: normalizeDate(exam.date) || null,
        result: cleanString(exam.result),
        department: cleanString(exam.department)
      }))
      .filter((e: any) => {
        // 过滤掉关键字段缺失的记录
        return e.type && e.name && e.date && e.result && e.department;
      });
  }

  return cleaned;
}

/**
 * 清理 HIS 数据
 */
export function cleanHISData(data: any): HISData {
  if (!data || typeof data !== 'object') {
    return {};
  }

  const cleaned: HISData = {};

  // 清理 bedUsage
  if (data.bedUsage && typeof data.bedUsage === 'object') {
    const bu = data.bedUsage;
    cleaned.bedUsage = {
      totalBeds: cleanNumber(bu.totalBeds) || 0,
      usedBeds: cleanNumber(bu.usedBeds) || 0,
      usageRate: (() => {
        const rate = cleanNumber(bu.usageRate);
        if (rate === null) {
          // 根据 usedBeds 和 totalBeds 计算
          const total = cleanNumber(bu.totalBeds) || 0;
          const used = cleanNumber(bu.usedBeds) || 0;
          if (total > 0) return used / total;
          return 0;
        }
        // 限制在 0-1 范围
        return Math.max(0, Math.min(1, rate));
      })(),
      departmentBreakdown: cleanDepartmentBreakdown(bu.departmentBreakdown)
    };
  }

  // 清理 staffStats
  if (data.staffStats && typeof data.staffStats === 'object') {
    const ss = data.staffStats;
    cleaned.staffStats = {
      physicians: cleanNumber(ss.physicians) || 0,
      nurses: cleanNumber(ss.nurses) || 0,
      departmentBreakdown: cleanDepartmentBreakdown(ss.departmentBreakdown)
    };
  }

  // 清理 revenue
  if (data.revenue && typeof data.revenue === 'object') {
    const r = data.revenue;
    cleaned.revenue = {
      totalRevenue: cleanNumber(r.totalRevenue) || 0,
      departmentBreakdown: cleanDepartmentBreakdown(r.departmentBreakdown)
    };
  }

  // 清理 outpatientStats
  if (data.outpatientStats && typeof data.outpatientStats === 'object') {
    const os = data.outpatientStats;
    cleaned.outpatientStats = {
      totalOutpatients: cleanNumber(os.totalOutpatients) || 0,
      totalInpatients: cleanNumber(os.totalInpatients) || 0,
      monthlyBreakdown: cleanMonthlyBreakdown(os.monthlyBreakdown)
    };
  }

  return cleaned;
}

/**
 * 清理科室 breakdown
 */
function cleanDepartmentBreakdown(breakdown: any): Record<string, any> | undefined {
  if (!breakdown || typeof breakdown !== 'object') {
    return undefined;
  }

  const result: Record<string, any> = {};
  for (const [deptName, deptData] of Object.entries(breakdown)) {
    if (deptData && typeof deptData === 'object') {
      result[deptName] = {};
      for (const [key, value] of Object.entries(deptData)) {
        if (['used', 'total', 'physicians', 'nurses'].includes(key)) {
          const num = cleanNumber(value);
          if (num !== null) {
            result[deptName][key] = num;
          }
        } else {
          result[deptName][key] = value;
        }
      }
    }
  }
  return result;
}

/**
 * 清理月度报表 breakdown
 */
function cleanMonthlyBreakdown(breakdown: any): Record<string, number> | undefined {
  if (!breakdown || typeof breakdown !== 'object') {
    return undefined;
  }

  const result: Record<string, number> = {};
  for (const [key, value] of Object.entries(breakdown)) {
    const num = cleanNumber(value);
    if (num !== null) {
      result[key] = num;
    }
  }
  return result;
}

/**
 * 完整数据清理（EMR + HIS）
 */
export function cleanData(data: any): { emr: EMRData; his: HISData } {
  return {
    emr: cleanEMRData(data),
    his: cleanHISData(data)
  };
}

/**
 * 生成数据清理报告
 */
export function generateCleanupReport(originalData: any, cleanedData: any): { removedRecords: number; fixedValues: number; issues: string[] } {
  const report = {
    removedRecords: 0,
    fixedValues: 0,
    issues: [] as string[]
  };

  // 检查 EMR 数据
  if (originalData.diagnoses && Array.isArray(originalData.diagnoses)) {
    const originalCount = originalData.diagnoses.length;
    const cleanedCount = (cleanedData.emr.diagnoses || []).length;
    if (cleanedCount < originalCount) {
      report.removedRecords += originalCount - cleanedCount;
      report.issues.push(`diagnoses: 删除了 ${originalCount - cleanedCount} 条无效记录`);
    }
  }

  if (originalData.procedures && Array.isArray(originalData.procedures)) {
    const originalCount = originalData.procedures.length;
    const cleanedCount = (cleanedData.emr.procedures || []).length;
    if (cleanedCount < originalCount) {
      report.removedRecords += originalCount - cleanedCount;
      report.issues.push(`procedures: 删除了 ${originalCount - cleanedCount} 条无效记录`);
    }
  }

  // 检查 HIS 数据
  if (originalData.bedUsage && originalData.bedUsage.usageRate !== undefined) {
    const originalRate = originalData.bedUsage.usageRate;
    const cleanedRate = cleanedData.his.bedUsage.usageRate;
    if (Math.abs(originalRate - cleanedRate) > 0.0001) {
      report.fixedValues++;
      report.issues.push(`bedUsage.usageRate: 从 ${originalRate} 修正为 ${cleanedRate}`);
    }
  }

  return report;
}
