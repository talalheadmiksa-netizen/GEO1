import { Injectable } from "@angular/core";
import { CaseItem, CaseStatusEnum, Surveyor } from "../../../models/domain.models";
import {
    bearingFromLatLng,
    distanceMeters,
    findNearestPathIndex,
} from "./map-geometry";

type RouteBearingUpdater = (bearing: number) => void;
type PositionProvider = () => google.maps.LatLng | undefined;

@Injectable()
export class MapRouteService {
    private readonly routeColor = "#60A5FA";
    private map?: google.maps.Map;
    private directionsService?: google.maps.DirectionsService;
    private highlightedSurveyorId?: string;
    private readonly routePolylines = new Map<string, google.maps.Polyline>();
    private readonly routeCache = new Map<string, string>();
    private readonly routePaths = new Map<string, google.maps.LatLng[]>();
    private readonly lastRouteOrigin = new Map<string, { lat: number; lng: number }>();
    private readonly lastDestination = new Map<string, string>();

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
            distanceMeters(
                lastOrigin.lat,
                lastOrigin.lng,
                surveyor.latitude,
                surveyor.longitude,
            ) > 50;

        if (!destChanged && !movedFarEnough) {
            return;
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

    removeRoute(surveyorId: string): void {
        const route = this.routePolylines.get(surveyorId);

        if (route) {
            route.setMap(null);
            this.routePolylines.delete(surveyorId);
            this.routeCache.delete(surveyorId);
        }

        this.routePaths.delete(surveyorId);
        this.lastRouteOrigin.delete(surveyorId);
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
        this.lastRouteOrigin.clear();
        this.lastDestination.clear();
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

        const newKey = `${origin.lat},${origin.lng}->${destination.lat},${destination.lng}`;

        if (this.routeCache.get(id) === newKey) {
            return;
        }

        this.routeCache.set(id, newKey);
        this.directionsService.route(
            {
                origin,
                destination,
                travelMode: google.maps.TravelMode.DRIVING,
            },
            (result, status) => {
                if (status !== "OK" || !result) {
                    return;
                }

                const path = this.extractPath(result);
                this.routePaths.set(id, path);

                let polyline = this.routePolylines.get(id);
                if (!polyline) {
                    polyline = new google.maps.Polyline({
                        path,
                        strokeColor: this.routeColor,
                        strokeOpacity: 0.75,
                        strokeWeight: 5,
                        geodesic: true,
                        map: this.map!,
                    });
                    this.routePolylines.set(id, polyline);
                } else {
                    polyline.setPath(path);
                }

                this.applyRouteStyle(id, polyline);

                const position = getPosition?.();
                if (position && updateBearing) {
                    const bearing = this.getSurveyorBearing(id, position);
                    if (bearing !== null) {
                        updateBearing(bearing);
                    }
                }
            },
        );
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

    private applyRouteStyle(id: string, polyline: google.maps.Polyline): void {
        const isHighlighted = this.highlightedSurveyorId === id;

        polyline.setOptions({
            strokeColor: isHighlighted ? "#22c55e" : this.routeColor,
            strokeOpacity: isHighlighted ? 0.8 : 0.6,
            strokeWeight: 4,
        });
    }

    private isCaseActiveForRouting(item: CaseItem | undefined): boolean {
        if (!item) {
            return false;
        }

        return ![
            CaseStatusEnum.Closed,
            CaseStatusEnum.Rejected,
            CaseStatusEnum.Arrived,
        ].includes(item.status);
    }
}
