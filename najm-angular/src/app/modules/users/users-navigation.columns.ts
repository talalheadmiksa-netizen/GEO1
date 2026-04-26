import { TemplateRef } from '@angular/core';
import { TableColumn } from '../../ui-system/shared-table.component';
import { UserItem } from '../../features/users/models/user.models';

export const USERS_NAVIGATION_COLUMNS = (
  roleTpl: TemplateRef<any>,
  statusTpl: TemplateRef<any>,
  actionsTpl: TemplateRef<any>
): TableColumn<UserItem>[] => [
  {
    key: 'fullName',
    label: 'Full Name',
    type: 'text',
    sortable: true,
    sortType: 'string',
    render: row => row.fullName || '—'
  },
  {
    key: 'email',
    label: 'Email',
    type: 'text',
    sortable: true,
    sortType: 'string',
    render: row => row.email || '—'
  },
  {
    key: 'userName',
    label: 'Username',
    type: 'text',
    sortable: true,
    sortType: 'string',
    render: row => row.userName || '—'
  },
  {
    key: 'roles',
    label: 'Role',
    type: 'custom',
    template: roleTpl,
    sortable: true,
    sortType: 'string'
  },
  {
    key: 'isActive',
    label: 'Status',
    type: 'custom',
    template: statusTpl,
    sortable: true,
    sortType: 'string'
  },
  {
    key: 'actions',
    label: 'Actions',
    type: 'custom',
    template: actionsTpl
  }
];
