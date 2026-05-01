import { Injectable, NgZone, inject } from '@angular/core';
import { Surveyor } from '../../../shared/models/domain.models';
import { SurveyorMarkerRef } from '../helpers/interfaces';
import { createRotatingMarkerClass } from '../helpers/extensions';
import { MapIconService } from './map-icon.service';
import { LanguageService } from '../../../core/services/language.service';
import { MapAnimationService } from './map-animation.service';
import { averageLatLng, bearingFromLatLng, interpolateAngle } from './map-geometry';

type SurveyorMarkerClickHandler = (surveyor: Surveyor, position: google.maps.LatLng) => void;
type SurveyorMarkerRightClickHandler = (surveyor: Surveyor, position: google.maps.LatLng, mouseEvent: google.maps.MapMouseEvent) => void;

type ActiveSurveyorUpdateHandler = (surveyor: Surveyor, position: google.maps.LatLng) => void;

type ActivePositionUpdateHandler = (surveyorId: string, position: google.maps.LatLng) => void;

type MarkerRemovedHandler = (surveyorId: string) => void;
type RouteBearingProvider = (surveyorId: string, position: google.maps.LatLng) => number | null;

interface SurveyorMarkerServiceOptions {
  onMarkerClick: SurveyorMarkerClickHandler;
  onMarkerRightClick: SurveyorMarkerRightClickHandler;
  onActiveSurveyorUpdate: ActiveSurveyorUpdateHandler;
  onActivePositionUpdate: ActivePositionUpdateHandler;
  onTrackedPositionUpdate: ActivePositionUpdateHandler;
  onMarkerRemoved: MarkerRemovedHandler;
  getRouteBearing: RouteBearingProvider;
}

interface SurveyorMarkerState {
  marker: SurveyorMarkerRef;
  lat: number;
  lng: number;
  iconUrl: string;
  labelKey: string;
}

interface SurveyorMoveState {
  marker: SurveyorMarkerRef;
  start: google.maps.LatLng;
  target: google.maps.LatLng;
  startTime: number;
  lastFrameTime: number;
  durationMs: number;
  currentRotation: number;
  targetRotation: number;
}

@Injectable()
export class MapSurveyorMarkerService {
  private readonly icons = inject(MapIconService);
  private readonly ls = inject(LanguageService);
  private readonly zone = inject(NgZone);
  private readonly mapAnimation = inject(MapAnimationService);
  private map?: google.maps.Map;
  private options?: SurveyorMarkerServiceOptions;
  private RotatingMarkerClass?: ReturnType<typeof createRotatingMarkerClass>;
  private projection?: google.maps.OverlayView;
  private idleListener?: google.maps.MapsEventListener;
  private renderTimer: number | null = null;
  private activeSurveyorId: string | null = null;
  private trackedSurveyorId: string | null = null;

  private readonly surveyors = new Map<string, Surveyor>();
  private readonly surveyorRefs = new Map<string, Surveyor>();
  private readonly markerStates = new Map<string, SurveyorMarkerState>();
  private readonly clusterMarkers = new Map<string, google.maps.Marker>();
  private readonly clusterMembers = new Map<string, string[]>();
  private readonly moveStates = new Map<string, SurveyorMoveState>();
  private readonly markerRotations = new Map<string, number>();

  private moveRaf: number | null = null;
  private readonly renderDelayMs = 90;
  private readonly clusterRadiusPx = 56;   // half the min separation; icon is 52 px so centres stay ≥ 56 px apart
  private readonly clusterMaxZoom = 17;
  private readonly boundsPaddingRatio = 0.35;
  private readonly surveyorMinMoveMeters = 0.25;
  private readonly surveyorTeleportDistanceMeters = 2500;
  private readonly surveyorMoveMinDurationMs = 1400;
  private readonly surveyorMoveMaxDurationMs = 3200;
  private readonly surveyorMoveMsPerMeter = 75;
  private readonly surveyorRotationSmoothing = 10;
  private readonly surveyorRotationMinMoveMeters = 1.5;

  init(map: google.maps.Map, options: SurveyorMarkerServiceOptions): void {
    this.map = map;
    this.options = options;
    this.RotatingMarkerClass = createRotatingMarkerClass();
    this.projection = this.createProjectionOverlay();
    this.projection.setMap(map);
    this.idleListener = map.addListener('idle', () => this.scheduleRender(true));
  }

