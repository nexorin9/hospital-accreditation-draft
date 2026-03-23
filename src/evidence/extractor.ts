// 证据提取器

export interface EvidenceItem {
  id: string;
  type: 'diagnosis' | 'procedure' | 'examination' | 'statistic';
  source: string;
  content: string;
  timestamp: string;
  metadata: {
    [key: string]: any;
  };
}

export class EvidenceExtractor {
  /**
   * 从诊断数据中提取证据
   */
  extractFromDiagnoses(diagnoses: any[]): EvidenceItem[] {
    return diagnoses.map((diagnosis, index) => ({
      id: diagnosis.id || `diag-${index}`,
      type: 'diagnosis',
      source: 'EMR',
      content: this.formatDiagnosis(diagnosis),
      timestamp: diagnosis.admissionDate || new Date().toISOString(),
      metadata: {
        code: diagnosis.code,
        name: diagnosis.name,
        department: diagnosis.department
      }
    }));
  }

  /**
   * 从手术数据中提取证据
   */
  extractFromProcedures(procedures: any[]): EvidenceItem[] {
    return procedures.map((procedure, index) => ({
      id: procedure.id || `proc-${index}`,
      type: 'procedure',
      source: 'EMR',
      content: this.formatProcedure(procedure),
      timestamp: procedure.date || new Date().toISOString(),
      metadata: {
        code: procedure.code,
        name: procedure.name,
        department: procedure.department,
        surgeon: procedure.surgeon
      }
    }));
  }

  /**
   * 从检查数据中提取证据
   */
  extractFromExaminations(examinations: any[]): EvidenceItem[] {
    return examinations.map((examination, index) => ({
      id: examination.id || `exam-${index}`,
      type: 'examination',
      source: 'EMR',
      content: this.formatExamination(examination),
      timestamp: examination.date || new Date().toISOString(),
      metadata: {
        type: examination.type,
        name: examination.name,
        result: examination.result,
        department: examination.department
      }
    }));
  }

  /**
   * 从统计数据中提取证据
   */
  extractFromStatistics(stats: any): EvidenceItem[] {
    const items: EvidenceItem[] = [];

    if (stats.bedUsage) {
      items.push({
        id: 'bed-usage-stat',
        type: 'statistic',
        source: 'HIS',
        content: this.formatBedUsage(stats.bedUsage),
        timestamp: new Date().toISOString(),
        metadata: { statisticType: 'bedUsage', ...stats.bedUsage }
      });
    }

    if (stats.staffStats) {
      items.push({
        id: 'staff-stat',
        type: 'statistic',
        source: 'HIS',
        content: this.formatStaffStats(stats.staffStats),
        timestamp: new Date().toISOString(),
        metadata: { statisticType: 'staffStats', ...stats.staffStats }
      });
    }

    if (stats.revenue) {
      items.push({
        id: 'revenue-stat',
        type: 'statistic',
        source: 'HIS',
        content: this.formatRevenue(stats.revenue),
        timestamp: new Date().toISOString(),
        metadata: { statisticType: 'revenue', ...stats.revenue }
      });
    }

    return items;
  }

  /**
   * 格式化证据为可读文本
   */
  formatEvidence(evidence: EvidenceItem | EvidenceItem[]): string {
    const items = Array.isArray(evidence) ? evidence : [evidence];

    return items.map(item => this.formatEvidenceItem(item)).join('\n\n');
  }

  private formatDiagnosis(diagnosis: any): string {
    return `诊断编码：${diagnosis.code}；诊断名称：${diagnosis.name}；入院日期：${diagnosis.admissionDate}；科室：${diagnosis.department}`;
  }

  private formatProcedure(procedure: any): string {
    return `手术编码：${procedure.code}；手术名称：${procedure.name}；手术日期：${procedure.date}；主刀医生：${procedure.surgeon}；科室：${procedure.department}`;
  }

  private formatExamination(examination: any): string {
    return `检查类型：${examination.type}；检查名称：${examination.name}；检查日期：${examination.date}；检查结果：${examination.result}；科室：${examination.department}`;
  }

  private formatBedUsage(usage: any): string {
    return `床位总数：${usage.totalBeds}；使用床位：${usage.usedBeds}；床位使用率：${(usage.usageRate * 100).toFixed(2)}%`;
  }

  private formatStaffStats(stats: any): string {
    return `医师人数：${stats.physicians}；护士人数：${stats.nurses}`;
  }

  private formatRevenue(revenue: any): string {
    return `总收入：${revenue.totalRevenue}`;
  }

  private formatEvidenceItem(item: EvidenceItem): string {
    const metadataStr = Object.entries(item.metadata)
      .map(([k, v]) => `${k}: ${v}`)
      .join('；');

    return `[${item.type.toUpperCase()}] 来源：${item.source}\n时间：${item.timestamp}\n内容：${item.content}\n元数据：${metadataStr}`;
  }
}
