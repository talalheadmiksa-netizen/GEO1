import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UserItem } from '../models/user.models';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { LanguageService } from '../../../core/language.service';
import { FormValidation } from '../../../ui-system/form-validation';

const INPUT_BASE = 'w-full h-11 rounded-xl border px-3 text-sm outline-none transition-all duration-200';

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
            class="h-8 w-8 rounded-lg bg-gray-100 text-gray-500 hover:bg-gray-200 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center"
            [title]="ls.instant('common.cancel')"
            [disabled]="saving"
            (click)="close.emit()">
            <img src="assets/icons/x-close-gray.svg" class="w-3.5 h-3.5" alt="" />
          </button>
        </div>

        <form class="p-5 space-y-4" (ngSubmit)="submit()" novalidate>
          <div>
            <label class="block text-xs font-semibold text-gray-500 mb-1">{{ 'users.newPassword' | translate }}</label>
            <input
              [(ngModel)]="newPassword"
              name="newPassword"
              type="password"
              [placeholder]="ls.instant('users.newPasswordPlaceholder')"
              class="${INPUT_BASE}"
              [ngClass]="v.inputBorder(newPassword)" />
            <span *ngIf="v.showError(newPassword)" class="text-xs text-red-500 mt-1 block">{{ 'common.required' | translate }}</span>
            <p *ngIf="!v.showError(newPassword)" class="text-xs text-gray-400 mt-1">{{ 'users.passwordHint' | translate }}</p>
          </div>

          <div>
            <label class="block text-xs font-semibold text-gray-500 mb-1">{{ 'users.confirmPassword' | translate }}</label>
            <input
              [(ngModel)]="confirmPassword"
              name="confirmPassword"
              type="password"
              [placeholder]="ls.instant('users.confirmPasswordPlaceholder')"
              class="${INPUT_BASE}"
              [ngClass]="confirmPasswordBorder()" />
            <span *ngIf="v.showError(confirmPassword)" class="text-xs text-red-500 mt-1 block">{{ 'common.required' | translate }}</span>
          </div>

          <p *ngIf="showPasswordMismatch()" class="text-xs text-red-500">
            {{ 'users.passwordMismatch' | translate }}
          </p>

          <div class="pt-3 flex justify-end gap-2">
            <button
              type="button"
              class="px-4 py-2 rounded-xl bg-gray-100 text-gray-700 text-sm font-semibold hover:bg-gray-200 disabled:opacity-60 disabled:cursor-not-allowed"
              [disabled]="saving"
              (click)="close.emit()">
              {{ 'common.cancel' | translate }}
            </button>

            <button
              type="submit"
              class="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold disabled:opacity-60 disabled:cursor-not-allowed hover:bg-blue-700"
              [disabled]="saving">
              <span *ngIf="saving" class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin shrink-0"></span>
              {{ saving ? ('users.resettingPassword' | translate) : ('users.resetPassword' | translate) }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `
})
export class ResetPasswordModalComponent {
  readonly ls = inject(LanguageService);
  private readonly validBorder = 'border-gray-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-50';
  private readonly invalidBorder = 'border-red-300 focus:border-red-400 focus:ring-2 focus:ring-red-50';

  readonly v = new FormValidation(
    this.validBorder
  );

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
    this.v.submitted = true;
    if (!this.isFormValid() || this.saving) return;

    this.save.emit(this.newPassword);
  }

  confirmPasswordBorder(): string {
    if (!this.v.submitted) return this.validBorder;
    return this.v.isBlank(this.confirmPassword) || this.passwordMismatch
      ? this.invalidBorder
      : this.validBorder;
  }

  showPasswordMismatch(): boolean {
    return this.v.submitted && this.passwordMismatch;
  }

  private isFormValid(): boolean {
    return (
      !this.v.isBlank(this.newPassword) &&
      !this.v.isBlank(this.confirmPassword) &&
      !this.passwordMismatch
    );
  }
}
