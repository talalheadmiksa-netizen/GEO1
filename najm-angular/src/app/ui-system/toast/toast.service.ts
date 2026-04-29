import {
  ApplicationRef,
  createComponent,
  EnvironmentInjector,
  inject,
  Injectable,
} from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Toast, ToastType } from './toast.model';
import { ToastContainerComponent } from './toast-container.component';
import { LanguageService } from '../../core/services/language.service';

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts$ = new BehaviorSubject<Toast[]>([]);

  private counter = 0;
  private mounted = false;
  private readonly ls = inject(LanguageService);

  private appRef: ApplicationRef = inject(ApplicationRef);
  private environmentInjector: EnvironmentInjector = inject(EnvironmentInjector);

  success(message: string, title?: string, duration = 4000): void {
    this.show(message, 'success', title ?? this.ls.instant('toast.successTitle'), duration);
  }

  error(message: string, title?: string, duration = 5000): void {
    this.show(message, 'error', title ?? this.ls.instant('toast.errorTitle'), duration);
  }

  warning(message: string, title?: string, duration = 4000): void {
    this.show(message, 'warning', title ?? this.ls.instant('toast.warningTitle'), duration);
  }

  info(message: string, title?: string, duration = 4000): void {
    this.show(message, 'info', title ?? this.ls.instant('toast.infoTitle'), duration);
  }

  dismiss(id: number): void {
    this.toasts$.next(this.toasts$.value.filter((t) => t.id !== id));
  }

  private show(message: string, type: ToastType, title: string, duration: number): void {
    this.ensureMounted();
    const id = ++this.counter;
    this.toasts$.next([...this.toasts$.value, { id, type, title, message, duration }]);
    if (duration > 0) {
      setTimeout(() => this.dismiss(id), duration);
    }
  }

  private ensureMounted(): void {
    if (this.mounted) return;
    this.mounted = true;
    const ref = createComponent(ToastContainerComponent, {
      environmentInjector: this.environmentInjector,
    });
    document.body.appendChild(ref.location.nativeElement);
    this.appRef.attachView(ref.hostView);
  }
}
