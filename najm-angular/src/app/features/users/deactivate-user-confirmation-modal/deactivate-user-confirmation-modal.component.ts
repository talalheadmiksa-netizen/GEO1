import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { LanguageService } from '../../../core/language.service';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { UserItem } from '../models/user.models';

@Component({
  selector: 'app-deactivate-user-confirmation-modal',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  template: `
    <div class="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div class="w-full max-w-md bg-white rounded-2xl shadow-xl overflow-hidden">
        <div class="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div class="h-10 w-10 rounded-xl bg-orange-50 flex items-center justify-center">
              <img src="assets/icons/user-deactivate.svg" class="w-5 h-5" alt="" />
            </div>
            <div>
              <h2 class="text-base font-bold text-gray-900">{{ 'users.confirmDeactivateTitle' | translate }}</h2>
              <p class="text-xs text-gray-400 mt-0.5">{{ userName }}</p>
            </div>
          </div>

          <button
            type="button"
            class="h-8 w-8 rounded-lg bg-gray-100 text-gray-500 hover:bg-gray-200 flex items-center justify-center"
            [title]="ls.instant('common.cancel')"
            [disabled]="saving"
            (click)="close.emit()">
            <img src="assets/icons/x-close-gray.svg" class="w-3.5 h-3.5" alt="" />
          </button>
        </div>

        <div class="p-5">
          <p class="text-sm text-gray-600 leading-6">
            {{ deactivateMessage }}
          </p>

          <div class="pt-5 flex justify-end gap-2">
            <button
              type="button"
              class="px-4 py-2 rounded-xl bg-gray-100 text-gray-700 text-sm font-semibold hover:bg-gray-200 disabled:opacity-60"
              [disabled]="saving"
              (click)="close.emit()">
              {{ 'common.cancel' | translate }}
            </button>

            <button
              type="button"
              class="px-4 py-2 rounded-xl bg-orange-500 text-white text-sm font-semibold hover:bg-orange-600 disabled:opacity-60 flex items-center gap-2"
              [disabled]="saving"
              (click)="confirm.emit()">
              <span *ngIf="saving" class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin shrink-0"></span>
              {{ saving ? ('users.deactivating' | translate) : ('users.confirmDeactivateAction' | translate) }}
            </button>
          </div>
        </div>
      </div>
    </div>
  `
})
export class DeactivateUserConfirmationModalComponent {
  readonly ls = inject(LanguageService);

  @Input() user: UserItem | null = null;
  @Input() saving = false;

  @Output() close = new EventEmitter<void>();
  @Output() confirm = new EventEmitter<void>();

  get userName(): string {
    return this.user?.fullName || this.user?.email || this.ls.instant('users.user');
  }

  get deactivateMessage(): string {
    return this.ls.instant('users.confirmDeactivate').replace('{name}', this.userName);
  }
}
