import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { LanguageService } from '../../core/language.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  template: `
    <aside class="flex flex-col items-center w-16 min-h-screen bg-[#0c1a12] py-5 shrink-0">

      <!-- Logo -->
      <div class="mb-8">
        <a routerLink="/dashboard">
            <div class="w-10 h-10 rounded-xl bg-accent flex items-center justify-center shadow-lg">
          <svg class="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5">
            <path stroke-linecap="round" stroke-linejoin="round"
              d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/>
            <path stroke-linecap="round" stroke-linejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/>
          </svg>
        </div>
        </a>
      
      </div>

      <!-- Nav Items -->
      <nav class="flex flex-col items-center gap-2 flex-1">

        <a routerLink="/dashboard" routerLinkActive="!bg-[#1a3020] !text-accent"
           class="w-10 h-10 rounded-xl flex items-center justify-center text-gray-500
                  hover:bg-[#1a3020] hover:text-accent transition-all duration-200"
           [title]="ls.instant('nav.dashboard')">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
            <rect x="3" y="3" width="7" height="7" rx="1"/>
            <rect x="14" y="3" width="7" height="7" rx="1"/>
            <rect x="3" y="14" width="7" height="7" rx="1"/>
            <rect x="14" y="14" width="7" height="7" rx="1"/>
          </svg>
        </a>

        <a routerLink="/cases" routerLinkActive="!bg-[#1a3020] !text-accent"
           class="w-10 h-10 rounded-xl flex items-center justify-center text-gray-500
                  hover:bg-[#1a3020] hover:text-accent transition-all duration-200"
           [title]="ls.instant('nav.cases')">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round"
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
          </svg>
        </a>

        <a routerLink="/surveyors" routerLinkActive="!bg-[#1a3020] !text-accent"
           class="w-10 h-10 rounded-xl flex items-center justify-center text-gray-500
                  hover:bg-[#1a3020] hover:text-accent transition-all duration-200"
           [title]="ls.instant('nav.surveyors')">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round"
              d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/>
          </svg>
        </a>

      </nav>

      <!-- Logout -->
      <button (click)="logout()"
        class="w-10 h-10 rounded-xl flex items-center justify-center text-gray-500
               hover:bg-red-900/30 hover:text-red-400 transition-all duration-200 mt-auto"
        [title]="ls.instant('nav.logout')">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round"
            d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/>
        </svg>
      </button>

    </aside>
  `
})
export class SidebarComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  readonly ls = inject(LanguageService);

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
