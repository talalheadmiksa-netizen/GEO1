import { Injectable, inject } from '@angular/core';
import { Loader } from '@googlemaps/js-api-loader';
import { AppConfigService } from './app-config.service';

@Injectable({ providedIn: 'root' })
export class GoogleMapsService {
  private readonly configService = inject(AppConfigService);
  private mapPromise?: Promise<typeof google>;

  async load(): Promise<typeof google> {
    if (!this.mapPromise) {
      const cfg = await this.configService.load();
      const loader = new Loader({ apiKey: cfg.googleMapsApiKey, version: 'weekly' });
      this.mapPromise = loader.importLibrary('maps').then(() => window.google);
    }
    return this.mapPromise;
  }
}
