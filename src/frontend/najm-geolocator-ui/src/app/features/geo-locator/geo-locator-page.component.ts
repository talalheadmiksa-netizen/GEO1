import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { GoogleMapsModule } from '@angular/google-maps';
import { BusinessApiService } from '../../core/api/business-api.service';
import { FilterStorageService } from '../../core/storage/filter-storage.service';
import { RealtimeService } from '../../core/realtime/realtime.service';
import { UiStateService } from '../../core/state/ui-state.service';

@Component({
  selector: 'najm-geo-locator-page',
  standalone: true,
  imports: [CommonModule, FormsModule, GoogleMapsModule],
  templateUrl: './geo-locator-page.component.html'
})
export class GeoLocatorPageComponent implements OnInit {
  private readonly api = inject(BusinessApiService);
  private readonly storage = inject(FilterStorageService);
  private readonly realtime = inject(RealtimeService);
  readonly state = inject(UiStateService);

  readonly filter = signal(this.storage.load());
  readonly activeTab = signal<'cases' | 'surveyors' | 'legend'>('cases');
  readonly mapCenter = computed(() => ({ lat: this.state.cases()[0]?.latitude ?? 24.7136, lng: this.state.cases()[0]?.longitude ?? 46.6753 }));

  async ngOnInit(): Promise<void> {
    await this.realtime.connect();
    this.load();
  }

  load(): void {
    this.storage.save(this.filter());
    this.api.getDashboardMetrics().subscribe(metrics => this.state.updateMetrics(metrics));
    this.api.getMapState(this.filter()).subscribe(data => this.state.setMapState(data));
  }

  resetFilters(): void {
    this.filter.set({ cityId: 3, zoneId: null, subzoneId: null, caseType: 'Normal' });
    this.load();
  }

  selectCase(item: any): void { this.state.selectedCase.set(item); }
  selectSurveyor(item: any): void { this.state.selectedSurveyor.set(item); }

  surveyorIcon(s: any): string {
    const status = String(s.status).toLowerCase();
    if (status.includes('break') || s.status === 3) return 'http://maps.google.com/mapfiles/ms/icons/yellow-dot.png';
    if (status.includes('inactive') || s.status === 2) return 'http://maps.google.com/mapfiles/ms/icons/grey-dot.png';
    return s.vehicleType?.toLowerCase() === 'motorcycle'
      ? 'http://maps.google.com/mapfiles/ms/icons/orange-dot.png'
      : 'http://maps.google.com/mapfiles/ms/icons/green-dot.png';
  }

  caseIcon(c: any): string {
    const status = Number(c.status);
    if (status === 3) return 'http://maps.google.com/mapfiles/ms/icons/green-dot.png';
    if (status === 4) return 'http://maps.google.com/mapfiles/ms/icons/blue-dot.png';
    if (status === 5 || status === 6) return 'http://maps.google.com/mapfiles/ms/icons/red-dot.png';
    return 'http://maps.google.com/mapfiles/ms/icons/red-dot.png';
  }
}
