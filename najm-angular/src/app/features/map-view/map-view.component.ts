import { AfterViewInit, Component, ElementRef, Input, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CaseItem, Surveyor } from '../../models/domain.models';
import { GoogleMapsService } from '../../core/google-maps.service';

@Component({
  selector: 'app-map-view',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="card map-shell">
      <div class="map-toolbar">
        <div>
          <div class="title">Live Geo Map</div>
          <div class="muted">Cases, surveyors, routes and live operational signals</div>
        </div>
        <div class="badge success">Push updates enabled</div>
      </div>
      <div #mapHost class="map-host"></div>
    </section>
  `,
  styles: [`.map-shell{padding:16px}.map-toolbar{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}.title{font-size:18px;font-weight:800}.map-host{height:540px;border-radius:18px;overflow:hidden;border:1px solid var(--line);background:#eaf1ff}`]
})
export class MapViewComponent implements AfterViewInit {
  @ViewChild('mapHost', { static: true }) private readonly mapHost!: ElementRef<HTMLDivElement>;
  @Input() set surveyors(value: Surveyor[]) { this._surveyors = value; this.renderSurveyors(); }
  @Input() set cases(value: CaseItem[]) { this._cases = value; this.renderCases(); }

  private readonly mapsService = inject(GoogleMapsService);
  private map?: google.maps.Map;
  private surveyorMarkers = new Map<string, google.maps.Marker>();
  private caseMarkers = new Map<string, google.maps.Marker>();
  private _surveyors: Surveyor[] = [];
  private _cases: CaseItem[] = [];

  async ngAfterViewInit(): Promise<void> {
    await this.mapsService.load();
    this.map = new google.maps.Map(this.mapHost.nativeElement, {
      center: { lat: 24.7136, lng: 46.6753 },
      zoom: 11,
      mapId: 'najm-geolocator'
    });
    this.renderSurveyors();
    this.renderCases();
  }

  private renderSurveyors(): void {
    debugger;
    if (!this.map) return;
    for (const surveyor of this._surveyors) {
      const icon = surveyor.vehicleType === 'Motorcycle'
        ? 'http://maps.google.com/mapfiles/ms/icons/green-dot.png'
        : surveyor.status === 'OnBreak'
          ? 'http://maps.google.com/mapfiles/ms/icons/yellow-dot.png'
          : surveyor.status === 'Inactive'
            ? 'http://maps.google.com/mapfiles/ms/icons/blue-dot.png'
            : 'http://maps.google.com/mapfiles/ms/icons/red-dot.png';
      const marker = this.surveyorMarkers.get(surveyor.id) ?? new google.maps.Marker({ map: this.map, title: surveyor.name });
      marker.setPosition({ lat: surveyor.latitude, lng: surveyor.longitude });
      marker.setIcon(icon);
      marker.setLabel(`${surveyor.assignedCaseCount}`);
      this.surveyorMarkers.set(surveyor.id, marker);
    }
  }

  private renderCases(): void {
    if (!this.map) return;
    for (const caseItem of this._cases) {
      const color = caseItem.status === 'Rejected' ? 'purple' : caseItem.status === 'Closed' ? 'green' : caseItem.status === 'Arrived' ? 'yellow' : 'red';
      const icon = `http://maps.google.com/mapfiles/ms/icons/${color}-dot.png`;
      const marker = this.caseMarkers.get(caseItem.id) ?? new google.maps.Marker({ map: this.map, title: caseItem.caseNumber });
      marker.setPosition({ lat: caseItem.latitude, lng: caseItem.longitude });
      marker.setIcon(icon);
      this.caseMarkers.set(caseItem.id, marker);
    }
  }
}
