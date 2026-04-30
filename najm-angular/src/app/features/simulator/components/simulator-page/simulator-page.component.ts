import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { AppConfigService } from '../../../../core';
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
  private readonly sanitizer = inject(DomSanitizer);

  simulatorUrl?: SafeResourceUrl;

  async ngOnInit(): Promise<void> {
    const cfg = await this.config.load();
    const url = cfg.simulatorPageUrl || DEFAULT_SIMULATOR_URL;
    this.simulatorUrl = this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }
}
