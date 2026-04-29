import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { LanguageService } from '../../../../core/language.service';
import { TranslatePipe } from '../../../../shared/pipes/translate.pipe';
import { UserItem } from '../../models/user.models';

@Component({
  selector: 'app-delete-user-confirmation-modal',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  templateUrl: './delete-user-confirmation-modal.component.html'
})
export class DeleteUserConfirmationModalComponent {
  readonly ls = inject(LanguageService);

  @Input() user: UserItem | null = null;
  @Input() saving = false;

  @Output() close = new EventEmitter<void>();
  @Output() confirm = new EventEmitter<void>();

  get userName(): string {
    return this.user?.fullName || this.user?.email || this.ls.instant('users.user');
  }

  get deleteMessage(): string {
    return this.ls.instant('users.confirmDelete').replace('{name}', this.userName);
  }
}
