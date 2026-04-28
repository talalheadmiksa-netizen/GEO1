import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  ViewChild,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GoogleMapsService } from '../../../core/google-maps.service';
import { LocationOption } from '../../../models/domain.models';

export interface CoordinateValue {
  latitude: number;
  longitude: number;
}

type PickerTheme = 'emerald' | 'blue';

const DEFAULT_CENTER: CoordinateValue = { latitude: 24.7136, longitude: 46.6753 };
const DEFAULT_RADIUS_METERS = 3000;
const MIN_RADIUS_METERS = 1200;
const MAX_RADIUS_METERS = 6500;
const INPUT_BASE = 'h-10 w-full border rounded-xl bg-white text-sm text-gray-800 placeholder-gray-400 outline-none transition-all duration-200';
const INVALID_BORDER = 'border-red-300 focus:border-red-400 focus:ring-2 focus:ring-red-50';

@Component({
  selector: 'app-coordinate-picker',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="flex flex-col gap-3">
      <div class="grid grid-cols-2 gap-x-4 gap-y-4">
        <label class="flex flex-col gap-1.5">
          <span class="text-xs font-semibold text-gray-500 uppercase tracking-wide">{{ latitudeLabel }}</span>
          <div class="relative">
            <img src="assets/icons/location-pin-gray.svg"
                 class="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none rtl:left-auto rtl:right-3"
                 alt="" />
            <input
              [(ngModel)]="draftLatitude"
              (ngModelChange)="onManualCoordinateChange()"
              type="number"
              step="0.000001"
              [placeholder]="latitudePlaceholder"
              [disabled]="!hasSelectableArea"
              class="${INPUT_BASE} pl-8 pr-3.5 rtl:pl-3.5 rtl:pr-8 disabled:bg-gray-50 disabled:text-gray-400 disabled:cursor-not-allowed"
              [ngClass]="coordinateInputClass">
          </div>
        </label>

        <label class="flex flex-col gap-1.5">
          <span class="text-xs font-semibold text-gray-500 uppercase tracking-wide">{{ longitudeLabel }}</span>
          <div class="relative">
            <img src="assets/icons/location-pin-gray.svg"
                 class="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none rtl:left-auto rtl:right-3"
                 alt="" />
            <input
              [(ngModel)]="draftLongitude"
              (ngModelChange)="onManualCoordinateChange()"
              type="number"
              step="0.000001"
              [placeholder]="longitudePlaceholder"
              [disabled]="!hasSelectableArea"
              class="${INPUT_BASE} pl-8 pr-3.5 rtl:pl-3.5 rtl:pr-8 disabled:bg-gray-50 disabled:text-gray-400 disabled:cursor-not-allowed"
              [ngClass]="coordinateInputClass">
          </div>
        </label>
      </div>

      <div class="relative h-64 overflow-hidden rounded-xl border border-gray-200 bg-gray-100">
        <div #mapHost class="h-full w-full"></div>

        <div *ngIf="!hasSelectableArea"
             class="absolute inset-0 flex items-center justify-center bg-white/80 px-4 text-center text-sm font-semibold text-gray-500">
          {{ selectAreaText }}
        </div>
      </div>

      <div class="min-h-4">
        <span *ngIf="showRequiredError" class="text-xs text-red-500">{{ requiredText }}</span>
        <span *ngIf="showAreaError" class="text-xs text-red-500">{{ outsideAreaText }}</span>
      </div>
    </div>
  `,
})
export class CoordinatePickerComponent implements AfterViewInit, OnChanges, OnDestroy {
  private readonly mapsService = inject(GoogleMapsService);

  @ViewChild('mapHost', { static: true })
  private readonly mapHost!: ElementRef<HTMLDivElement>;

  @Input() latitude = 0;
  @Input() longitude = 0;
  @Input() area: LocationOption | null = null;
  @Input() nearbyAreas: LocationOption[] = [];
  @Input() submitted = false;
  @Input() theme: PickerTheme = 'emerald';
  @Input() latitudeLabel = 'Latitude';
  @Input() longitudeLabel = 'Longitude';
  @Input() latitudePlaceholder = '24.7136';
  @Input() longitudePlaceholder = '46.6753';
  @Input() requiredText = 'Must be greater than 0.';
  @Input() selectAreaText = 'Select a subzone before choosing coordinates.';
  @Input() outsideAreaText = 'Choose coordinates inside the selected subzone.';

  @Output() readonly coordinateChange = new EventEmitter<CoordinateValue>();
  @Output() readonly coordinateValidityChange = new EventEmitter<boolean>();

  draftLatitude = 0;
  draftLongitude = 0;

  private map?: google.maps.Map;
  private marker?: google.maps.Marker;
  private areaCircle?: google.maps.Circle;
  private mapClickListener?: google.maps.MapsEventListener;
  private outsideAttempted = false;
  private manualTouched = false;

  get hasSelectableArea(): boolean {
    return isValidCoordinate(this.area?.latitude, this.area?.longitude);
  }

  get coordinateInputClass(): string {
    return this.shouldShowInvalidState ? INVALID_BORDER : this.validBorder;
  }

  get showRequiredError(): boolean {
    return this.submitted && !this.hasPositiveCoordinates;
  }

  get showAreaError(): boolean {
    return (
      !this.showRequiredError &&
      (this.submitted || this.outsideAttempted || this.manualTouched) &&
      this.hasPositiveCoordinates &&
      !this.currentCoordinatesInArea
    );
  }

  private get hasPositiveCoordinates(): boolean {
    return isValidCoordinate(this.draftLatitude, this.draftLongitude);
  }

  private get currentCoordinatesInArea(): boolean {
    return isCoordinateInsideArea(
      this.draftLatitude,
      this.draftLongitude,
      this.area,
      this.nearbyAreas,
    );
  }

  private get shouldShowInvalidState(): boolean {
    return (
      (this.submitted && !this.hasPositiveCoordinates) ||
      ((this.submitted || this.manualTouched) &&
        this.hasPositiveCoordinates &&
        !this.currentCoordinatesInArea)
    );
  }

  private get validBorder(): string {
    if (this.theme === 'blue') {
      return 'border-gray-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-50';
    }

    return 'border-gray-200 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-50';
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['latitude']) {
      this.draftLatitude = toNumber(this.latitude);
    }

    if (changes['longitude']) {
      this.draftLongitude = toNumber(this.longitude);
    }

    const areaChanged = !!changes['area'] || !!changes['nearbyAreas'];
    this.syncMap(areaChanged);
    this.emitValidity();
  }

  async ngAfterViewInit(): Promise<void> {
    await this.mapsService.load();

    this.map = new google.maps.Map(this.mapHost.nativeElement, {
      center: toLatLngLiteral(this.area) ?? toLatLngLiteralFromValue(this.value) ?? {
        lat: DEFAULT_CENTER.latitude,
        lng: DEFAULT_CENTER.longitude,
      },
      zoom: this.hasSelectableArea ? 14 : 11,
      clickableIcons: false,
      fullscreenControl: false,
      mapTypeControl: false,
      streetViewControl: false,
      zoomControl: true,
      mapId: 'najm-geolocator-coordinate-picker',
    });

    this.mapClickListener = this.map.addListener('click', (event: google.maps.MapMouseEvent) => {
      if (event.latLng) {
        this.selectFromMap(event.latLng);
      }
    });

    this.syncMap(true);
    this.emitValidity();
  }

  ngOnDestroy(): void {
    this.mapClickListener?.remove();
    this.marker?.setMap(null);
    this.areaCircle?.setMap(null);
  }

  onManualCoordinateChange(): void {
    this.manualTouched = true;
    this.draftLatitude = toNumber(this.draftLatitude);
    this.draftLongitude = toNumber(this.draftLongitude);
    this.updateMarker();
    this.coordinateChange.emit(this.value);
    this.emitValidity();
  }

  private selectFromMap(position: google.maps.LatLng): void {
    if (!this.hasSelectableArea) {
      return;
    }

    const next = {
      latitude: roundCoordinate(position.lat()),
      longitude: roundCoordinate(position.lng()),
    };

    if (!isCoordinateInsideArea(next.latitude, next.longitude, this.area, this.nearbyAreas)) {
      this.outsideAttempted = true;
      this.updateMarker();
      this.emitValidity();
      return;
    }

    this.outsideAttempted = false;
    this.manualTouched = true;
    this.draftLatitude = next.latitude;
    this.draftLongitude = next.longitude;
    this.updateMarker();
    this.coordinateChange.emit(next);
    this.emitValidity();
  }

  private syncMap(fitArea: boolean): void {
    if (!this.map) {
      return;
    }

    this.syncAreaCircle(fitArea);
    this.updateMarker();
  }

  private syncAreaCircle(fitArea: boolean): void {
    if (!this.map) {
      return;
    }

    const center = toLatLngLiteral(this.area);
    if (!center) {
      this.areaCircle?.setMap(null);
      this.areaCircle = undefined;
      this.map.setOptions({ restriction: undefined });
      return;
    }

    const radius = getCoordinateAreaRadiusMeters(this.area, this.nearbyAreas);
    const circleOptions: google.maps.CircleOptions = {
      map: this.map,
      center,
      radius,
      clickable: false,
      fillColor: this.theme === 'blue' ? '#3b82f6' : '#10b981',
      fillOpacity: 0.1,
      strokeColor: this.theme === 'blue' ? '#2563eb' : '#059669',
      strokeOpacity: 0.65,
      strokeWeight: 2,
    };

    if (!this.areaCircle) {
      this.areaCircle = new google.maps.Circle(circleOptions);
    } else {
      this.areaCircle.setOptions(circleOptions);
    }

    const bounds = boundsFromCircle(center, radius);
    this.map.setOptions({
      restriction: {
        latLngBounds: bounds,
        strictBounds: false,
      },
    });

    if (fitArea) {
      this.map.fitBounds(bounds, 24);
    }
  }

  private updateMarker(): void {
    if (!this.map || !this.hasPositiveCoordinates) {
      this.marker?.setMap(null);
      return;
    }

    const position = {
      lat: this.draftLatitude,
      lng: this.draftLongitude,
    };

    if (!this.marker) {
      this.marker = new google.maps.Marker({
        map: this.map,
        position,
        draggable: true,
      });

      this.marker.addListener('dragend', () => {
        const markerPosition = this.marker?.getPosition();
        if (markerPosition) {
          this.selectFromMap(markerPosition);
        }
      });
    } else {
      this.marker.setMap(this.map);
      this.marker.setPosition(position);
    }

    if (this.currentCoordinatesInArea) {
      this.outsideAttempted = false;
    }
  }

  private emitValidity(): void {
    this.coordinateValidityChange.emit(this.hasPositiveCoordinates && this.currentCoordinatesInArea);
  }

  private get value(): CoordinateValue {
    return {
      latitude: this.draftLatitude,
      longitude: this.draftLongitude,
    };
  }
}

export function isCoordinateInsideArea(
  latitude: number,
  longitude: number,
  area: LocationOption | null | undefined,
  nearbyAreas: LocationOption[] = [],
): boolean {
  if (!isValidCoordinate(latitude, longitude) || !isValidCoordinate(area?.latitude, area?.longitude)) {
    return false;
  }

  const distance = distanceMeters(
    area!.latitude,
    area!.longitude,
    latitude,
    longitude,
  );

  return distance <= getCoordinateAreaRadiusMeters(area, nearbyAreas);
}

export function getCoordinateAreaRadiusMeters(
  area: LocationOption | null | undefined,
  nearbyAreas: LocationOption[] = [],
): number {
  if (!isValidCoordinate(area?.latitude, area?.longitude)) {
    return DEFAULT_RADIUS_METERS;
  }

  const nearestNeighborDistance = nearbyAreas
    .filter((item) => item.id !== area!.id && isValidCoordinate(item.latitude, item.longitude))
    .map((item) => distanceMeters(area!.latitude, area!.longitude, item.latitude, item.longitude))
    .filter((distance) => distance > 50)
    .sort((a, b) => a - b)[0];

  const radius = nearestNeighborDistance
    ? nearestNeighborDistance * 0.75
    : DEFAULT_RADIUS_METERS;

  return clamp(radius, MIN_RADIUS_METERS, MAX_RADIUS_METERS);
}

function boundsFromCircle(center: google.maps.LatLngLiteral, radiusMeters: number): google.maps.LatLngBounds {
  const latDelta = radiusMeters / 111320;
  const lngDelta = radiusMeters / (111320 * Math.max(0.2, Math.cos(toRadians(center.lat))));

  return new google.maps.LatLngBounds(
    { lat: center.lat - latDelta, lng: center.lng - lngDelta },
    { lat: center.lat + latDelta, lng: center.lng + lngDelta },
  );
}

function toLatLngLiteral(area: LocationOption | null | undefined): google.maps.LatLngLiteral | null {
  if (!isValidCoordinate(area?.latitude, area?.longitude)) {
    return null;
  }

  return {
    lat: area!.latitude,
    lng: area!.longitude,
  };
}

function toLatLngLiteralFromValue(value: CoordinateValue): google.maps.LatLngLiteral | null {
  if (!isValidCoordinate(value.latitude, value.longitude)) {
    return null;
  }

  return {
    lat: value.latitude,
    lng: value.longitude,
  };
}

function isValidCoordinate(latitude: number | null | undefined, longitude: number | null | undefined): boolean {
  return toNumber(latitude) > 0 && toNumber(longitude) > 0;
}

function distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const earthRadiusMeters = 6371000;
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) ** 2;

  return earthRadiusMeters * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function toRadians(value: number): number {
  return (value * Math.PI) / 180;
}

function roundCoordinate(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}

function toNumber(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
