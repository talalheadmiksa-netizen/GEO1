import { TableColumn } from "../../../ui-system/shared-table.component";

export const CASES_COLUMNS = (
  openCase: (row: any) => void,
  statusTpl: any,
  typepl: any,
  clickableCaseNumber = true,
  actionsTpl?: any
): TableColumn[] => [
  {
    key: 'caseNumber',
    label: 'cases.caseNumber',
    clickable: clickableCaseNumber,
    onClick: clickableCaseNumber ? openCase : undefined,
    sortable: true,
    sortType: 'string'
  },
  {
    key: 'status',
    label: 'cases.status',
    type: 'custom',
    template: statusTpl,
    sortable: true,
    sortType: 'number'
  },
  {
    key: 'caseType',
    label: 'cases.caseType',
    type: 'custom',
    template: typepl,
    sortable: true,
    sortType: 'number'
  },
  {
    key: 'assignedSurveyorId',
    label: 'cases.surveyor',
    sortable: true,
    sortType: 'string'
  },
  {
    key: 'registrationTimeUtc',
    label: 'cases.registeredAt',
    type: 'date',
    sortable: true,
    sortType: 'date'
  },
  ...(actionsTpl ? [{
    key: 'actions',
    label: 'common.actions',
    type: 'custom' as const,
    template: actionsTpl
  }] : [])
];

export const CASES_SURVEYOR_COLUMNS = (
  statusTpl: any,
): TableColumn[] => [
  { key: 'caseNumber', label: 'cases.caseNumber' },
  { key: 'status', label: 'cases.status', type: 'custom', template: statusTpl },
  { key: 'createdTimeUtc', label: 'cases.registeredAt', type: 'date' },
  { key: 'latitude', label: 'cases.latitude' },
  { key: 'longitude', label: 'cases.longitude' },
  { key: 'etaMinutes', label: 'map.colEstTime' }
];
