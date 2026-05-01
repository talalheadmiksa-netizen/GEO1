import { Injectable } from '@angular/core';
import { CaseItem, CaseStatusEnum, Surveyor } from '../../../shared/models/domain.models';
import { bearingFromLatLng, distanceMeters, findNearestPathIndex } from './map-geometry';

type RouteBearingUpdater = (bearing: number) => void;
type PositionProvider = () => google.maps.LatLng | undefined;

@Injectable()
export class MapRouteService {
  private readonly routeColor = '#60A5FA';

  // Minimum pixel movement before we bother updating the polyline head.
  // Keeps setPath calls off the hot animation-frame path.
  private readonly routeHeadUpdateMinMeters = 1.5;

  // How far the surveyor must travel (data coords) before we re-fetch the route.
  private readonly routeRefetchMinMeters = 80;

  // How many path indices the nearest-point result must move before we accept
  // it — prevents the head from snapping backward due to floating-point noise.
  private readonly nearestIndexHysteresis = 1;

  private map?: google.maps.Map;
  private directionsService?: google.maps.DirectionsService;
  private highlightedSurveyorId?: string;

  private readonly routePolylines   = new Map<string, google.maps.Polyline>();
  private readonly routeCache       = new Map<string, string>();
  private readonly routePaths       = new Map<string, google.maps.LatLng[]>();
  private readonly displayedOrigin  = new Map<string, google.maps.LatLng>();
  private readonly lastNearestIdx   = new Map<string, number>();          // hysteresis
  private readonly lastRouteOrigin  = new Map<string, { lat: number; lng: number }>();
  private readonly lastDestination  = new Map<string, string>();
  private readonly activeRequests   = new Map<string, number>();
  private readonly pendingStyle     = new Set<string>();                  // deferred style
  private routeRequestSeq = 0;

  // rAF handle for batching polyline updates
  private rafHandle: number | null = null;
  private readonly pendingHeadUpdates = new Map<string, google.maps.LatLng>();

  init(map: google.maps.Map): void {
    this.map = map;
    this.directionsService = new google.maps.DirectionsService();
  }

  setHighlightedSurveyorId(id: string | undefined): void {
    this.highlightedSurveyorId = id;
    this.refreshAllRouteStyles();
  }

  syncSurveyorRoute(
    surveyor: Surveyor,
    assignedCase: CaseItem | undefined,
    getPosition?: PositionProvider,
    updateBearing?: RouteBearingUpdater,
  ): void {
    if (!this.isCaseActiveForRouting(assignedCase)) {
      this.removeRoute(surveyor.id);
      this.lastDestination.delete(surveyor.id);
      return;
    }

    const destination = assignedCase!;
    const destKey = `${destination.latitude},${destination.longitude}`;
    const lastDest   = this.lastDestination.get(surveyor.id);
    const lastOrigin = this.lastRouteOrigin.get(surveyor.id);
    const destChanged = lastDest !== destKey;
    const movedFarEnough =
      !lastOrigin ||
      distanceMeters(lastOrigin.lat, lastOrigin.lng, surveyor.latitude, surveyor.longitude) >
        this.routeRefetchMinMeters;

    if (!destChanged && !movedFarEnough) {
      return;
    }

    // Clear cache on destination change so a fresh route is always fetched.
    if (destChanged) {
      this.routeCache.delete(surveyor.id);
      // Also reset hysteresis so the new route head starts clean.
      this.lastNearestIdx.delete(surveyor.id);
    }

    this.lastDestination.set(surveyor.id, destKey);
    this.lastRouteOrigin.set(surveyor.id, {
      lat: surveyor.latitude,
      lng: surveyor.longitude,
    });

    this.drawRoute(
      surveyor.id,
      { lat: surveyor.latitude, lng: surveyor.longitude },
      { lat: destination.latitude, lng: destination.longitude },
      getPosition,
      updateBearing,
    );
  }

  /**
   * Called every animation frame as the marker moves.
   * Batches all updates into a single rAF flush so we never call setPath
   * more than once per rendered frame, eliminating tearing.
   */
  updateSurveyorRoutePosition(surveyorId: string, position: google.maps.LatLng): void {
    if (this.highlightedSurveyorId !== surveyorId) {
      return;
    }

    const routePath = this.routePaths.get(surveyorId);
    if (!routePath || routePath.length < 2) {
      return;
    }

    // Throttle: skip if the marker hasn't moved enough since last update.
    const lastOrigin = this.displayedOrigin.get(surveyorId);
    if (
      lastOrigin &&
      google.maps.geometry.spherical.computeDistanceBetween(lastOrigin, position) <
        this.routeHeadUpdateMinMeters
    ) {
      return;
    }

    // Queue the update — will be flushed in the next rAF.
    this.pendingHeadUpdates.set(surveyorId, position);
    this.scheduleFlush();
  }

