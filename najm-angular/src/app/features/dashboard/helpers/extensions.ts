export function createRotatingMarkerClass() {
  return class RotatingMarker extends google.maps.OverlayView {
    private readonly container: HTMLDivElement;
    private readonly img: HTMLImageElement;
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
      private readonly size = 32,
    ) {
      super();
      this.position = position;

      this.container = document.createElement('div');
      this.container.style.position = 'absolute';
      this.container.style.width = `${size}px`;
      this.container.style.height = `${size}px`;
      this.container.style.cursor = 'pointer';

      this.img = document.createElement('img');
      this.img.src = iconUrl;
      this.img.style.position = 'absolute';
      this.img.style.left = '0';
      this.img.style.top = '0';
      this.img.style.width = `${size}px`;
      this.img.style.height = `${size}px`;
      this.img.style.transformOrigin = 'center center';
      this.img.style.transition = 'transform 120ms linear';
      this.img.style.willChange = 'transform';
      this.img.draggable = false;

      this.container.appendChild(this.img);
    }

    override onAdd(): void {
      const pane = this.getPanes()!.overlayMouseTarget;
      pane.appendChild(this.container);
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
      this.container.style.left = `${pos.x - half}px`;
      this.container.style.top = `${pos.y - half}px`;
    }

    override onRemove(): void {
      this.container.remove();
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
      this.img.src = url;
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

      const nextClass = label.className ?? '';
      if (this.labelText === label.text && this.labelClass === nextClass) {
        return;
      }

      if (!this.labelEl) {
        this.labelEl = document.createElement('div');
        this.labelEl.style.position = 'absolute';
        this.labelEl.style.pointerEvents = 'none';
        this.labelEl.style.top = '-4px';
        this.labelEl.style.right = '-6px';
        this.labelEl.style.zIndex = '2';
        this.container.appendChild(this.labelEl);
      }

      this.labelText = label.text;
      this.labelClass = nextClass;
      this.labelEl.textContent = label.text;
      this.labelEl.className = nextClass;
      this.labelEl.style.position = 'absolute';
      this.labelEl.style.pointerEvents = 'none';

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
      this.img.style.transform = `rotate(${this.renderedRotation}deg)`;
    }

    addClickListener(handler: () => void): void {
      this.container.addEventListener('mousedown', (event) => event.stopPropagation());
      this.container.addEventListener('click', (event) => {
        event.stopPropagation();
        handler();
      });
    }

    addRightClickListener(handler: (event: MouseEvent) => void): void {
      this.container.addEventListener('contextmenu', (event) => {
        event.preventDefault();
        event.stopPropagation();
        handler(event);
      });
    }

    private applyVisibility(): void {
      const display = this.visible ? '' : 'none';
      this.container.style.display = display;
    }
  };
}

function normalizeDegrees(value: number): number {
  return ((value % 360) + 360) % 360;
}

function shortestAngleDelta(from: number, to: number): number {
  return ((to - from + 540) % 360) - 180;
}
