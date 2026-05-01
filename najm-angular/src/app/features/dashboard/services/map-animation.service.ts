import { Injectable, NgZone, inject } from '@angular/core';

/**
 * Options for smooth map transitions
 */
export interface SmoothTransitionOptions {
  /** Target center position */
  center: google.maps.LatLngLiteral;
  /** Target zoom level */
  zoom: number;
  /** Animation duration in milliseconds (default: 700) */
  duration?: number;
}

/**
 * Service for smooth map animations without flickering.
 * Uses requestAnimationFrame for buttery-smooth transitions.
 */
@Injectable()
export class MapAnimationService {
  private readonly zone = inject(NgZone);
  private map?: google.maps.Map;
  private animationRaf: number | null = null;
  private isAnimating = false;

  init(map: google.maps.Map): void {
    this.map = map;
  }

  /**
   * Smoothly transitions the map to a new center and zoom level.
   * Combines pan and zoom into a single smooth animation to prevent flickering.
   */
  smoothTransition(options: SmoothTransitionOptions): Promise<void> {
    return new Promise((resolve) => {
      if (!this.map) {
        resolve();
        return;
      }

      // Cancel any ongoing animation
      this.cancelAnimation();

      const duration = options.duration ?? 700;
      const startTime = performance.now();

      // Get current state
      const startCenter = this.map.getCenter();
      const startZoom = this.map.getZoom() ?? 13;

      if (!startCenter) {
        // Fallback to direct set if no current center
        this.map.setCenter(options.center);
        this.map.setZoom(options.zoom);
        resolve();
        return;
      }

      const startLat = startCenter.lat();
      const startLng = startCenter.lng();
      const targetLat = options.center.lat;
      const targetLng = options.center.lng;
      const targetZoom = options.zoom;

      // Check if we're already at the target
      const latDiff = Math.abs(startLat - targetLat);
      const lngDiff = Math.abs(startLng - targetLng);
      const zoomDiff = Math.abs(startZoom - targetZoom);

      if (latDiff < 0.00001 && lngDiff < 0.00001 && zoomDiff < 0.01) {
        resolve();
        return;
      }

      this.isAnimating = true;

      const animate = (currentTime: number): void => {
        if (!this.map || !this.isAnimating) {
          this.isAnimating = false;
          resolve();
          return;
        }

        const elapsed = currentTime - startTime;
        const progress = Math.min(1, elapsed / duration);

        // Use easeInOutCubic for natural acceleration and deceleration
        const eased = this.easeInOutCubic(progress);

        // Interpolate center
        const currentLat = startLat + (targetLat - startLat) * eased;
        const currentLng = startLng + (targetLng - startLng) * eased;

        // Interpolate zoom
        const currentZoom = startZoom + (targetZoom - startZoom) * eased;

        // Apply changes - use moveCamera for atomic update when available
        if (typeof (this.map as any).moveCamera === 'function') {
          (this.map as any).moveCamera({
            center: { lat: currentLat, lng: currentLng },
            zoom: currentZoom,
          });
        } else {
          // Fallback: set center and zoom together
          // Setting center first, then zoom in same frame reduces flicker
          this.map.setCenter({ lat: currentLat, lng: currentLng });
          this.map.setZoom(currentZoom);
        }

        if (progress < 1) {
          this.animationRaf = requestAnimationFrame(animate);
        } else {
          this.isAnimating = false;
          this.animationRaf = null;
          resolve();
        }
      };

      this.zone.runOutsideAngular(() => {
        this.animationRaf = requestAnimationFrame(animate);
      });
    });
  }

  /**
   * Smoothly pans to a position without changing zoom.
   */
  smoothPanTo(center: google.maps.LatLngLiteral, duration?: number): Promise<void> {
    if (!this.map) {
      return Promise.resolve();
    }

    return this.smoothTransition({
      center,
      zoom: this.map.getZoom() ?? 13,
      duration,
    });
  }

  /**
   * Smoothly zooms to a level without changing center.
   */
  smoothZoomTo(zoom: number, duration?: number): Promise<void> {
    if (!this.map) {
      return Promise.resolve();
    }

    const center = this.map.getCenter();
    if (!center) {
      return Promise.resolve();
    }

    return this.smoothTransition({
      center: { lat: center.lat(), lng: center.lng() },
      zoom,
      duration,
    });
  }

  /**
   * Smoothly fits the map to bounds with optional padding.
   */
  smoothFitBounds(
    bounds: google.maps.LatLngBounds,
    padding?: number | google.maps.Padding,
    duration?: number,
  ): Promise<void> {
    if (!this.map) {
      return Promise.resolve();
    }

    // Calculate the target center and zoom for the bounds
    const mapDiv = this.map.getDiv();
    const mapWidth = mapDiv.offsetWidth;
    const mapHeight = mapDiv.offsetHeight;

    // Apply padding
    let paddingTop = 0, paddingRight = 0, paddingBottom = 0, paddingLeft = 0;
    if (typeof padding === 'number') {
      paddingTop = paddingRight = paddingBottom = paddingLeft = padding;
    } else if (padding) {
      paddingTop = padding.top ?? 0;
      paddingRight = padding.right ?? 0;
      paddingBottom = padding.bottom ?? 0;
      paddingLeft = padding.left ?? 0;
    }

    const effectiveWidth = mapWidth - paddingLeft - paddingRight;
    const effectiveHeight = mapHeight - paddingTop - paddingBottom;

    if (effectiveWidth <= 0 || effectiveHeight <= 0) {
      return Promise.resolve();
    }

    // Calculate center
    const ne = bounds.getNorthEast();
    const sw = bounds.getSouthWest();
    const centerLat = (ne.lat() + sw.lat()) / 2;
    const centerLng = (ne.lng() + sw.lng()) / 2;

    // Calculate zoom level
    const latSpan = ne.lat() - sw.lat();
    const lngSpan = ne.lng() - sw.lng();

    // World dimensions at zoom 0
    const WORLD_DIM = { height: 256, width: 256 };
    const ZOOM_MAX = 21;

    const latZoom = this.calculateZoomForSpan(latSpan, effectiveHeight, WORLD_DIM.height);
    const lngZoom = this.calculateZoomForSpan(lngSpan, effectiveWidth, WORLD_DIM.width);

    const zoom = Math.min(latZoom, lngZoom, ZOOM_MAX);

    return this.smoothTransition({
      center: { lat: centerLat, lng: centerLng },
      zoom: Math.floor(zoom),
      duration,
    });
  }

  /**
   * Cancels any ongoing animation.
   */
  cancelAnimation(): void {
    this.isAnimating = false;
    if (this.animationRaf !== null) {
      cancelAnimationFrame(this.animationRaf);
      this.animationRaf = null;
    }
  }

  /**
   * Checks if an animation is currently in progress.
   */
  isAnimationInProgress(): boolean {
    return this.isAnimating;
  }

  destroy(): void {
    this.cancelAnimation();
    this.map = undefined;
  }

  // ── Private helpers ────────────────────────────────────────────────────────

  /**
   * Easing function: easeInOutCubic for smooth acceleration and deceleration
   * This creates a more natural, realistic camera movement
   */
  private easeInOutCubic(t: number): number {
    return t < 0.5
      ? 4 * t * t * t
      : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  /**
   * Calculate zoom level for a given span
   */
  private calculateZoomForSpan(span: number, dimension: number, worldDim: number): number {
    if (span <= 0) return 21;
    const fraction = dimension / worldDim;
    const zoom = Math.log2(fraction * 360 / span);
    return zoom;
  }
}
