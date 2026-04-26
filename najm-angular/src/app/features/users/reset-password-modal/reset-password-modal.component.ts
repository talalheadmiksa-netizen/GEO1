import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UserItem } from '../models/user.models';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { LanguageService } from '../../../core/language.service';

@Component({
  selector: 'app-reset-password-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  template: `
    <div class="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div class="w-full max-w-md bg-white rounded-2xl shadow-xl overflow-hidden">
        <div class="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h2 class="text-base font-bold text-gray-900">{{ 'users.resetPassword' | translate }}</h2>
            <p class="text-xs text-gray-400 mt-0.5">{{ user?.fullName || user?.email }}</p>
          </div>
          <button
            type="button"
            class="h-8 w-8 rounded-lg bg-gray-100 text-gray-500 hover:bg-gray-200 flex items-center justify-center"
            [title]="ls.instant('common.cancel')"
            (click)="close.emit()">
            <img src="assets/icons/x-close-gray.svg" class="w-3.5 h-3.5" alt="" />
          </button>
        </div>

        <form class="p-5 space-y-4" (ngSubmit)="submit()">
          <div>
            <label class="block text-xs font-semibold text-gray-500 mb-1">{{ 'users.newPassword' | translate }}</label>
            <input
              [(ngModel)]="newPassword"
              name="newPassword"
              type="password"
              required
              [placeholder]="ls.instant('users.newPasswordPlaceholder')"
              class="w-full h-11 rounded-xl border border-gray-200 px-3 text-sm outline-none focus:ring-2 focus:ring-blue-100" />
            <p class="text-xs text-gray-400 mt-1">{{ 'users.passwordHint' | translate }}</p>
          </div>

          <div>
            <label class="block text-xs font-semibold text-gray-500 mb-1">{{ 'users.confirmPassword' | translate }}</label>
            <input
              [(ngModel)]="confirmPassword"
              name="confirmPassword"
              type="password"
              required
              [placeholder]="ls.instant('users.confirmPasswordPlaceholder')"
              class="w-full h-11 rounded-xl border border-gray-200 px-3 text-sm outline-none focus:ring-2 focus:ring-blue-100" />
          </div>

          <p *ngIf="passwordMismatch" class="text-xs text-red-500">
            {{ 'users.passwordMismatch' | translate }}
          </p>

          <div class="pt-3 flex justify-end gap-2">
            <button
              type="button"
              class="px-4 py-2 rounded-xl bg-gray-100 text-gray-700 text-sm font-semibold hover:bg-gray-200"
              (click)="close.emit()">
              {{ 'common.cancel' | translate }}
            </button>

            <button
              type="submit"
              class="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold disabled:opacity-60 hover:bg-blue-700"
              [disabled]="saving || !newPassword || !confirmPassword || passwordMismatch">
              {{ saving ? ('users.saving' | translate) : ('users.resetPassword' | translate) }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `
})
export class ResetPasswordModalComponent {
  readonly ls = inject(LanguageService);

  @Input() user: UserItem | null = null;
  @Input() saving = false;

  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<string>();

  newPassword = '';
  confirmPassword = '';

  get passwordMismatch(): boolean {
    return !!this.newPassword && !!this.confirmPassword && this.newPassword !== this.confirmPassword;
  }

  submit(): void {
    if (!this.newPassword || this.passwordMismatch) return;
    this.save.emit(this.newPassword);
  }
}
