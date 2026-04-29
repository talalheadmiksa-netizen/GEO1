import { Component, Input, forwardRef, HostListener, ElementRef, inject } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { LanguageService } from '../../core/services/language.service';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-date-picker',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DatePickerComponent),
      multi: true,
    },
  ],
  templateUrl: './date-picker.component.html',
})
export class DatePickerComponent implements ControlValueAccessor {
  @Input() placeholder = 'Select date';
  @Input() minDate?: string;
  @Input() maxDate?: string;
  @Input() rangeStart?: string;
  @Input() rangeEnd?: string;

  value = '';
  isOpen = false;
  currentMonth = new Date();

  private onChange: (v: string) => void = (_: string) => undefined;
  private onTouched: () => void = () => undefined;

  private el = inject(ElementRef);
  readonly ls = inject(LanguageService);

  @HostListener('document:click', ['$event.target'])
  onDocumentClick(target: HTMLElement): void {
    if (!this.el.nativeElement.contains(target)) {
      this.isOpen = false;
    }
  }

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
      1,
    );
  }

  nextMonth(): void {
    this.currentMonth = new Date(
      this.currentMonth.getFullYear(),
      this.currentMonth.getMonth() + 1,
      1,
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
    return this.currentMonth.toLocaleDateString(this.ls.isRtl ? 'ar-SA' : 'en-US', {
      month: 'long',
      year: 'numeric',
    });
  }

  dayNames(): string[] {
    if (this.ls.isRtl) return ['أح', 'إث', 'ثل', 'أر', 'خم', 'جم', 'سب'];
    return ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
  }

  days(): (Date | null)[] {
    const year = this.currentMonth.getFullYear();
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
    return (
      day.getFullYear() === t.getFullYear() &&
      day.getMonth() === t.getMonth() &&
      day.getDate() === t.getDate()
    );
  }

  isInRange(day: Date): boolean {
    if (!this.rangeStart || !this.rangeEnd) return false;
    const d = day.getTime();
    const from = new Date(this.rangeStart + 'T00:00:00').getTime();
    const to = new Date(this.rangeEnd + 'T00:00:00').getTime();
    return d > from && d < to;
  }

  isDisabled(day: Date): boolean {
    const d = day.getTime();
    if (this.minDate && d < new Date(this.minDate + 'T00:00:00').getTime()) return true;
    if (this.maxDate && d > new Date(this.maxDate + 'T00:00:00').getTime()) return true;
    return false;
  }

  formatDisplay(dateStr: string): string {
    return new Date(dateStr + 'T00:00:00').toLocaleDateString(this.ls.isRtl ? 'ar-SA' : 'en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }

  private toYMD(day: Date): string {
    return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
  }

  writeValue(v: string): void {
    this.value = v ?? '';
  }
  registerOnChange(fn: (v: string) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
}
