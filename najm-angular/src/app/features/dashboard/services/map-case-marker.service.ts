import { Injectable, NgZone, inject } from "@angular/core";
import {
    MarkerClusterer,
    SuperClusterAlgorithm,
    type Cluster,
    type Renderer,
} from "@googlemaps/markerclusterer";
import { CaseItem } from "../../../shared/models/domain.models";
import { MapIconService } from "./map-icon.service";
import { LanguageService } from "../../../core/services/language.service";

type CaseMarkerClickHandler = (item: CaseItem, position: google.maps.LatLng) => void;
type ActiveCaseUpdateHandler = (item: CaseItem, position: google.maps.LatLng) => void;

interface CaseMarkerState {
    marker: google.maps.Marker;
    lat: number;
    lng: number;
    iconKey: string;
}

@Injectable()
export class MapCaseMarkerService {
    private readonly icons = inject(MapIconService);
    private readonly ls = inject(LanguageService);
    private readonly zone = inject(NgZone);
    private map?: google.maps.Map;
    private caseClusterer?: MarkerClusterer;
    private onMarkerClick?: CaseMarkerClickHandler;
    private readonly markers = new Map<string, CaseMarkerState>();
    private readonly caseData = new Map<string, CaseItem>();
    private clusterRenderTimer: number | null = null;
    private readonly clusterRenderDelayMs = 80;

    init(map: google.maps.Map, onMarkerClick: CaseMarkerClickHandler): void {
        this.map = map;
        this.onMarkerClick = onMarkerClick;
    }

    render(
        cases: CaseItem[],
        activeMarkerId: string | null,
        onActiveCaseUpdate?: ActiveCaseUpdateHandler,
    ): void {
        if (!this.map) {
            return;
        }

        const clusterer = this.ensureCaseClusterer();
        const incomingIds = new Set<string>();
        let clusterDirty = false;

        for (const item of cases) {
            incomingIds.add(item.id);
            this.caseData.set(item.id, item);
        }

        for (const [id, state] of this.markers.entries()) {
            if (!incomingIds.has(id)) {
                clusterer.removeMarker(state.marker, true);
                google.maps.event.clearInstanceListeners(state.marker);
                state.marker.setMap(null);
                this.markers.delete(id);
                this.caseData.delete(id);
                clusterDirty = true;
            }
        }

        for (const item of cases) {
            const state = this.upsertMarker(item, clusterer);
            clusterDirty = state.clusterDirty || clusterDirty;

            if (activeMarkerId === item.id && onActiveCaseUpdate) {
                const position = state.markerState.marker.getPosition();
                if (position) {
                    onActiveCaseUpdate(item, position);
                }
            }
        }

        if (clusterDirty) {
            this.scheduleClusterRender();
        }
    }

    getPosition(id: string): google.maps.LatLng | undefined {
        const markerPosition = this.markers.get(id)?.marker.getPosition();
        if (markerPosition) {
            return markerPosition;
        }

        const item = this.caseData.get(id);
        return item ? new google.maps.LatLng(item.latitude, item.longitude) : undefined;
    }

    animateCaseUpdate(caseId: string, item: CaseItem): void {
        if (!this.map) {
            return;
        }

        const state = this.markers.get(caseId);
        if (!state) {
            return;
        }

        state.marker.setAnimation(google.maps.Animation.BOUNCE);
        window.setTimeout(() => state.marker.setAnimation(null), 1200);

        state.iconKey = this.getIconKey(item);
        state.marker.setIcon(this.icons.getCaseIcon(item.caseType, item.status));

        const position = state.marker.getPosition();
        if (position) {
            this.map.panTo(position);
            this.map.setZoom(15);
        }
    }

    refreshLanguage(): void {
        this.icons.clearDynamicIconCache();
        this.caseClusterer?.render();
    }

    destroy(): void {
        if (this.clusterRenderTimer !== null) {
            window.clearTimeout(this.clusterRenderTimer);
            this.clusterRenderTimer = null;
        }

        this.caseClusterer?.clearMarkers();
        this.caseClusterer?.setMap(null);
        this.caseClusterer = undefined;

        this.markers.forEach((state) => {
            google.maps.event.clearInstanceListeners(state.marker);
            state.marker.setMap(null);
        });
        this.markers.clear();
        this.caseData.clear();
        this.map = undefined;
        this.onMarkerClick = undefined;
    }

