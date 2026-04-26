import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Toast } from './toast.model';
import { ToastService } from './toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="fixed top-4 right-4 z-[9999999] flex flex-col gap-3 pointer-events-none w-80">

      <div
        *ngFor="let toast of toastService.toasts$ | async; trackBy: trackById"
        class="pointer-events-auto relative flex items-start gap-3 bg-white
               rounded-2xl shadow-lg overflow-hidden
               border border-gray-100 px-4 py-3.5 toast-enter"
        [ngClass]="accentBorder(toast.type)">

        <!-- Left accent bar -->
        <span class="absolute left-0 top-0 bottom-0 w-1 rounded-l-2xl"
              [ngClass]="accentBar(toast.type)">
        </span>

        <!-- Icon -->
        <div class="shrink-0 mt-0.5 ml-1" [ngClass]="iconColor(toast.type)">

          <svg *ngIf="toast.type === 'success'" class="w-5 h-5" fill="none"
               stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round"
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
          </svg>

          <svg *ngIf="toast.type === 'error'" class="w-5 h-5" fill="none"
               stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round"
                  d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"/>
          </svg>

          <svg *ngIf="toast.type === 'warning'" class="w-5 h-5" fill="none"
               stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round"
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667
                     1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464
                     0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
          </svg>

          <svg *ngIf="toast.type === 'info'" class="w-5 h-5" fill="none"
               stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round"
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
          </svg>

        </div>

        <!-- Text -->
        <div class="flex-1 min-w-0">
          <p class="text-sm font-semibold leading-snug" [ngClass]="titleColor(toast.type)">
            {{ toast.title }}
          </p>
          <p class="text-xs text-gray-500 mt-0.5 leading-relaxed break-words">
            {{ toast.message }}
          </p>
        </div>

        <!-- Close button -->
        <button
          (click)="toastService.dismiss(toast.id)"
          class="shrink-0 text-gray-300 hover:text-gray-500 transition-colors mt-0.5">
          <svg class="w-4 h-4" fill="none" stroke="currentColor"
               viewBox="0 0 24 24" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/>
          </svg>
        </button>

        <!-- Progress bar -->
        <span class="absolute bottom-0 left-0 right-0 h-0.5 toast-progress"
              [ngClass]="accentBar(toast.type)"
              [style.animation-duration]="toast.duration + 'ms'">
        </span>

      </div>

    </div>
  `,
  styles: [`
    @keyframes slide-in {
      from { transform: translateX(calc(100% + 1rem)); opacity: 0; }
      to   { transform: translateX(0); opacity: 1; }
    }
    @keyframes shrink {
      from { width: 100%; }
      to   { width: 0%; }
    }
    .toast-enter {
      animation: slide-in 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    }
    .toast-progress {
      animation: shrink linear forwards;
    }
  `],
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);

  trackById(_: number, toast: Toast): number {
    return toast.id;
  }

  accentBorder(type: string): string {
    switch (type) {
      case 'success': return 'border-emerald-100';
      case 'error':   return 'border-red-100';
      case 'warning': return 'border-amber-100';
      default:        return 'border-blue-100';
    }
  }

  accentBar(type: string): string {
    switch (type) {
      case 'success': return 'bg-emerald-400';
      case 'error':   return 'bg-red-400';
      case 'warning': return 'bg-amber-400';
      default:        return 'bg-blue-400';
    }
  }

  iconColor(type: string): string {
    switch (type) {
      case 'success': return 'text-emerald-500';
      case 'error':   return 'text-red-500';
      case 'warning': return 'text-amber-500';
      default:        return 'text-blue-500';
    }
  }

  titleColor(type: string): string {
    switch (type) {
      case 'success': return 'text-emerald-700';
      case 'error':   return 'text-red-700';
      case 'warning': return 'text-amber-700';
      default:        return 'text-blue-700';
    }
  }
}
