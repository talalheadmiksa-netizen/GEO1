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
        <div class="shrink-0 mt-0.5 ml-1">
          <img [src]="toastIconSrc(toast.type)" class="w-5 h-5" alt="" />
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
          class="shrink-0 hover:opacity-60 transition-opacity mt-0.5">
          <img src="assets/icons/x-close-gray.svg" class="w-4 h-4" alt="dismiss" />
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

  toastIconSrc(type: string): string {
    switch (type) {
      case 'success': return 'assets/icons/check-circle-green.svg';
      case 'error':   return 'assets/icons/x-circle-red.svg';
      case 'warning': return 'assets/icons/alert-amber.svg';
      default:        return 'assets/icons/info-blue.svg';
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
