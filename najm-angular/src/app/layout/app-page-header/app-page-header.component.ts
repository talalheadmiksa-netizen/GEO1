import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, OnDestroy, Output, SimpleChanges, inject } from '@angular/core';
import { Subject, Subscription, debounceTime } from 'rxjs';
import { LanguageService, Lang } from '../../core/language.service';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-page-header',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  templateUrl: './app-page-header.component.html',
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
