export function createRotatingMarkerClass() {
  return class RotatingMarker extends google.maps.OverlayView {
    private div: HTMLImageElement;

    private position: google.maps.LatLng;

    private currentRotation = 0;
    private targetRotation = 0;
    private rotationFrame: number | null = null;

    constructor(
      position: google.maps.LatLng,
      private map: google.maps.Map,
      private iconUrl: string
    ) {
      super();
      this.position = position;

      this.div = document.createElement("img");
      this.div.src = iconUrl;
      this.div.style.position = "absolute";
      this.div.style.width = "40px";
      this.div.style.height = "40px";
      this.div.style.transformOrigin = "center center";
      this.div.style.cursor = "pointer";
    }

    override onAdd(): void {
      this.getPanes()!.overlayLayer.appendChild(this.div);
    }

    override draw(): void {
      const projection = this.getProjection();
      const pos = projection.fromLatLngToDivPixel(this.position);

      if (pos) {
        this.div.style.left = pos.x - 20 + "px";
        this.div.style.top = pos.y - 20 + "px";
      }
    }

    override onRemove(): void {
      this.div.remove();
      if (this.rotationFrame) cancelAnimationFrame(this.rotationFrame);
    }

    setPosition(latLng: google.maps.LatLng) {
      this.position = latLng;
      this.draw();
    }

    setRotation(target: number) {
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

    addClickListener(handler: () => void) {
      this.div.addEventListener("click", handler);
    }
  };
}