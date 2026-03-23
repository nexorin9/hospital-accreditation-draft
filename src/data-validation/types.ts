// 数据验证和清理模块类型定义

export interface ValidationResult {
  valid: boolean;
  errors: DataIssue[];
  warnings: DataIssue[];
  cleanedData?: any;
}

export interface DataIssue {
  type: 'error' | 'warning';
  field: string;
  message: string;
  severity: 'low' | 'medium' | 'high';
  suggestedFix?: string;
}

export interface ValidationConfig {
  strictMode: boolean;
  autoClean: boolean;
  requiredFields: string[];
}

export interface EMRData {
  diagnoses?: Diagnosis[];
  procedures?: Procedure[];
  examinations?: Examination[];
}

export interface Diagnosis {
  id?: string;
  code: string;
  name: string;
  admissionDate: string;
  dischargeDate: string;
  department: string;
}

export interface Procedure {
  id?: string;
  code: string;
  name: string;
  date: string;
  department: string;
  surgeon?: string;
}

export interface Examination {
  id?: string;
  type: string;
  name: string;
  date: string;
  result: string;
  department: string;
}

export interface HISData {
  bedUsage?: BedUsage;
  staffStats?: StaffStats;
  revenue?: Revenue;
  outpatientStats?: OutpatientStats;
}

export interface BedUsage {
  totalBeds: number;
  usedBeds: number;
  usageRate: number;
  departmentBreakdown?: Record<string, { used: number; total: number }>;
}

export interface StaffStats {
  physicians: number;
  nurses: number;
  departmentBreakdown?: Record<string, { physicians: number; nurses: number }>;
}

export interface Revenue {
  totalRevenue: number;
  departmentBreakdown?: Record<string, number>;
}

export interface OutpatientStats {
  totalOutpatients: number;
  totalInpatients: number;
  monthlyBreakdown?: Record<string, number>;
}
