import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { LanguageService } from '../../../../core/language.service';
import { TranslatePipe } from '../../../../shared/pipes/translate.pipe';
import { UserItem } from '../../models/user.models';

@Component({
  selector: 'app-deactivate-user-confirmation-modal',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  templateUrl: './deactivate-user-confirmation-modal.component.html'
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
