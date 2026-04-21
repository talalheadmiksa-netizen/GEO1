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
    <div class="card-header">
      <div class="metric-label">Total Surveyors</div>
      <div class="icon-box blue-bg">
        <img src="assets/dashboard/FiUsers.svg">
       </div>
    </div>
    <div class="metric-value">{{ metrics.totalSurveyors }}</div>
    <div class="metric-foot">
      <span>0 Offline</span> - 
      <span class="text-green">{{ metrics.activeSurveyors }} Active</span> - 
      <span class="text-orange">{{ metrics.onBreakSurveyors }} On Break</span> - 
      <span class="text-purple">4 Assigned</span>
    </div>
  </article>

  <article class="card metric-card">
    <div class="card-header">
      <div class="metric-label">Total Cases</div>
      <div class="icon-box orange-bg">
        <img src="assets/dashboard/CgNotes.svg">
      </div>
    </div>
    <div class="metric-value">{{ metrics.totalCases }}</div>
    <div class="metric-foot muted">Live operations view</div>
  </article>

  <article class="card metric-card">
    <div class="card-header">
      <div class="metric-label">Avg Response Time</div>
      <div class="icon-box green-bg">
       <img src="assets/dashboard/BiTime.svg">
      </div>
    </div>
    <div class="metric-value">{{ formatSeconds(metrics.averageResponseTimeSeconds) }}</div>
        <div class="metric-foot muted">Updated {{ metrics.lastUpdatedUtc | date:'shortTime' }}</div>
   
  </article>
</section>
  `,
  styles: [`.cards {
  display: flex;
  gap: 16px;
  background-color: #f5f5f5;
  padding: 20px;
}

.metric-card {
  background: white;
  border-radius: 8px;
  padding: 20px;
  flex: 1;
  box-shadow: 0 2px 4px rgba(0,0,0,0.05);
  
  /* 1. Set the card to a flex container */
  display: flex;
  flex-direction: column;
  
  /* 2. Give the card a minimum height so you can see the effect */
  min-height: 160px; 
}

.metric-foot {
  font-size: 12px;
  color: #666;
  padding-top: 10px;
  
  /* 3. This pushes the footer to the bottom of the flex container */
  margin-top: auto; 
  
  /* Optional: adds the light grey divider line seen in many dashboards */
  border-top: 1px solid #f0f0f0; 
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 8px;
}

.metric-label {
  font-size: 16px;
  color: #000;
  font-weight: 500;
}

.metric-value {
  font-size: 32px;
  font-weight: bold;
  margin-bottom: 12px;
}

.metric-value .unit {
  font-size: 18px;
  color: #777;
  font-weight: 400;
}


/* Icon Styles */
.icon-box {
  width: 40px;
  height: 40px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
}

.blue-bg { background-color: #4e69e8; }
.orange-bg { background-color: #e87033; }
.green-bg { background-color: #2b8a1d; }

/* Status Colors */
.text-green { color: #2b8a1d; font-weight: 500; }
.text-orange { color: #e87033; font-weight: 500; }
.text-purple { color: #7b61ff; font-weight: 500; }
.muted { color: #999; }`]
})
export class DashboardCardsComponent {
  @Input({ required: true }) metrics!: DashboardMetrics;

  formatSeconds(seconds: number): string {
    const minutes = Math.round(seconds / 60);
    return `${minutes} min`;
  }
}
