import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AppConfigService, LanguageService } from '../../../../core';
import { AppPageHeaderComponent, SidebarComponent } from '../../../../layout';

const DEFAULT_SIMULATOR_URL =
  'https://localhost:53482/simulator/pages/NajmGeoLocatorSimulator.html';

@Component({
  selector: 'app-simulator-page',
  standalone: true,
  imports: [CommonModule, SidebarComponent, AppPageHeaderComponent],
  templateUrl: './simulator-page.component.html',
})
export class SimulatorPageComponent implements OnInit {
  private readonly config = inject(AppConfigService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly language = inject(LanguageService);
  private readonly sanitizer = inject(DomSanitizer);

  simulatorUrl?: SafeResourceUrl;
  private simulatorPageUrl = DEFAULT_SIMULATOR_URL;

  async ngOnInit(): Promise<void> {
    const cfg = await this.config.load();
    this.simulatorPageUrl = cfg.simulatorPageUrl || DEFAULT_SIMULATOR_URL;

    this.language.lang$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((lang) => this.setSimulatorUrl(lang));
  }

  private setSimulatorUrl(lang: string): void {
    const url = new URL(this.simulatorPageUrl, window.location.href);
    url.searchParams.set('lang', lang);
    this.simulatorUrl = this.sanitizer.bypassSecurityTrustResourceUrl(url.toString());
  }
}
