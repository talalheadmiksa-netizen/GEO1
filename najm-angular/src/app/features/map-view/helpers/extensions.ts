export function createRotatingMarkerClass() {
  return class RotatingMarker extends google.maps.OverlayView {
    private div: HTMLImageElement;
    private labelEl: HTMLDivElement | null = null;
    private position: google.maps.LatLng;
    private currentRotation = 0;
    private targetRotation = 0;
    private rotationFrame: number | null = null;
    private visible = true;

    constructor(
      position: google.maps.LatLng,
      private iconUrl: string,
      private readonly size: number = 32
    ) {
      super();
      this.position = position;

      this.div = document.createElement("img");
      this.div.src = iconUrl;
      this.div.style.position = "absolute";
      this.div.style.width = `${size}px`;
      this.div.style.height = `${size}px`;
      this.div.style.transformOrigin = "center center";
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
    }

    override draw(): void {
      const projection = this.getProjection();
      if (!projection) return;
      const pos = projection.fromLatLngToDivPixel(this.position);
      if (!pos) return;
      const half = this.size / 2;
      this.div.style.left = `${pos.x - half}px`;
      this.div.style.top = `${pos.y - half}px`;
      if (this.labelEl) {
        // Mirror Google's labelOrigin: Point(30, 3) — top-right corner of icon
        this.labelEl.style.left = `${pos.x + half - 6}px`;
        this.labelEl.style.top = `${pos.y - half - 4}px`;
      }
    }

    override onRemove(): void {
      this.div.remove();
      this.labelEl?.remove();
      if (this.rotationFrame) {
        cancelAnimationFrame(this.rotationFrame);
        this.rotationFrame = null;
      }
    }

    getPosition(): google.maps.LatLng {
      return this.position;
    }

    setPosition(latLng: google.maps.LatLng): void {
      this.position = latLng;
      this.draw();
    }

    setIconUrl(url: string): void {
      this.div.src = url;
    }

    getVisible(): boolean {
      return this.visible;
    }

    setVisible(visible: boolean): void {
      this.visible = visible;
      this.applyVisibility();
    }

    setLabel(label: google.maps.MarkerLabel | null): void {
      if (!label) {
        this.labelEl?.remove();
        this.labelEl = null;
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

      this.labelEl.textContent = label.text;
      // className carries the badge colour class from styles.css
      this.labelEl.className = label.className ?? "";
      this.labelEl.style.position = "absolute";
      this.labelEl.style.pointerEvents = "none";
      this.draw();
    }

    private applyVisibility(): void {
      const display = this.visible ? "" : "none";
      this.div.style.display = display;
      if (this.labelEl) {
        this.labelEl.style.display = display;
      }
    }

    setRotation(target: number): void {
      this.targetRotation = target;
      if (this.rotationFrame) return;

      const animate = () => {
        const diff = ((this.targetRotation - this.currentRotation + 540) % 360) - 180;
        this.currentRotation += diff * 0.15;
        this.div.style.transform = `rotate(${this.currentRotation}deg)`;

        if (Math.abs(diff) > 0.5) {
          this.rotationFrame = requestAnimationFrame(animate);
        } else {
          this.currentRotation = this.targetRotation;
          this.div.style.transform = `rotate(${this.currentRotation}deg)`;
          this.rotationFrame = null;
        }
      };

      this.rotationFrame = requestAnimationFrame(animate);
    }

    addClickListener(handler: () => void): void {
      this.div.addEventListener("mousedown", (e) => e.stopPropagation());
      this.div.addEventListener("click", (e) => {
        e.stopPropagation();
        handler();
      });
    }
  };
}