  render(surveyors: Surveyor[], activeSurveyorId: string | null): void {
    const activeChanged = this.activeSurveyorId !== activeSurveyorId;
    this.activeSurveyorId = activeSurveyorId;

    const incomingIds = new Set<string>();

    for (const surveyor of surveyors) {
      incomingIds.add(surveyor.id);

      if (this.surveyorRefs.get(surveyor.id) !== surveyor) {
        this.surveyorRefs.set(surveyor.id, surveyor);
        this.surveyors.set(surveyor.id, surveyor);
      }
    }

    for (const id of Array.from(this.surveyors.keys())) {
      if (!incomingIds.has(id)) {
        this.removeSurveyor(id);
      }
    }

    const activeSurveyor = activeSurveyorId ? this.surveyors.get(activeSurveyorId) : undefined;

    if (activeSurveyor) {
      this.emitActiveSurveyorUpdate(activeSurveyor, this.toLatLng(activeSurveyor));
    }

    this.scheduleRender(activeChanged);
  }

  setActiveSurveyorId(id: string | null): void {
    if (this.activeSurveyorId === id) {
      return;
    }

    this.activeSurveyorId = id;
    this.scheduleRender(true);
  }

  setTrackedSurveyorId(id: string | null): void {
    if (this.trackedSurveyorId === id) {
      return;
    }

    this.trackedSurveyorId = id;
    this.scheduleRender(true);

    if (!id) {
      return;
    }

    const position = this.getPosition(id);
    if (position) {
      this.emitTrackedPositionUpdate(id, position);
    }
  }

  getPosition(id: string): google.maps.LatLng | undefined {
    const state = this.markerStates.get(id);
    if (state?.marker.getMap()) {
      return state.marker.getPosition();
    }

    const surveyor = this.surveyors.get(id);
    return surveyor ? this.toLatLng(surveyor) : undefined;
  }

  setMarkerRotation(id: string, bearing: number): void {
    const state = this.markerStates.get(id);
    this.markerRotations.set(id, bearing);
    state?.marker.setRotation(bearing);
  }

  refreshLanguage(): void {
    this.icons.clearDynamicIconCache();

    for (const [key, marker] of this.clusterMarkers.entries()) {
      const count = this.clusterMembers.get(key)?.length ?? 0;
      marker.setIcon(this.icons.buildSurveyorClusterIcon(count));
      marker.setTitle(this.getClusterTitle(count));
    }
  }

  destroy(): void {
    if (this.renderTimer !== null) {
      window.clearTimeout(this.renderTimer);
      this.renderTimer = null;
    }

    this.stopMoveLoop();
    this.moveStates.clear();
    this.idleListener?.remove();
    this.idleListener = undefined;
    this.projection?.setMap(null);
    this.projection = undefined;
    this.clearClusterMarkers();

    this.markerStates.forEach((state) => state.marker.setMap(null));
    this.markerStates.clear();
    this.surveyors.clear();
    this.surveyorRefs.clear();
    this.markerRotations.clear();
    this.trackedSurveyorId = null;
    this.map = undefined;
    this.options = undefined;
  }

  private scheduleRender(immediate = false): void {
    if (!this.map) {
      return;
    }

    if (immediate) {
      if (this.renderTimer !== null) {
        window.clearTimeout(this.renderTimer);
        this.renderTimer = null;
      }
      this.reconcileRenderedMarkers();
      return;
    }

    if (this.renderTimer !== null) {
      return;
    }

    this.zone.runOutsideAngular(() => {
      this.renderTimer = window.setTimeout(() => {
        this.renderTimer = null;
        this.reconcileRenderedMarkers();
      }, this.renderDelayMs);
    });
  }

  private reconcileRenderedMarkers(): void {
    if (!this.map) {
      return;
    }

    const renderIds = new Set<string>();
    const zoom = this.map.getZoom() ?? 13;
    const bounds = this.getPaddedBounds();
    const projection = this.projection?.getProjection();

    if (this.activeSurveyorId && this.surveyors.has(this.activeSurveyorId)) {
      renderIds.add(this.activeSurveyorId);
    }

    if (this.trackedSurveyorId && this.surveyors.has(this.trackedSurveyorId)) {
      renderIds.add(this.trackedSurveyorId);
    }

    if (bounds) {
      if (zoom < this.clusterMaxZoom && projection) {
        this.collectClusteredSurveyors(bounds, projection, renderIds);
      } else {
        this.clearClusterMarkers();
        this.collectVisibleSurveyors(bounds, renderIds);
      }
    } else {
      this.clearClusterMarkers();
    }

    this.detachMarkersOutside(renderIds);
    renderIds.forEach((id) => this.upsertSurveyorMarker(id));
  }

