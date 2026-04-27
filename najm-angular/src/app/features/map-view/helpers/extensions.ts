export function createRotatingMarkerClass() {
  return class RotatingMarker extends google.maps.OverlayView {
    private readonly div: HTMLImageElement;
    private labelEl: HTMLDivElement | null = null;
    private position: google.maps.LatLng;
    private currentRotation = 0;
    private renderedRotation = 0;
    private visible = true;
    private lastPixelX: number | null = null;
    private lastPixelY: number | null = null;
    private labelText: string | null = null;
    private labelClass: string | null = null;

    constructor(
      position: google.maps.LatLng,
      private iconUrl: string,
      private readonly size: number = 32,
    ) {
      super();
      this.position = position;

      this.div = document.createElement("img");
      this.div.src = iconUrl;
      this.div.style.position = "absolute";
      this.div.style.width = `${size}px`;
      this.div.style.height = `${size}px`;
      this.div.style.transformOrigin = "center center";
      this.div.style.transition = "transform 120ms linear";
      this.div.style.willChange = "transform";
      this.div.style.cursor = "pointer";
      this.div.draggable = false;
    }

    override onAdd(): void {
      const pane = this.getPanes()!.overlayMouseTarget;
      pane.appendChild(this.div);
      if (this.labelEl) {
        pane.appendChild(this.labelEl);
      }
      this.applyVisibility();
      this.draw();
    }

    override draw(): void {
      if (!this.visible) {
        return;
      }

      const projection = this.getProjection();
      if (!projection) {
        return;
      }

      const pos = projection.fromLatLngToDivPixel(this.position);
      if (!pos) {
        return;
      }

      if (this.lastPixelX === pos.x && this.lastPixelY === pos.y) {
        return;
      }

      this.lastPixelX = pos.x;
      this.lastPixelY = pos.y;

      const half = this.size / 2;
      this.div.style.left = `${pos.x - half}px`;
      this.div.style.top = `${pos.y - half}px`;

      if (this.labelEl) {
        this.labelEl.style.left = `${pos.x + half - 6}px`;
        this.labelEl.style.top = `${pos.y - half - 4}px`;
      }
    }

    override onRemove(): void {
      this.div.remove();
      this.labelEl?.remove();
      this.lastPixelX = null;
      this.lastPixelY = null;
    }

    getPosition(): google.maps.LatLng {
      return this.position;
    }

    setPosition(latLng: google.maps.LatLng): void {
      this.position = latLng;
      this.lastPixelX = null;
      this.lastPixelY = null;
      if (this.visible) {
        this.draw();
      }
    }

    setIconUrl(url: string): void {
      if (this.iconUrl === url) {
        return;
      }

      this.iconUrl = url;
      this.div.src = url;
    }

    getVisible(): boolean {
      return this.visible;
    }

    setVisible(visible: boolean): void {
      if (this.visible === visible) {
        return;
      }

      this.visible = visible;
      this.applyVisibility();
      if (visible) {
        this.draw();
      }
    }

    setLabel(label: google.maps.MarkerLabel | null): void {
      if (!label) {
        this.labelEl?.remove();
        this.labelEl = null;
        this.labelText = null;
        this.labelClass = null;
        return;
      }

      const nextClass = label.className ?? "";
      if (this.labelText === label.text && this.labelClass === nextClass) {
        return;
      }

      if (!this.labelEl) {
        this.labelEl = document.createElement("div");
        this.labelEl.style.position = "absolute";
        this.labelEl.style.pointerEvents = "none";
        const panes = this.getPanes();
        if (panes) {
          panes.overlayMouseTarget.appendChild(this.labelEl);
        }
      }

      this.labelText = label.text;
      this.labelClass = nextClass;
      this.labelEl.textContent = label.text;
      this.labelEl.className = nextClass;
      this.labelEl.style.position = "absolute";
      this.labelEl.style.pointerEvents = "none";

      if (this.visible) {
        this.draw();
      }
    }

    setRotation(target: number): void {
      const normalizedTarget = normalizeDegrees(target);
      const delta = shortestAngleDelta(this.currentRotation, normalizedTarget);

      if (Math.abs(delta) < 0.2) {
        return;
      }

      this.currentRotation = normalizedTarget;
      this.renderedRotation += delta;
      this.div.style.transform = `rotate(${this.renderedRotation}deg)`;
    }

    addClickListener(handler: () => void): void {
      this.div.addEventListener("mousedown", (event) => event.stopPropagation());
      this.div.addEventListener("click", (event) => {
        event.stopPropagation();
        handler();
      });
    }

    private applyVisibility(): void {
      const display = this.visible ? "" : "none";
      this.div.style.display = display;
      if (this.labelEl) {
        this.labelEl.style.display = display;
      }
    }
  };
}

function normalizeDegrees(value: number): number {
  return ((value % 360) + 360) % 360;
}

function shortestAngleDelta(from: number, to: number): number {
  return ((to - from + 540) % 360) - 180;
}
