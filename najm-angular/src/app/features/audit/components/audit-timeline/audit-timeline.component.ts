import { ChangeDetectionStrategy, Component, effect, input, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';

import { TranslatePipe, UtcToLocalDatePipe } from '../../../../shared';
import { AuditTimelineEventDto, DisplayEvent } from '../../utils/audit.util';

@Component({
  selector: 'app-audit-timeline',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, DatePipe, TranslatePipe , UtcToLocalDatePipe],
  templateUrl: './audit-timeline.component.html',
})
export class AuditTimelineComponent {
  events = input<DisplayEvent[]>([]);
  filteredTotal = input(0);
  loading = input(false);
  isRtl = input(false);

  expandedCards = signal<Record<number, boolean>>({});

  // Reset expanded state whenever the event list is replaced
  private readonly _reset = effect(
    () => {
      this.events();
      this.expandedCards.set({});
    },
    { allowSignalWrites: true },
  );

  toggleCard(id: number): void {
    this.expandedCards.update((m) => ({
      ...m,
      [id]: !m[id],
    }));
  }

  trackByEventId(_: number, event: AuditTimelineEventDto): number {
    return event.auditTrailId;
  }

  trackByEntryLabel(_: number, entry: { label: string }): string {
    return entry.label;
  }

  trackBySkeleton(_: number, item: number): number {
    return item;
  }
}
