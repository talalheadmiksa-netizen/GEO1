import { Component, EventEmitter, OnDestroy, OnInit, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { LanguageService } from '../../../../core/language.service';
import { TranslatePipe } from '../../../../shared/pipes/translate.pipe';
import { CustomSelectComponent } from '../../../../ui-system/custom-select/custom-select.component';
import { UsersListFilter, AppRole } from '../../models/user.models';


interface SelectOption<T = string | boolean> {
  id: T;
  name: string;
}

@Component({
  selector: 'app-users-filter',
  standalone: true,
  imports: [CommonModule, FormsModule, CustomSelectComponent, TranslatePipe],
  templateUrl: './users-filter.component.html'
})
export class UsersFilterComponent implements OnInit, OnDestroy {
  @Output() filterChange = new EventEmitter<UsersListFilter>();
  @Output() filterReset = new EventEmitter<void>();

  readonly ls = inject(LanguageService);
  private langSub?: Subscription;

  search = '';
  selectedRole: AppRole | '' = '';
  selectedStatus: boolean | null = null;

  roleOptions: SelectOption<AppRole>[] = [];
  statusOptions: SelectOption<boolean>[] = [];

  ngOnInit(): void {
    this.buildOptions();
    this.langSub = this.ls.translations$.subscribe(() => this.buildOptions());
  }

  ngOnDestroy(): void {
    this.langSub?.unsubscribe();
  }

  onRoleChange(role: AppRole | ''): void {
    this.selectedRole = role;
    this.emit();
  }

  onStatusChange(status: boolean | null): void {
    this.selectedStatus = status;
    this.emit();
  }

  emit(): void {
    this.filterChange.emit({
      search: this.search || undefined,
      role: this.selectedRole || undefined,
      isActive: this.selectedStatus
    });
  }

  reset(): void {
    this.search = '';
    this.selectedRole = '';
    this.selectedStatus = null;
    this.filterReset.emit();
  }

  private buildOptions(): void {
    this.roleOptions = [
      { id: 'Admin', name: this.ls.instant('users.roleAdmin') },
      { id: 'ViewUser', name: this.ls.instant('users.roleViewUser') }
    ];

    this.statusOptions = [
      { id: true, name: this.ls.instant('users.statusActive') },
      { id: false, name: this.ls.instant('users.statusInactive') }
    ];
  }
}