  private collectVisibleSurveyors(bounds: google.maps.LatLngBounds, renderIds: Set<string>): void {
    this.surveyors.forEach((surveyor, id) => {
      if (id === this.activeSurveyorId || bounds.contains(this.toLatLng(surveyor))) {
        renderIds.add(id);
      }
    });
  }

  private collectClusteredSurveyors(
    bounds: google.maps.LatLngBounds,
    projection: google.maps.MapCanvasProjection,
    renderIds: Set<string>,
  ): void {
    // Collect all visible surveyors with their pixel positions
    const candidates: { surveyor: Surveyor; x: number; y: number }[] = [];

    this.surveyors.forEach((surveyor, id) => {
      if (id === this.activeSurveyorId) return;

      const position = this.toLatLng(surveyor);
      if (!bounds.contains(position)) return;

      const point = projection.fromLatLngToDivPixel(position);
      if (!point) return;

      candidates.push({ surveyor, x: point.x, y: point.y });
    });

    // Greedy single-pass clustering with radius guarantee:
    // A new cluster is only created when the candidate is further than
    // clusterRadiusPx from every existing cluster centre.
    // This ensures no two cluster markers are ever closer than
    // clusterRadiusPx pixels — preventing visual overlap.
    const rSq = this.clusterRadiusPx * this.clusterRadiusPx;

    interface ClusterBucket {
      members: Surveyor[];
      cx: number;   // running pixel centroid x
      cy: number;   // running pixel centroid y
    }

    const clusters: ClusterBucket[] = [];

    for (const { surveyor, x, y } of candidates) {
      let nearest: ClusterBucket | null = null;
      let nearestDSq = Infinity;

      for (const cluster of clusters) {
        const dx = x - cluster.cx;
        const dy = y - cluster.cy;
        const dSq = dx * dx + dy * dy;
        if (dSq <= rSq && dSq < nearestDSq) {
          nearest = cluster;
          nearestDSq = dSq;
        }
      }

      if (nearest) {
        nearest.members.push(surveyor);
        // Update centroid incrementally (no need to re-project)
        const n = nearest.members.length;
        nearest.cx = nearest.cx + (x - nearest.cx) / n;
        nearest.cy = nearest.cy + (y - nearest.cy) / n;
      } else {
        clusters.push({ members: [surveyor], cx: x, cy: y });
      }
    }

    const nextClusterKeys = new Set<string>();

    for (const cluster of clusters) {
      if (cluster.members.length === 1) {
        renderIds.add(cluster.members[0].id);
        continue;
      }

      const ids = cluster.members.map((m) => m.id).sort();
      const key = ids.join('|');
      const position = averageLatLng(cluster.members.map((m) => this.toLatLng(m)));
      nextClusterKeys.add(key);
      this.upsertClusterMarker(key, ids, position);
    }

    for (const [key, marker] of this.clusterMarkers.entries()) {
      if (!nextClusterKeys.has(key)) {
        google.maps.event.clearInstanceListeners(marker);
        marker.setMap(null);
        this.clusterMarkers.delete(key);
        this.clusterMembers.delete(key);
      }
    }
  }

