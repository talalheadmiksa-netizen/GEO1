import { Component, Input, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NgxSkeletonLoaderModule } from 'ngx-skeleton-loader';
import { LanguageService } from '../../../../core/language.service';
import { DashboardMetrics } from '../../../../shared/models/domain.models';
import { TranslatePipe } from '../../../../shared/pipes/translate.pipe';


@Component({
  selector: 'app-dashboard-cards',
  standalone: true,
  imports: [CommonModule, NgxSkeletonLoaderModule, TranslatePipe],
  templateUrl: './dashboard-cards.component.html'
})
export class DashboardCardsComponent {
  @Input({ required: true }) metrics!: DashboardMetrics;
  @Input() loading = false;

  readonly ls = inject(LanguageService);

  formatSeconds(seconds: number): string {
    const minutes = Math.round(seconds / 60);
    return `${minutes} ${this.ls.instant('details.min')}`;
  }
}
