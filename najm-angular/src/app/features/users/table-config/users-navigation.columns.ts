import { TemplateRef } from '@angular/core';
import { TableColumn } from '../../../ui-system';
import { UserItem } from '../models/user.models';

export const USERS_NAVIGATION_COLUMNS = (
  roleTpl: TemplateRef<unknown>,
  statusTpl: TemplateRef<unknown>,
  actionsTpl: TemplateRef<unknown>,
): TableColumn<UserItem>[] => [
  {
    key: 'fullName',
    label: 'users.fullName',
    type: 'text',
    sortable: true,
    sortType: 'string',
    render: (row) => row.fullName || '-',
  },
  {
    key: 'email',
    label: 'users.email',
    type: 'text',
    sortable: true,
    sortType: 'string',
    render: (row) => row.email || '-',
  },
  {
    key: 'userName',
    label: 'users.userName',
    type: 'text',
    sortable: true,
    sortType: 'string',
    render: (row) => row.userName || '-',
  },
  {
    key: 'roles',
    label: 'users.role',
    type: 'custom',
    template: roleTpl,
    sortable: true,
    sortType: 'string',
  },
  {
    key: 'isActive',
    label: 'users.status',
    type: 'custom',
    template: statusTpl,
    sortable: true,
    sortType: 'string',
  },
  {
    key: 'actions',
    label: 'common.actions',
    type: 'custom',
    template: actionsTpl,
  },
];
