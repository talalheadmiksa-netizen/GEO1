import { CommonModule } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  ViewChild,
  inject,
} from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AppConfigService, LanguageService, ThemeService } from '../../../../core';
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
  private readonly theme = inject(ThemeService);
  private readonly sanitizer = inject(DomSanitizer);

  @ViewChild('simulatorIframe') simulatorIframe?: ElementRef<HTMLIFrameElement>;

  simulatorUrl?: SafeResourceUrl;
  private simulatorPageUrl = DEFAULT_SIMULATOR_URL;

  async ngOnInit(): Promise<void> {
    const cfg = await this.config.load();
    this.simulatorPageUrl = cfg.simulatorPageUrl || DEFAULT_SIMULATOR_URL;

    // Build the iframe URL once with the initial theme (avoids iframe reload on theme toggle)
    this.language.lang$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((lang) => this.setSimulatorUrl(lang));

    // Send theme changes to the iframe via postMessage (no reload needed)
    this.theme.theme$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((currentTheme) => this.postThemeToIframe(currentTheme));
  }

  private setSimulatorUrl(lang: string): void {
    const url = new URL(this.simulatorPageUrl, window.location.href);
    url.searchParams.set('lang', lang);
    url.searchParams.set('theme', this.theme.current);
    this.simulatorUrl = this.sanitizer.bypassSecurityTrustResourceUrl(
      url.toString(),
    );
  }

  private postThemeToIframe(currentTheme: string): void {
    const iframe = this.simulatorIframe?.nativeElement;
    if (iframe?.contentWindow) {
      iframe.contentWindow.postMessage(
        { type: 'najm-theme-change', theme: currentTheme },
        '*',
      );
    }
  }
}