  private upsertSurveyorMarker(id: string): void {
    if (!this.map || !this.RotatingMarkerClass) {
      return;
    }

    const surveyor = this.surveyors.get(id);
    if (!surveyor) {
      return;
    }

    const targetPosition = this.toLatLng(surveyor);
    const iconUrl = this.icons.getSurveyorIconUrl(surveyor.vehicleType, surveyor.status);
    const label = this.icons.buildSurveyorCaseLabel(
      surveyor.assignedCaseCount ?? 0,
      surveyor.status,
    );
    const labelKey = this.icons.getSurveyorLabelKey(
      surveyor.assignedCaseCount ?? 0,
      surveyor.status,
    );
    let state = this.markerStates.get(id);

    if (!state) {
      const marker = new this.RotatingMarkerClass(targetPosition, iconUrl);
      marker.setLabel(label);
      marker.setMap(this.map);
      marker.addClickListener(() => {
        const latest = this.surveyors.get(id);
        if (!latest || !this.options) {
          return;
        }

        this.zone.run(() => this.options!.onMarkerClick(latest, marker.getPosition()));
      });

      marker.addRightClickListener((mouseEvent) => {
        const latest = this.surveyors.get(id);
        if (!latest || !this.options) {
          return;
        }

        this.zone.run(() =>
          this.options!.onMarkerRightClick(latest, marker.getPosition(), mouseEvent as unknown as google.maps.MapMouseEvent),
        );
      });

      state = {
        marker,
        lat: surveyor.latitude,
        lng: surveyor.longitude,
        iconUrl,
        labelKey,
      };
      this.markerStates.set(id, state);
      this.emitActiveUpdateIfNeeded(id, surveyor, targetPosition);
      this.emitTrackedPositionUpdateIfNeeded(id, targetPosition);
      return;
    }

    const wasDetached = state.marker.getMap() !== this.map;
    if (wasDetached) {
      this.moveStates.delete(id);
      state.marker.setMap(this.map);
      state.marker.setPosition(targetPosition);
      state.lat = surveyor.latitude;
      state.lng = surveyor.longitude;
    }

    if (state.iconUrl !== iconUrl) {
      state.marker.setIconUrl(iconUrl);
      state.iconUrl = iconUrl;
    }

    if (state.labelKey !== labelKey) {
      state.marker.setLabel(label);
      state.labelKey = labelKey;
    }

    if (!wasDetached) {
      const currentPosition = state.marker.getPosition();
      const distance = google.maps.geometry.spherical.computeDistanceBetween(
        currentPosition,
        targetPosition,
      );

      if (distance >= this.surveyorTeleportDistanceMeters) {
        this.moveStates.delete(id);
        state.marker.setPosition(targetPosition);
        this.setMarkerRotation(id, bearingFromLatLng(currentPosition, targetPosition));
        state.lat = surveyor.latitude;
        state.lng = surveyor.longitude;
        this.emitActivePositionUpdate(id, targetPosition);
        this.emitTrackedPositionUpdateIfNeeded(id, targetPosition);
      } else if (distance > this.surveyorMinMoveMeters) {
        this.setSurveyorMoveTarget(id, state.marker, targetPosition);
        state.lat = surveyor.latitude;
        state.lng = surveyor.longitude;
      } else {
        this.emitActivePositionUpdate(id, currentPosition);
        this.emitTrackedPositionUpdateIfNeeded(id, currentPosition);
      }
    }

    this.emitActiveUpdateIfNeeded(id, surveyor, state.marker.getPosition());
    this.emitTrackedPositionUpdateIfNeeded(id, state.marker.getPosition());
  }

  private detachMarkersOutside(renderIds: Set<string>): void {
    for (const [id, state] of this.markerStates.entries()) {
      if (renderIds.has(id)) {
        continue;
      }

      this.moveStates.delete(id);
      state.marker.setMap(null);
    }
  }

  private removeSurveyor(id: string): void {
    this.surveyors.delete(id);
    this.surveyorRefs.delete(id);
    this.moveStates.delete(id);
    this.markerRotations.delete(id);

    const state = this.markerStates.get(id);
    if (state) {
      state.marker.setMap(null);
      this.markerStates.delete(id);
    }

    this.zone.run(() => this.options?.onMarkerRemoved(id));
  }

  private setSurveyorMoveTarget(
    surveyorId: string,
    marker: SurveyorMarkerRef,
    target: google.maps.LatLng,
  ): void {
    const start = marker.getPosition();
    const existing = this.moveStates.get(surveyorId);
    const distance = google.maps.geometry.spherical.computeDistanceBetween(start, target);
    const durationMs = this.getSurveyorMoveDuration(distance);
    const currentRotation =
      existing?.currentRotation ??
      this.markerRotations.get(surveyorId) ??
      this.options?.getRouteBearing(surveyorId, start) ??
      bearingFromLatLng(start, target);
    const targetRotation =
      distance >= this.surveyorRotationMinMoveMeters
        ? bearingFromLatLng(start, target)
        : currentRotation;
    const now = performance.now();

    this.moveStates.set(surveyorId, {
      marker,
      start,
      target,
      startTime: now,
      lastFrameTime: now,
      durationMs,
      currentRotation,
      targetRotation,
    });

    this.startMoveLoop();
  }

