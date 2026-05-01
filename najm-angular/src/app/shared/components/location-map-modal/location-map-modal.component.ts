import {
  AfterViewInit,
  Component,
  ElementRef,
  inject,
  OnDestroy,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { GoogleMapsService } from '../../../core/services/google-maps.service';
import { MODAL_DATA, MODAL_REF } from '../../../ui-system';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { getCaseIconPath } from '../../constants/case-status.map';
import { SURVEYOR_ICON_PATH, SurveyorIconKey } from '../../constants/surveyor-status.map';
import { SurveyorStatusEnum } from '../../models/domain.models';

export interface LocationMapModalData {
  latitude: number;
  longitude: number;
  label?: string;
  /** Pass 'case' or 'surveyor' to render the matching map icon instead of the default pin */
  markerType?: 'case' | 'surveyor';
  // Case marker fields
  caseType?: number;
  caseStatus?: number;
  // Surveyor marker fields
  vehicleType?: number;
  surveyorStatus?: number;
}

@Component({
  selector: 'app-location-map-modal',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  templateUrl: './location-map-modal.component.html',
})
export class LocationMapModalComponent implements AfterViewInit, OnDestroy {
  readonly data: LocationMapModalData = inject(MODAL_DATA);
  readonly modalRef = inject(MODAL_REF);
  private readonly mapsService = inject(GoogleMapsService);

  @ViewChild('mapHost', { static: true }) mapHost!: ElementRef<HTMLDivElement>;

  private map?: google.maps.Map;
  private marker?: google.maps.Marker;

  async ngAfterViewInit(): Promise<void> {
    await this.mapsService.load();

    const position = { lat: this.data.latitude, lng: this.data.longitude };

    this.map = new google.maps.Map(this.mapHost.nativeElement, {
      center: position,
      zoom: 15,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: false,
      zoomControlOptions: {
        position: google.maps.ControlPosition.RIGHT_CENTER,
      },
    });

    const icon = this.buildMarkerIcon();

    this.marker = new google.maps.Marker({
      position,
      map: this.map,
      title: this.data.label ?? '',
      animation: google.maps.Animation.DROP,
      ...(icon ? { icon } : {}),
    });
  }

  /** Builds the appropriate google.maps.Icon based on markerType, or returns null for default pin. */
  private buildMarkerIcon(): google.maps.Icon | null {
    if (this.data.markerType === 'case') {
      const url = getCaseIconPath(this.data.caseType ?? 1, this.data.caseStatus ?? 1);
      return { url, scaledSize: new google.maps.Size(40, 40) };
    }

    if (this.data.markerType === 'surveyor') {
      const vehicle = (this.data.vehicleType ?? 1) === 1 ? 'car' : 'motor';
      const statusKey = this.getSurveyorStatusKey(this.data.surveyorStatus ?? SurveyorStatusEnum.Active);
      const iconKey = `${vehicle}_${statusKey}` as SurveyorIconKey;
      const url = SURVEYOR_ICON_PATH[iconKey];
      return { url, scaledSize: new google.maps.Size(40, 40) };
    }

    return null;
  }

  private getSurveyorStatusKey(status: number): 'active' | 'inactive' | 'break' {
    switch (status) {
      case SurveyorStatusEnum.Active:  return 'active';
      case SurveyorStatusEnum.OnBreak: return 'break';
      default:                         return 'inactive';
    }
  }

  ngOnDestroy(): void {
    this.marker?.setMap(null);
    this.map = undefined;
    this.marker = undefined;
  }

  openInGoogleMaps(): void {
    const url = `https://www.google.com/maps?q=${this.data.latitude},${this.data.longitude}`;
    window.open(url, '_blank', 'noopener');
  }
}
