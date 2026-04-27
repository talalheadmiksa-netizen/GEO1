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
    <aside class="flex flex-col items-center w-16 min-h-screen bg-[#0c1a12] py-5 shrink-0">
      <div class="mb-8">
        <a routerLink="/dashboard">
          <div class="w-10 h-10 rounded-xl bg-accent flex items-center justify-center shadow-lg">
            <svg class="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/>
              <path stroke-linecap="round" stroke-linejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/>
            </svg>
          </div>
        </a>
      </div>

      <nav class="flex flex-col items-center gap-2 flex-1">
        <a routerLink="/dashboard" routerLinkActive="!bg-[#1a3020] !text-accent" class="nav-icon" [title]="ls.instant('nav.dashboard')">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
        </a>

        <a routerLink="/cases" routerLinkActive="!bg-[#1a3020] !text-accent" class="nav-icon" [title]="ls.instant('nav.cases')">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
        </a>

        <a routerLink="/surveyors" routerLinkActive="!bg-[#1a3020] !text-accent" class="nav-icon" [title]="ls.instant('nav.surveyors')">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
        </a>

        <a *ngIf="isAdmin()" routerLink="/users" routerLinkActive="!bg-[#1a3020] !text-accent" class="nav-icon" [title]="ls.instant('nav.users')">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a4 4 0 00-4-4h-1M9 20H4v-2a4 4 0 014-4h1m3-4a4 4 0 100-8 4 4 0 000 8zm7 2a3 3 0 100-6 3 3 0 000 6z"/></svg>
        </a>

        <a routerLink="/audit" routerLinkActive="!bg-[#1a3020] audit-active" class="nav-icon" [title]="ls.instant('nav.audit')">
          <img src="assets/icons/audit.svg" class="w-5 h-5" alt="audit" />
        </a>
      </nav>

      <button (click)="logout()" class="nav-icon hover:bg-red-900/30 hover:text-red-400 mt-auto" [title]="ls.instant('nav.logout')">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
      </button>
    </aside>
  `,
  styles: [`
    .nav-icon { width: 2.5rem; height: 2.5rem; border-radius: .75rem; display: flex; align-items: center; justify-content: center; color: #6b7280; transition: all .2s; }
    .nav-icon:hover { background: #1a3020; color: var(--accent, #14f487); }
    .nav-icon img { filter: brightness(0) saturate(100%) invert(47%) sepia(5%) saturate(432%) hue-rotate(183deg) brightness(93%) contrast(88%); transition: filter .2s; }
    .nav-icon:hover img { filter: brightness(0) saturate(100%) invert(69%) sepia(65%) saturate(600%) hue-rotate(103deg) brightness(102%) contrast(97%); }
    .audit-active img { filter: brightness(0) saturate(100%) invert(69%) sepia(65%) saturate(600%) hue-rotate(103deg) brightness(102%) contrast(97%); }
  `]
})
export class SidebarComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly ls = inject(LanguageService);

  isAdmin(): boolean {
    return this.auth.isAdmin();
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
