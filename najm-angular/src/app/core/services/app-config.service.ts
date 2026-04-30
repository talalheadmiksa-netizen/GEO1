import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { AppConfig } from '../../shared';

@Injectable({ providedIn: 'root' })
export class AppConfigService {
  private readonly http = inject(HttpClient);
  private config?: AppConfig;

  async load(): Promise<AppConfig> {
    if (this.config) return this.config;
    this.config = await firstValueFrom(this.http.get<AppConfig>('assets/config/app-config.json'));
    return this.config;
  }

  get snapshot(): AppConfig {
    if (!this.config) throw new Error('App config has not been loaded yet.');
    return this.config;
  }
  get apiBaseUrl(): string {
    return this.config?.apiBaseUrl ?? '';
  }

  get simulatorPageUrl(): string {
    return this.config?.simulatorPageUrl ?? '';
  }
}
