import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DashboardMetrics } from '../../models/domain.models';

@Component({
  selector: 'app-dashboard-cards',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="grid grid-cols-3 gap-4">

      <!-- Total Surveyors -->
      <article class="dash-card-1 bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex flex-col">
        <div class="flex items-start justify-between mb-4">
          <p class="text-base font-semibold text-gray-500">Total Surveyors</p>
          <div class="w-10 h-10 rounded-xl bg-[#4365D4] flex items-center justify-center shrink-0">
            <img src="assets/dashboard/FiUsers.svg" class="w-5 h-5">
          </div>
        </div>
        <p class="text-3xl font-bold text-gray-900 mb-auto">{{ metrics.totalSurveyors }}</p>
        <div class="flex flex-wrap items-center gap-x-3 gap-y-1 pt-3 mt-3 border-t border-gray-50 text-xs">
          <span class="text-gray-400">0 Offline</span>
          <span class="text-emerald-600 font-semibold">{{ metrics.activeSurveyors }} Active</span>
          <span class="text-orange-500 font-semibold">{{ metrics.onBreakSurveyors }} On Break</span>
          <span class="text-purple-500 font-semibold">4 Assigned</span>
        </div>
      </article>

      <!-- Total Cases -->
      <article class="dash-card-2 bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex flex-col">
        <div class="flex items-start justify-between mb-4">
          <p class="text-base font-semibold text-gray-500">Total Cases</p>
          <div class="w-10 h-10 rounded-xl bg-[#E36028] flex items-center justify-center shrink-0">
            <img src="assets/dashboard/CgNotes.svg" class="w-5 h-5">
          </div>
        </div>
        <p class="text-3xl font-bold text-gray-900 mb-auto">{{ metrics.totalCases }}</p>
        <p class="text-xs text-gray-400 pt-3 mt-3 border-t border-gray-50">Live operations view</p>
      </article>

      <!-- Avg Response Time -->
      <article class="dash-card-3 bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex flex-col">
        <div class="flex items-start justify-between mb-4">
          <p class="text-base font-semibold text-gray-500">Avg Response Time</p>
          <div class="w-10 h-10 rounded-xl bg-[#287E1D] flex items-center justify-center shrink-0">
            <img src="assets/dashboard/BiTime.svg" class="w-5 h-5">
          </div>
        </div>
        <p class="text-3xl font-bold text-gray-900 mb-auto">{{ formatSeconds(metrics.averageResponseTimeSeconds) }}</p>
        <p class="text-xs text-gray-400 pt-3 mt-3 border-t border-gray-50">
          Updated {{ metrics.lastUpdatedUtc | date:'shortTime' }}
        </p>
      </article>

    </section>
  `,
  styles: []
})
export class DashboardCardsComponent {
  @Input({ required: true }) metrics!: DashboardMetrics;

  formatSeconds(seconds: number): string {
    const minutes = Math.round(seconds / 60);
    return `${minutes} min`;
  }
}
