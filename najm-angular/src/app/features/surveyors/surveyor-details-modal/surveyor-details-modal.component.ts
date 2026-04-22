import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MODAL_DATA, MODAL_REF } from '../../../ui-system/model/modal.tokens';
import { Surveyor } from '../../../models/domain.models';
import { ApiService } from '../../../core/api.service';
import { UIHelper } from '../../../shared/ui-helpers/uiHelpers';
import { getCaseStatusClass } from '../../../shared/constants/case-status.map';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-surveyor-details-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="space-y-5">

      <!-- Profile Header -->
      <div class="rounded-xl overflow-hidden shadow-sm"
           [ngStyle]="{ background: headerGradient }">
        <div class="flex items-center gap-4 px-5 py-4 text-white">

          <!-- Initials Avatar -->
          <div class="flex-shrink-0 w-14 h-14 rounded-full bg-white/20
                      border-2 border-white/30 flex items-center justify-center
                      text-xl font-extrabold tracking-tight select-none">
            {{ initials }}
          </div>

          <!-- Name + meta -->
          <div class="flex-1 min-w-0">
            <h3 class="text-xl font-extrabold leading-tight truncate">
              {{ surveyor.name ?? 'Unknown Surveyor' }}
            </h3>
            <div class="mt-1 flex flex-wrap items-center gap-2 text-sm">
              <span class="inline-flex items-center gap-1.5 bg-white/15
                           rounded-full px-2.5 py-0.5 font-semibold">
                <span class="text-base leading-none">{{ vehicleEmoji }}</span>
                {{ vehicleLabel }}
              </span>
              <span class="inline-flex items-center gap-1 bg-white/15
                           rounded-full px-2.5 py-0.5 font-semibold">
                <span class="w-1.5 h-1.5 rounded-full bg-white/80 inline-block"></span>
                {{ statusLabel }}
              </span>
            </div>
            <div *ngIf="surveyor.cityNameEn || surveyor.zoneNameEn"
                 class="mt-1.5 text-xs opacity-75 flex items-center gap-1">
              <svg class="w-3 h-3 flex-shrink-0" fill="none" viewBox="0 0 24 24"
                   stroke="currentColor" stroke-width="2.5">
                <path stroke-linecap="round" stroke-linejoin="round"
                      d="M17.657 16.657L13.414 20.9a2 2 0 01-2.828 0l-4.243-4.243a8 8 0 1111.314 0z"/>
                <path stroke-linecap="round" stroke-linejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/>
              </svg>
              <span>{{ surveyor.cityNameEn }}</span>
              <span *ngIf="surveyor.cityNameEn && surveyor.zoneNameEn" class="opacity-60">•</span>
              <span>{{ surveyor.zoneNameEn }}</span>
            </div>
          </div>

          <!-- Cases count bubble -->
          <div class="flex-shrink-0 flex flex-col items-center justify-center
                      w-14 h-14 rounded-full bg-white/15 border-2 border-white/25">
            <span class="text-2xl font-extrabold leading-none">
              {{ surveyor.assignedCaseCount ?? 0 }}
            </span>
            <span class="text-[9px] font-bold uppercase tracking-wider opacity-75 mt-0.5">
              cases
            </span>
          </div>

        </div>
      </div>

      <!-- Info Cards Grid -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">

        <div class="bg-slate-50 rounded-xl p-3 border border-slate-100">
          <div class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
            City
          </div>
          <div class="text-sm font-bold text-slate-800 truncate">
            {{ surveyor.cityNameEn || '—' }}
          </div>
          <div *ngIf="surveyor.cityNameAr"
               class="text-xs text-slate-500 mt-0.5 truncate" dir="rtl">
            {{ surveyor.cityNameAr }}
          </div>
        </div>

        <div class="bg-slate-50 rounded-xl p-3 border border-slate-100">
          <div class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
            Zone
          </div>
          <div class="text-sm font-bold text-slate-800 truncate">
            {{ surveyor.zoneNameEn || '—' }}
          </div>
          <div *ngIf="surveyor.zoneNameAr"
               class="text-xs text-slate-500 mt-0.5 truncate" dir="rtl">
            {{ surveyor.zoneNameAr }}
          </div>
        </div>

        <div class="bg-slate-50 rounded-xl p-3 border border-slate-100">
          <div class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
            Sub-zone
          </div>
          <div class="text-sm font-bold text-slate-800 truncate">
            {{ surveyor.subZoneNameEn || '—' }}
          </div>
          <div *ngIf="surveyor.subZoneNameAr"
               class="text-xs text-slate-500 mt-0.5 truncate" dir="rtl">
            {{ surveyor.subZoneNameAr }}
          </div>
        </div>

        <div class="bg-slate-50 rounded-xl p-3 border border-slate-100">
          <div class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
            Coordinates
          </div>
          <div class="text-xs font-mono font-semibold text-slate-700">
            {{ surveyor.latitude | number:'1.4-4' }}
          </div>
          <div class="text-xs font-mono font-semibold text-slate-700 mt-0.5">
            {{ surveyor.longitude | number:'1.4-4' }}
          </div>
        </div>

      </div>

      <!-- Divider -->
      <div class="border-t border-slate-100"></div>

      <!-- Cases Section -->
      <div>

        <!-- Section header -->
        <div class="flex items-center gap-2.5 mb-3">
          <svg class="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24"
               stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round"
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2
                     M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/>
          </svg>
          <h4 class="text-sm font-bold text-slate-700">Assigned Cases</h4>
          <span *ngIf="!loading"
                class="text-xs font-bold bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full
                       border border-blue-100">
            {{ cases.length }}
          </span>
        </div>

        <!-- Loading state -->
        <div *ngIf="loading" class="py-12 flex flex-col items-center gap-3">
          <div class="w-8 h-8 border-2 border-blue-500 border-t-transparent
                      rounded-full animate-spin"></div>
          <span class="text-xs text-slate-400 font-semibold">Loading cases…</span>
        </div>

        <!-- Empty state -->
        <div *ngIf="!loading && cases.length === 0"
             class="py-10 flex flex-col items-center gap-2 text-center
                    bg-slate-50 rounded-xl border border-dashed border-slate-200">
          <div class="text-4xl mb-1">📭</div>
          <div class="text-sm font-bold text-slate-500">No active cases</div>
          <div class="text-xs text-slate-400">This surveyor has no cases assigned right now.</div>
        </div>

        <!-- Cases list -->
        <div *ngIf="!loading && cases.length > 0"
             class="space-y-2 max-h-72 overflow-y-auto pr-1
                    scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent">

          <div *ngFor="let c of cases; trackBy: trackByCaseNumber"
               class="group bg-white rounded-xl border border-slate-100 shadow-sm p-3.5
                      flex items-start gap-3
                      hover:border-blue-200 hover:shadow-md transition-all duration-150">

            <!-- Status dot -->
            <div class="flex-shrink-0 mt-1.5 w-2.5 h-2.5 rounded-full ring-2 ring-offset-1"
                 [ngClass]="getDotClass(c.status)"></div>

            <!-- Main content -->
            <div class="flex-1 min-w-0">

              <!-- Top row: case number + status badge + type badge -->
              <div class="flex items-center gap-2 flex-wrap">
                <span class="text-sm font-extrabold text-slate-900 tracking-tight">
                  {{ c.caseNumber }}
                </span>
                <span class="inline-flex items-center px-2 py-0.5 rounded-full
                             text-[10px] font-bold border"
                      [ngClass]="getCaseStatusClass(c.status)">
                  {{ caseStatusLabel[c.status]  }}
                </span>
                <span class="text-[10px] font-semibold text-slate-500
                             bg-slate-100 px-1.5 py-0.5 rounded-md border border-slate-200">
                  {{ c.caseType }}
                </span>
              </div>

              <!-- Bottom row: city / zone + created time -->
              <div class="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5
                          text-[11px] text-slate-500">

                <span *ngIf="c.city" class="flex items-center gap-1">
                  <svg class="w-3 h-3 flex-shrink-0" fill="none" viewBox="0 0 24 24"
                       stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round"
                          d="M17.657 16.657L13.414 20.9a2 2 0 01-2.828 0l-4.243-4.243a8 8 0 1111.314 0z"/>
                    <path stroke-linecap="round" stroke-linejoin="round"
                          d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/>
                  </svg>
                  <span>{{ c.city }}<ng-container *ngIf="c.zone">, {{ c.zone }}</ng-container></span>
                </span>

                <span *ngIf="c.createdAt" class="flex items-center gap-1">
                  <svg class="w-3 h-3 flex-shrink-0" fill="none" viewBox="0 0 24 24"
                       stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round"
                          d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
                  </svg>
                  {{ c.createdAt | date:'EEE, dd MMM yyyy HH:mm:ss'}}
                </span>

              </div>
            </div>

            <!-- ETA Badge -->
            <div *ngIf="c.etaMinutes != null"
                 class="flex-shrink-0 flex flex-col items-center justify-center
                        w-12 h-11 rounded-lg bg-slate-50 border border-slate-200
                        group-hover:bg-blue-50 group-hover:border-blue-200 transition-colors">
              <span class="text-sm font-extrabold text-slate-800 group-hover:text-blue-700
                           transition-colors leading-none">
                {{ c.etaMinutes }}
              </span>
              <span class="text-[9px] font-bold text-slate-500 group-hover:text-blue-500
                           uppercase tracking-wider mt-0.5 transition-colors">
                min
              </span>
            </div>

          </div>
        </div>

      </div>
    </div>
  `,
})
export class SurveyorDetailsModalComponent implements OnInit {
  readonly surveyor: Surveyor = inject(MODAL_DATA);
  readonly modalRef = inject(MODAL_REF);
  private readonly apiService = inject(ApiService);

  cases: any[] = [];
  loading = true;
  getCaseStatusClass = getCaseStatusClass;

  readonly caseStatusLabel: Record<number, string> = {
    1: 'Registered',
    2: 'Assigned',
    3: 'Arrived',
    4: 'Closed',
    5: 'Rejected',
    6: 'Duplicate',
  };

  get headerGradient(): string {
    const m: Record<number, string> = {
      1: 'linear-gradient(135deg, #16a34a 0%, #15803d 100%)',
      2: 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)',
      3: 'linear-gradient(135deg, #d97706 0%, #b45309 100%)',
    };
    return m[this.surveyor.status] ?? 'linear-gradient(135deg, #64748b 0%, #475569 100%)';
  }

  get statusLabel(): string {
    return UIHelper.getSurveryStatusText(this.surveyor.status);
  }

  get vehicleLabel(): string {
    return this.surveyor.vehicleType === 1 ? 'Car' : 'Motorcycle';
  }

  get vehicleEmoji(): string {
    return this.surveyor.vehicleType === 1 ? '🚗' : '🏍';
  }

  get initials(): string {
    return (this.surveyor.name ?? '?')
      .split(' ')
      .slice(0, 2)
      .map(w => w[0] ?? '')
      .join('')
      .toUpperCase();
  }

  async ngOnInit(): Promise<void> {
    try {
      const res: any[] = await firstValueFrom(
        this.apiService.GetCasesBySurveyorId(this.surveyor.surveyorId)
      ) as any[];
      this.cases = res.map((item: any) => ({
        caseNumber: item.caseMap?.caseNumber ?? item.caseNumber,
        status: item.caseMap?.status ?? item.status,
        caseType: UIHelper.getCaseTypeText(item.caseMap?.caseType ?? item.caseType),
        city: item.caseMap?.cityNameEn ?? item.cityNameEn,
        zone: item.caseMap?.zoneNameEn ?? item.zoneNameEn,
        etaMinutes: item.etaMinutes,
        createdAt: item.caseMap?.registrationTimeUtc ?? item.registrationTimeUtc,
      }));
    } catch {
      this.cases = [];
    } finally {
      this.loading = false;
    }
  }

  getDotClass(status: number): string {
    const m: Record<number, string> = {
      1: 'bg-blue-500 ring-blue-200',
      2: 'bg-amber-500 ring-amber-200',
      3: 'bg-emerald-500 ring-emerald-200',
      4: 'bg-slate-400 ring-slate-200',
      5: 'bg-red-500 ring-red-200',
      6: 'bg-purple-500 ring-purple-200',
    };
    return m[status] ?? 'bg-slate-400 ring-slate-200';
  }

  trackByCaseNumber(_: number, item: any): string {
    return item.caseNumber;
  }
}
