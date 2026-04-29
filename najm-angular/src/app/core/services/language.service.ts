import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject } from 'rxjs';

export type Lang = 'en' | 'ar';

@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly http = inject(HttpClient);

  readonly lang$ = new BehaviorSubject<Lang>((localStorage.getItem('lang') as Lang) ?? 'en');

  readonly translations$ = new BehaviorSubject<Record<string, unknown>>({});

  init(): Promise<void> {
    return new Promise<void>((resolve) => {
      this.applyDir(this.lang$.value);
      this.http.get<Record<string, unknown>>(`assets/i18n/${this.lang$.value}.json`).subscribe({
        next: (t) => {
          this.translations$.next(t);
          resolve();
        },
        error: () => resolve(),
      });
    });
  }

  setLanguage(lang: Lang): void {
    localStorage.setItem('lang', lang);
    this.lang$.next(lang);
    this.applyDir(lang);
    this.http
      .get<Record<string, unknown>>(`assets/i18n/${lang}.json`)
      .subscribe((t) => this.translations$.next(t));
  }

  private applyDir(lang: Lang): void {
    const dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.setAttribute('dir', dir);
    document.documentElement.setAttribute('lang', lang);
  }

  instant(key: string): string {
    const parts = key.split('.');
    let node: unknown = this.translations$.value;
    for (const part of parts) {
      node = (node as Record<string, unknown>)?.[part];
      if (node === undefined) return key;
    }
    return typeof node === 'string' ? node : key;
  }

  get isRtl(): boolean {
    return this.lang$.value === 'ar';
  }
}
