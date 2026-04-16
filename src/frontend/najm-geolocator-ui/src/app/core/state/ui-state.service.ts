import { Injectable, signal } from '@angular/core';
import { DashboardMetricsDto, CaseMapDto, SurveyorMapDto } from '../api/api.models';

@Injectable({ providedIn: 'root' })
export class UiStateService {
  readonly metrics = signal<DashboardMetricsDto>({
    totalSurveyors: 0,
    totalCases: 0,
    averageResponseTimeSeconds: 0,
    activeSurveyors: 0,
    lastUpdatedUtc: new Date().toISOString()
  });

  readonly surveyors = signal<SurveyorMapDto[]>([]);
  readonly cases = signal<CaseMapDto[]>([]);
  readonly selectedCase = signal<CaseMapDto | null>(null);
  readonly selectedSurveyor = signal<SurveyorMapDto | null>(null);

  updateMetrics(metrics: DashboardMetricsDto) { this.metrics.set(metrics); }
  setMapState(data: {surveyors: SurveyorMapDto[]; cases: CaseMapDto[]; }) {
    this.surveyors.set(data.surveyors);
    this.cases.set(data.cases);
  }

  patchSurveyor(update: Partial<SurveyorMapDto> & { surveyorId: string }) {
    this.surveyors.update(items => items.map(x => x.surveyorId === update.surveyorId ? { ...x, ...update } : x));
  }

  patchCase(update: Partial<CaseMapDto> & { caseId: string }) {
    const exists = this.cases().some(x => x.caseId === update.caseId);
    if (!exists) {
      this.cases.update(items => [...items, update as CaseMapDto]);
      return;
    }
    this.cases.update(items => items.map(x => x.caseId === update.caseId ? { ...x, ...update } : x));
  }
}
