// HIS 数据验证器

import { ValidationResult, DataIssue } from './types';

/**
 * 验证 HIS 数据完整性
 */
export function validateHISData(data: any): ValidationResult {
  const errors: DataIssue[] = [];
  const warnings: DataIssue[] = [];

  if (!data || typeof data !== 'object') {
    return {
      valid: false,
      errors: [{ type: 'error', field: 'root', message: '数据格式错误：必须是对象', severity: 'high' }],
      warnings: []
    };
  }

  // 验证 bedUsage
  if (data.bedUsage !== undefined) {
    if (typeof data.bedUsage !== 'object' || data.bedUsage === null) {
      errors.push({
        type: 'error',
        field: 'bedUsage',
        message: 'bedUsage 必须是对象',
        severity: 'high'
      });
    } else {
      errors.push(...validateBedUsage(data.bedUsage));
    }
  } else {
    warnings.push({
      type: 'warning',
      field: 'bedUsage',
      message: '缺少 bedUsage 字段',
      severity: 'medium'
    });
  }

  // 验证 staffStats
  if (data.staffStats !== undefined) {
    if (typeof data.staffStats !== 'object' || data.staffStats === null) {
      errors.push({
        type: 'error',
        field: 'staffStats',
        message: 'staffStats 必须是对象',
        severity: 'high'
      });
    } else {
      errors.push(...validateStaffStats(data.staffStats));
    }
  } else {
    warnings.push({
      type: 'warning',
      field: 'staffStats',
      message: '缺少 staffStats 字段',
      severity: 'medium'
    });
  }

  // 验证 revenue
  if (data.revenue !== undefined) {
    if (typeof data.revenue !== 'object' || data.revenue === null) {
      errors.push({
        type: 'error',
        field: 'revenue',
        message: 'revenue 必须是对象',
        severity: 'high'
      });
    } else {
      errors.push(...validateRevenue(data.revenue));
    }
  } else {
    warnings.push({
      type: 'warning',
      field: 'revenue',
      message: '缺少 revenue 字段',
      severity: 'medium'
    });
  }

  // 验证 outpatientStats
  if (data.outpatientStats !== undefined) {
    if (typeof data.outpatientStats !== 'object' || data.outpatientStats === null) {
      errors.push({
        type: 'error',
        field: 'outpatientStats',
        message: 'outpatientStats 必须是对象',
        severity: 'high'
      });
    } else {
      errors.push(...validateOutpatientStats(data.outpatientStats));
    }
  } else {
    warnings.push({
      type: 'warning',
      field: 'outpatientStats',
      message: '缺少 outpatientStats 字段',
      severity: 'medium'
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings
  };
}

/**
 * 验证床位使用数据
 */
function validateBedUsage(bedUsage: any): DataIssue[] {
  const issues: DataIssue[] = [];

  if (bedUsage.totalBeds === undefined || bedUsage.totalBeds === null) {
    issues.push({
      type: 'error',
      field: 'bedUsage.totalBeds',
      message: '缺少 totalBeds 字段',
      severity: 'high'
    });
  } else if (typeof bedUsage.totalBeds !== 'number' || bedUsage.totalBeds < 0) {
    issues.push({
      type: 'error',
      field: 'bedUsage.totalBeds',
      message: 'totalBeds 必须是非负数字',
      severity: 'high'
    });
  }

  if (bedUsage.usedBeds === undefined || bedUsage.usedBeds === null) {
    issues.push({
      type: 'error',
      field: 'bedUsage.usedBeds',
      message: '缺少 usedBeds 字段',
      severity: 'high'
    });
  } else if (typeof bedUsage.usedBeds !== 'number' || bedUsage.usedBeds < 0) {
    issues.push({
      type: 'error',
      field: 'bedUsage.usedBeds',
      message: 'usedBeds 必须是非负数字',
      severity: 'high'
    });
  }

  // 检查 usedBeds <= totalBeds
  if (bedUsage.totalBeds !== undefined && bedUsage.usedBeds !== undefined) {
    if (bedUsage.usedBeds > bedUsage.totalBeds) {
      issues.push({
        type: 'error',
        field: 'bedUsage.usedBeds',
        message: 'usedBeds 不能大于 totalBeds',
        severity: 'high',
        suggestedFix: `将 usedBeds 从 ${bedUsage.usedBeds} 改为 ${bedUsage.totalBeds} 或更小`
      });
    }
  }

  if (bedUsage.usageRate === undefined || bedUsage.usageRate === null) {
    issues.push({
      type: 'error',
      field: 'bedUsage.usageRate',
      message: '缺少 usageRate 字段',
      severity: 'high'
    });
  } else if (typeof bedUsage.usageRate !== 'number') {
    issues.push({
      type: 'error',
      field: 'bedUsage.usageRate',
      message: 'usageRate 必须是数字',
      severity: 'high'
    });
  } else if (bedUsage.usageRate < 0 || bedUsage.usageRate > 1) {
    issues.push({
      type: 'warning',
      field: 'bedUsage.usageRate',
      message: `usageRate ${bedUsage.usageRate} 不在 0-1 范围内`,
      severity: 'medium',
      suggestedFix: '将 usageRate 限制在 0-1 范围内'
    });
  }

  // 验证 departmentBreakdown
  if (bedUsage.departmentBreakdown !== undefined) {
    if (typeof bedUsage.departmentBreakdown !== 'object') {
      issues.push({
        type: 'error',
        field: 'bedUsage.departmentBreakdown',
        message: 'departmentBreakdown 必须是对象',
        severity: 'high'
      });
    } else {
      issues.push(...validateDepartmentBreakdown(bedUsage.departmentBreakdown, 'bedUsage'));
    }
  }

  return issues;
}

/**
 * 验证人员统计
 */
function validateStaffStats(staffStats: any): DataIssue[] {
  const issues: DataIssue[] = [];

  if (staffStats.physicians === undefined || staffStats.physicians === null) {
    issues.push({
      type: 'error',
      field: 'staffStats.physicians',
      message: '缺少 physicians 字段',
      severity: 'high'
    });
  } else if (typeof staffStats.physicians !== 'number' || staffStats.physicians < 0) {
    issues.push({
      type: 'error',
      field: 'staffStats.physicians',
      message: 'physicians 必须是非负数字',
      severity: 'high'
    });
  }

  if (staffStats.nurses === undefined || staffStats.nurses === null) {
    issues.push({
      type: 'error',
      field: 'staffStats.nurses',
      message: '缺少 nurses 字段',
      severity: 'high'
    });
  } else if (typeof staffStats.nurses !== 'number' || staffStats.nurses < 0) {
    issues.push({
      type: 'error',
      field: 'staffStats.nurses',
      message: 'nurses 必须是非负数字',
      severity: 'high'
    });
  }

  // 验证医师护士比例
  if (staffStats.physicians > 0 && staffStats.nurses > 0) {
    const ratio = staffStats.nurses / staffStats.physicians;
    if (ratio < 1.5) {
      issues.push({
        type: 'warning',
        field: 'staffStats.nurses/physicians ratio',
        message: `医师/护士比例异常（${staffStats.nurses}/${staffStats.physicians} = ${ratio.toFixed(2)}），通常医院比例应在 1.5-3 之间`,
        severity: 'medium',
        suggestedFix: '检查数据准确性或确认特殊科室配置'
      });
    } else if (ratio > 3) {
      issues.push({
        type: 'warning',
        field: 'staffStats.nurses/physicians ratio',
        message: `医师/护士比例异常（${ratio.toFixed(2)}），可能护士数量偏多`,
        severity: 'low'
      });
    }
  }

  // 验证 departmentBreakdown
  if (staffStats.departmentBreakdown !== undefined) {
    if (typeof staffStats.departmentBreakdown !== 'object') {
      issues.push({
        type: 'error',
        field: 'staffStats.departmentBreakdown',
        message: 'departmentBreakdown 必须是对象',
        severity: 'high'
      });
    } else {
      issues.push(...validateDepartmentBreakdown(staffStats.departmentBreakdown, 'staffStats'));
    }
  }

  return issues;
}

/**
 * 验证收支数据
 */
function validateRevenue(revenue: any): DataIssue[] {
  const issues: DataIssue[] = [];

  if (revenue.totalRevenue === undefined || revenue.totalRevenue === null) {
    issues.push({
      type: 'error',
      field: 'revenue.totalRevenue',
      message: '缺少 totalRevenue 字段',
      severity: 'high'
    });
  } else if (typeof revenue.totalRevenue !== 'number' || revenue.totalRevenue < 0) {
    issues.push({
      type: 'error',
      field: 'revenue.totalRevenue',
      message: 'totalRevenue 必须是非负数字',
      severity: 'high'
    });
  }

  // 验证 departmentBreakdown
  if (revenue.departmentBreakdown !== undefined) {
    if (typeof revenue.departmentBreakdown !== 'object') {
      issues.push({
        type: 'error',
        field: 'revenue.departmentBreakdown',
        message: 'departmentBreakdown 必须是对象',
        severity: 'high'
      });
    } else {
      issues.push(...validateDepartmentBreakdown(revenue.departmentBreakdown, 'revenue'));
    }
  }

  return issues;
}

/**
 * 验证门诊统计
 */
function validateOutpatientStats(outpatientStats: any): DataIssue[] {
  const issues: DataIssue[] = [];

  if (outpatientStats.totalOutpatients === undefined || outpatientStats.totalOutpatients === null) {
    issues.push({
      type: 'error',
      field: 'outpatientStats.totalOutpatients',
      message: '缺少 totalOutpatients 字段',
      severity: 'high'
    });
  } else if (typeof outpatientStats.totalOutpatients !== 'number' || outpatientStats.totalOutpatients < 0) {
    issues.push({
      type: 'error',
      field: 'outpatientStats.totalOutpatients',
      message: 'totalOutpatients 必须是非负数字',
      severity: 'high'
    });
  }

  if (outpatientStats.totalInpatients === undefined || outpatientStats.totalInpatients === null) {
    issues.push({
      type: 'error',
      field: 'outpatientStats.totalInpatients',
      message: '缺少 totalInpatients 字段',
      severity: 'high'
    });
  } else if (typeof outpatientStats.totalInpatients !== 'number' || outpatientStats.totalInpatients < 0) {
    issues.push({
      type: 'error',
      field: 'outpatientStats.totalInpatients',
      message: 'totalInpatients 必须是非负数字',
      severity: 'high'
    });
  }

  // 验证 monthlyBreakdown
  if (outpatientStats.monthlyBreakdown !== undefined) {
    if (typeof outpatientStats.monthlyBreakdown !== 'object') {
      issues.push({
        type: 'error',
        field: 'outpatientStats.monthlyBreakdown',
        message: 'monthlyBreakdown 必须是对象',
        severity: 'high'
      });
    } else {
      const breakdown = outpatientStats.monthlyBreakdown;
      for (const [month, value] of Object.entries(breakdown)) {
        if (typeof value !== 'number' || value < 0) {
          issues.push({
            type: 'error',
            field: `outpatientStats.monthlyBreakdown.${month}`,
            message: `值必须是非负数字，实际为: ${value}`,
            severity: 'high'
          });
        }
      }
    }
  }

  return issues;
}

/**
 * 验证科室 breakdown
 */
function validateDepartmentBreakdown(breakdown: Record<string, any>, prefix: string): DataIssue[] {
  const issues: DataIssue[] = [];
  const validFields = ['used', 'total', 'physicians', 'nurses'];

  for (const [deptName, deptData] of Object.entries(breakdown)) {
    if (!deptData || typeof deptData !== 'object') {
      issues.push({
        type: 'error',
        field: `${prefix}.departmentBreakdown.${deptName}`,
        message: '科室数据必须是对象',
        severity: 'high'
      });
      continue;
    }

    for (const field of validFields) {
      if (deptData[field] !== undefined) {
        if (typeof deptData[field] !== 'number' || deptData[field] < 0) {
          issues.push({
            type: 'error',
            field: `${prefix}.departmentBreakdown.${deptName}.${field}`,
            message: `${field} 必须是非负数字`,
            severity: 'high'
          });
        }
      }
    }

    // 检查 departmentBreakdown 内部是否也有 departmentBreakdown（防止错误嵌套）
    if (deptData.departmentBreakdown !== undefined) {
      issues.push({
        type: 'warning',
        field: `${prefix}.departmentBreakdown.${deptName}.departmentBreakdown`,
        message: 'departmentBreakdown 不应嵌套 departmentBreakdown',
        severity: 'medium'
      });
    }
  }

  return issues;
}
