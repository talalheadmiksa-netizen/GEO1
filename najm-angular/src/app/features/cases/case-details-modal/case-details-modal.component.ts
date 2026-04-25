import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MODAL_DATA, MODAL_REF } from '../../../ui-system/model/modal.tokens';
import { CaseItem } from '../../../models/domain.models';
import { ApiService } from '../../../core/api.service';
import { UIHelper } from '../../../shared/ui-helpers/uiHelpers';
import { getCaseStatusClass } from '../../../shared/constants/case-status.map';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-case-details-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="space-y-5">

      <!-- Loading -->
      <div *ngIf="loading" class="py-16 flex flex-col items-center gap-3">
        <div class="w-9 h-9 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
        <span class="text-xs text-slate-400 font-semibold">Loading case details…</span>
      </div>

      <ng-container *ngIf="!loading && details">

        <!-- Header -->
        <div class="rounded-xl overflow-hidden shadow-sm" [ngStyle]="{ background: headerGradient }">
          <div class="px-5 py-4 text-white">

            <div class="flex items-start justify-between gap-3">

              <!-- Case icon + number -->
              <div class="flex items-center gap-3">
                <div class="flex-shrink-0 w-12 h-12 rounded-full bg-white/20
                            border-2 border-white/30 flex items-center justify-center">
                  <img src="assets/icons/case-file.svg" class="w-6 h-6" alt="case" />
                </div>
                <div>
                  <p class="text-xs font-semibold opacity-75 uppercase tracking-wider">Case Number</p>
                  <h3 class="text-xl font-extrabold leading-tight">{{ details.caseNumber }}</h3>
                </div>
              </div>

              <!-- Badges -->
              <div class="flex flex-col items-end gap-1.5">
                <span class="inline-flex items-center px-2.5 py-0.5 rounded-full
                             text-xs font-bold bg-white/20 border border-white/30">
                  {{ statusLabel }}
                </span>
                <span class="inline-flex items-center px-2.5 py-0.5 rounded-full
                             text-xs font-semibold bg-white/15 border border-white/25">
                  {{ typeLabel }}
                </span>
              </div>

            </div>
          </div>
        </div>

        <!-- Info Cards -->
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">

          <div class="bg-slate-50 rounded-xl p-3 border border-slate-100">
            <div class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Surveyor</div>
            <div class="text-sm font-bold text-slate-800">
              {{ details.assignedSurveyorName || details.assignedSurveyorId || '—' }}
            </div>
            <div *ngIf="details.etaMinutes != null" class="text-xs text-slate-500 mt-0.5">
              ETA {{ details.etaMinutes }} min
            </div>
          </div>

          <div class="bg-slate-50 rounded-xl p-3 border border-slate-100">
            <div class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Status</div>
            <span class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold border"
                  [ngClass]="getCaseStatusClass(details.status)">
              {{ statusLabel }}
            </span>
          </div>

          <div class="bg-slate-50 rounded-xl p-3 border border-slate-100">
            <div class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Type</div>
            <div class="text-sm font-bold text-slate-800">{{ typeLabel }}</div>
          </div>

          <div class="bg-slate-50 rounded-xl p-3 border border-slate-100">
            <div class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Coordinates</div>
            <div class="text-xs font-mono font-semibold text-slate-700">
              {{ details.latitude | number:'1.4-4' }}
            </div>
            <div class="text-xs font-mono font-semibold text-slate-700 mt-0.5">
              {{ details.longitude | number:'1.4-4' }}
            </div>
          </div>

        </div>

        <!-- Location Cards -->
        <div class="grid grid-cols-3 gap-3">

          <div class="bg-slate-50 rounded-xl p-3 border border-slate-100">
            <div class="flex items-center gap-1.5 mb-1.5">
              <img src="assets/icons/location-pin.svg" class="w-3 h-3 flex-shrink-0" alt="city" />
              <div class="text-[10px] font-bold text-slate-400 uppercase tracking-wider">City</div>
            </div>
            <div class="text-sm font-bold text-slate-800">
              {{ details.cityNameEn || '—' }}
            </div>
          </div>

          <div class="bg-slate-50 rounded-xl p-3 border border-slate-100">
            <div class="flex items-center gap-1.5 mb-1.5">
              <img src="assets/icons/map-zone.svg" class="w-3 h-3 flex-shrink-0" alt="zone" />
              <div class="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Zone</div>
            </div>
            <div class="text-sm font-bold text-slate-800">
              {{ details.zoneNameEn || '—' }}
            </div>
          </div>

          <div class="bg-slate-50 rounded-xl p-3 border border-slate-100">
            <div class="flex items-center gap-1.5 mb-1.5">
              <img src="assets/icons/subzone.svg" class="w-3 h-3 flex-shrink-0" alt="subzone" />
              <div class="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Sub-zone</div>
            </div>
            <div class="text-sm font-bold text-slate-800">
              {{ details.subZoneNameEn || '—' }}
            </div>
          </div>

        </div>

        <!-- Divider -->
        <div class="border-t border-slate-100"></div>

        <!-- Timeline -->
        <div>
          <div class="flex items-center gap-2 mb-4">
            <img src="assets/icons/clock.svg" class="w-4 h-4" alt="timeline" />
            <h4 class="text-sm font-bold text-slate-700">Case Timeline</h4>
          </div>

          <div class="relative pl-5">
            <!-- Vertical line -->
            <div class="absolute left-1.5 top-2 bottom-2 w-px bg-slate-200"></div>

            <!-- Registered -->
            <div class="relative mb-4">
              <div class="absolute -left-3.5 top-1 w-3 h-3 rounded-full border-2 bg-white"
                   [ngClass]="details.registrationTimeUtc ? 'border-blue-500' : 'border-slate-300'"></div>
              <div class="pl-3">
                <p class="text-xs font-bold text-slate-600">Registered</p>
                <p *ngIf="details.registrationTimeUtc" class="text-xs text-slate-500 mt-0.5">
                  {{ details.registrationTimeUtc | date:'EEE, dd MMM yyyy HH:mm:ss' }}
                </p>
                <p *ngIf="!details.registrationTimeUtc" class="text-xs text-slate-400 mt-0.5">—</p>
              </div>
            </div>

            <!-- Assigned -->
            <div class="relative mb-4">
              <div class="absolute -left-3.5 top-1 w-3 h-3 rounded-full border-2 bg-white"
                   [ngClass]="details.assignmentTimeUtc ? 'border-amber-500' : 'border-slate-300'"></div>
              <div class="pl-3">
                <p class="text-xs font-bold"
                   [ngClass]="details.assignmentTimeUtc ? 'text-slate-600' : 'text-slate-400'">
                  Assigned
                </p>
                <p *ngIf="details.assignmentTimeUtc" class="text-xs text-slate-500 mt-0.5">
                  {{ details.assignmentTimeUtc | date:'EEE, dd MMM yyyy HH:mm:ss' }}
                </p>
                <p *ngIf="!details.assignmentTimeUtc" class="text-xs text-slate-400 mt-0.5">Not yet assigned</p>
              </div>
            </div>

            <!-- Arrived -->
            <div class="relative mb-4">
              <div class="absolute -left-3.5 top-1 w-3 h-3 rounded-full border-2 bg-white"
                   [ngClass]="details.arrivalTimeUtc ? 'border-purple-500' : 'border-slate-300'"></div>
              <div class="pl-3">
                <p class="text-xs font-bold"
                   [ngClass]="details.arrivalTimeUtc ? 'text-slate-600' : 'text-slate-400'">
                  Arrived
                </p>
                <p *ngIf="details.arrivalTimeUtc" class="text-xs text-slate-500 mt-0.5">
                  {{ details.arrivalTimeUtc | date:'EEE, dd MMM yyyy HH:mm:ss' }}
                </p>
                <p *ngIf="!details.arrivalTimeUtc" class="text-xs text-slate-400 mt-0.5">Not yet arrived</p>
              </div>
            </div>

            <!-- Closed -->
            <div class="relative">
              <div class="absolute -left-3.5 top-1 w-3 h-3 rounded-full border-2 bg-white"
                   [ngClass]="details.closedTimeUtc ? 'border-gray-500' : 'border-slate-300'"></div>
              <div class="pl-3">
                <p class="text-xs font-bold"
                   [ngClass]="details.closedTimeUtc ? 'text-slate-600' : 'text-slate-400'">
                  Closed
                </p>
                <p *ngIf="details.closedTimeUtc" class="text-xs text-slate-500 mt-0.5">
                  {{ details.closedTimeUtc | date:'EEE, dd MMM yyyy HH:mm:ss' }}
                </p>
                <p *ngIf="!details.closedTimeUtc" class="text-xs text-slate-400 mt-0.5">Not yet closed</p>
              </div>
            </div>

          </div>
        </div>

      </ng-container>

    </div>
  `,
})
export class CaseDetailsModalComponent implements OnInit {
  readonly caseItem: CaseItem = inject(MODAL_DATA);
  readonly modalRef = inject(MODAL_REF);
  private readonly api = inject(ApiService);

  details: CaseItem | null = null;
  loading = true;
  getCaseStatusClass = getCaseStatusClass;

  get statusLabel(): string {
    return UIHelper.getCaseStatusText(this.details?.status ?? 0);
  }

  get typeLabel(): string {
    return UIHelper.getCaseTypeText(this.details?.caseType ?? 0);
  }

  get headerGradient(): string {
    const map: Record<number, string> = {
      1: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
      2: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
      3: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
      4: 'linear-gradient(135deg, #64748b 0%, #475569 100%)',
      5: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
      6: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
    };
    return map[this.details?.status ?? 0] ?? 'linear-gradient(135deg, #64748b 0%, #475569 100%)';
  }

  async ngOnInit(): Promise<void> {
    try {
      this.details = await firstValueFrom(this.api.getCaseById(this.caseItem.id));
    } catch {
      this.details = this.caseItem;
    } finally {
      this.loading = false;
    }
  }
}
