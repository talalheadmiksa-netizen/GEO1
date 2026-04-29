import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LanguageService } from '../../../../core/language.service';
import { TranslatePipe } from '../../../../shared/pipes/translate.pipe';
import { FormValidation } from '../../../../ui-system/form-validation';
import { UserItem } from '../../models/user.models';

@Component({
  selector: 'app-reset-password-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  templateUrl: './reset-password-modal.component.html'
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
