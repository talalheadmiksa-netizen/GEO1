import {
  Component, Input, forwardRef, HostListener, ElementRef, inject, OnChanges
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { LanguageService } from '../../core/language.service';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-date-picker',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  providers: [{
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => DatePickerComponent),
    multi: true,
  }],
  template: `
    <div class="relative w-full">

      <!-- Trigger -->
      <button type="button" (click)="toggle()"
        class="w-full h-11 rounded-xl border bg-white flex items-center gap-2
               ltr:pl-3 ltr:pr-8 rtl:pr-3 rtl:pl-8 text-sm transition
               focus:outline-none focus:ring-2 focus:ring-[#22c55e]/20"
        [ngClass]="isOpen
          ? 'border-[#22c55e] ring-2 ring-[#22c55e]/20'
          : 'border-[var(--line)] hover:border-gray-300'">

        <img src="assets/icons/calendar.svg" class="w-4 h-4 shrink-0" alt="" />

        <span class="flex-1 truncate ltr:text-left rtl:text-right text-sm"
              [class.text-muted]="!value"
              [class.text-[var(--text)]]="!!value">
          {{ value ? formatDisplay(value) : placeholder }}
        </span>

      </button>

      <!-- Clear button -->
      <button *ngIf="value" type="button" (click)="clear()"
        class="absolute ltr:right-2 rtl:left-2 top-1/2 -translate-y-1/2
               w-5 h-5 rounded-full flex items-center justify-center text-xs
               text-muted hover:text-danger hover:bg-red-50 transition">
        ✕
      </button>

      <!-- Calendar dropdown -->
      <div *ngIf="isOpen"
        class="absolute top-full ltr:left-0 rtl:right-0 mt-2 z-[100] w-72
               bg-white rounded-2xl shadow-2xl border border-[var(--line)] p-4">

        <!-- Month navigation -->
        <div class="flex items-center justify-between mb-3">

          <button type="button" (click)="prevMonth()"
            class="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-bg transition">
            <img src="assets/icons/chevron-down.svg"
                 class="w-4 h-4 ltr:rotate-90 rtl:-rotate-90" alt="" />
          </button>

          <span class="text-sm font-bold text-[var(--text)]">{{ monthLabel() }}</span>

          <button type="button" (click)="nextMonth()"
            class="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-bg transition">
            <img src="assets/icons/chevron-down.svg"
                 class="w-4 h-4 ltr:-rotate-90 rtl:rotate-90" alt="" />
          </button>

        </div>

        <!-- Weekday headers -->
        <div class="grid grid-cols-7 mb-1">
          <div *ngFor="let n of dayNames()"
            class="text-center text-xs font-bold text-muted py-1.5">{{ n }}</div>
        </div>

        <!-- Day grid -->
        <div class="grid grid-cols-7 gap-0.5">
          <ng-container *ngFor="let day of days()">

            <div *ngIf="!day" class="h-9"></div>

            <button *ngIf="day" type="button"
              (click)="selectDay(day)"
              [disabled]="isDisabled(day)"
              class="h-9 w-full rounded-xl text-xs font-medium transition-all
                     flex items-center justify-center"
              [ngClass]="{
                'opacity-25 cursor-not-allowed text-gray-300 pointer-events-none': isDisabled(day),
                'bg-[#22c55e] text-white font-bold shadow-sm scale-105 ring-2 ring-[#22c55e]/30 ring-offset-1': isSelected(day),
                'ring-2 ring-[#22c55e]/40 text-[#16a34a] font-bold bg-[#f0fdf4]': isToday(day) && !isSelected(day) && !isDisabled(day),
                'bg-[#dcfce7] text-[#16a34a]': isInRange(day) && !isSelected(day),
                'hover:bg-bg text-[var(--text)]': !isSelected(day) && !isToday(day) && !isInRange(day) && !isDisabled(day)
              }">
              {{ day.getDate() }}
            </button>

          </ng-container>
        </div>

        <!-- Footer -->
        <div class="mt-3 pt-3 border-t border-[var(--line)]
                    flex items-center justify-between min-h-[2rem]">
          <span class="text-xs text-muted italic">
            {{ value ? formatDisplay(value) : '—' }}
          </span>
          <button *ngIf="value" type="button" (click)="clear()"
            class="text-xs text-danger hover:underline font-semibold">
            {{ 'filter.reset' | translate }}
          </button>
        </div>

      </div>

    </div>
  `
})
export class DatePickerComponent implements ControlValueAccessor, OnChanges {

