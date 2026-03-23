// 数据适配器类型定义

export interface Adapter {
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  fetch<T>(query: string): Promise<T>;
}

// 基础适配器实现
export abstract class BaseAdapter implements Adapter {
  protected connected = false;

  async connect(): Promise<void> {
    this.connected = true;
  }

  async disconnect(): Promise<void> {
    this.connected = false;
  }

  async fetch<T>(_query: string): Promise<T> {
    if (!this.connected) {
      throw new Error('Not connected');
    }
    return {} as T;
  }

  protected abstract executeQuery<T>(query: string): Promise<T>;
}

// EMR 适配器接口
export interface EMRAdapter extends Adapter {
  fetchDiagnoses(): Promise<Diagnosis[]>;
  fetchProcedures(): Promise<Procedure[]>;
  fetchExaminations(): Promise<Examination[]>;
  fetchEMRData(): Promise<EMRData>;
}

// HIS 适配器接口
export interface HISAdapter extends Adapter {
  fetchBedUsage(): Promise<BedUsageStats>;
  fetchStaffStats(): Promise<StaffStats>;
  fetchRevenue(): Promise<RevenueStats>;
  fetchOutpatientStats(): Promise<OutpatientStats>;
  fetchHISData(): Promise<HISData>;
}

export interface EMRData {
  diagnoses: Diagnosis[];
  procedures: Procedure[];
  examinations: Examination[];
}

export interface HISData {
  bedUsage: BedUsageStats;
  staffStats: StaffStats;
  revenue: RevenueStats;
  outpatientStats: OutpatientStats;
}

export interface Diagnosis {
  id: string;
  code: string; // ICD-10
  name: string;
  admissionDate: string;
  dischargeDate: string;
  department: string;
}

export interface Procedure {
  id: string;
  code: string;
  name: string;
  date: string;
  department: string;
  surgeon: string;
}

export interface Examination {
  id: string;
  type: string;
  name: string;
  date: string;
  result: string;
  department: string;
}

export interface BedUsageStats {
  totalBeds: number;
  usedBeds: number;
  usageRate: number;
  departmentBreakdown: Record<string, { used: number; total: number }>;
}

export interface StaffStats {
  physicians: number;
  nurses: number;
  departmentBreakdown: Record<string, { physicians: number; nurses: number }>;
}

export interface RevenueStats {
  totalRevenue: number;
  departmentBreakdown: Record<string, number>;
}

export interface OutpatientStats {
  totalOutpatients: number;
  totalInpatients: number;
  monthlyBreakdown: Record<string, number>;
}
