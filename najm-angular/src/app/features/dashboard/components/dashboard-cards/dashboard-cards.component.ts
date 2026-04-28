import { Component, Input, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NgxSkeletonLoaderModule } from 'ngx-skeleton-loader';
import { LanguageService } from '../../../../core/language.service';
import { DashboardMetrics } from '../../../../models/domain.models';
import { TranslatePipe } from '../../../../shared/pipes/translate.pipe';


@Component({
  selector: 'app-dashboard-cards',
  standalone: true,
  imports: [CommonModule, NgxSkeletonLoaderModule, TranslatePipe],
  template: `
    <section class="grid grid-cols-3 gap-4">

      <!-- Skeleton state -->
      <ng-container *ngIf="loading">
        <article *ngFor="let i of [0, 1, 2]"
          class="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex flex-col">
          <div class="flex items-start justify-between mb-4">
            <ngx-skeleton-loader count="1" appearance="line"
              [theme]="{ height: '16px', width: '140px', borderRadius: '6px', marginBottom: '0' }">
            </ngx-skeleton-loader>
            <ngx-skeleton-loader count="1" appearance="circle"
              [theme]="{ height: '40px', width: '40px', marginBottom: '0' }">
            </ngx-skeleton-loader>
          </div>
          <ngx-skeleton-loader count="1" appearance="line"
            [theme]="{ height: '36px', width: '90px', borderRadius: '6px', marginBottom: '12px' }">
          </ngx-skeleton-loader>
          <div class="pt-3 mt-auto border-t border-gray-50">
            <ngx-skeleton-loader count="1" appearance="line"
              [theme]="{ height: '12px', borderRadius: '4px', marginBottom: '0' }">
            </ngx-skeleton-loader>
          </div>
        </article>
      </ng-container>

      <!-- Loaded state -->
      <ng-container *ngIf="!loading">

        <!-- Total Surveyors -->
        <article class="dash-card-1 bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex flex-col">
          <div class="flex items-start justify-between mb-4">
            <p class="text-base font-semibold text-gray-500">{{ 'dashboard.totalSurveyors' | translate }}</p>
            <div class="w-10 h-10 rounded-xl bg-[#4365D4] flex items-center justify-center shrink-0">
              <img src="assets/dashboard/FiUsers.svg" class="w-5 h-5">
            </div>
          </div>
          <p class="text-3xl font-bold text-gray-900 mb-auto">{{ metrics.totalSurveyors }}</p>
          <div class="flex flex-wrap items-center gap-x-3 gap-y-1 pt-3 mt-3 border-t border-gray-50 text-xs">
            <span class="text-gray-400">{{ metrics.offlineSurveyors }} {{ 'dashboard.offline' | translate }}</span>
            <span class="text-emerald-600 font-semibold">{{ metrics.activeSurveyors }} {{ 'dashboard.active' | translate }}</span>
            <span class="text-orange-500 font-semibold">{{ metrics.onBreakSurveyors }} {{ 'dashboard.onBreak' | translate }}</span>
            <span class="text-purple-500 font-semibold">{{ metrics.assignedSurveyors }} {{ 'dashboard.assigned' | translate }}</span>
          </div>
        </article>

        <!-- Total Cases -->
        <article class="dash-card-2 bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex flex-col">
          <div class="flex items-start justify-between mb-4">
            <p class="text-base font-semibold text-gray-500">{{ 'dashboard.totalCases' | translate }}</p>
            <div class="w-10 h-10 rounded-xl bg-[#E36028] flex items-center justify-center shrink-0">
              <img src="assets/dashboard/CgNotes.svg" class="w-5 h-5">
            </div>
          </div>
          <p class="text-3xl font-bold text-gray-900 mb-auto">{{ metrics.totalCases }}</p>
          <p class="text-xs text-gray-400 pt-3 mt-3 border-t border-gray-50">{{ 'dashboard.liveOpsView' | translate }}</p>
        </article>

        <!-- Avg Response Time -->
        <article class="dash-card-3 bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex flex-col">
          <div class="flex items-start justify-between mb-4">
            <p class="text-base font-semibold text-gray-500">{{ 'dashboard.avgResponseTime' | translate }}</p>
            <div class="w-10 h-10 rounded-xl bg-[#287E1D] flex items-center justify-center shrink-0">
              <img src="assets/dashboard/BiTime.svg" class="w-5 h-5">
            </div>
          </div>
          <p class="text-3xl font-bold text-gray-900 mb-auto">{{ formatSeconds(metrics.averageResponseTimeSeconds) }}</p>
          <p class="text-xs text-gray-400 pt-3 mt-3 border-t border-gray-50">
            {{ 'dashboard.updated' | translate }} {{ metrics.lastUpdatedUtc | date:'shortTime' }}
          </p>
        </article>

      </ng-container>

    </section>
  `,
  styles: []
})
export class DashboardCardsComponent {
  @Input({ required: true }) metrics!: DashboardMetrics;
  @Input() loading = false;

  readonly ls = inject(LanguageService);

  formatSeconds(seconds: number): string {
    const minutes = Math.round(seconds / 60);
    return `${minutes} ${this.ls.instant('details.min')}`;
  }
}
