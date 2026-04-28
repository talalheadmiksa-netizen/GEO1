import { Injectable, NgZone, inject } from "@angular/core";

type CoordTracker = google.maps.OverlayView & {
    dismiss(): void;
    updateLatLng(position: google.maps.LatLng): void;
};

type CoordTrackerCtor = new (
    position: google.maps.LatLng,
    zone: NgZone,
    onCoords: (x: number, y: number) => void,
) => CoordTracker;

@Injectable()
export class MapPopupTrackerService {
    private readonly zone = inject(NgZone);
    private TrackerClass?: CoordTrackerCtor;
    private activeTracker: CoordTracker | null = null;

    init(): void {
        this.TrackerClass ??= this.buildTrackerClass();
    }

    open(
        map: google.maps.Map,
        position: google.maps.LatLng,
        onCoords: (x: number, y: number) => void,
    ): void {
        if (!this.TrackerClass) {
            this.init();
        }

        this.close();
        this.activeTracker = new this.TrackerClass!(position, this.zone, onCoords);
        this.activeTracker.setMap(map);
    }

    update(position: google.maps.LatLng): void {
        this.activeTracker?.updateLatLng(position);
    }

    close(): void {
        this.activeTracker?.dismiss();
        this.activeTracker = null;
    }

    hasActiveTracker(): boolean {
        return this.activeTracker !== null;
    }

    private buildTrackerClass(): CoordTrackerCtor {
        return class extends google.maps.OverlayView {
            private readonly anchor: HTMLDivElement;
            private lastX: number | null = null;
            private lastY: number | null = null;

            constructor(
                private latLng: google.maps.LatLng,
                private readonly zone: NgZone,
                private readonly onCoords: (x: number, y: number) => void,
            ) {
                super();
                this.anchor = document.createElement("div");
                this.anchor.style.cssText = "position:absolute;width:0;height:0;overflow:visible;";
            }

            override onAdd(): void {
                this.getPanes()!.floatPane.appendChild(this.anchor);
            }

            override draw(): void {
                const projection = this.getProjection();
                if (!projection) {
                    return;
                }

                const point = projection.fromLatLngToContainerPixel(this.latLng);
                if (!point) {
                    return;
                }

                const x = Math.round(point.x);
                const y = Math.round(point.y);

                if (x === this.lastX && y === this.lastY) {
                    return;
                }

                this.lastX = x;
                this.lastY = y;
                this.zone.run(() => this.onCoords(x, y));
            }

            override onRemove(): void {
                this.anchor.remove();
            }

            updateLatLng(position: google.maps.LatLng): void {
                this.latLng = position;
                this.draw();
            }

            dismiss(): void {
                this.setMap(null);
            }
        } as unknown as CoordTrackerCtor;
    }
}
