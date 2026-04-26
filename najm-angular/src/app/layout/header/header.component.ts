import { CommonModule } from '@angular/common';
import { Component, HostListener, inject } from '@angular/core';
import { Router, NavigationEnd, RouterModule } from '@angular/router';
import { filter } from 'rxjs';
import { LanguageService, Lang } from '../../core/language.service';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslatePipe],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css'
})
export class HeaderComponent {
  private readonly ls = inject(LanguageService);

  isDark = false;
  openLang = false;

  get selectedLang(): string {
    return this.ls.lang$.value === 'ar' ? 'AR' : 'EN';
  }

  toggleTheme() {
    this.isDark = !this.isDark;
    document.documentElement.classList.toggle('dark', this.isDark);
  }

  setLang(lang: Lang) {
    this.ls.setLanguage(lang);
    this.openLang = false;
  }

isScrolled = false;
  menuOpen = false;
  currentRoute = '';

  constructor(public router: Router) {
    this.router.events
      .pipe(filter(e => e instanceof NavigationEnd))
      .subscribe((e: any) => {
        this.currentRoute = e.url;
      });
  }

  @HostListener('window:scroll')
  onScroll() {
    this.isScrolled = window.scrollY > 10;
  }

  toggleMenu() {
    this.menuOpen = !this.menuOpen;
  }

  isActive(path: string): boolean {
    return this.currentRoute === path;
  }
}
