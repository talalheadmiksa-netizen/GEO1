import {
  Component,
  EventEmitter,
  inject,
  Input,
  OnInit,
  Output,
  TemplateRef,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { UserItem } from '../../models/user.models';
import { ExportService, LanguageService } from '../../../../core';
import { TranslatePipe, HighlightTextPipe } from '../../../../shared';
import {
  SharedTableComponent,
  TableColumn,
  SearchInputComponent,
  PagenationComponent,
} from '../../../../ui-system';
import { USERS_NAVIGATION_COLUMNS } from '../../table-config/users-navigation.columns';

@Component({
  selector: 'app-users-navigation-tab',
  standalone: true,
  imports: [
    CommonModule,
    SharedTableComponent,
    SearchInputComponent,
    PagenationComponent,
    TranslatePipe,
    HighlightTextPipe,
  ],
  templateUrl: './users-navigation-tab.component.html',
})
export class UsersNavigationTabComponent implements OnInit {
  private readonly exportService: ExportService = inject(ExportService);
  readonly ls: LanguageService = inject(LanguageService);

  @Input() users: UserItem[] = [];
  @Input() loading = false;
  @Input() currentPage = 1;
  @Input() totalPages = 1;
  @Input() totalCount = 0;
  @Input() pageSize = 10;
  @Input() canManageUsers = false;
  @Input() currentUserId: string | null = null;
  @Input() highlightQuery = '';

  @Output() create = new EventEmitter<void>();
  @Output() edit = new EventEmitter<UserItem>();
  @Output() toggleActive = new EventEmitter<UserItem>();
  @Output() resetPassword = new EventEmitter<UserItem>();
  @Output() deleteUser = new EventEmitter<UserItem>();
  @Output() emitSearch = new EventEmitter<string>();
  @Output() pageChange = new EventEmitter<number>();
  @Output() pageSizeChange = new EventEmitter<number>();
  @Output() refresh = new EventEmitter<void>();

  @ViewChild('roleTpl', { static: true }) roleTpl!: TemplateRef<unknown>;
  @ViewChild('statusTpl', { static: true }) statusTpl!: TemplateRef<unknown>;
  @ViewChild('actionsTpl', { static: true }) actionsTpl!: TemplateRef<unknown>;

  columns: TableColumn<UserItem>[] = [];

  ngOnInit(): void {
    this.columns = USERS_NAVIGATION_COLUMNS(this.roleTpl, this.statusTpl, this.actionsTpl);
  }

  getRoleText(user: UserItem): string {
    const role = user.roles?.[0];
    if (role === 'Admin') return this.ls.instant('users.roleAdmin');
    if (role === 'ViewUser') return this.ls.instant('users.roleViewUser');
    return '-';
  }

  canToggleActive(user: UserItem): boolean {
    return this.canManageUsers && !this.isCurrentUser(user);
  }

  canDelete(user: UserItem): boolean {
    return this.canManageUsers && !this.isCurrentUser(user);
  }

  private isCurrentUser(user: UserItem): boolean {
    return !!this.currentUserId && user.id === this.currentUserId;
  }

  private exportRows(): Record<string, string>[] {
    const fullName = this.ls.instant('users.fullName');
    const email = this.ls.instant('users.email');
    const userName = this.ls.instant('users.userName');
    const role = this.ls.instant('users.role');
    const status = this.ls.instant('users.status');

    return this.users.map((user) => ({
      [fullName]: user.fullName || '-',
      [email]: user.email || '-',
      [userName]: user.userName || '-',
      [role]: this.getRoleText(user),
      [status]: user.isActive
        ? this.ls.instant('users.statusActive')
        : this.ls.instant('users.statusInactive'),
    }));
  }

  exportCsv(): void {
    const rows = this.exportRows();
    if (!rows.length) return;
    this.exportService.exportToCsv(rows, 'Users-List');
  }

  exportExcel(): void {
    const rows = this.exportRows();
    if (!rows.length) return;
    this.exportService.exportToExcel(rows, 'Users-List');
  }

  exportPdf(): void {
    const rows = this.exportRows();
    if (!rows.length) return;
    this.exportService.exportToPdf(rows, 'Users-List', this.ls.instant('users.listTitle'));
  }
}
