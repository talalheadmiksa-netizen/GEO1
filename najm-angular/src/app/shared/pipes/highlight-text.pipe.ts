import { Pipe, PipeTransform, inject } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

@Pipe({
  name: 'highlightText',
  standalone: true,
})
export class HighlightTextPipe implements PipeTransform {
  private readonly sanitizer = inject(DomSanitizer);
  private readonly markOpen =
    '<mark style="background-color:#bbf7d0;color:#064e3b;border:1px solid #11a36a;border-radius:5px;padding:0 3px;font-weight:800;font-style:normal;box-shadow:0 0 0 2px rgba(17,163,106,0.14),0 1px 4px rgba(17,163,106,0.22);">';

  transform(value: unknown, query: string | null | undefined): SafeHtml {
    const text = this.escapeHtml(String(value ?? ''));
    const terms = String(query ?? '')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((term) => this.escapeRegex(term))
      .sort((a, b) => b.length - a.length);

    if (!terms.length) {
      return this.sanitizer.bypassSecurityTrustHtml(text);
    }

    const highlighted = text.replace(
      new RegExp(`(${terms.join('|')})`, 'giu'),
      `${this.markOpen}$1</mark>`,
    );

    return this.sanitizer.bypassSecurityTrustHtml(highlighted);
  }

  private escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  private escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}
