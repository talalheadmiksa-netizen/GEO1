import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, OnDestroy, Output, SimpleChanges, inject } from '@angular/core';
import { Subject, Subscription, debounceTime } from 'rxjs';
import { LanguageService, Lang } from '../../core/language.service';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-page-header',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  template: `
    <header class="min-h-16 bg-white border-b border-gray-100 px-5 md:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0 shadow-sm relative z-20">
      <div class="min-w-0">
        <h1 class="text-lg font-bold text-gray-900 truncate">{{ titleKey | translate }}</h1>
        <p *ngIf="subtitleKey" class="text-xs text-gray-400 mt-0.5 truncate">{{ subtitleKey | translate }}</p>
      </div>

      <div class="flex items-center gap-3">
        <div class="relative w-52 md:w-64">
          <svg
            class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none rtl:left-auto rtl:right-3"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            stroke-width="2">
            <circle cx="11" cy="11" r="8"/>
            <path d="m21 21-4.35-4.35"/>
          </svg>

          <input
            type="text"
            [placeholder]="ls.instant(searchPlaceholderKey)"
            [value]="value"
            (input)="onSearchInput($event)"
            class="w-full h-10 pl-9 pr-9 text-sm bg-gray-50 border border-gray-200 rounded-xl
                   outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-50
                   transition-all duration-200 text-gray-700 placeholder-gray-400
                   rtl:pl-9 rtl:pr-9" />

          <button
            *ngIf="value"
            type="button"
            (click)="clearSearch()"
            class="absolute right-2.5 top-1/2 -translate-y-1/2 h-5 w-5 rounded-md
                   text-gray-400 hover:text-gray-600 hover:bg-gray-100 flex items-center justify-center
                   rtl:right-auto rtl:left-2.5">
            <img src="assets/icons/x-close-gray.svg" class="w-3 h-3" alt="" />
          </button>
        </div>

        <div class="relative" (mouseenter)="openLang = true" (mouseleave)="openLang = false">
          <button
            type="button"
            class="h-10 flex items-center gap-1.5 px-3 text-sm text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all duration-200">
            <svg class="w-4 h-4 text-gray-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/>
              <path d="M2 12h20"/>
              <path d="M12 2a15.3 15.3 0 0 1 0 20"/>
              <path d="M12 2a15.3 15.3 0 0 0 0 20"/>
            </svg>
            {{ (ls.lang$ | async) === 'ar' ? 'AR' : 'EN' }}
            <svg class="w-3 h-3 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-width="2" d="M19 9l-7 7-7-7"/>
            </svg>
          </button>

          <div class="absolute top-full left-0 w-full h-2"></div>
          <div
            *ngIf="openLang"
            class="absolute top-full right-0 rtl:right-auto rtl:left-0 mt-2 bg-white border border-gray-100 rounded-xl shadow-lg py-1 w-32 z-50">
            <button
              type="button"
              (click)="setLang('en')"
              class="flex items-center w-full px-3 py-2 text-sm hover:bg-gray-50 transition"
              [class.text-emerald-600]="(ls.lang$ | async) === 'en'"
              [class.font-semibold]="(ls.lang$ | async) === 'en'">
              {{ 'common.english' | translate }}
            </button>
            <button
              type="button"
              (click)="setLang('ar')"
              class="flex items-center w-full px-3 py-2 text-sm hover:bg-gray-50 transition"
              [class.text-emerald-600]="(ls.lang$ | async) === 'ar'"
              [class.font-semibold]="(ls.lang$ | async) === 'ar'">
              {{ 'common.arabic' | translate }}
            </button>
          </div>
        </div>
      </div>
    </header>
  `,
})
export class AppPageHeaderComponent implements OnChanges, OnDestroy {
  readonly ls = inject(LanguageService);

  @Input({ required: true }) titleKey = '';
  @Input() subtitleKey = '';
  @Input() searchPlaceholderKey = 'common.search';
  @Input() searchValue = '';

  @Output() search = new EventEmitter<string>();

  openLang = false;
  value = '';

  private readonly searchSubject = new Subject<string>();
  private readonly searchSub: Subscription;

  constructor() {
    this.searchSub = this.searchSubject
      .pipe(debounceTime(300))
      .subscribe(value => this.search.emit(value));
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['searchValue'] && this.searchValue !== this.value) {
      this.value = this.searchValue ?? '';
    }
  }

  ngOnDestroy(): void {
    this.searchSub.unsubscribe();
  }

  onSearchInput(event: Event): void {
    this.value = (event.target as HTMLInputElement).value;
    this.searchSubject.next(this.value);
  }

  clearSearch(): void {
    this.value = '';
    this.searchSubject.next('');
  }

  setLang(lang: Lang): void {
    this.ls.setLanguage(lang);
    this.openLang = false;
  }
}
