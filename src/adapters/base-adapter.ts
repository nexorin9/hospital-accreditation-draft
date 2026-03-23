// 数据适配器基类接口定义

import {
  Adapter,
  EMRData,
  HISData,
  Diagnosis,
  Procedure,
  Examination,
  BedUsageStats,
  StaffStats,
  RevenueStats,
  OutpatientStats
} from './index';

export abstract class BaseAdapter implements Adapter {
  protected connected: boolean = false;

  abstract connect(): Promise<void>;
  abstract disconnect(): Promise<void>;

  async fetch<T>(query: string): Promise<T> {
    if (!this.connected) {
      throw new Error('Not connected. Call connect() first.');
    }
    return this.executeQuery<T>(query);
  }

  protected abstract executeQuery<T>(query: string): Promise<T>;

  isConnected(): boolean {
    return this.connected;
  }
}

export interface EMRAdapter extends Adapter {
  fetchDiagnoses(): Promise<Diagnosis[]>;
  fetchProcedures(): Promise<Procedure[]>;
  fetchExaminations(): Promise<Examination[]>;
  fetchEMRData(): Promise<EMRData>;
}

export interface HISAdapter extends Adapter {
  fetchBedUsage(): Promise<BedUsageStats>;
  fetchStaffStats(): Promise<StaffStats>;
  fetchRevenue(): Promise<RevenueStats>;
  fetchOutpatientStats(): Promise<OutpatientStats>;
  fetchHISData(): Promise<HISData>;
}
