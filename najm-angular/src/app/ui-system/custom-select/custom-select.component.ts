import {
  Component, Input, forwardRef, HostListener, ElementRef, inject,
  OnChanges, ViewChild, ElementRef as ElRef
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LanguageService } from '../../core/services/language.service';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { Subject, filter } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

const dropdownOpened$ = new Subject<CustomSelectComponent>();

@Component({
  selector: 'app-custom-select',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  providers: [{
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => CustomSelectComponent),
    multi: true
  }],
  templateUrl: './custom-select.component.html',
})
export class CustomSelectComponent implements ControlValueAccessor, OnChanges {
  @Input() options: any[] = [];
  @Input() labelKey = 'name';
  @Input() arabicLabelKey = '';
  @Input() valueKey?: string;
  @Input() placeholder = 'Please select';
  @Input() invalid = false;

  private readonly ls = inject(LanguageService);

  constructor() {
    dropdownOpened$.pipe(
      filter(comp => comp !== this),
      takeUntilDestroyed(),
    ).subscribe(() => this.close());
  }

  get triggerBorderClass(): string {
    if (this.isOpen) {
      return this.invalid
        ? 'border-red-400 ring-2 ring-red-100'
        : 'border-emerald-400 ring-2 ring-emerald-50';
    }
    return this.invalid
      ? 'border-red-300 hover:border-red-400'
      : 'border-gray-200 hover:border-gray-300';
  }

  @ViewChild('searchInput') searchInputRef?: ElRef<HTMLInputElement>;

  isOpen = false;
  searchQuery = '';
  value: any = null;

  private onChange: (v: any) => void = () => {};
  private onTouched: () => void = () => {};
  private el = inject(ElementRef);

  @HostListener('document:click', ['$event.target'])
  onDocumentClick(target: HTMLElement): void {
    if (!this.el.nativeElement.contains(target)) {
      this.close();
    }
  }

  ngOnChanges(): void {}

  toggle(): void {
    this.isOpen ? this.close() : this.open();
  }

  open(): void {
    dropdownOpened$.next(this);
    this.searchQuery = '';
    this.isOpen = true;
    setTimeout(() => this.searchInputRef?.nativeElement.focus(), 50);
  }

  close(): void {
    this.isOpen = false;
    this.searchQuery = '';
  }

  get filteredOptions(): any[] {
    const q = this.searchQuery.trim().toLowerCase();
    if (!q) return this.options;
    return this.options.filter(o =>
      this.getLabel(o).toLowerCase().includes(q)
    );
  }

  highlight(label: string): string {
    const q = this.searchQuery.trim();
    if (!q) return label;
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return label.replace(
      new RegExp(`(${escaped})`, 'gi'),
      '<mark class="bg-emerald-100 text-emerald-800 rounded px-0.5 not-italic">$1</mark>'
    );
  }

  selectOption(opt: any): void {
    const val = this.valueKey ? opt[this.valueKey] : opt;
    this.value = val;
    this.onChange(val);
    this.onTouched();
    this.close();
  }

  getLabel(opt: any): string {
    if (this.arabicLabelKey && this.ls.isRtl) {
      return opt?.[this.arabicLabelKey] ?? opt?.[this.labelKey] ?? String(opt);
    }
    return opt?.[this.labelKey] ?? String(opt);
  }

  private resolveLabel(opt: any): string {
    if (this.arabicLabelKey && this.ls.isRtl) {
      return opt?.[this.arabicLabelKey] ?? opt?.[this.labelKey] ?? String(opt);
    }
    return opt?.[this.labelKey] ?? String(opt);
  }

  get selectedLabel(): string {
    if (this.value === null || this.value === undefined) return '';
    if (this.valueKey) {
      const opt = this.options.find(o => o[this.valueKey!] === this.value);
      return opt ? this.resolveLabel(opt) : '';
    }
    return this.resolveLabel(this.value);
  }

  isSelected(opt: any): boolean {
    if (this.value === null || this.value === undefined) return false;
    if (this.valueKey) return opt[this.valueKey] === this.value;
    return opt === this.value;
  }

  writeValue(value: any): void { this.value = value; }
  registerOnChange(fn: any): void { this.onChange = fn; }
  registerOnTouched(fn: any): void { this.onTouched = fn; }
}
