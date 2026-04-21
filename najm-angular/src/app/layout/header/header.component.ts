import { CommonModule } from '@angular/common';
import { Component, HostListener } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css'
})
export class HeaderComponent {

  isDark = false;
openLang = false;
selectedLang = 'Eng';

toggleTheme() {
  this.isDark = !this.isDark;
  document.documentElement.classList.toggle('dark', this.isDark);
}

setLang(lang: string) {
  this.selectedLang = lang;
  this.openLang = false;
}

isScrolled = false;
  menuOpen = false;
  currentRoute = '';

  constructor(private router: Router) {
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
