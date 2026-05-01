import { Injectable } from '@angular/core';
import { CaseItem, CaseStatusEnum, Surveyor } from '../../../shared/models/domain.models';
import { bearingFromLatLng, distanceMeters, findNearestPathIndex } from './map-geometry';

type RouteBearingUpdater = (bearing: number) => void;
type PositionProvider = () => google.maps.LatLng | undefined;

@Injectable()
export class MapRouteService {
  private readonly routeColor = '#60A5FA';
  private readonly routeHeadUpdateMinMeters = 0.5;
  private map?: google.maps.Map;
  private directionsService?: google.maps.DirectionsService;
  private highlightedSurveyorId?: string;
  private readonly routePolylines = new Map<string, google.maps.Polyline>();
  private readonly routeCache = new Map<string, string>();
  private readonly routePaths = new Map<string, google.maps.LatLng[]>();
  private readonly displayedRouteOrigin = new Map<string, google.maps.LatLng>();
  private readonly lastRouteOrigin = new Map<string, { lat: number; lng: number }>();
  private readonly lastDestination = new Map<string, string>();
  private readonly activeRouteRequests = new Map<string, number>();
  private routeRequestSeq = 0;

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
    const lastDest = this.lastDestination.get(surveyor.id);
    const lastOrigin = this.lastRouteOrigin.get(surveyor.id);
    const destChanged = lastDest !== destKey;
    const movedFarEnough =
      !lastOrigin ||
      distanceMeters(lastOrigin.lat, lastOrigin.lng, surveyor.latitude, surveyor.longitude) > 50;

    if (!destChanged && !movedFarEnough) {
      return;
    }