  hasRoute(surveyorId: string): boolean {
    return this.routePolylines.has(surveyorId);
  }

  removeRoute(surveyorId: string): void {
    const route = this.routePolylines.get(surveyorId);
    if (route) {
      route.setMap(null);
      this.routePolylines.delete(surveyorId);
      this.routeCache.delete(surveyorId);
    }

    this.routePaths.delete(surveyorId);
    this.displayedOrigin.delete(surveyorId);
    this.lastNearestIdx.delete(surveyorId);
    this.lastRouteOrigin.delete(surveyorId);
    this.lastDestination.delete(surveyorId);
    this.activeRequests.delete(surveyorId);
    this.pendingHeadUpdates.delete(surveyorId);
    this.pendingStyle.delete(surveyorId);
  }

  resetAllRouteColors(): void {
    const defaultStyle = {
      strokeColor: this.routeColor,
      strokeOpacity: 0.6,
      strokeWeight: 4,
    };
    this.routePolylines.forEach((polyline) => polyline.setOptions(defaultStyle));
  }

  refreshAllRouteStyles(): void {
    this.routePolylines.forEach((polyline, id) => this.applyRouteStyle(id, polyline));
  }

  getSurveyorBearing(surveyorId: string, position: google.maps.LatLng): number | null {
    const path = this.routePaths.get(surveyorId);
    if (!path || path.length < 2) {
      return null;
    }

    const nearestIdx = this.stableNearestIndex(surveyorId, path, position);
    const nextIdx = Math.min(nearestIdx + 1, path.length - 1);
    if (nearestIdx === nextIdx) {
      return null;
    }

    return bearingFromLatLng(path[nearestIdx], path[nextIdx]);
  }

  destroy(): void {
    if (this.rafHandle !== null) {
      cancelAnimationFrame(this.rafHandle);
      this.rafHandle = null;
    }

    this.routePolylines.forEach((polyline) => polyline.setMap(null));
    this.routePolylines.clear();
    this.routeCache.clear();
    this.routePaths.clear();
    this.displayedOrigin.clear();
    this.lastNearestIdx.clear();
    this.lastRouteOrigin.clear();
    this.lastDestination.clear();
    this.activeRequests.clear();
    this.pendingHeadUpdates.clear();
    this.pendingStyle.clear();
    this.map = undefined;
    this.directionsService = undefined;
  }

  // ── Private ────────────────────────────────────────────────────────────────

  private scheduleFlush(): void {
    if (this.rafHandle !== null) return;
    this.rafHandle = requestAnimationFrame(() => {
      this.rafHandle = null;
      this.flushHeadUpdates();
    });
  }

  private flushHeadUpdates(): void {
    for (const [surveyorId, position] of this.pendingHeadUpdates) {
      const polyline  = this.routePolylines.get(surveyorId);
      const routePath = this.routePaths.get(surveyorId);
      if (!polyline || !routePath || routePath.length < 2) continue;

      const displayPath = this.buildDisplayedRoutePath(surveyorId, routePath, position);
      polyline.setPath(displayPath);
      this.displayedOrigin.set(surveyorId, position);
    }
    this.pendingHeadUpdates.clear();
  }

  private drawRoute(
    id: string,
    origin: google.maps.LatLngLiteral,
    destination: google.maps.LatLngLiteral,
    getPosition?: PositionProvider,
    updateBearing?: RouteBearingUpdater,
  ): void {
    if (!this.map || !this.directionsService) return;

    // Key only on destination — position trimming is handled dynamically.
    const newKey = `${destination.lat},${destination.lng}`;
    if (this.routeCache.get(id) === newKey) return;

    this.routeCache.set(id, newKey);
    const requestSeq = ++this.routeRequestSeq;
    this.activeRequests.set(id, requestSeq);

    this.directionsService.route(
      { origin, destination, travelMode: google.maps.TravelMode.DRIVING },
      (result, status) => {
        // Discard stale responses.
        if (this.activeRequests.get(id) !== requestSeq) return;

        // Capture the live marker position at callback time — the marker has
        // moved since the request was fired, so use the freshest position.
        const livePosition = getPosition?.();

        if (status !== 'OK' || !result) {
          this.routeCache.delete(id);
          this.renderRoutePath(
            id,
            this.buildExactEndpointPath(origin, destination),
            livePosition,
            updateBearing,
          );
          return;
        }

        this.renderRoutePath(
          id,
          this.withExactEndpoints(this.extractPath(result), origin, destination),
          livePosition,
          updateBearing,
        );
      },
    );
  }

