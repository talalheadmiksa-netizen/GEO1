import { ApplicationRef, createComponent, EnvironmentInjector, Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Toast, ToastType } from './toast.model';
import { ToastContainerComponent } from './toast-container.component';

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts$ = new BehaviorSubject<Toast[]>([]);

  private counter = 0;
  private mounted = false;

  constructor(
    private appRef: ApplicationRef,
    private environmentInjector: EnvironmentInjector,
  ) {}

  success(message: string, title = 'Success', duration = 4000): void {
    this.show(message, 'success', title, duration);
  }

  error(message: string, title = 'Error', duration = 5000): void {
    this.show(message, 'error', title, duration);
  }

  warning(message: string, title = 'Warning', duration = 4000): void {
    this.show(message, 'warning', title, duration);
  }

  info(message: string, title = 'Info', duration = 4000): void {
    this.show(message, 'info', title, duration);
  }

  dismiss(id: number): void {
    this.toasts$.next(this.toasts$.value.filter(t => t.id !== id));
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