    // When the destination changes, clear the route cache so the new route
    // is always fetched from the surveyor's current position rather than
    // reusing a stale cached path that was built for the old destination.
    if (destChanged) {
      this.routeCache.delete(surveyor.id);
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

  updateSurveyorRoutePosition(surveyorId: string, position: google.maps.LatLng): void {
    if (this.highlightedSurveyorId !== surveyorId) {
      return;
    }

    const polyline = this.routePolylines.get(surveyorId);
    const routePath = this.routePaths.get(surveyorId);

    if (!polyline || !routePath || routePath.length < 2) {
      return;
    }

    const lastOrigin = this.displayedRouteOrigin.get(surveyorId);
    if (
      lastOrigin &&
      google.maps.geometry.spherical.computeDistanceBetween(lastOrigin, position) <
        this.routeHeadUpdateMinMeters
    ) {
      return;
    }

    polyline.setPath(this.buildDisplayedRoutePath(routePath, position));
    this.displayedRouteOrigin.set(surveyorId, position);
  }

  removeRoute(surveyorId: string): void {
    const route = this.routePolylines.get(surveyorId);

    if (route) {
      route.setMap(null);
      this.routePolylines.delete(surveyorId);
      this.routeCache.delete(surveyorId);
    }

    this.routePaths.delete(surveyorId);
    this.displayedRouteOrigin.delete(surveyorId);
    this.lastRouteOrigin.delete(surveyorId);
    this.lastDestination.delete(surveyorId);
    this.activeRouteRequests.delete(surveyorId);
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

    const nearestIdx = findNearestPathIndex(path, position);
    const nextIdx = Math.min(nearestIdx + 1, path.length - 1);

    if (nearestIdx === nextIdx) {
      return null;
    }

    return bearingFromLatLng(path[nearestIdx], path[nextIdx]);
  }

  destroy(): void {
    this.routePolylines.forEach((polyline) => polyline.setMap(null));
    this.routePolylines.clear();
    this.routeCache.clear();
    this.routePaths.clear();
    this.displayedRouteOrigin.clear();
    this.lastRouteOrigin.clear();
    this.lastDestination.clear();
    this.activeRouteRequests.clear();
    this.map = undefined;
    this.directionsService = undefined;
  }

  private drawRoute(
    id: string,
    origin: google.maps.LatLngLiteral,
    destination: google.maps.LatLngLiteral,
    getPosition?: PositionProvider,
    updateBearing?: RouteBearingUpdater,
  ): void {
    if (!this.map || !this.directionsService) {
      return;
    }

    // Key only on destination: the displayed path head is trimmed dynamically
    // by buildDisplayedRoutePath, so re-fetching the full route just because
    // the surveyor moved a few meters is unnecessary and causes flickering.
    const newKey = `${destination.lat},${destination.lng}`;

    if (this.routeCache.get(id) === newKey) {
      return;
    }

    this.routeCache.set(id, newKey);
    const requestSeq = ++this.routeRequestSeq;
    this.activeRouteRequests.set(id, requestSeq);

    this.directionsService.route(
      {
        origin,
        destination,
        travelMode: google.maps.TravelMode.DRIVING,
      },
      (result, status) => {
        if (this.activeRouteRequests.get(id) !== requestSeq) {
          return;
        }

        if (status !== 'OK' || !result) {
          this.routeCache.delete(id);
          this.renderRoutePath(
            id,
            this.buildExactEndpointPath(origin, destination),
            getPosition?.(),
            updateBearing,
          );
          return;
        }

        this.renderRoutePath(
          id,
          this.withExactEndpoints(this.extractPath(result), origin, destination),
          getPosition?.(),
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
    const displayPath = position ? this.buildDisplayedRoutePath(path, position) : path;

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
      this.displayedRouteOrigin.set(id, position);
    } else {
      this.displayedRouteOrigin.delete(id);
    }

    this.applyRouteStyle(id, polyline);

    if (position && updateBearing) {
      const bearing = this.getSurveyorBearing(id, position);
      if (bearing !== null) {
        updateBearing(bearing);
      }
    }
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
    const exactOrigin = new google.maps.LatLng(origin.lat, origin.lng);
    const exactDestination = new google.maps.LatLng(destination.lat, destination.lng);
    const nextPath = path.length ? [...path] : [exactOrigin];

    if (google.maps.geometry.spherical.computeDistanceBetween(nextPath[0], exactOrigin) > 1) {
      nextPath.unshift(exactOrigin);
    }

    if (
      google.maps.geometry.spherical.computeDistanceBetween(
        nextPath[nextPath.length - 1],
        exactDestination,
      ) > 1
    ) {
      nextPath.push(exactDestination);
    }

    return nextPath;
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

  private buildDisplayedRoutePath(
    routePath: google.maps.LatLng[],
    origin: google.maps.LatLng,
  ): google.maps.LatLng[] {
    if (routePath.length < 2) {
      return routePath;
    }

    const nearestIdx = findNearestPathIndex(routePath, origin);
    const nextIdx = Math.min(nearestIdx + 1, routePath.length - 1);
    const remainingPath = routePath.slice(nextIdx);

    if (remainingPath.length === 0) {
      return [origin, routePath[routePath.length - 1]];
    }

    const firstRemaining = remainingPath[0];
    if (
      google.maps.geometry.spherical.computeDistanceBetween(origin, firstRemaining) <
        this.routeHeadUpdateMinMeters &&
      remainingPath.length > 1
    ) {
      return remainingPath;
    }

    return [origin, ...remainingPath];
  }

  private applyRouteStyle(id: string, polyline: google.maps.Polyline): void {
    const isHighlighted = this.highlightedSurveyorId === id;

    polyline.setOptions({
      strokeColor: isHighlighted ? '#22c55e' : this.routeColor,
      strokeOpacity: isHighlighted ? 0.8 : 0.6,
      strokeWeight: 4,
    });
  }

  private isCaseActiveForRouting(item: CaseItem | undefined): boolean {
    if (!item) {
      return false;
    }

    return ![CaseStatusEnum.Closed, CaseStatusEnum.Rejected, CaseStatusEnum.Arrived].includes(
      item.status,
    );
  }
}
