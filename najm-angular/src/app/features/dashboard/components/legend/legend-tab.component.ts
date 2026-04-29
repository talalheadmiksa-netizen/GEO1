import { Component, signal, HostListener, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LanguageService } from '../../../../core';
import { TranslatePipe } from '../../../../shared';

@Component({
  selector: 'app-legend-tab',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  templateUrl: './legend-tab.component.html',
})
export class LegendTabComponent {
  open = signal(false);
  readonly ls = inject(LanguageService);

  toggle(): void {
    this.open.update((v) => !v);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!(event.target as HTMLElement).closest('app-legend-tab')) {
      this.open.set(false);
    }
  }
}