  private startMoveLoop(): void {
    if (this.moveRaf !== null) {
      return;
    }

    this.zone.runOutsideAngular(() => {
      this.moveRaf = window.requestAnimationFrame(this.stepMoveLoop);
    });
  }

  private readonly stepMoveLoop = (now: number): void => {
    this.moveRaf = null;

    if (this.moveStates.size === 0) {
      return;
    }

    for (const [id, state] of this.moveStates.entries()) {
      const progress = Math.min(1, Math.max(0, (now - state.startTime) / state.durationMs));
      const nextPosition = google.maps.geometry.spherical.interpolate(
        state.start,
        state.target,
        progress,
      );
      const frameSeconds = Math.min(0.1, Math.max(0, (now - state.lastFrameTime) / 1000));
      const rotationAlpha = 1 - Math.exp(-this.surveyorRotationSmoothing * frameSeconds);
      const nextRotation = interpolateAngle(
        state.currentRotation,
        state.targetRotation,
        rotationAlpha,
      );

      state.marker.setPosition(nextPosition);
      state.marker.setRotation(nextRotation);
      state.currentRotation = nextRotation;
      state.lastFrameTime = now;
      this.markerRotations.set(id, nextRotation);
      this.emitActivePositionUpdate(id, nextPosition);
      this.emitTrackedPositionUpdateIfNeeded(id, nextPosition);

      if (progress >= 1) {
        state.marker.setPosition(state.target);
        state.marker.setRotation(state.targetRotation);
        this.markerRotations.set(id, state.targetRotation);
        this.moveStates.delete(id);
        this.emitActivePositionUpdate(id, state.target);
        this.emitTrackedPositionUpdateIfNeeded(id, state.target);
      }
    }

    if (this.moveStates.size > 0) {
      this.moveRaf = window.requestAnimationFrame(this.stepMoveLoop);
    }
  };

  private stopMoveLoop(): void {
    if (this.moveRaf !== null) {
      window.cancelAnimationFrame(this.moveRaf);
      this.moveRaf = null;
    }
  }

  private getSurveyorMoveDuration(distanceMeters: number): number {
    return Math.min(
      this.surveyorMoveMaxDurationMs,
      Math.max(this.surveyorMoveMinDurationMs, distanceMeters * this.surveyorMoveMsPerMeter),
    );
  }

  private upsertClusterMarker(key: string, ids: string[], position: google.maps.LatLng): void {
    if (!this.map) {
      return;
    }

    const count = ids.length;
    let marker = this.clusterMarkers.get(key);
    this.clusterMembers.set(key, ids);

    if (!marker) {
      marker = new google.maps.Marker({
        map: this.map,
        position,
        icon: this.icons.buildSurveyorClusterIcon(count),
        title: this.getClusterTitle(count),
        optimized: true,
        zIndex: Number(google.maps.Marker.MAX_ZINDEX) + count,
      });
      marker.addListener('click', () => this.zoomToCluster(key));
      this.clusterMarkers.set(key, marker);
      return;
    }

    marker.setPosition(position);
    marker.setIcon(this.icons.buildSurveyorClusterIcon(count));
    marker.setTitle(this.getClusterTitle(count));
    marker.setZIndex(Number(google.maps.Marker.MAX_ZINDEX) + count);
    if (!marker.getMap()) {
      marker.setMap(this.map);
    }
  }

  private zoomToCluster(key: string): void {
    if (!this.map) {
      return;
    }

    const ids = this.clusterMembers.get(key) ?? [];
    const positions = ids
      .map((id) => this.surveyors.get(id))
      .filter((s): s is Surveyor => !!s)
      .map((s) => this.toLatLng(s));

    if (positions.length === 0) {
      return;
    }

    const center = averageLatLng(positions);
    const breakZoom = this.resolveBreakZoom(positions);
    const nextZoom = Math.min(breakZoom, this.clusterMaxZoom);

    // Use smooth animation for cluster zoom to prevent flickering
    this.mapAnimation.smoothTransition({
      center: { lat: center.lat(), lng: center.lng() },
      zoom: nextZoom,
      duration: 650,
    });
  }