    private upsertMarker(
        item: CaseItem,
        clusterer: MarkerClusterer,
    ): { markerState: CaseMarkerState; clusterDirty: boolean } {
        const iconKey = this.getIconKey(item);
        let markerState = this.markers.get(item.id);
        let clusterDirty = false;

        if (!markerState) {
            const marker = new google.maps.Marker({
                title: item.caseNumber,
                position: new google.maps.LatLng(item.latitude, item.longitude),
                icon: this.icons.getCaseIcon(item.caseType, item.status),
                optimized: true,
            });

            marker.addListener("click", () => {
                const latest = this.caseData.get(item.id);
                const position = marker.getPosition();

                if (!latest || !position || !this.onMarkerClick) {
                    return;
                }

                this.zone.run(() => this.onMarkerClick!(latest, position));
            });

            markerState = {
                marker,
                lat: item.latitude,
                lng: item.longitude,
                iconKey,
            };
            this.markers.set(item.id, markerState);
            clusterer.addMarker(marker, true);
            clusterDirty = true;
            return { markerState, clusterDirty };
        }

        if (markerState.lat !== item.latitude || markerState.lng !== item.longitude) {
            markerState.marker.setPosition(new google.maps.LatLng(item.latitude, item.longitude));
            markerState.lat = item.latitude;
            markerState.lng = item.longitude;
            clusterDirty = true;
        }

        if (markerState.iconKey !== iconKey) {
            markerState.marker.setIcon(this.icons.getCaseIcon(item.caseType, item.status));
            markerState.iconKey = iconKey;
        }

        if (markerState.marker.getTitle() !== item.caseNumber) {
            markerState.marker.setTitle(item.caseNumber);
        }

        return { markerState, clusterDirty };
    }

    private ensureCaseClusterer(): MarkerClusterer {
        if (!this.map) {
            throw new Error("MapCaseMarkerService.init must be called before rendering cases.");
        }

        if (!this.caseClusterer) {
            this.caseClusterer = new MarkerClusterer({
                map: this.map,
                algorithm: new SuperClusterAlgorithm({
                    maxZoom: 15,
                    radius: 70,
                }),
                renderer: this.caseClusterRenderer,
                onClusterClick: this.relaxedClusterClick,
            });
        }

        return this.caseClusterer;
    }

    private scheduleClusterRender(): void {
        if (this.clusterRenderTimer !== null) {
            return;
        }

        this.clusterRenderTimer = window.setTimeout(() => {
            this.clusterRenderTimer = null;
            this.caseClusterer?.render();
        }, this.clusterRenderDelayMs);
    }

    private getIconKey(item: CaseItem): string {
        return `${item.caseType}-${item.status}`;
    }

    private readonly caseClusterRenderer: Renderer = {
        render: ({ count, position }) => {
            const casesLabelText = this.ls.instant("nav.cases") || "Cases";

            return new google.maps.Marker({
                position,
                icon: this.icons.buildCaseClusterIcon(count),
                title: `${count} ${casesLabelText}`,
                optimized: true,
                zIndex: Number(google.maps.Marker.MAX_ZINDEX) + count,
            });
        },
    };

    private readonly relaxedClusterClick = (
        _event: google.maps.MapMouseEvent,
        cluster: Cluster,
        map: google.maps.Map,
    ): void => {
        const currentZoom = map.getZoom() ?? 13;
        const maxNextZoom = Math.min(currentZoom + 2, 15);

        if (cluster.bounds) {
            google.maps.event.addListenerOnce(map, "idle", () => {
                const zoom = map.getZoom();
                if (zoom !== undefined && zoom > maxNextZoom) {
                    map.setZoom(maxNextZoom);
                }
            });
            map.fitBounds(cluster.bounds, 96);
            return;
        }

        map.panTo(cluster.position);
        map.setZoom(maxNextZoom);
    };
}
