// 电子病历（EMR）数据适配器实现

import { BaseAdapter, EMRAdapter, Diagnosis, Procedure, Examination, EMRData } from './index';

export class EMRDataAdapter extends BaseAdapter implements EMRAdapter {
  constructor(private emrData: EMRData) {
    super();
  }

  async connect(): Promise<void> {
    // 模拟连接 EMR 系统
    this.connected = true;
  }

  async disconnect(): Promise<void> {
    this.connected = false;
  }

  protected async executeQuery<T>(query: string): Promise<T> {
    // 模拟执行查询
    // 实际实现中这里会连接真实 EMR 系统 API
    return {} as T;
  }

  async fetchDiagnoses(): Promise<Diagnosis[]> {
    if (!this.connected) {
      throw new Error('Not connected');
    }
    return this.emrData.diagnoses || [];
  }

  async fetchProcedures(): Promise<Procedure[]> {
    if (!this.connected) {
      throw new Error('Not connected');
    }
    return this.emrData.procedures || [];
  }

  async fetchExaminations(): Promise<Examination[]> {
    if (!this.connected) {
      throw new Error('Not connected');
    }
    return this.emrData.examinations || [];
  }

  async fetchEMRData(): Promise<EMRData> {
    if (!this.connected) {
      throw new Error('Not connected');
    }
    return this.emrData;
  }
}
