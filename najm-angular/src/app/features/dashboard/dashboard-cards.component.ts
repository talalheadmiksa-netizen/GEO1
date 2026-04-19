import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DashboardMetrics } from '../../models/domain.models';

@Component({
  selector: 'app-dashboard-cards',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="cards">
      <article class="card metric-card">
        <div class="metric-label">Total Surveyors</div>
        <div class="metric-value">{{ metrics.totalSurveyors }}</div>
        <div class="metric-foot muted">Active {{ metrics.activeSurveyors }} · On break {{ metrics.onBreakSurveyors }}</div>
      </article>
      <article class="card metric-card">
        <div class="metric-label">Total Cases</div>
        <div class="metric-value">{{ metrics.totalCases }}</div>
        <div class="metric-foot muted">Live operations view</div>
      </article>
      <article class="card metric-card accent">
        <div class="metric-label">Average Response Time</div>
        <div class="metric-value">{{ formatSeconds(metrics.averageResponseTimeSeconds) }}</div>
        <div class="metric-foot muted">Updated {{ metrics.lastUpdatedUtc | date:'shortTime' }}</div>
      </article>
    </section>
  `,
  styles: [`.cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}.metric-card{padding:18px 20px}.metric-card.accent{background:linear-gradient(135deg,#0b5fff,#4c8dff);color:#fff}.metric-label{font-size:13px;font-weight:700;color:inherit;opacity:.85}.metric-value{font-size:34px;font-weight:800;margin:10px 0}.metric-foot{font-size:12px}.metric-card.accent .muted{color:#eaf1ff}@media(max-width:1024px){.cards{grid-template-columns:1fr}}`]
})
export class DashboardCardsComponent {
  @Input({ required: true }) metrics!: DashboardMetrics;

  formatSeconds(seconds: number): string {
    const minutes = Math.round(seconds / 60);
    return `${minutes} min`;
  }
}
