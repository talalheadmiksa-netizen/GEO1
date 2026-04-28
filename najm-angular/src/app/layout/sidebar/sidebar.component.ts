import { NgIf } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { LanguageService } from '../../core/language.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, NgIf],
  template: `
    <aside class="sidebar-shell" [class.sidebar-shell--expanded]="expanded">
      <nav class="sidebar-nav" aria-label="Main navigation">
        <div class="sidebar-brand">
          <a routerLink="/dashboard" class="brand-link" [class.brand-link--expanded]="expanded" aria-label="Najm GeoLocator">
            <span class="brand-mark">
              <img src="assets/landing/Logo.svg" alt="Najm" />
            </span>
            <span class="brand-copy" [class.is-visible]="expanded">
              <span class="brand-title">{{ ls.instant('nav.geoLocator') }}</span>
              <span class="brand-subtitle">{{ ls.instant('nav.operations') }}</span>
            </span>
          </a>

          <button
            type="button"
            class="sidebar-toggle"
            [class.sidebar-toggle--expanded]="expanded"
            [attr.aria-expanded]="expanded"
            [title]="expanded ? 'Collapse sidebar' : 'Expand sidebar'"
            (click)="toggleExpanded()">
            <svg class="toggle-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.25">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 6l6 6-6 6"/>
            </svg>
          </button>
        </div>

        <div class="sidebar-nav-items">
          <a routerLink="/dashboard" routerLinkActive="nav-active" class="nav-item" [title]="ls.instant('nav.dashboard')">
            <span class="nav-icon">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
            </span>
            <span class="nav-label" [class.is-visible]="expanded">{{ ls.instant('nav.dashboard') }}</span>
          </a>

        <a routerLink="/cases" routerLinkActive="nav-active" class="nav-item" [title]="ls.instant('nav.cases')">
          <span class="nav-icon">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
          </span>
          <span class="nav-label" [class.is-visible]="expanded">{{ ls.instant('nav.cases') }}</span>
        </a>

        <a routerLink="/surveyors" routerLinkActive="nav-active" class="nav-item" [title]="ls.instant('nav.surveyors')">
          <span class="nav-icon">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
          </span>
          <span class="nav-label" [class.is-visible]="expanded">{{ ls.instant('nav.surveyors') }}</span>
        </a>

        <a *ngIf="isAdmin()" routerLink="/users" routerLinkActive="nav-active" class="nav-item" [title]="ls.instant('nav.users')">
          <span class="nav-icon">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a4 4 0 00-4-4h-1M9 20H4v-2a4 4 0 014-4h1m3-4a4 4 0 100-8 4 4 0 000 8zm7 2a3 3 0 100-6 3 3 0 000 6z"/></svg>
          </span>
          <span class="nav-label" [class.is-visible]="expanded">{{ ls.instant('nav.users') }}</span>
        </a>

        <a routerLink="/audit" routerLinkActive="nav-active audit-active" class="nav-item" [title]="ls.instant('nav.audit')">
          <span class="nav-icon">
            <img src="assets/icons/audit.svg" class="w-5 h-5" alt="" />
          </span>
          <span class="nav-label" [class.is-visible]="expanded">{{ ls.instant('nav.audit') }}</span>
        </a>
        </div>
      </nav>

      <button type="button" (click)="logout()" class="nav-item logout-item" [title]="ls.instant('nav.logout')">
        <span class="nav-icon">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
        </span>
        <span class="nav-label" [class.is-visible]="expanded">{{ ls.instant('nav.logout') }}</span>
      </button>
    </aside>
  `,
  styles: [`
    .sidebar-shell {
      width: 4.8rem;
      min-height: 100vh;
      flex-shrink: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.8rem;
      padding: 0.9rem 0.65rem 1.1rem;
      overflow: visible;
      position: relative;
      background:
        radial-gradient(circle at 100% 0%, rgba(20, 244, 135, 0.12), transparent 30%),
        linear-gradient(180deg, #0c1a12 0%, #07130d 100%);
      border-right: 1px solid rgba(255, 255, 255, 0.06);
      box-shadow: 10px 0 30px rgba(7, 19, 13, 0.12);
      transition: width 280ms cubic-bezier(0.2, 0.8, 0.2, 1), padding 280ms ease;
    }

    .sidebar-shell--expanded {
      width: 11.75rem;
      align-items: stretch;
      padding-left: 0.7rem;
      padding-right: 0.7rem;
    }

    .sidebar-brand {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      min-height: 3.2rem;
      margin-bottom: 0.45rem;
      position: relative;
    }

    .sidebar-shell--expanded .sidebar-brand {
      justify-content: space-between;
    }

    .brand-link {
      width: 2.6rem;
      min-width: 2.6rem;
      height: 2.9rem;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.6rem;
      border-radius: 1rem;
      color: #ffffff;
      text-decoration: none;
      background: transparent;
      box-shadow: none;
      transition:
        width 260ms cubic-bezier(0.2, 0.8, 0.2, 1),
        background-color 220ms ease,
        box-shadow 220ms ease,
        padding 220ms ease,
        transform 220ms ease;
    }

    .brand-link--expanded {
      width: 100%;
      justify-content: flex-start;
      padding: 0 2.35rem 0 0.5rem;
      background: linear-gradient(90deg, rgba(255, 255, 255, 0.07), rgba(255, 255, 255, 0.025));
      box-shadow:
        inset 0 0 0 1px rgba(255, 255, 255, 0.075),
        0 14px 30px rgba(0, 0, 0, 0.12);
    }

    .brand-link:hover {
      background: rgba(255, 255, 255, 0.055);
      transform: translateY(-1px);
    }

    .brand-mark {
      width: 2.55rem;
      height: 2.55rem;
      flex: 0 0 2.55rem;
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
      border-radius: 0.9rem;
      background: transparent;
    }

    .brand-mark::before {
      content: "";
      position: absolute;
      inset: 0.32rem;
      border-radius: 999px;
      background: rgba(20, 244, 135, 0.18);
      filter: blur(11px);
      opacity: 0.72;
      transition: opacity 220ms ease, transform 220ms ease;
    }

    .brand-link:hover .brand-mark::before {
      opacity: 1;
      transform: scale(1.08);
    }

    .brand-mark img {
      width: 2.05rem;
      height: 1.85rem;
      object-fit: contain;
      position: relative;
      z-index: 1;
      filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.18));
    }

    .brand-copy,
    .nav-label {
      width: 0;
      max-width: 0;
      opacity: 0;
      overflow: hidden;
      white-space: nowrap;
      transform: translateX(-6px);
      transition:
        opacity 180ms ease,
        max-width 260ms cubic-bezier(0.2, 0.8, 0.2, 1),
        transform 220ms ease;
    }

    .brand-copy {
      display: flex;
      flex-direction: column;
      line-height: 1.1;
    }

    .brand-copy.is-visible,
    .nav-label.is-visible {
      width: auto;
      max-width: 11rem;
      opacity: 1;
      transform: translateX(0);
    }

    .brand-title {
      font-size: 0.68rem;
      font-weight: 800;
      letter-spacing: 0;
    }

    .brand-subtitle {
      margin-top: 0.125rem;
      font-size: 0.68rem;
      font-weight: 600;
      color: rgba(255, 255, 255, 0.54);
    }

    .sidebar-toggle {
      // width: 1.55rem;
      height: 2rem;
      display: flex;
      align-items: center;
      justify-content: center;
      position: absolute;
      top: 0.58rem;
      right: -0.61rem;
      z-index: 3;
      border-radius: 999px;
      color: rgba(255, 255, 255, 0.72);
      background: linear-gradient(180deg, #1b3828 0%, #102319 100%);
      border: 1px solid rgba(20, 244, 135, 0.18);
      box-shadow: 0 10px 22px rgba(0, 0, 0, 0.22);
      transition:
        color 180ms ease,
        background-color 180ms ease,
        border-color 180ms ease,
        transform 180ms ease,
        right 260ms cubic-bezier(0.2, 0.8, 0.2, 1),
        top 260ms cubic-bezier(0.2, 0.8, 0.2, 1);
    }

    .sidebar-shell--expanded .sidebar-toggle {
      top: 0.66rem;
      right: 0.42rem;
      width: 1.8rem;
      height: 1.8rem;
      border-radius: 0.75rem;
      background: rgba(255, 255, 255, 0.07);
      box-shadow: none;
    }

    .sidebar-toggle:hover {
      color: #14f487;
      background: rgba(20, 244, 135, 0.12);
      border-color: rgba(20, 244, 135, 0.24);
      transform: translateX(1px);
    }

    .toggle-icon {
      width: 0.88rem;
      height: 0.88rem;
      transition: transform 260ms cubic-bezier(0.2, 0.8, 0.2, 1);
    }

    .sidebar-toggle--expanded .toggle-icon {
      transform: rotate(180deg);
    }

    .sidebar-nav {
      width: 100%;
      display: flex;
      flex: 1;
      flex-direction: column;
      align-items: center;
      gap: 0.8rem;
    }

    .sidebar-shell--expanded .sidebar-nav {
      align-items: stretch;
    }

    .sidebar-nav-items {
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.45rem;
    }

    .sidebar-shell--expanded .sidebar-nav-items {
      align-items: stretch;
    }

    .nav-item {
      width: 2.35rem;
      height: 2.35rem;
      display: flex;
      align-items: center;
      justify-content: flex-start;
      gap: 0.6rem;
      border-radius: 0.78rem;
      color: #7b8794;
      text-decoration: none;
      background: transparent;
      border: 0;
      cursor: pointer;
      padding: 0;
      transition:
        width 260ms cubic-bezier(0.2, 0.8, 0.2, 1),
        color 180ms ease,
        background-color 180ms ease,
        box-shadow 180ms ease;
    }

    .sidebar-shell--expanded .nav-item {
      width: 100%;
      padding-right: 0.6rem;
    }

    .nav-icon {
      width: 2.35rem;
      height: 2.35rem;
      flex: 0 0 2.35rem;
      border-radius: 0.78rem;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: background-color 180ms ease, color 180ms ease, transform 180ms ease;
    }

    .nav-label {
      font-size: 0.82rem;
      font-weight: 700;
      letter-spacing: 0;
    }

    .nav-item:hover,
    .nav-active {
      background: rgba(26, 48, 32, 0.95);
      color: var(--accent, #14f487);
      box-shadow: inset 0 0 0 1px rgba(20, 244, 135, 0.08);
    }

    .nav-item:hover .nav-icon {
      transform: translateX(1px);
    }

    .nav-icon img {
      filter: brightness(0) saturate(100%) invert(47%) sepia(5%) saturate(432%) hue-rotate(183deg) brightness(93%) contrast(88%);
      transition: filter .2s;
    }

    .nav-item:hover .nav-icon img,
    .nav-active .nav-icon img {
      filter: brightness(0) saturate(100%) invert(69%) sepia(65%) saturate(600%) hue-rotate(103deg) brightness(102%) contrast(97%);
    }

    .logout-item {
      margin-top: auto;
      color: #8d98a6;
    }

    .logout-item:hover {
      color: #f87171;
      background: rgba(127, 29, 29, 0.24);
      box-shadow: inset 0 0 0 1px rgba(248, 113, 113, 0.1);
    }

    .audit-active img { filter: brightness(0) saturate(100%) invert(69%) sepia(65%) saturate(600%) hue-rotate(103deg) brightness(102%) contrast(97%); }

    :host-context([dir="rtl"]) .brand-copy,
    :host-context([dir="rtl"]) .nav-label {
      transform: translateX(6px);
    }

    :host-context([dir="rtl"]) .brand-copy.is-visible,
    :host-context([dir="rtl"]) .nav-label.is-visible {
      transform: translateX(0);
    }

    :host-context([dir="rtl"]) .sidebar-toggle--expanded .toggle-icon {
      transform: rotate(0deg);
    }

    :host-context([dir="rtl"]) .toggle-icon {
      transform: rotate(180deg);
    }

    :host-context([dir="rtl"]) .brand-link--expanded {
      padding: 0 0.5rem 0 2.35rem;
    }

    :host-context([dir="rtl"]) .sidebar-toggle {
      right: auto;
      left: -0.61rem;
    }

    :host-context([dir="rtl"]) .sidebar-shell--expanded .sidebar-toggle {
      right: auto;
      left: 0.42rem;
    }
  `]
})
export class SidebarComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly ls = inject(LanguageService);

  // ✅ load state immediately (no flicker)
  expanded = this.loadState();

  toggleExpanded(): void {
    this.expanded = !this.expanded;
    localStorage.setItem('sidebarExpanded', JSON.stringify(this.expanded));
  }

  private loadState(): boolean {
    try {
      const saved = localStorage.getItem('sidebarExpanded');
      return saved ? JSON.parse(saved) : true; // ✅ default expanded
    } catch {
      return true; 
    }
  }
  isAdmin(): boolean {
    return this.auth.isAdmin();
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