  private renderRoutePath(
    id: string,
    path: google.maps.LatLng[],
    position?: google.maps.LatLng,
    updateBearing?: RouteBearingUpdater,
  ): void {
    // Reset hysteresis when a brand-new path arrives.
    this.lastNearestIdx.delete(id);

    const displayPath = position ? this.buildDisplayedRoutePath(id, path, position) : path;
    this.routePaths.set(id, path);

    let polyline = this.routePolylines.get(id);
    if (!polyline) {
      polyline = new google.maps.Polyline({
        path: displayPath,
        strokeColor: this.routeColor,
        strokeOpacity: 0.75,
        strokeWeight: 5,
        geodesic: true,
        map: this.map!,
      });
      this.routePolylines.set(id, polyline);
    } else {
      polyline.setPath(displayPath);
    }

    if (position) {
      this.displayedOrigin.set(id, position);
    } else {
      this.displayedOrigin.delete(id);
    }

    // Apply style only once after path is set — avoids a redundant setOptions.
    this.applyRouteStyle(id, polyline);

    if (position && updateBearing) {
      const bearing = this.getSurveyorBearing(id, position);
      if (bearing !== null) updateBearing(bearing);
    }
  }

  /**
   * Returns the nearest path index with hysteresis: the index only advances
   * forward (or resets on a new path). This prevents the route head from
   * snapping backward when floating-point noise makes a slightly-behind point
   * appear marginally closer.
   */
  private stableNearestIndex(
    id: string,
    path: google.maps.LatLng[],
    position: google.maps.LatLng,
  ): number {
    const raw = findNearestPathIndex(path, position);
    const last = this.lastNearestIdx.get(id) ?? 0;

    // Only move forward; allow a small backward tolerance for hysteresis.
    const stable = raw >= last - this.nearestIndexHysteresis ? Math.max(raw, last) : raw;
    this.lastNearestIdx.set(id, stable);
    return stable;
  }

  private buildDisplayedRoutePath(
    id: string,
    routePath: google.maps.LatLng[],
    origin: google.maps.LatLng,
  ): google.maps.LatLng[] {
    if (routePath.length < 2) return routePath;

    const nearestIdx = this.stableNearestIndex(id, routePath, origin);
    const nextIdx    = Math.min(nearestIdx + 1, routePath.length - 1);
    const remaining  = routePath.slice(nextIdx);

    if (remaining.length === 0) {
      return [origin, routePath[routePath.length - 1]];
    }

    // If the marker is already very close to the next waypoint, skip
    // prepending origin to avoid a micro-segment that causes a visual blip.
    if (
      google.maps.geometry.spherical.computeDistanceBetween(origin, remaining[0]) <
        this.routeHeadUpdateMinMeters &&
      remaining.length > 1
    ) {
      return remaining;
    }

    return [origin, ...remaining];
  }

  private extractPath(result: google.maps.DirectionsResult): google.maps.LatLng[] {
    const route = result.routes[0];
    const path: google.maps.LatLng[] = [];
    for (const leg of route.legs) {
      for (const step of leg.steps) {
        path.push(...step.path);
      }
    }
    return path;
  }

  private withExactEndpoints(
    path: google.maps.LatLng[],
    origin: google.maps.LatLngLiteral,
    destination: google.maps.LatLngLiteral,
  ): google.maps.LatLng[] {
    const exactOrigin      = new google.maps.LatLng(origin.lat, origin.lng);
    const exactDestination = new google.maps.LatLng(destination.lat, destination.lng);
    const next = path.length ? [...path] : [exactOrigin];

    if (google.maps.geometry.spherical.computeDistanceBetween(next[0], exactOrigin) > 1) {
      next.unshift(exactOrigin);
    }
    if (
      google.maps.geometry.spherical.computeDistanceBetween(
        next[next.length - 1],
        exactDestination,
      ) > 1
    ) {
      next.push(exactDestination);
    }
    return next;
  }

  private buildExactEndpointPath(
    origin: google.maps.LatLngLiteral,
    destination: google.maps.LatLngLiteral,
  ): google.maps.LatLng[] {
    return [
      new google.maps.LatLng(origin.lat, origin.lng),
      new google.maps.LatLng(destination.lat, destination.lng),
    ];
  }

  private applyRouteStyle(id: string, polyline: google.maps.Polyline): void {
    const isHighlighted = this.highlightedSurveyorId === id;
    polyline.setOptions({
      strokeColor:   isHighlighted ? '#22c55e' : this.routeColor,
      strokeOpacity: isHighlighted ? 0.8 : 0.6,
      strokeWeight:  4,
    });
  }

  private isCaseActiveForRouting(item: CaseItem | undefined): boolean {
    if (!item) return false;
    return ![CaseStatusEnum.Closed, CaseStatusEnum.Rejected, CaseStatusEnum.Arrived].includes(
      item.status,
    );
  }
}
