// 电子病历数据验证器

import { ValidationResult, DataIssue } from './types';

const ICD10_REGEX = /^[A-Z]\d{2}(\.\d+)?$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * 验证电子病历数据完整性
 */
export function validateEMRData(data: any): ValidationResult {
  const errors: DataIssue[] = [];
  const warnings: DataIssue[] = [];

  if (!data || typeof data !== 'object') {
    return {
      valid: false,
      errors: [{ type: 'error', field: 'root', message: '数据格式错误：必须是对象', severity: 'high' }],
      warnings: []
    };
  }

  // 验证 diagnoses
  if (data.diagnoses !== undefined) {
    if (!Array.isArray(data.diagnoses)) {
      errors.push({
        type: 'error',
        field: 'diagnoses',
        message: 'diagnoses 必须是数组',
        severity: 'high'
      });
    } else {
      errors.push(...validateDiagnosesArray(data.diagnoses));
    }
  } else {
    warnings.push({
      type: 'warning',
      field: 'diagnoses',
      message: '缺少 diagnoses 字段',
      severity: 'medium'
    });
  }

  // 验证 procedures
  if (data.procedures !== undefined) {
    if (!Array.isArray(data.procedures)) {
      errors.push({
        type: 'error',
        field: 'procedures',
        message: 'procedures 必须是数组',
        severity: 'high'
      });
    } else {
      errors.push(...validateProceduresArray(data.procedures));
    }
  } else {
    warnings.push({
      type: 'warning',
      field: 'procedures',
      message: '缺少 procedures 字段',
      severity: 'medium'
    });
  }

  // 验证 examinations
  if (data.examinations !== undefined) {
    if (!Array.isArray(data.examinations)) {
      errors.push({
        type: 'error',
        field: 'examinations',
        message: 'examinations 必须是数组',
        severity: 'high'
      });
    } else {
      errors.push(...validateExaminationsArray(data.examinations));
    }
  } else {
    warnings.push({
      type: 'warning',
      field: 'examinations',
      message: '缺少 examinations 字段',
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
 * 验证诊断数组
 */
function validateDiagnosesArray(diagnoses: any[]): DataIssue[] {
  const issues: DataIssue[] = [];

  if (diagnoses.length === 0) {
    issues.push({
      type: 'warning',
      field: 'diagnoses',
      message: 'diagnoses 数组为空',
      severity: 'low'
    });
    return issues;
  }

  for (let i = 0; i < diagnoses.length; i++) {
    const diag = diagnoses[i];
    const prefix = `diagnoses[${i}]`;

    if (!diag || typeof diag !== 'object') {
      issues.push({
        type: 'error',
        field: prefix,
        message: '诊断项必须是对象',
        severity: 'high'
      });
      continue;
    }

    // 验证 code
    if (diag.code === undefined || diag.code === null) {
      issues.push({
        type: 'error',
        field: `${prefix}.code`,
        message: '缺少 code 字段',
        severity: 'high'
      });
    } else if (typeof diag.code !== 'string') {
      issues.push({
        type: 'error',
        field: `${prefix}.code`,
        message: 'code 必须是字符串',
        severity: 'high'
      });
    } else if (!ICD10_REGEX.test(diag.code)) {
      issues.push({
        type: 'warning',
        field: `${prefix}.code`,
        message: `code "${diag.code}" 可能不是有效的 ICD-10 编码`,
        severity: 'medium',
        suggestedFix: '检查编码格式，例如：I10'
      });
    }

    // 验证 name
    if (diag.name === undefined || diag.name === null) {
      issues.push({
        type: 'error',
        field: `${prefix}.name`,
        message: '缺少 name 字段',
        severity: 'high'
      });
    } else if (typeof diag.name !== 'string' || diag.name.trim() === '') {
      issues.push({
        type: 'error',
        field: `${prefix}.name`,
        message: 'name 必须是非空字符串',
        severity: 'high'
      });
    }

    // 验证 admissionDate
    if (diag.admissionDate === undefined || diag.admissionDate === null) {
      issues.push({
        type: 'error',
        field: `${prefix}.admissionDate`,
        message: '缺少 admissionDate 字段',
        severity: 'high'
      });
    } else if (typeof diag.admissionDate !== 'string') {
      issues.push({
        type: 'error',
        field: `${prefix}.admissionDate`,
        message: 'admissionDate 必须是字符串',
        severity: 'high'
      });
    } else if (!DATE_REGEX.test(diag.admissionDate)) {
      issues.push({
        type: 'warning',
        field: `${prefix}.admissionDate`,
        message: `admissionDate "${diag.admissionDate}" 格式不是 YYYY-MM-DD`,
        severity: 'medium',
        suggestedFix: '使用 YYYY-MM-DD 格式'
      });
    }

    // 验证 dischargeDate
    if (diag.dischargeDate === undefined || diag.dischargeDate === null) {
      issues.push({
        type: 'error',
        field: `${prefix}.dischargeDate`,
        message: '缺少 dischargeDate 字段',
        severity: 'high'
      });
    } else if (typeof diag.dischargeDate !== 'string') {
      issues.push({
        type: 'error',
        field: `${prefix}.dischargeDate`,
        message: 'dischargeDate 必须是字符串',
        severity: 'high'
      });
    } else if (!DATE_REGEX.test(diag.dischargeDate)) {
      issues.push({
        type: 'warning',
        field: `${prefix}.dischargeDate`,
        message: `dischargeDate "${diag.dischargeDate}" 格式不是 YYYY-MM-DD`,
        severity: 'medium',
        suggestedFix: '使用 YYYY-MM-DD 格式'
      });
    }

    // 验证 department
    if (diag.department === undefined || diag.department === null) {
      issues.push({
        type: 'error',
        field: `${prefix}.department`,
        message: '缺少 department 字段',
        severity: 'medium'
      });
    } else if (typeof diag.department !== 'string' || diag.department.trim() === '') {
      issues.push({
        type: 'error',
        field: `${prefix}.department`,
        message: 'department 必须是非空字符串',
        severity: 'medium'
      });
    }
  }

  return issues;
}

/**
 * 验证手术数组
 */
function validateProceduresArray(procedures: any[]): DataIssue[] {
  const issues: DataIssue[] = [];

  if (procedures.length === 0) {
    issues.push({
      type: 'warning',
      field: 'procedures',
      message: 'procedures 数组为空',
      severity: 'low'
    });
    return issues;
  }

  for (let i = 0; i < procedures.length; i++) {
    const proc = procedures[i];
    const prefix = `procedures[${i}]`;

    if (!proc || typeof proc !== 'object') {
      issues.push({
        type: 'error',
        field: prefix,
        message: '手术项必须是对象',
        severity: 'high'
      });
      continue;
    }

    // 验证 code
    if (proc.code === undefined || proc.code === null) {
      issues.push({
        type: 'error',
        field: `${prefix}.code`,
        message: '缺少 code 字段',
        severity: 'high'
      });
    } else if (typeof proc.code !== 'string') {
      issues.push({
        type: 'error',
        field: `${prefix}.code`,
        message: 'code 必须是字符串',
        severity: 'high'
      });
    }

    // 验证 name
    if (proc.name === undefined || proc.name === null) {
      issues.push({
        type: 'error',
        field: `${prefix}.name`,
        message: '缺少 name 字段',
        severity: 'high'
      });
    } else if (typeof proc.name !== 'string' || proc.name.trim() === '') {
      issues.push({
        type: 'error',
        field: `${prefix}.name`,
        message: 'name 必须是非空字符串',
        severity: 'high'
      });
    }

    // 验证 date
    if (proc.date === undefined || proc.date === null) {
      issues.push({
        type: 'error',
        field: `${prefix}.date`,
        message: '缺少 date 字段',
        severity: 'high'
      });
    } else if (typeof proc.date !== 'string') {
      issues.push({
        type: 'error',
        field: `${prefix}.date`,
        message: 'date 必须是字符串',
        severity: 'high'
      });
    } else if (!DATE_REGEX.test(proc.date)) {
      issues.push({
        type: 'warning',
        field: `${prefix}.date`,
        message: `date "${proc.date}" 格式不是 YYYY-MM-DD`,
        severity: 'medium',
        suggestedFix: '使用 YYYY-MM-DD 格式'
      });
    }

    // 验证 department
    if (proc.department === undefined || proc.department === null) {
      issues.push({
        type: 'error',
        field: `${prefix}.department`,
        message: '缺少 department 字段',
        severity: 'medium'
      });
    } else if (typeof proc.department !== 'string' || proc.department.trim() === '') {
      issues.push({
        type: 'error',
        field: `${prefix}.department`,
        message: 'department 必须是非空字符串',
        severity: 'medium'
      });
    }

    // surgeon 是可选字段
    if (proc.surgeon !== undefined && proc.surgeon !== null && typeof proc.surgeon !== 'string') {
      issues.push({
        type: 'warning',
        field: `${prefix}.surgeon`,
        message: 'surgeon 应该是字符串',
        severity: 'low'
      });
    }
  }

  return issues;
}

/**
 * 验证检查数组
 */
function validateExaminationsArray(examinations: any[]): DataIssue[] {
  const issues: DataIssue[] = [];

  if (examinations.length === 0) {
    issues.push({
      type: 'warning',
      field: 'examinations',
      message: 'examinations 数组为空',
      severity: 'low'
    });
    return issues;
  }

  for (let i = 0; i < examinations.length; i++) {
    const exam = examinations[i];
    const prefix = `examinations[${i}]`;

    if (!exam || typeof exam !== 'object') {
      issues.push({
        type: 'error',
        field: prefix,
        message: '检查项必须是对象',
        severity: 'high'
      });
      continue;
    }

    // 验证 type
    if (exam.type === undefined || exam.type === null) {
      issues.push({
        type: 'error',
        field: `${prefix}.type`,
        message: '缺少 type 字段',
        severity: 'high'
      });
    } else if (typeof exam.type !== 'string' || exam.type.trim() === '') {
      issues.push({
        type: 'error',
        field: `${prefix}.type`,
        message: 'type 必须是非空字符串',
        severity: 'high'
      });
    }

    // 验证 name
    if (exam.name === undefined || exam.name === null) {
      issues.push({
        type: 'error',
        field: `${prefix}.name`,
        message: '缺少 name 字段',
        severity: 'high'
      });
    } else if (typeof exam.name !== 'string' || exam.name.trim() === '') {
      issues.push({
        type: 'error',
        field: `${prefix}.name`,
        message: 'name 必须是非空字符串',
        severity: 'high'
      });
    }

    // 验证 date
    if (exam.date === undefined || exam.date === null) {
      issues.push({
        type: 'error',
        field: `${prefix}.date`,
        message: '缺少 date 字段',
        severity: 'high'
      });
    } else if (typeof exam.date !== 'string') {
      issues.push({
        type: 'error',
        field: `${prefix}.date`,
        message: 'date 必须是字符串',
        severity: 'high'
      });
    } else if (!DATE_REGEX.test(exam.date)) {
      issues.push({
        type: 'warning',
        field: `${prefix}.date`,
        message: `date "${exam.date}" 格式不是 YYYY-MM-DD`,
        severity: 'medium',
        suggestedFix: '使用 YYYY-MM-DD 格式'
      });
    }

    // 验证 result
    if (exam.result === undefined || exam.result === null) {
      issues.push({
        type: 'error',
        field: `${prefix}.result`,
        message: '缺少 result 字段',
        severity: 'high'
      });
    } else if (typeof exam.result !== 'string' || exam.result.trim() === '') {
      issues.push({
        type: 'error',
        field: `${prefix}.result`,
        message: 'result 必须是非空字符串',
        severity: 'high'
      });
    }

    // 验证 department
    if (exam.department === undefined || exam.department === null) {
      issues.push({
        type: 'error',
        field: `${prefix}.department`,
        message: '缺少 department 字段',
        severity: 'medium'
      });
    } else if (typeof exam.department !== 'string' || exam.department.trim() === '') {
      issues.push({
        type: 'error',
        field: `${prefix}.department`,
        message: 'department 必须是非空字符串',
        severity: 'medium'
      });
    }
  }

  return issues;
}
