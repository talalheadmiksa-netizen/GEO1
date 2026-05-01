import { TemplateRef } from '@angular/core';
import { CaseItem } from '../../../shared';
import { TableColumn } from '../../../ui-system';

export const CASES_COLUMNS = (
  openCase: (row: CaseItem) => void,
  statusTpl: TemplateRef<unknown>,
  typepl: TemplateRef<unknown>,
  clickableCaseNumber = true,
  actionsTpl?: TemplateRef<unknown>,
): TableColumn[] => [
  {
    key: 'caseNumber',
    label: 'cases.caseNumber',
    clickable: clickableCaseNumber,
    onClick: clickableCaseNumber ? openCase : undefined,
    sortable: true,
    sortType: 'string',
    width: '16%',
  },
  {
    key: 'status',
    label: 'cases.status',
    type: 'custom',
    template: statusTpl,
    sortable: true,
    sortType: 'number',
    width: '15%',
  },
  {
    key: 'caseType',
    label: 'cases.caseType',
    type: 'custom',
    template: typepl,
    sortable: true,
    sortType: 'number',
    width: '13%',
  },
  {
    key: 'assignedSurveyorName',
    label: 'cases.surveyor',
    sortable: true,
    sortType: 'string',
    width: '20%',
  },
  {
    key: 'registrationTimeUtc',
    label: 'cases.registeredAt',
    type: 'date',
    sortable: true,
    sortType: 'date',
    width: '20%',
  },
  ...(actionsTpl
    ? [
        {
          key: 'actions',
          label: 'common.actions',
          type: 'custom' as const,
          template: actionsTpl,
          width: '13%',
        },
      ]
    : []),
];

export const CASES_SURVEYOR_COLUMNS = (statusTpl: TemplateRef<unknown>): TableColumn[] => [
  { key: 'caseNumber', label: 'cases.caseNumber', width: '18%' },
  { key: 'status', label: 'cases.status', type: 'custom', template: statusTpl, width: '15%' },
  { key: 'createdTimeUtc', label: 'cases.registeredAt', type: 'date', width: '22%' },
  { key: 'latitude', label: 'cases.latitude', width: '15%' },
  { key: 'longitude', label: 'cases.longitude', width: '15%' },
  { key: 'etaMinutes', label: 'map.colEstTime', width: '15%' },
];
