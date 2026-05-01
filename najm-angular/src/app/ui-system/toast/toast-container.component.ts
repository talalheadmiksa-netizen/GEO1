import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { map } from 'rxjs';
import { Toast } from './toast.model';
import { ToastService } from './toast.service';
import { toSignal } from '@angular/core/rxjs-interop';
import { LanguageService } from '../../core/services/language.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './toast-container.component.html',
  styleUrl: './toast-container.component.css',
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);
  private readonly ls = inject(LanguageService);

  toasts = toSignal(this.toastService.toasts$);
  isRtl = toSignal(this.ls.lang$.pipe(map((l) => l === 'ar')));

  trackById(_: number, toast: Toast): number {
    return toast.id;
  }

  accentBorder(type: string): string {
    switch (type) {
      case 'success':
        return 'border-emerald-100';
      case 'error':
        return 'border-red-100';
      case 'warning':
        return 'border-amber-100';
      default:
        return 'border-blue-100';
    }
  }

  accentBar(type: string): string {
    switch (type) {
      case 'success':
        return 'bg-emerald-400';
      case 'error':
        return 'bg-red-400';
      case 'warning':
        return 'bg-amber-400';
      default:
        return 'bg-blue-400';
    }
  }

  toastIconSrc(type: string): string {
    switch (type) {
      case 'success':
        return 'assets/images/icons/check-circle-green.svg';
      case 'error':
        return 'assets/images/icons/x-circle-red.svg';
      case 'warning':
        return 'assets/images/icons/alert-amber.svg';
      default:
        return 'assets/images/icons/info-blue.svg';
    }
  }

  titleColor(type: string): string {
    switch (type) {
      case 'success':
        return 'text-emerald-700';
      case 'error':
        return 'text-red-700';
      case 'warning':
        return 'text-amber-700';
      default:
        return 'text-blue-700';
    }
  }
}