  @Input() placeholder = 'Select date';
  /** Disables all days strictly before this date (YYYY-MM-DD) */
  @Input() minDate?: string;
  /** Disables all days strictly after this date (YYYY-MM-DD) */
  @Input() maxDate?: string;
  /** Start of the highlighted range (YYYY-MM-DD) — typically the other picker's value */
  @Input() rangeStart?: string;
  /** End of the highlighted range (YYYY-MM-DD) — typically the other picker's value */
  @Input() rangeEnd?: string;

  value: string = '';
  isOpen = false;
  currentMonth = new Date();

  private onChange: (v: string) => void = () => {};
  private onTouched: () => void = () => {};

  private el = inject(ElementRef);
  readonly ls = inject(LanguageService);

  @HostListener('document:click', ['$event.target'])
  onDocumentClick(target: HTMLElement): void {
    if (!this.el.nativeElement.contains(target)) {
      this.isOpen = false;
    }
  }

  ngOnChanges(): void {}

  toggle(): void {
    this.isOpen = !this.isOpen;
    if (this.isOpen && this.value) {
      this.currentMonth = new Date(this.value + 'T00:00:00');
    }
  }

  prevMonth(): void {
    this.currentMonth = new Date(
      this.currentMonth.getFullYear(),
      this.currentMonth.getMonth() - 1,
      1
    );
  }

  nextMonth(): void {
    this.currentMonth = new Date(
      this.currentMonth.getFullYear(),
      this.currentMonth.getMonth() + 1,
      1
    );
  }

  selectDay(day: Date): void {
    if (this.isDisabled(day)) return;
    const str = this.toYMD(day);
    this.value = str;
    this.onChange(str);
    this.onTouched();
    this.isOpen = false;
  }

  clear(): void {
    this.value = '';
    this.onChange('');
    this.onTouched();
  }

  monthLabel(): string {
    return this.currentMonth.toLocaleDateString(
      this.ls.isRtl ? 'ar-SA' : 'en-US',
      { month: 'long', year: 'numeric' }
    );
  }

  dayNames(): string[] {
    if (this.ls.isRtl) return ['أح', 'إث', 'ثل', 'أر', 'خم', 'جم', 'سب'];
    return ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
  }

  days(): (Date | null)[] {
    const year  = this.currentMonth.getFullYear();
    const month = this.currentMonth.getMonth();
    const first = new Date(year, month, 1).getDay();
    const total = new Date(year, month + 1, 0).getDate();
    const cells: (Date | null)[] = [];
    for (let i = 0; i < first; i++) cells.push(null);
    for (let d = 1; d <= total; d++) cells.push(new Date(year, month, d));
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }

  isSelected(day: Date): boolean {
    return !!this.value && this.toYMD(day) === this.value;
  }

  isToday(day: Date): boolean {
    const t = new Date();
    return day.getFullYear() === t.getFullYear()
        && day.getMonth()    === t.getMonth()
        && day.getDate()     === t.getDate();
  }

  isInRange(day: Date): boolean {
    if (!this.rangeStart || !this.rangeEnd) return false;
    const d    = day.getTime();
    const from = new Date(this.rangeStart + 'T00:00:00').getTime();
    const to   = new Date(this.rangeEnd   + 'T00:00:00').getTime();
    return d > from && d < to;
  }

  isDisabled(day: Date): boolean {
    const d = day.getTime();
    if (this.minDate && d < new Date(this.minDate + 'T00:00:00').getTime()) return true;
    if (this.maxDate && d > new Date(this.maxDate + 'T00:00:00').getTime()) return true;
    return false;
  }

  formatDisplay(dateStr: string): string {
    return new Date(dateStr + 'T00:00:00').toLocaleDateString(
      this.ls.isRtl ? 'ar-SA' : 'en-US',
      { day: 'numeric', month: 'short', year: 'numeric' }
    );
  }

  private toYMD(day: Date): string {
    return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
  }

  writeValue(v: string): void  { this.value = v ?? ''; }
  registerOnChange(fn: any): void  { this.onChange = fn; }
  registerOnTouched(fn: any): void { this.onTouched = fn; }
}
