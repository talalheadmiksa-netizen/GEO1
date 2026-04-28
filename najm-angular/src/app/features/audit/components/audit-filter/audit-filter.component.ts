import { ChangeDetectionStrategy, Component, input, model, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { CustomSelectComponent } from '../../../../ui-system/custom-select/custom-select.component';
import { DatePickerComponent } from '../../../../ui-system/date-picker/date-picker.component';
import { TranslatePipe } from '../../../../shared/pipes/translate.pipe';
import { FilterValues } from '../../utils/audit.util';

@Component({
  selector: 'app-audit-filter',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, CustomSelectComponent, DatePickerComponent, TranslatePipe],
  templateUrl: './audit-filter.component.html',
})
export class AuditFilterComponent {

  // ── Inputs from parent ─────────────────────────────────────
  entityTypes        = input.required<{ name: string; nameAr: string; id: number }[]>();
  entityTypesOptions = input<{ id: string; name: string }[]>([]);
  eventTypes         = input<any[]>([]);
  loadingOptions     = input(false);
  loading            = input(false);
  errorMessage       = input('');

  // Two-way: synced with parent's selectedEventType signal for live client-side filtering
  selectedEventType  = model('');

  // ── Outputs ────────────────────────────────────────────────
  load             = output<FilterValues>();
  reset            = output<void>();
  entityTypeChange = output<number>(); // parent fetches entity options on change

  // ── Internal form state ────────────────────────────────────
  entityType: number | null = null;
  entityId   = '';
  fromDate   = '';
  toDate     = '';

  onEntityTypeChange(value: number): void {
    this.entityType = value;
    this.entityId   = '';
    this.entityTypeChange.emit(value);
  }

  onLoad(): void {
    this.load.emit({
      entityType:        this.entityType as number,
      entityId:          this.entityId,
      fromDate:          this.fromDate,
      toDate:            this.toDate,
      selectedEventType: this.selectedEventType(),
    });
  }

  onReset(): void {
    this.entityType = null;
    this.entityId   = '';
    this.fromDate   = '';
    this.toDate     = '';
    this.selectedEventType.set('');
    this.reset.emit();
  }
}