  /**
   * Returns the minimum zoom level at which the farthest two members of the
   * cluster would be separated by more than clusterRadiusPx pixels, meaning
   * the cluster will break apart in a single step.
   *
   * Google Maps pixel scale: at zoom Z, 1 degree latitude ≈ 256 * 2^Z / 360 px.
   * We use the great-circle distance between the two farthest points and solve
   * for the zoom where that distance in pixels > clusterRadiusPx.
   */
  private resolveBreakZoom(positions: google.maps.LatLng[]): number {
    // Find the maximum great-circle distance between any two members (metres)
    let maxDistMeters = 0;
    for (let i = 0; i < positions.length; i++) {
      for (let j = i + 1; j < positions.length; j++) {
        const d = google.maps.geometry.spherical.computeDistanceBetween(
          positions[i],
          positions[j],
        );
        if (d > maxDistMeters) maxDistMeters = d;
      }
    }

    if (maxDistMeters === 0) {
      // All markers at the same spot — jump to clusterMaxZoom
      return this.clusterMaxZoom;
    }

    // Earth circumference in metres at the equator
    const earthCircumference = 40075016.686;
    // At zoom Z, the map is 256 * 2^Z pixels wide for the full equator
    // pixels per metre at zoom Z = (256 * 2^Z) / earthCircumference
    // We want: maxDistMeters * pixelsPerMetre > clusterRadiusPx
    // => 2^Z > (clusterRadiusPx * earthCircumference) / (maxDistMeters * 256)
    // => Z > log2(...)
    const minZoom = Math.log2(
      (this.clusterRadiusPx * earthCircumference) / (maxDistMeters * 256),
    );

    // Add 1 to ensure we're strictly past the break point, ceil to integer
    return Math.ceil(minZoom) + 1;
  }

  private clearClusterMarkers(): void {
    this.clusterMarkers.forEach((marker) => {
      google.maps.event.clearInstanceListeners(marker);
      marker.setMap(null);
    });
    this.clusterMarkers.clear();
    this.clusterMembers.clear();
  }

  private createProjectionOverlay(): google.maps.OverlayView {
    return new (class extends google.maps.OverlayView {
      override onAdd(): void {
        return;
      }
      override draw(): void {
        return;
      }
      override onRemove(): void {
        return;
      }
    })();
  }

  private getPaddedBounds(): google.maps.LatLngBounds | undefined {
    const bounds = this.map?.getBounds();
    if (!bounds) {
      return undefined;
    }

    const northEast = bounds.getNorthEast();
    const southWest = bounds.getSouthWest();
    const latPadding = Math.abs(northEast.lat() - southWest.lat()) * this.boundsPaddingRatio;
    const lngPadding = Math.abs(northEast.lng() - southWest.lng()) * this.boundsPaddingRatio;

    return new google.maps.LatLngBounds(
      new google.maps.LatLng(southWest.lat() - latPadding, southWest.lng() - lngPadding),
      new google.maps.LatLng(northEast.lat() + latPadding, northEast.lng() + lngPadding),
    );
  }

  private emitActiveUpdateIfNeeded(
    id: string,
    surveyor: Surveyor,
    position: google.maps.LatLng,
  ): void {
    if (id !== this.activeSurveyorId) {
      return;
    }

    this.emitActiveSurveyorUpdate(surveyor, position);
  }

  private emitActiveSurveyorUpdate(surveyor: Surveyor, position: google.maps.LatLng): void {
    this.zone.run(() => this.options?.onActiveSurveyorUpdate(surveyor, position));
  }

  private emitActivePositionUpdate(id: string, position: google.maps.LatLng): void {
    if (id !== this.activeSurveyorId) {
      return;
    }

    this.options?.onActivePositionUpdate(id, position);
  }

  private emitTrackedPositionUpdateIfNeeded(id: string, position: google.maps.LatLng): void {
    if (id !== this.trackedSurveyorId) {
      return;
    }

    this.emitTrackedPositionUpdate(id, position);
  }

  private emitTrackedPositionUpdate(id: string, position: google.maps.LatLng): void {
    this.options?.onTrackedPositionUpdate(id, position);
  }

  private getClusterTitle(count: number): string {
    return `${count} ${this.ls.instant('nav.surveyors') || 'Surveyors'}`;
  }

  private toLatLng(surveyor: Surveyor): google.maps.LatLng {
    return new google.maps.LatLng(surveyor.latitude, surveyor.longitude);
  }
}
