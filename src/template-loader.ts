// 条款模板加载器

import * as fs from 'fs';
import * as path from 'path';

export interface ScoringPoint {
  id: string;
  description: string;
  evidenceRequired: string[];
}

export interface Clause {
  id: string;
  title: string;
  description: string;
  scoringPoints: ScoringPoint[];
  requiredData: string[];
  chapterId: string;
  sectionId?: string;
}

export interface Chapter {
  id: string;
  title: string;
  description: string;
  sections: Section[];
}

export interface Section {
  id: string;
  title: string;
  clauses: Clause[];
}

export interface AccreditationTemplate {
  version: string;
  title: string;
  chapters: Chapter[];
}

export class TemplateLoader {
  private template: AccreditationTemplate | null = null;
  private templatePath: string;

  constructor(templatePath: string = 'templates/accreditation-2023.json') {
    this.templatePath = templatePath;
  }

  loadTemplate(): AccreditationTemplate {
    if (this.template) {
      return this.template;
    }

    const absolutePath = path.resolve(this.templatePath);
    if (!fs.existsSync(absolutePath)) {
      throw new Error(`Template file not found: ${absolutePath}`);
    }

    const content = fs.readFileSync(absolutePath, 'utf-8');
    this.template = JSON.parse(content) as AccreditationTemplate;
    return this.template;
  }

  getTemplate(): AccreditationTemplate | null {
    return this.template;
  }

  getClauseById(clauseId: string): Clause | null {
    const template = this.loadTemplate();
    for (const chapter of template.chapters) {
      for (const section of chapter.sections) {
        for (const clause of section.clauses) {
          if (clause.id === clauseId) {
            return clause;
          }
        }
      }
    }
    return null;
  }

  getAllClauses(): Clause[] {
    const template = this.loadTemplate();
    const clauses: Clause[] = [];
    for (const chapter of template.chapters) {
      for (const section of chapter.sections) {
        clauses.push(...section.clauses);
      }
    }
    return clauses;
  }

  getScoringPoints(clauseId: string): ScoringPoint[] {
    const clause = this.getClauseById(clauseId);
    return clause ? clause.scoringPoints : [];
  }

  getChapters(): Chapter[] {
    const template = this.loadTemplate();
    return template.chapters;
  }
}
