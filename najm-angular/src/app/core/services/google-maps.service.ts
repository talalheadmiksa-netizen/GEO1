import { Injectable, inject } from '@angular/core';
import { Loader, Library } from '@googlemaps/js-api-loader';
import { HttpClient } from '@angular/common/http';
import { from, switchMap } from 'rxjs';
import { AppConfigService } from './app-config.service';
@Injectable({ providedIn: 'root' })
export class GoogleMapsService {
  private readonly configService = inject(AppConfigService);
    private readonly http = inject(HttpClient);


  private mapPromise?: Promise<typeof google>;
  private loader?: Loader;

  async load(options?: { libraries?: Library[] }): Promise<typeof google> {

    if (!this.loader) {
      const cfg = await this.configService.load();

      this.loader = new Loader({
        apiKey: cfg.googleMapsApiKey,
        version: 'weekly',
        libraries: ['geometry', ...(options?.libraries ?? [])] // ✅ FIX HERE
      });
    }

    if (!this.mapPromise) {
      this.mapPromise = this.loader
        .load()
        .then(() => window.google);
    }

    return this.mapPromise;
  }

  getETA(origin: string, destination: string) {
  return from(this.configService.load()).pipe(
    switchMap(cfg =>
      this.http.get<unknown>(
        `https://maps.googleapis.com/maps/api/distancematrix/json`,
        {
          params: {
            origins: origin,
            destinations: destination,
            key: cfg.googleMapsApiKey,
          },
        }
      )
    )
  );
}
}