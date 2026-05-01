import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { firstValueFrom } from 'rxjs';
import { ApiService, LanguageService } from '../../../../core';
import { CaseItem, UIHelper, TranslatePipe, UtcToLocalDatePipe } from '../../../../shared';
import { MODAL_DATA, MODAL_REF, ModelService } from '../../../../ui-system';
import {
  LocationMapModalComponent,
  LocationMapModalData,
} from '../../../../shared/components/location-map-modal/location-map-modal.component';

@Component({
  selector: 'app-case-details-modal',
  standalone: true,
  imports: [CommonModule, TranslatePipe, UtcToLocalDatePipe],
  templateUrl: './case-details-modal.component.html',
})
export class CaseDetailsModalComponent implements OnInit {
  readonly caseItem: CaseItem = inject(MODAL_DATA);
  readonly modalRef = inject(MODAL_REF);
  private readonly api = inject(ApiService);
  private readonly modal = inject(ModelService);
  private readonly ls = inject(LanguageService);

  details: CaseItem | null = null;
  loading = true;
  readonly UIHelper = UIHelper;

  get cityName(): string {
    if (!this.details) return '—';
    return (this.ls.isRtl ? this.details.cityNameAr : this.details.cityNameEn) || this.details.cityNameEn || '—';
  }

  get zoneName(): string {
    if (!this.details) return '—';
    return (this.ls.isRtl ? this.details.zoneNameAr : this.details.zoneNameEn) || this.details.zoneNameEn || '—';
  }

  get subzoneName(): string {
    if (!this.details) return '—';
    return (this.ls.isRtl ? this.details.subZoneNameAr : this.details.subZoneNameEn) || this.details.subZoneNameEn || '—';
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

  openLocationMap(): void {
    if (!this.details) return;
    this.modal.open<LocationMapModalData>({
      component: LocationMapModalComponent,
      title: this.details.caseNumber ?? this.ls.instant('details.coordinates'),
      size: 'md',
      data: {
        latitude: this.details.latitude,
        longitude: this.details.longitude,
        label: this.details.caseNumber ?? undefined,
        markerType: 'case',
        caseType: this.details.caseType,
        caseStatus: this.details.status,
      },
    });
  }
}
